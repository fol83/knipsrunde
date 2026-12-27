"""AirPlay für die Knipsrunde: Bildschirme erkennen, koppeln und ein Video starten.

Gestartet von server/airplay.js. Erste Zeile der Eingabe ist der Auftrag als JSON, jede Zeile der Ausgabe eine Antwort.
Endet die Eingabe, endet auch die Wiedergabe.
"""

import asyncio
import json
import logging
import os
import plistlib
import sys
from ipaddress import IPv4Address

logging.basicConfig(level=logging.CRITICAL)


def say(**kw):
    print(json.dumps(kw), flush=True)


async def info(ip, port=7000, timeout=4):
    """Selbstauskunft des Geräts: Name, Modell und Fähigkeiten"""
    reader, writer = await asyncio.wait_for(asyncio.open_connection(ip, port), timeout)
    try:
        writer.write(f"GET /info HTTP/1.1\r\nHost: {ip}:{port}\r\nCSeq: 1\r\nUser-Agent: AirPlay/550.10\r\n\r\n".encode())
        await writer.drain()
        head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout)
        fields = dict(x.split(":", 1) for x in head.decode("latin1").split("\r\n")[1:] if ":" in x)
        size = int({k.lower(): v for k, v in fields.items()}.get("content-length", 0))
        if not 0 < size < 200_000:
            raise ValueError("keine Auskunft")
        d = plistlib.loads(await asyncio.wait_for(reader.readexactly(size), timeout))
    finally:
        writer.close()
    f = d.get("features", 0)
    if isinstance(f, int):
        f = f"0x{f & 0xFFFFFFFF:X},0x{f >> 32:X}"
    s = d.get("statusFlags", 0)
    return {
        "ip": ip, "port": port, "name": str(d.get("name") or ip)[:80], "model": str(d.get("model", ""))[:40],
        "features": f, "flags": s if isinstance(s, str) else hex(s), "version": str(d.get("osVersion", "") or d.get("sourceVersion", ""))[:20], "id": str(d.get("deviceID", "") or ip)[:40], "psi": str(d.get("psi") or "")[:60],
    }


def config(d, credentials=None):
    from pyatv import conf
    from pyatv.const import PairingRequirement, Protocol

    c = conf.AppleTV(IPv4Address(d["ip"]), d["name"])
    c.add_service(conf.ManualService(d["id"], Protocol.AirPlay, d["port"], {
        "features": d["features"], "flags": d["flags"], "model": d["model"], "deviceid": d["id"], "osvers": d["version"],
    }, credentials=credentials, pairing_requirement=PairingRequirement.Optional))
    return c


async def quiet_storage(c):
    """Einstellungen nur im Speicher. Die Fernbedienungs-Verbindung braucht die Slideshow nicht."""
    from pyatv.settings import MrpTunnel
    from pyatv.storage.memory_storage import MemoryStorage

    s = MemoryStorage()
    x = await s.get_settings(c)
    x.info.name = "Knipsrunde"
    x.protocols.airplay.mrp_tunnel = MrpTunnel.Disable
    return s


async def line():
    return (await asyncio.get_running_loop().run_in_executor(None, sys.stdin.readline)).strip()


async def search(job):
    async def one(x):
        try:
            return await info(x["ip"], x.get("port", 7000))
        except Exception:  # pylint: disable=broad-except
            return None

    say(found=[x for x in await asyncio.gather(*map(one, job["hosts"])) if x])


async def pair(job):
    import pyatv
    from pyatv.const import Protocol

    c = config(await info(job["ip"], job["port"]))
    p = await pyatv.pair(c, Protocol.AirPlay, asyncio.get_running_loop(), storage=await quiet_storage(c))
    try:
        await p.begin()
        say(pin=True)
        pin = await asyncio.wait_for(line(), 180)
        if not pin.isdigit():
            return say(error="abbruch")
        p.pin(pin)
        await p.finish()
        say(credentials=p.service.credentials) if p.has_paired and p.service.credentials else say(error="pin")
    finally:
        await p.close()


def trace():
    """Schreibt mit, was der Fernseher auf jeden Schritt antwortet, ohne Inhalte und Adressen"""
    from pyatv.support import http

    left = [40]

    def note(text):
        if left[0] > 0:
            left[0] -= 1
            say(log=text[:160])

    real = http.HttpConnection.send_and_receive

    async def logged(self, method, uri, *a, **kw):
        name = f"{method} {uri.split('?')[0]}" if uri.startswith("/") else method
        if uri in ("/feedback", "/playback-info"):
            return await real(self, method, uri, *a, **kw)
        try:
            resp = await real(self, method, uri, *a, **kw)
            note(f"{name} {resp.code}")
            return resp
        except Exception as ex:
            note(f"{name} {type(ex).__name__} {ex}")
            raise

    http.HttpConnection.send_and_receive = logged

    class Out(logging.Handler):
        def emit(self, record):
            note(record.getMessage())

    log = logging.getLogger("pyatv.protocols.raop.protocols.airplayv2")
    log.setLevel(logging.INFO)
    log.propagate = False
    log.addHandler(Out())


async def send(job):
    import pyatv

    trace()
    d = await info(job["ip"], job["port"])
    if job.get("ntp"):
        os.environ["AIRPLAY_TIMING"] = "NTP"
    if d["psi"]:
        os.environ["AIRPLAY_PSI"] = d["psi"]
    say(log=f"{d['model']} {d['version']} {d['features']}{' psi' if d['psi'] else ''}")
    c = config(d, job.get("credentials"))
    atv = await pyatv.connect(c, asyncio.get_running_loop(), storage=await quiet_storage(c))
    play = asyncio.ensure_future(atv.stream.play_url(job["url"]))
    end = asyncio.ensure_future(line())
    say(start=True)
    try:
        await asyncio.wait([play, end], return_when=asyncio.FIRST_COMPLETED)
        if play.done():
            play.result()
            say(end=True)
    finally:
        play.cancel()
        await asyncio.gather(play, return_exceptions=True)
        await asyncio.gather(*atv.close(), return_exceptions=True)


async def main():
    job = json.loads(sys.stdin.readline())
    try:
        await {"suche": search, "koppeln": pair, "senden": send}[job["do"]](job)
    except Exception as e:  # pylint: disable=broad-except
        n = type(e).__name__
        say(error="koppeln" if n in ("AuthenticationError", "InvalidCredentialsError", "NoCredentialsError", "PairingError") else "weg" if isinstance(e, (OSError, asyncio.TimeoutError)) or n in ("ConnectionFailedError", "ConnectionLostError") else "abgelehnt" if "status code" in str(e) or n == "HttpError" else "fehler", detail=f"{n}: {e}"[:200])


asyncio.run(main())
sys.stdout.flush()
os._exit(0)  # der wartende Lese-Thread soll das Ende nicht aufhalten

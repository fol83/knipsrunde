#!/bin/sh
# Startet das Image und schaltet den Zugang von außen ein. Erwartet wird der Anmelde-Link von Tailscale.
set -eu
C=$(docker run -d -p 127.0.0.1:8431:8080 "$1")
J=$(mktemp); U=http://127.0.0.1:8431
trap 'docker logs "$C" 2>&1 | tail -20; docker rm -f "$C" probe-https >/dev/null 2>&1; docker network rm probe >/dev/null 2>&1; rm -f "$J"' EXIT
i=0; until curl -fsS "$U/api/health" >/dev/null 2>&1; do i=$((i+1)); [ $i -lt 60 ] || exit 1; sleep 1; done
post() { curl -fsS -b "$J" -c "$J" -H 'content-type: application/json' -H "origin: $U" -d "$2" "$U$1"; }
post /api/admin/setup '{"password":"nur-fuer-den-test"}' >/dev/null
post /api/admin/konto/aussen '{"on":true}' >/dev/null
i=0; until curl -fsS -b "$J" "$U/api/admin/konto/aussen" | grep -q '"step":"anmelden".*login.tailscale.com'; do
  i=$((i+1)); [ $i -lt 60 ] || { curl -sS -b "$J" "$U/api/admin/konto/aussen"; exit 1; }; sleep 1
done
echo "Anmelde-Link von Tailscale ist da."
test "$(docker exec "$C" sh -c 'for p in /proc/[0-9]*; do grep -q tailscaled $p/comm 2>/dev/null && grep ^Uid $p/status; done' | cut -f2)" = 1000
echo "Tailscale läuft ohne Root-Rechte."
docker exec -u 1000 "$C" env PYTHONPATH=/opt/airplay python3 -c "import pyatv.protocols.raop.protocols.airplayv2 as a; a.RCS_CLIENT_TYPE_UUID"
echo '{"do":"suche","hosts":[{"ip":"127.0.0.1","port":9}]}' | docker exec -i -u 1000 "$C" env PYTHONPATH=/opt/airplay python3 /app/server/airplay/airplay.py | grep -q '"found": \[\]'
echo "AirPlay ist einsatzbereit."
# Ohne Liste der Zertifikatsstellen bekäme Tailscale nie ein Zertifikat von Let's Encrypt
docker exec "$C" sh -c 'f=${SSL_CERT_FILE:-$(ls /tmp/kr-*/ca.pem)}; cat "$f"' | grep -c "BEGIN CERTIFICATE" | grep -qE "^[0-9]{2,}$"
echo "Tailscale kennt die Zertifikatsstellen."
post /api/admin/konto/aussen '{"on":false,"forget":true}' >/dev/null
docker exec "$C" sh -c '! test -e /data/tailscale'
echo "Ausgeschaltet und vergessen."

# Vorlage docker-compose.https.yml: Caddy davor, hier mit eigenem Testzertifikat
docker network create probe >/dev/null; docker network connect --alias knipsrunde probe "$C"
docker run -d --name probe-https --network probe -p 127.0.0.1:8443:443 caddy:2 caddy reverse-proxy --from knipsrunde.test --to knipsrunde:8080 --internal-certs >/dev/null
tls() { curl -kfsS --resolve knipsrunde.test:8443:127.0.0.1 "$@"; }
i=0; until tls https://knipsrunde.test:8443/api/health >/dev/null 2>&1; do i=$((i+1)); [ $i -lt 40 ] || { docker logs probe-https; exit 1; }; sleep 1; done
tls -D - -o /dev/null -H 'content-type: application/json' -d '{"password":"nur-fuer-den-test"}' https://knipsrunde.test:8443/api/admin/login | grep -i 'set-cookie: kr_admin.*Secure'
echo "Https über Caddy läuft."

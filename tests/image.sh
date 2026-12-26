#!/bin/sh
# Startet das Image und schaltet den Zugang von außen ein. Erwartet wird der Anmelde-Link von Tailscale.
set -eu
C=$(docker run -d -p 127.0.0.1:8431:8080 "$1")
J=$(mktemp); U=http://127.0.0.1:8431
trap 'docker logs "$C" 2>&1 | tail -20; docker rm -f "$C" >/dev/null; rm -f "$J"' EXIT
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
post /api/admin/konto/aussen '{"on":false,"forget":true}' >/dev/null
docker exec "$C" sh -c '! test -e /data/tailscale'
echo "Ausgeschaltet und vergessen."

// Dateien für die Speicherkarte eines Raspberry Pi 5: cloud-init richtet ihn beim ersten Start fertig ein.
// Läuft im Browser (Verwaltung) und in Node (werkzeug/raspi.mjs erzeugt die Muster im Ordner raspi/).
const q = (s) => JSON.stringify(String(s)), block = (t, n) => t.replace(/\n+$/, '').split('\n').map((l) => (l ? ' '.repeat(n) + l : '')).join('\n');
const clean = (s, d) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || d;
/** Nur Adressen ohne Zeichen, die eine Shell verstehen könnte */
export const safeUrl = (u) => { try { const x = new URL(/^https?:\/\//i.test(u) ? u : `http://${u}`); return /^[\w.:[\]-]+$/.test(x.host) ? x.origin : ''; } catch { return ''; } };

const SERVER = (o) => `#!/bin/bash
# Knipsrunde als Server: holt Docker und startet die App. Kann beliebig oft laufen.
set -u
ORT=/opt/knipsrunde PAKET=/boot/firmware/knipsrunde.tar.gz
sagen() { echo "[Knipsrunde] $*"; echo "$*" > /run/knipsrunde-stand; }
mkdir -p "$ORT/data"
if [ -f "$PAKET" ]; then
  sagen "App-Paket wird ausgepackt"
  rm -rf "$ORT/bau"; mkdir -p "$ORT/bau" && tar xzf "$PAKET" -C "$ORT/bau" || { sagen "Das App-Paket auf der Karte ist beschädigt"; exit 1; }
  sagen "App wird gebaut, das dauert etwa zehn Minuten"
  until docker build -t knipsrunde:lokal "$ORT/bau"; do sagen "Bauen klappt noch nicht, neuer Versuch in einer Minute. Hat der Raspberry Pi Internet?"; sleep 60; done
  BILD=knipsrunde:lokal
else
  BILD=${o.image}
  until docker pull "$BILD"; do sagen "$BILD lässt sich nicht laden, neuer Versuch in fünf Minuten"; sleep 300; done
fi
cat > "$ORT/docker-compose.yml" <<ENDE
services:
  knipsrunde:
    image: $BILD
    container_name: knipsrunde
    restart: unless-stopped
    init: true
    ports:
      - "8430:8080"
    environment:
      TZ: ${o.zone}
      PUID: 1000
      PGID: 1000
      HEIM_ADRESSE: "http://${o.name}.local:8430"
      MIN_FREE_GB: 3
    volumes:
      - $ORT/data:/data
    security_opt:
      - no-new-privileges:true
ENDE
sagen "App wird gestartet"
cd "$ORT" && docker compose up -d && sagen "Fertig: http://${o.name}.local:8430"
[ -f "$PAKET" ] && mv "$PAKET" "$PAKET.eingerichtet"
exit 0
`;
const SCREEN = (o) => `#!/bin/bash
# Slideshow bildschirmfüllend über HDMI, ohne Desktop. Startet nach jedem Absturz und Stromausfall von selbst neu.
SEITE=${o.url}/tv
until curl -fs -o /dev/null --max-time 5 ${o.url}/api/health; do
  clear; echo; echo "   Knipsrunde: warte auf ${o.url}"; echo "   $(cat /run/knipsrunde-stand 2>/dev/null)"; sleep 5
done
clear
exec cage -d -- chromium "$SEITE" --kiosk --ozone-platform=wayland --user-data-dir="$HOME/.knipsrunde" --noerrdialogs --no-first-run --disable-infobars \\
  --disable-session-crashed-bubble --disable-features=Translate --password-store=basic --autoplay-policy=no-user-gesture-required --check-for-update-interval=31536000
`;
/** Einzeln installieren: Fehlt ein Paket oder klemmt kurz das Netz, scheitert nicht gleich alles */
const PACKS = (l) => `#!/bin/bash
export DEBIAN_FRONTEND=noninteractive
for i in $(seq 1 60); do curl -fs -o /dev/null --max-time 5 http://deb.debian.org/ && break; echo "Knipsrunde: warte auf Internet" > /dev/tty1; sleep 5; done
apt-get update
for p in ${l.join(' ')}; do
  echo "Knipsrunde: installiere $p" > /dev/tty1
  apt-get install -y "$p" || { sleep 10; apt-get install -y "$p"; } || echo "Paket $p fehlt" >> /var/log/knipsrunde.log
done
${l.includes('docker.io') ? 'docker compose version >/dev/null 2>&1 || curl -fsSL https://get.docker.com | sh' : 'true'}
`;
const UNIT = `[Unit]
Description=Knipsrunde auf dem Bildschirm
After=systemd-user-sessions.service network-online.target sound.target
Wants=network-online.target
Conflicts=getty@tty1.service

[Service]
User=runde
PAMName=login
TTYPath=/dev/tty1
TTYReset=yes
TTYVHangup=yes
StandardInput=tty
StandardOutput=tty
StandardError=journal
UtmpIdentifier=tty1
UtmpMode=user
ExecStartPre=+/usr/bin/chvt 1
ExecStart=/usr/local/bin/knipsrunde-bildschirm
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
`;
const SERVERUNIT = `[Unit]
Description=Knipsrunde einrichten und starten
After=network-online.target docker.service
Wants=network-online.target
Requires=docker.service
ConditionPathExists=!/opt/knipsrunde/.fertig

[Service]
Type=oneshot
ExecStart=/usr/local/bin/knipsrunde-server
ExecStartPost=/usr/bin/touch /opt/knipsrunde/.fertig
TimeoutStartSec=infinity

[Install]
WantedBy=multi-user.target
`;
/**
 * o: { role: 'anzeige' | 'server' | 'beides', url (nur Anzeige), name, wifi, wifiPw, country, hd, password, image }
 * Liefert die Inhalte von user-data und network-config.
 */
export function piFiles(input) {
  const o = { image: 'ghcr.io/fol83/knipsrunde:latest', zone: 'Europe/Berlin', country: 'DE', hd: true, ...input }; o.name = clean(o.name, o.role === 'anzeige' ? 'knipsrunde-bild' : 'knipsrunde'); o.country = /^[A-Z]{2}$/.test(o.country) ? o.country : 'DE';
  const screen = o.role !== 'server', server = o.role !== 'anzeige'; o.url = server ? 'http://localhost:8430' : safeUrl(o.url); if (screen && !o.url) throw new Error('Adresse fehlt');
  const packs = ['curl', 'ca-certificates', 'unattended-upgrades', ...(screen ? ['cage', 'chromium', 'fonts-inter', 'pipewire', 'pipewire-alsa', 'pipewire-pulse', 'wireplumber'] : []), ...(server ? ['docker.io', 'docker-cli', 'docker-compose', 'docker-buildx'] : [])];
  const file = (path, text, mode = '0755') => `  - path: ${path}\n    permissions: '${mode}'\n    content: |\n${block(text, 6)}\n`;
  const user = `#cloud-config
# Knipsrunde auf dem Raspberry Pi 5, Rolle: ${o.role}
# Diese Datei ersetzt „user-data“ auf dem Laufwerk „bootfs“ einer frischen Karte mit Raspberry Pi OS Lite (64-bit).
hostname: ${o.name}
manage_etc_hosts: true
timezone: ${o.zone}
locale: de_DE.UTF-8
keyboard:
  layout: de
users:
  - name: runde
    gecos: Knipsrunde
    shell: /bin/bash
    groups: [video, audio, render, input, tty${o.password ? ', sudo' : ''}]
    lock_passwd: ${o.password ? 'false' : 'true'}
${o.password ? `    plain_text_passwd: ${q(o.password)}\nssh_pwauth: true\n` : 'ssh_pwauth: false\n'}package_update: true
package_upgrade: true
write_files:
${file('/usr/local/bin/knipsrunde-pakete', PACKS(packs))}${screen ? file('/usr/local/bin/knipsrunde-bildschirm', SCREEN(o)) + file('/etc/systemd/system/knipsrunde-bildschirm.service', UNIT, '0644') : ''}${server ? file('/usr/local/bin/knipsrunde-server', SERVER(o)) + file('/etc/systemd/system/knipsrunde-server.service', SERVERUNIT, '0644') : ''}runcmd:
${['/usr/local/bin/knipsrunde-pakete', screen && o.hd ? "sed -i '1 s/$/ video=HDMI-A-1:1920x1080@60D/' /boot/firmware/cmdline.txt" : '', screen ? 'systemctl disable getty@tty1.service' : '', screen ? 'systemctl enable knipsrunde-bildschirm.service' : '', server ? 'systemctl enable docker.service knipsrunde-server.service' : '', o.password ? 'systemctl enable --now ssh.service' : '',
    // Das Passwort nicht im Klartext auf der Karte liegen lassen
    o.password ? "sed -i '/plain_text_passwd/d' /boot/firmware/user-data" : ''].filter(Boolean).map((c) => `  - ${q(c)}`).join('\n')}
power_state:
  mode: reboot
  message: Knipsrunde ist eingerichtet
  timeout: 30
`;
  const net = `# Knipsrunde: Netz des Raspberry Pi. Mit Netzwerkkabel geht es ohne Angaben, das ist auch der stabilste Weg.
network:
  version: 2
  renderer: NetworkManager
  ethernets:
    eth0:
      dhcp4: true
      optional: true
${o.wifi ? `  wifis:
    wlan0:
      dhcp4: true
      optional: true
      regulatory-domain: ${o.country}
      access-points:
        ${q(o.wifi)}:
          ${o.wifiPw ? `password: ${q(o.wifiPw)}` : 'hidden: false'}
` : ''}`;
  return { 'user-data': user, 'network-config': net };
}

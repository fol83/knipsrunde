#!/bin/sh
# Trägt deinen GitHub-Namen überall ein: sh werkzeug/einrichten.sh mein-name [https://ko-fi.com/mein-name]
set -eu
[ $# -ge 1 ] || { echo "Aufruf: sh werkzeug/einrichten.sh GITHUB-NAME [ADRESSE-ZUM-UNTERSTÜTZEN]"; exit 1; }
cd "$(dirname "$0")/.."
N="$1" S="${2:-}" node - <<'JS'
const fs = require('fs'), n = process.env.N, s = process.env.S;
if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(n)) { console.error('Das ist kein gültiger GitHub-Name.'); process.exit(1); }
if (s && !s.startsWith('https://')) { console.error('Die Adresse zum Unterstützen muss mit https:// beginnen.'); process.exit(1); }
for (const f of ['README.md', 'SECURITY.md', 'repository.yaml', 'knipsrunde/config.yaml', 'Dockerfile', 'docker-compose.yml']) {
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('ghcr.io/GITHUB-NAME', `ghcr.io/${n.toLowerCase()}`).replaceAll('GITHUB-NAME', n));
}
const v = JSON.parse(fs.readFileSync('server/version.json', 'utf8'));
v.source = `https://github.com/${n}/knipsrunde`; if (s) v.support = s;
fs.writeFileSync('server/version.json', `${JSON.stringify(v, null, 2)}\n`);
console.log('Fertig. Bitte die Änderungen ansehen und übernehmen.');
JS

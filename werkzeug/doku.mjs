// Erzeugt docs/ aus public/hilfe/ und den Touren und ergänzt die Paketliste in DRITTE.txt: npm run doku
import fs from 'node:fs';
import { piFiles } from '../public/raspi-dateien.js';
import { tours } from '../public/touren-texte.js';
const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), write = (f, s) => fs.writeFileSync(new URL(`../${f}`, import.meta.url), s);
const FILES = { de: ['handbuch.md', 'Handbuch der Knipsrunde', 'Dieses Handbuch steht auch in der App unter „Hilfe“, dort mit Suche, geführten Touren und zum Drucken.'], en: ['manual.md', 'Knipsrunde manual', 'This manual is also in the app under “Help”, with search, guided tours and printing.'],
  fr: ['guide.fr.md', 'Knipsrunde en français', 'Le manuel complet existe en [allemand](handbuch.md) et en [anglais](manual.md).'], es: ['guide.es.md', 'Knipsrunde en español', 'El manual completo está en [alemán](handbuch.md) e [inglés](manual.md).'], it: ['guide.it.md', 'Knipsrunde in italiano', 'Il manuale completo è in [tedesco](handbuch.md) e in [inglese](manual.md).'],
  nl: ['guide.nl.md', 'Knipsrunde in het Nederlands', 'De volledige handleiding is er in het [Duits](handbuch.md) en [Engels](manual.md).'], pl: ['guide.pl.md', 'Knipsrunde po polsku', 'Pełny podręcznik jest po [niemiecku](handbuch.md) i [angielsku](manual.md).'], tr: ['guide.tr.md', 'Türkçe Knipsrunde', 'Kılavuzun tamamı [Almanca](handbuch.md) ve [İngilizce](manual.md) olarak var.'] };
// Bildschirmfotos stehen auf GitHub nebeneinander, Handys schmaler
const shots = (t) => t.replace(/(?:^!\[[^\n]*\n?)+/gm, (b) => `<p>\n${[...b.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)].map(([, a, f]) => `<a href="../public/hilfe/${f}"><img src="../public/hilfe/${f}" alt="${a}" title="${a}" width="${/\/g-/.test(f) ? 230 : 400}"></a>`).join('\n')}\n</p>\n`);
for (const [lang, [file, title, intro]] of Object.entries(FILES)) {
  const dict = lang === 'de' ? {} : JSON.parse(read(`server/sprachen/${lang}.json`)), T = (s) => dict[s[0]] ?? s[0];
  const groups = read(`public/hilfe/${lang}.md`).split(/^# /m).slice(1).map((g) => { const [head, ...rest] = g.split(/^## /m); return [head.trim(), rest.map((t) => { const [first, ...l] = t.split('\n'), m = first.match(/^\[([\w-]+)\] (.*)$/); return [m[1], m[2], shots(l.join('\n').trim())]; })]; });
  groups.splice(1, 0, [T`Schritt für Schritt erklärt`, Object.entries(tours(T)).map(([k, t]) => [`tour-${k}`, t.name, t.steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n')])]);
  write(`docs/${file}`, `# ${title}\n\n${intro}\n\n${groups.map(([g, l]) => [`- **${g}**`, ...l.map(([id, n]) => `  - [${n}](#${id})`)].join('\n')).join('\n')}\n\n${groups.map(([g, l]) => `## ${g}\n\n${l.map(([id, n, x]) => `<a name="${id}"></a>\n### ${n}\n${x}`).join('\n\n')}`).join('\n\n')}\n`);
}
// Fremde Betriebssysteme zählen nicht: Das Image läuft unter Linux auf amd64 und arm64
const other = /darwin|win32|s390x|ppc64|riscv64|freebsd|webcontainers|linux(musl)?-arm($|\/)|linux(musl)?-ia32/, packs = Object.entries(JSON.parse(read('package-lock.json')).packages).filter(([p, v]) => p && !v.dev && !other.test(p)).map(([p, v]) => `- ${p.split('node_modules/').pop()} ${v.version}: ${v.license}`);
const list = [...new Set(packs)].sort(), t = read('DRITTE.txt').replace(/(NODE-PAKETE[^\n]*\n)(?:- [^\n]*\n)+/, (_, h) => `${h}${list.join('\n')}\n`);
write('DRITTE.txt', t); write('public/lizenz/DRITTE.txt', t); console.log(`${Object.keys(FILES).length} Dokumente, ${list.length} Pakete`);

// Muster für die Speicherkarte eines Raspberry Pi 5
for (const role of ['anzeige', 'server', 'beides']) for (const [n, t] of Object.entries(piFiles({ role, url: 'http://knipsrunde.local:8430', wifi: 'DEIN-WLAN', wifiPw: 'DEIN-WLAN-PASSWORT' }))) { fs.mkdirSync(new URL(`../raspi/${role}`, import.meta.url), { recursive: true }); write(`raspi/${role}/${n}`, t); }

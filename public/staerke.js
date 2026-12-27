// Schätzt, wie schwer ein Passwort zu erraten ist. Rechnet im Browser und auf dem Server gleich, verschickt nichts.
// Gesucht wird die billigste Erklärung: häufiges Wort, Name, Reihe, Wiederholung, Datum, gewöhnliches Wort oder Zufall.
const COMMON = new Set(`passwort password passwd kennwort geheim secret admin administrator verwaltung root user test tester login hallo hello welcome willkommen master boss chef schatz liebe love ichliebedich iloveyou baby engel angel prinzessin princess
sonnenschein sunshine sonne sommer winter herbst summer spring dragon drache monkey affe tiger loewe pferd hund katze maus hase shadow schatten killer superman batman pokemon starwars computer internet server handy telefon samsung apple google iphone android windows microsoft
fussball football soccer baseball hockey bayern dortmund schalke werder hamburg berlin muenchen koeln bremen deutschland germany schalke04 ficken arschloch scheisse fuck sex porno geil freiheit frieden familie family mama papa mutter vater oma opa bruder schwester baerchen
party feier hochzeit geburtstag weihnachten silvester urlaub ferien foto fotos kamera knipsrunde slideshow garten haus auto motorrad mercedes porsche audi volkswagen trustno letmein access freedom whatever nothing matrix ninja mustang jordan ranger hunter buster cookie pepper ginger
qwertz qwerty asdf yxcv qwer abc januar februar maerz april mai juni juli august september oktober november dezember montag dienstag mittwoch donnerstag freitag samstag sonntag blau rot gruen gelb schwarz weiss blue black
alexander andrea andreas anna anne anja antje barbara ben benjamin bernd birgit brigitte charlie christian christina claudia daniel daniela david dennis dieter elias emma erik eva fabian felix finn florian frank franz gabi hannah hannes hans heike heinz helmut ina jan jana jens jessica jonas johanna julia juergen kai karin karl katharina katrin kevin klaus kristina lars laura lea lena leon leonie lisa luca lukas manfred manuela marco maria marie mario markus martin martina matthias max maximilian melanie mia michael michelle mike moritz nadine nicole nina noah olaf oliver olli patrick paul paula peter petra philipp ralf robert sabine sandra sarah sascha sebastian silke simon simone sophie stefan stefanie steffen susanne sven tanja thomas thorsten tim tobias tom ulrich ursula ute uwe vanessa werner wolfgang yvonne`.split(/\s+/));
const ROWS = ['1234567890', 'abcdefghijklmnopqrstuvwxyz', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnm', 'qwertyuiop', 'zxcvbnm', '1qay2wsx3edc', '1q2w3e4r5t6z', '1q2w3e4r5t6y'].flatMap((r) => [r, [...r].reverse().join('')]);
// Häufige Buchstabenpaare in Deutsch und Englisch: Daran erkennt man ein Wort im Unterschied zu gewürfelten Buchstaben
const PAIRS = new Set('en er ch de ei ie te in ge un nd ic es be he st ne an re se di au sc le da ns is el it si ss ht us ur rd li al ma ra me hr ti ig ve wi so we ha th to on ou ea at or ar ed ng ro la lo il ll no nn mm tt ff pf fe fa fl bl br gr kl kr tr dr pr sp ka ko ke ki ku ta tu sa su mi mo mu na ni nu ba bu bo bi pa pe po pi ri ru lu ga go gl gu hi ho hu ja ju zu ze za zi ck lt nt rt ft kt rn rm rk rg rb rs ls lz tz ab ac ad af ag am as ak ap ec ed eg em et eb ef ek ep eu id il im io ir iv ob oc od of og ok ol om op os ot ow ub ue uc ud uf ug uh ul um up ut ah eh oh ih oe ae ay ey wa wo wu va vo by ld mp mb nk hn hl hm fu fo fr do du ös ün ür äu üc öf äc ön är'.split(' '));
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const plain = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const LETTERS = /^\p{L}+$/u, YEAR = /^(19|20)\d\d$/, DATE = /^([0-3]?\d)[.\-/ ]?([01]?\d)[.\-/ ]?((19|20)?\d\d)$/;
const single = (c) => (/\d/.test(c) ? 3.3 : /[a-zäöüß]/.test(c) ? 4.7 : /[ \-_.,]/.test(c) ? 2 : /\p{Lu}/u.test(c) ? 5.2 : 5.5);

/** Kosten eines Stücks in Bit und der Grund dafür, oder null */
function piece(s, own) {
  const low = s.toLowerCase(), p = plain(s), caps = /\p{Lu}/u.test(s) ? 1 : 0, n = s.length;
  if (own.has(p)) return [3 + caps, 'eigen'];
  if (COMMON.has(p)) return [8 + caps, 'wort'];
  if (/[^\p{L}]/u.test(s) && /\p{L}/u.test(s)) { const l = plain(low.replace(/[013457@$!]/g, (c) => LEET[c])); if (own.has(l)) return [5 + caps, 'eigen']; if (COMMON.has(l)) return [10 + caps, 'wort']; }
  if (n >= 3 && ROWS.some((r) => r.includes(low))) return [5 + caps, 'reihe'];
  if (YEAR.test(s)) return [7, 'datum'];
  if (n >= 6 && DATE.test(s)) return [14, 'datum'];
  if (n >= 3 && LETTERS.test(s)) {
    let hits = 0; for (let i = 1; i < n; i++) if (PAIRS.has(low.slice(i - 1, i + 1))) hits++;
    const mixed = [...s.slice(1)].filter((c) => /\p{Lu}/u.test(c)).length;
    if (hits / (n - 1) >= 0.65) return [5 + 1.5 * n + caps + Math.min(mixed, n - 1 - mixed) * 2, ''];
  }
  return null;
}
function cost(s, own, memo) {
  if (memo.has(s)) return memo.get(s);
  const n = s.length, best = [[0, null, 0]];
  for (let end = 1; end <= n; end++) {
    best[end] = [best[end - 1][0] + single(s[end - 1]), '', end - 1];
    const take = (from, bits, why) => { if (best[from][0] + bits < best[end][0]) best[end] = [best[from][0] + bits, why, from]; };
    for (let from = Math.max(0, end - 24); from <= end - 2; from++) { const t = piece(s.slice(from, end), own); if (t) take(from, ...t); }
    for (let len = 1; len <= Math.min(12, end >> 1); len++) { // Wiederholung wie „aaaa“ oder „testtest“
      const unit = s.slice(end - len, end); let k = 1; while (end - (k + 1) * len >= 0 && s.slice(end - (k + 1) * len, end - k * len) === unit) k++;
      if (k >= (len === 1 ? 3 : 2)) take(end - k * len, cost(unit, own, memo).bits + 1 + Math.log2(k), 'reihe');
    }
  }
  const why = new Set(); for (let i = n; i > 0; i = best[i][2]) if (best[i][1]) why.add(best[i][1]);
  const r = { bits: best[n][0], why }; memo.set(s, r); return r;
}
/** Stufe 0 sehr schwach, 1 schwach, 2 gut, 3 sehr stark. own: Benutzername, Name und Ähnliches */
export function strength(pw, own = []) {
  const words = new Set(own.flatMap((w) => [plain(String(w || '')), ...plain(String(w || '')).split(/[^\p{L}\d]+/u)]).filter((w) => w.length >= 3));
  const s = String(pw || ''), r = cost(s.slice(0, 64), words, new Map()), bits = r.bits + Math.max(0, s.length - 64);
  return { bits: Math.round(bits), level: s.length < 8 || bits < 28 ? 0 : bits < 40 ? 1 : bits < 55 ? 2 : 3, why: ['eigen', 'reihe', 'wort', 'datum'].find((w) => r.why.has(w)) || '' };
}

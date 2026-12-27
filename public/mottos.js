// Welche Karten und Texte zu welchem Anlass passen
import { T } from './i18n.js';
const has = (list) => { const s = new Set(list.split(' ')); return (k) => s.has(k); };
/** Motive, die eine ganze Szene bis zum Rand zeigen */
export const WIDE = 'berge camping rundreise klassenfahrt strand strandurlaub strassenfest staedte nachbarn ostern ski kreuzfahrt urlaub oktoberfest festival party retro silvester winter zuckerfest halloween geburtstag firma eigen verein'.split(' ');
const LAYOUT = [
  ['konfetti', has('geburtstag runder kinder babyparty pinkelparty abschluss karneval einschulung jubilaeum jugendweihe firma eigen party')],
  ['kranz', has('hochzeit verlobung hochzeitstag petersilie silber gold taufe kommunion konfirmation ostern mai polterabend ernte wein')],
  ['festlich', has('hochzeit verlobung hochzeitstag petersilie silber gold taufe kommunion konfirmation jugendweihe runder ruhestand jubilaeum')],
  ['lichter', has('sommer grillen nachbarn strassenfest einzug familie wein mai polterabend hochzeit richtfest strand runder zuckerfest')],
  ['wimpel', has('strassenfest nachbarn feuerwehr schuetzen verein sport kirmes kinder richtfest einzug sommer familie ostern mai babyparty')],
  ['neon', has('party retro festival jga runder karneval halloween abschluss spiele')],
  ['tafel', has('einschulung grillen wein abschluss ernte oktoberfest abschied einzug spiele ruhestand halloween')],
  ['weihnacht', has('winter')], ['feuerwerk', has('silvester')], ['schnee', has('winter')], ['postkarte', has('abschied ruhestand strand')],
  ['rauten', has('oktoberfest schuetzen kirmes feuerwehr verein')],
  ['plakat', has('firma jubilaeum sport verein festival feuerwehr kirmes geburtstag gold silber party')],
  ['sofortbild', has('familie jga')], ['film', has('spiele retro abschied festival')], ['ticket', has('kirmes festival sport firma spiele')],
];
/** Karten für Urlaub und Ferien */
export const TRAVEL = ['motiv', 'postkarte', 'bordkarte', 'reiseroute', 'koffer', 'sofortbild', 'vollbild', 'film'];
export const FITS = (k) => LAYOUT.filter(([, f]) => f(k)).map(([n]) => n);

const WORDS = [
  [has('geburtstag runder jubilaeum ruhestand'), [T`Ich möchte mit euch feiern! Bringt gute Laune mit und haltet den Tag in Bildern fest.`, T`Kuchen, Musik und ihr. Mehr brauche ich nicht. Außer vielleicht ein paar schöne Fotos.`]],
  [has('kinder einschulung babyparty pinkelparty ostern'), [T`Es wird bunt! Kommt vorbei und knipst mit, damit wir uns später an alles erinnern.`, T`Spiele, Kuchen und viel Quatsch. Eure Fotos landen in unserem gemeinsamen Album.`]],
  [has('hochzeit verlobung hochzeitstag petersilie silber gold polterabend jga'), [T`Wir feiern die Liebe und möchten euch dabeihaben. Zeigt uns den Tag durch eure Augen.`, T`Ihr seht, was wir an diesem Tag verpassen. Haltet es für uns fest!`]],
  [has('taufe kommunion konfirmation jugendweihe zuckerfest familie'), [T`Wir freuen uns auf einen besonderen Tag mit euch. Teilt eure schönsten Augenblicke im gemeinsamen Album.`, T`Schön, dass ihr diesen Tag mit uns begeht. Jedes Bild von euch wird eine Erinnerung.`]],
  [has('strassenfest nachbarn einzug richtfest sommer grillen strand wein ernte mai'), [T`Bringt Hunger, Durst und gute Laune mit. Den Rest haben wir. Eure Fotos kommen ins gemeinsame Album.`, T`Die Tür steht offen, der Grill ist an. Kommt vorbei und knipst mit!`]],
  [has('feuerwehr schuetzen verein sport kirmes oktoberfest firma'), [T`Alle sind willkommen! Knipst mit und seht eure Bilder live auf der Leinwand.`, T`Ein Tag, viele Blickwinkel: Schickt uns eure besten Bilder vom Fest.`]],
  [has('party retro festival halloween karneval spiele abschluss abschied'), [T`Musik an, Handy raus: Alle Bilder des Abends landen in einem Album.`, T`Was heute passiert, bleibt im Album. Scannen, knipsen, feiern!`]],
  [has('silvester'), [T`Auf ein gutes neues Jahr! Stoßt mit uns an und haltet die Nacht in Bildern fest.`, T`Zehn, neun, acht … Seid dabei, wenn das neue Jahr beginnt, und knipst mit!`]],
  [has('winter'), [T`Warme Getränke, kalte Nasen, schöne Bilder. Kommt vorbei und knipst mit!`, T`Zeit für Lichterglanz und gute Gesellschaft. Haltet den Abend mit uns fest.`]],
  [has('urlaub strandurlaub berge ski camping rundreise staedte kreuzfahrt ferien klassenfahrt'), [T`Unser Reisetagebuch: Jeder fügt Tag für Tag Bilder und Notizen hinzu.`, T`Koffer packen, einsteigen, mitknipsen. Am Ende wird ein Reisebuch daraus.`]],
];
export const TEXTS = (k) => { const l = WORDS.filter(([f]) => f(k)).flatMap(([, t]) => t); return l.length ? l : [T`Alle knipsen, alle sehen es. Wir freuen uns auf euch und eure Bilder!`, ...WORDS[0][1]]; };

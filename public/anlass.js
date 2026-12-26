// Alle Anlässe für die Verwaltung: Name, vorgeschlagene Farbe, passende Aufgabenvorlage und Wörter, an denen Suche und Name sie erkennen.
import { T } from './i18n.js';
const o = (name, color, tasks, words = '') => ({ name, color, tasks, words: words.split(',').filter(Boolean) });
// Urlaube und Ferien laufen über einen Zeitraum, mit Tagebuch, Landkarte und Reisebuch
const trip = (name, color, words) => ({ ...o(name, color, 'Reise', words), trip: true });
export const OCCASIONS = {
  geburtstag: o(T`Geburtstag`, 'koralle', 'Geburtstag', 'geburtstag,birthday,bday,wiegenfest'),
  runder: o(T`Runder Geburtstag`, 'gelb', 'Geburtstag', 'runder geburtstag,volljaehrig,schnapszahl'),
  kinder: o(T`Kindergeburtstag`, 'himmel', 'Kindergeburtstag', 'kindergeburtstag,kinderfest,kinderparty,kita,kindergarten,sommerfest kita'),
  babyparty: o(T`Babyparty`, 'flieder', 'Baby und Taufe', 'babyparty,baby shower,babyshower,gender reveal,schwanger'),
  pinkelparty: o(T`Pinkelparty`, 'rose', 'Baby und Taufe', 'pinkelparty,babypinkeln,puellerparty,pullerparty,pullern,kindspinkeln,geburt,baby da'),
  taufe: o(T`Taufe`, 'himmel', 'Baby und Taufe', 'taufe,taufen,namensfest,willkommensfest'),
  kommunion: o(T`Kommunion`, 'rose', 'Familienfest', 'kommunion,erstkommunion'),
  konfirmation: o(T`Konfirmation und Firmung`, 'minze', 'Familienfest', 'konfirmation,firmung,bar mizwa,bat mizwa'),
  jugendweihe: o(T`Jugendweihe`, 'koralle', 'Familienfest', 'jugendweihe,jugendfeier'),
  einschulung: o(T`Einschulung`, 'flieder', 'Kindergeburtstag', 'einschulung,schulanfang,erster schultag,zuckertuete,schultuete'),
  abschluss: o(T`Abschluss und Abi`, 'koralle', 'Party', 'abschluss,abi,abitur,abiball,bachelor,master,examen,studium,pruefung,fuehrerschein,meisterfeier,gesellenbrief,promotion,doktor'),
  familie: o(T`Familienfest`, 'flieder', 'Familienfest', 'familienfest,familientreffen,familie,muttertag,vatertag,cousin,verwandt,namenstag'),
  einzug: o(T`Einzug und Einweihung`, 'minze', 'Party', 'einzug,einweihung,hausparty,neue wohnung,neues haus,housewarming,umzug'),
  richtfest: o(T`Richtfest`, 'himmel', 'Nachbarschaft und Straßenfest', 'richtfest,rohbau,grundstein,spatenstich'),
  ruhestand: o(T`Ruhestand`, 'koralle', 'Firmenfeier', 'ruhestand,rente,pension,verrentung'),
  abschied: o(T`Abschied`, 'himmel', 'Party', 'abschied,verabschiedung,ausstand,farewell,auswandern'),
  verlobung: o(T`Verlobung`, 'rose', 'Hochzeit', 'verlobung,antrag'),
  jga: o(T`Junggesellenabschied`, 'rose', 'Junggesellenabschied', 'junggesell,jga,bachelorette,henparty'),
  polterabend: o(T`Polterabend`, 'koralle', 'Hochzeit', 'polterabend,poltern'),
  hochzeit: o(T`Hochzeit`, 'flieder', 'Hochzeit', 'hochzeit,trauung,standesamt,heirat,wedding'),
  hochzeitstag: o(T`Hochzeitstag`, 'gelb', 'Hochzeitstag', 'hochzeitstag,hochzeitsjubilaeum,papierhochzeit,baumwollhochzeit,lederhochzeit,holzhochzeit,hoelzerne hochzeit,blumenhochzeit,rosenhochzeit,kristallhochzeit,porzellanhochzeit,perlenhochzeit,leinwandhochzeit,rubinhochzeit,diamanthochzeit,diamantene hochzeit,eiserne hochzeit,gnadenhochzeit,kronjuwelenhochzeit,zinnhochzeit,blechhochzeit,kupferhochzeit'),
  petersilie: o(T`Petersilienhochzeit`, 'gelb', 'Hochzeitstag', 'petersilie,zwoelfeinhalb,nickelhochzeit'),
  silber: o(T`Silberhochzeit`, 'himmel', 'Hochzeitstag', 'silberhochzeit,silberne hochzeit'),
  gold: o(T`Goldene Hochzeit`, 'gelb', 'Hochzeitstag', 'goldhochzeit,goldene hochzeit'),
  strassenfest: o(T`Straßenfest`, 'minze', 'Nachbarschaft und Straßenfest', 'strassenfest,strassenfete,stadtfest,viertelfest,kiezfest,flohmarkt'),
  nachbarn: o(T`Nachbarschaftsfest`, 'himmel', 'Nachbarschaft und Straßenfest', 'nachbar,siedlungsfest,hoffest,gartenverein'),
  feuerwehr: o(T`Feuerwehrfest`, 'gelb', 'Vereinsfest', 'feuerwehr,florian,thw,loeschzug,blaulicht'),
  schuetzen: o(T`Schützenfest`, 'minze', 'Vereinsfest', 'schuetzen,koenigsschiessen,vogelschiessen'),
  verein: o(T`Vereinsfest`, 'rose', 'Vereinsfest', 'verein,vereinsfest,siegerehrung,club,chor,musikverein'),
  sport: o(T`Sportfest und Turnier`, 'minze', 'Vereinsfest', 'sport,turnier,fussball,handball,aufstieg,meisterschaft,public viewing,lauf,marathon,em finale,wm finale'),
  kirmes: o(T`Kirmes und Dorffest`, 'flieder', 'Nachbarschaft und Straßenfest', 'kirmes,dorffest,jahrmarkt,rummel,kerwe,kirchweih,volksfest,schulfest,gemeindefest,pfarrfest,basar'),
  karneval: o(T`Karneval und Fasching`, 'minze', 'Party', 'karneval,fasching,fastnacht,rosenmontag,kostuem,weiberfastnacht'),
  ostern: o(T`Ostern`, 'flieder', 'Familienfest', 'ostern,oster,osterfeuer'),
  mai: o(T`Maifest`, 'himmel', 'Nachbarschaft und Straßenfest', 'maifest,maifeier,maibaum,maibowle,tanz in den mai,1. mai,walpurgis'),
  sommer: o(T`Sommerfest`, 'himmel', 'Sommer und Garten', 'sommer,sommerfest,gartenfest,gartenparty,garten,picknick,mittsommer,johannisfeuer,fruehlingsfest'),
  grillen: o(T`Grillfest`, 'minze', 'Sommer und Garten', 'grill,grillen,bbq,barbecue,angrillen,spanferkel'),
  strand: o(T`Strand und Pool`, 'koralle', 'Sommer und Garten', 'strand,beach,pool,poolparty,hawaii,karibik'),
  ernte: o(T`Erntedank und Herbst`, 'himmel', 'Nachbarschaft und Straßenfest', 'ernte,erntedank,herbst,kuerbisfest,kartoffelfest'),
  oktoberfest: o(T`Bayerisches Fest`, 'himmel', 'Party', 'oktoberfest,wiesn,weisswurst,bayerisch,fruehschoppen,bierfest'),
  wein: o(T`Weinfest`, 'gelb', 'Sommer und Garten', 'wein,weinfest,weinprobe,winzer,federweisser,sektempfang'),
  halloween: o(T`Halloween`, 'gelb', 'Halloween', 'halloween,grusel,gespenst'),
  winter: o(T`Weihnachten`, 'gelb', 'Weihnachten und Silvester', 'weihnacht,advent,nikolaus,heiligabend,wichteln,gluehwein,christmas,xmas,winterfest'),
  silvester: o(T`Silvester und Neujahr`, 'gelb', 'Weihnachten und Silvester', 'silvester,neujahr,jahreswechsel,new year,feuerwerk'),
  zuckerfest: o(T`Zuckerfest`, 'gelb', 'Familienfest', 'zuckerfest,ramadan,fastenbrechen,opferfest,bayram,eid,iftar'),
  party: o(T`Party`, 'rose', 'Party', 'party,fete,disco,disko,club,tanzen'),
  retro: o(T`80er- und 90er-Party`, 'rose', 'Party', '80er,90er,70er,2000er,retro,neon,motto'),
  festival: o(T`Festival und Konzert`, 'koralle', 'Party', 'festival,konzert,open air,band,musikfest,gig'),
  spiele: o(T`Spieleabend`, 'minze', 'Spieleabend', 'spiele,spieleabend,poker,skat,kegeln,bowling,quiz,lan party,doppelkopf,casino'),
  urlaub: trip(T`Urlaub und Reise`, 'gelb', 'urlaub,reise,ausflug,tour,familienurlaub,flitterwochen,auszeit'),
  strandurlaub: trip(T`Strandurlaub`, 'himmel', 'strandurlaub,badeurlaub,meer,ostsee,nordsee,mallorca,insel,kueste,griechenland,tuerkei,daenemark'),
  berge: trip(T`Berge und Wandern`, 'himmel', 'berge,wandern,wanderurlaub,wanderung,alpen,huette,klettern,oesterreich,suedtirol,harz'),
  ski: trip(T`Skiurlaub`, 'himmel', 'skiurlaub,ski,skifahren,skifreizeit,snowboard,winterurlaub,rodeln'),
  camping: trip(T`Camping und Zelten`, 'flieder', 'camping,zelten,zeltlager,campingplatz,campen'),
  rundreise: trip(T`Rundreise und Wohnmobil`, 'minze', 'rundreise,wohnmobil,wohnwagen,roadtrip,camper,interrail,radtour,motorradtour'),
  staedte: trip(T`Städtereise`, 'rose', 'staedtereise,staedtetrip,kurztrip,wochenendtrip,citytrip,paris,london,rom,berlin'),
  kreuzfahrt: trip(T`Kreuzfahrt und Boot`, 'himmel', 'kreuzfahrt,schiff,aida,segeln,segeltoern,hausboot,bootstour'),
  ferien: trip(T`Ferien`, 'minze', 'ferien,sommerferien,osterferien,herbstferien,weihnachtsferien,ferienhaus,oma und opa'),
  klassenfahrt: trip(T`Klassenfahrt und Freizeit`, 'himmel', 'klassenfahrt,ferienlager,jugendfreizeit,vereinsfahrt,busreise,schullandheim'),
  firma: o(T`Firmenfeier`, 'himmel', 'Firmenfeier', 'firma,firmen,betrieb,team,kollegen,mitarbeiter,teamevent,messe'),
  jubilaeum: o(T`Jubiläum`, 'himmel', 'Firmenfeier', 'jubilaeum,dienstjubilaeum,jahrfeier,100 jahre'),
  eigen: o(T`Eigenes Fest`, 'flieder', 'Party', 'eigen,sonstiges,anderes'),
};
const GROUPS = [
  [T`Geburtstag und Kinder`, 'geburtstag runder kinder babyparty pinkelparty einschulung'],
  [T`Liebe und Hochzeit`, 'hochzeit verlobung jga polterabend hochzeitstag petersilie silber gold'],
  [T`Familie und Lebensabschnitte`, 'familie taufe kommunion konfirmation jugendweihe abschluss einzug richtfest ruhestand abschied'],
  [T`Straße, Dorf und Verein`, 'strassenfest nachbarn feuerwehr schuetzen verein sport kirmes'],
  [T`Durch das Jahr`, 'karneval ostern mai sommer grillen strand oktoberfest wein ernte halloween winter silvester zuckerfest'],
  [T`Party, Freizeit und Firma`, 'party retro festival spiele firma jubilaeum eigen'],
  [T`Urlaub und Ferien`, 'urlaub strandurlaub berge ski camping rundreise staedte kreuzfahrt ferien klassenfahrt', true],
].map(([title, keys, trips]) => [title, keys.split(' '), Boolean(trips)]);

const plain = (s) => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-–_]+/g, ' ').replace(/\s+/g, ' ').trim();
// Kurze Wörter zählen nur für sich allein, sonst steckt „abi“ in „Fabian“ und „wein“ in „Schwein“
const hit = (text, w) => (w.length > 6 ? text.includes(w) : new RegExp(`(^|[^a-z0-9])${w.replace(/[.]/g, '\\.')}($|[^a-z0-9])`).test(text) || (w.length > 3 && new RegExp(`(^|[^a-z0-9])${w}(fest|feier|party|abend|fete|en|s|n)`).test(text)));

/** Errät den Anlass aus dem Namen der Veranstaltung, das längste passende Wort gewinnt */
export function guessOccasion(name) {
  const t = plain(name), nr = t.match(/(\d{1,3})(?:,5)?\s?(?:\.|ter|ster|jaehriger)?\s?(geburtstag|hochzeitstag)/);
  if (nr) {
    const n = +nr[1];
    if (nr[2] === 'hochzeitstag') return n === 25 ? 'silber' : n === 50 ? 'gold' : n === 12 && t.includes('12,5') ? 'petersilie' : 'hochzeitstag';
    return n < 13 ? 'kinder' : n === 18 || n % 10 === 0 || n === 75 ? 'runder' : 'geburtstag';
  }
  let best = null, len = 0;
  for (const [k, x] of Object.entries(OCCASIONS)) for (const w of x.words) { const l = k === 'party' ? 1 : w.length; if (l > len && hit(t, w)) { best = k; len = l; } }
  return best;
}
/** Anlässe nach Gruppen, Feste und Reisen getrennt. Die Suche geht über beide: [[Gruppe, Schlüssel]] */
export function findOccasions(query, trips = false) {
  const q = plain(query); if (!q) return GROUPS.filter((g) => g[2] === trips);
  const guess = guessOccasion(query);
  const fits = (k) => { const x = OCCASIONS[k]; return k === guess || plain(x.name).includes(q) || x.words.some((w) => w.startsWith(q) || (q.length > 3 && w.includes(q))); };
  return GROUPS.map(([title, keys]) => [title, keys.filter(fits)]).filter(([, keys]) => keys.length);
}

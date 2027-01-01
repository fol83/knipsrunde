import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { DATA } from './config.js';

export const db = new DatabaseSync(path.join(DATA, 'knipsrunde.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA synchronous = NORMAL;
CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, code TEXT UNIQUE NOT NULL, tv TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL, place TEXT NOT NULL DEFAULT '', welcome TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT 'gelb',
  starts INTEGER NOT NULL, ends INTEGER NOT NULL,
  uploads TEXT NOT NULL DEFAULT 'auto', upload_days INTEGER NOT NULL DEFAULT 14,
  gallery_until INTEGER, moderation INTEGER NOT NULL DEFAULT 0,
  download INTEGER NOT NULL DEFAULT 1, settings TEXT NOT NULL DEFAULT '{}',
  film TEXT, film_public INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS guests (
  id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, hash TEXT UNIQUE NOT NULL, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS challenges (
  id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL, info TEXT NOT NULL DEFAULT '', points INTEGER NOT NULL DEFAULT 10,
  state TEXT NOT NULL DEFAULT 'active', ends INTEGER, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  challenge_id INTEGER REFERENCES challenges(id) ON DELETE SET NULL,
  type TEXT NOT NULL, ext TEXT NOT NULL, size INTEGER NOT NULL,
  w INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0, dur REAL NOT NULL DEFAULT 0,
  caption TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'processing',
  approved INTEGER NOT NULL DEFAULT 1, hidden INTEGER NOT NULL DEFAULT 0, fav INTEGER NOT NULL DEFAULT 0,
  taken INTEGER NOT NULL, created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS media_event ON media(event_id, taken);
CREATE TABLE IF NOT EXISTS hearts (
  media_id TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  PRIMARY KEY (media_id, guest_id)
);
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  challenge_id INTEGER, caption TEXT NOT NULL, size INTEGER NOT NULL, taken INTEGER NOT NULL, created INTEGER NOT NULL
);
`);

// Ab Version 1.2: sprechende Ordner- und Dateinamen im Archiv
for (const [t, c] of [['events', 'folder'], ['media', 'file']]) {
  if (!db.prepare(`SELECT 1 x FROM pragma_table_info('${t}') WHERE name = ?`).get(c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} TEXT`);
}

// Ab Version 1.3: Codewort und gestaltete Einladung
for (const [c, d] of [['codeword', "TEXT NOT NULL DEFAULT ''"], ['invite', 'TEXT']]) {
  if (!db.prepare("SELECT 1 x FROM pragma_table_info('events') WHERE name = ?").get(c)) db.exec(`ALTER TABLE events ADD COLUMN ${c} ${d}`);
}

// Ab Version 1.4: Geräteliste und Passkeys
for (const [c, d] of [['created', 'INTEGER NOT NULL DEFAULT 0'], ['seen', 'INTEGER NOT NULL DEFAULT 0'], ['fresh', 'INTEGER NOT NULL DEFAULT 0'], ['agent', "TEXT NOT NULL DEFAULT ''"]]) {
  if (!db.prepare("SELECT 1 x FROM pragma_table_info('sessions') WHERE name = ?").get(c)) db.exec(`ALTER TABLE sessions ADD COLUMN ${c} ${d}`);
}
db.exec("CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, key TEXT NOT NULL, alg INTEGER NOT NULL, count INTEGER NOT NULL, name TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER)");

// Ab Version 1.5: Aufnahmedatum aus der Datei gelesen
if (!db.prepare("SELECT 1 x FROM pragma_table_info('media') WHERE name = 'dated'").get()) db.exec('ALTER TABLE media ADD COLUMN dated INTEGER NOT NULL DEFAULT 0');

// Ab Version 1.6: Fotobox und Fotodrucker
if (!db.prepare("SELECT 1 x FROM pragma_table_info('events') WHERE name = 'box'").get()) {
  if (db.prepare('SELECT 1 x FROM events').get()) { try { db.exec(`VACUUM INTO '${path.join(DATA, 'knipsrunde-vor-1.6.db').replaceAll("'", "''")}'`); } catch (e) { console.error('Sicherung:', e.message); } }
  db.exec('ALTER TABLE events ADD COLUMN box TEXT');
}
db.exec(`CREATE TABLE IF NOT EXISTS prints (
  id INTEGER PRIMARY KEY AUTOINCREMENT, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE, status TEXT NOT NULL, error TEXT, created INTEGER NOT NULL
)`);

// Ab Version 1.7: Gestaltung nach Anlass. Vorhandene Veranstaltungen bekommen den Anlass, der zum Namen passt.
if (!db.prepare("SELECT 1 x FROM pragma_table_info('events') WHERE name = 'look'").get()) {
  db.exec("ALTER TABLE events ADD COLUMN look TEXT NOT NULL DEFAULT 'party'");
  for (const [look, words] of [['geburtstag', ['geburtstag']], ['hochzeit', ['hochzeit', 'trauung']], ['winter', ['weihnacht', 'silvester', 'advent']], ['kinder', ['kinder', 'einschulung']], ['firma', ['firm', 'betriebs']]])
    for (const w of words) db.prepare('UPDATE events SET look = ? WHERE lower(name) LIKE ?').run(look, `%${w}%`);
}

// Ab Version 1.8: eigene Admins je Veranstaltung. Nummer 0 ist die Hauptverwaltung, ihr Zugang steht weiter in kv.
if (!db.prepare("SELECT 1 x FROM pragma_table_info('sessions') WHERE name = 'admin'").get()) {
  if (db.prepare('SELECT 1 x FROM events').get()) { try { db.exec(`VACUUM INTO '${path.join(DATA, 'knipsrunde-vor-1.8.db').replaceAll("'", "''")}'`); } catch (e) { console.error('Sicherung:', e.message); } }
  db.exec('ALTER TABLE sessions ADD COLUMN admin INTEGER NOT NULL DEFAULT 0');
  db.exec('ALTER TABLE passkeys ADD COLUMN admin INTEGER NOT NULL DEFAULT 0');
}
db.exec(`
CREATE TABLE IF NOT EXISTS admins (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, pw TEXT NOT NULL, uid TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS event_admins (event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, PRIMARY KEY (event_id, admin_id));
CREATE TABLE IF NOT EXISTS invites (hash TEXT PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, admin_id INTEGER REFERENCES admins(id) ON DELETE CASCADE, name TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL);
`);

// Ab Version 3.0: eigene Entwürfe für Karten, Fotobuch und Fotobox-Rahmen
db.exec('CREATE TABLE IF NOT EXISTS designs (event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (event_id, kind))');

// Ab Version 1.9: Filter für anstößige Bilder
if (!db.prepare("SELECT 1 x FROM pragma_table_info('events') WHERE name = 'filter'").get()) {
  if (db.prepare('SELECT 1 x FROM events').get()) { try { db.exec(`VACUUM INTO '${path.join(DATA, 'knipsrunde-vor-1.9.db').replaceAll("'", "''")}'`); } catch (e) { console.error('Sicherung:', e.message); } }
  db.exec("ALTER TABLE events ADD COLUMN filter TEXT NOT NULL DEFAULT 'normal'");
  db.exec('ALTER TABLE media ADD COLUMN flag INTEGER NOT NULL DEFAULT 0');
}

// Ab Version 2.0: Altersfreigabe, doppelte, ähnliche und unscharfe Bilder
for (const [t, c, d] of [['events', 'age', 'INTEGER NOT NULL DEFAULT 0'], ['events', 'blurry', 'INTEGER NOT NULL DEFAULT 1'], ['events', 'stack', 'INTEGER NOT NULL DEFAULT 1'],
  ['events', 'trip', 'INTEGER NOT NULL DEFAULT 0'], ['events', 'quota_gb', 'REAL NOT NULL DEFAULT 0'], ['events', 'guest_max', 'INTEGER NOT NULL DEFAULT 0'], ['events', 'purge_at', 'INTEGER'], ['events', 'paused', 'INTEGER'], ['uploads', 'day', 'TEXT'], ['media', 'lat', 'REAL'], ['media', 'lon', 'REAL'], ['media', 'town', 'TEXT'], ['media', 'cc', 'TEXT'], ['media', 'day', 'TEXT'],
  ['guests', 'age', 'INTEGER NOT NULL DEFAULT 0'], ['guests', 'ageset', 'INTEGER'], ['media', 'adult', 'INTEGER NOT NULL DEFAULT 0'], ['media', 'hash', 'TEXT'], ['media', 'pix', 'TEXT'], ['media', 'sig', 'BLOB'], ['media', 'blur', 'REAL'], ['media', 'grp', 'TEXT']]) {
  if (!db.prepare(`SELECT 1 x FROM pragma_table_info('${t}') WHERE name = ?`).get(c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${d}`);
}
db.exec(`
CREATE TABLE IF NOT EXISTS guest_keys (hash TEXT PRIMARY KEY, guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS selbst (who TEXT NOT NULL, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE, PRIMARY KEY (who, event_id));
CREATE TABLE IF NOT EXISTS notes (event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE, day TEXT NOT NULL, text TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (event_id, guest_id, day));
CREATE TABLE IF NOT EXISTS dayplaces (event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, day TEXT NOT NULL, name TEXT NOT NULL, cc TEXT NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL, PRIMARY KEY (event_id, day));
`);
db.exec('CREATE INDEX IF NOT EXISTS media_hash ON media (event_id, hash); CREATE INDEX IF NOT EXISTS media_pix ON media (event_id, pix)');
db.exec('CREATE INDEX IF NOT EXISTS media_guest ON media (guest_id, status); CREATE INDEX IF NOT EXISTS media_challenge ON media (challenge_id, guest_id); CREATE INDEX IF NOT EXISTS hearts_guest ON hearts (guest_id); CREATE INDEX IF NOT EXISTS guest_keys_guest ON guest_keys (guest_id)');

// Ab Version 3.3: Extrapunkte, die ein Admin vergibt oder abzieht
db.exec(`CREATE TABLE IF NOT EXISTS awards (id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE, guest_id INTEGER NOT NULL REFERENCES guests(id) ON DELETE CASCADE, points INTEGER NOT NULL, why TEXT NOT NULL DEFAULT '', who TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS awards_guest ON awards (guest_id)`);

const cache = new Map();
const prep = (sql) => cache.get(sql) || cache.set(sql, db.prepare(sql)).get(sql);
export const get = (sql, ...a) => prep(sql).get(...a);
export const all = (sql, ...a) => prep(sql).all(...a);
export const run = (sql, ...a) => prep(sql).run(...a);

/** Herzen und Ähnliches schreibt SQLite gebündelt auf die Platte, sonst wartet auf einem NAS jede Anfrage auf die Festplatte. Was hier läuft, ist sofort sicher, auch bei Stromausfall. */
export function durable(fn) {
  db.exec('PRAGMA synchronous = FULL; BEGIN');
  try { const x = fn(); db.exec('COMMIT'); return x; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { db.exec('PRAGMA synchronous = NORMAL'); }
}

/** Teil-Update: nur Spalten aus `cols` werden übernommen. */
export function patch(table, id, values, cols) {
  const keys = Object.keys(values).filter((k) => cols.includes(k));
  if (!keys.length) return;
  run(`UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...keys.map((k) => values[k]), id);
}

// Ab Version 2.4: Gast und Admin sind dieselbe Person (0 = Hauptverwaltung)
if (!db.prepare("SELECT 1 x FROM pragma_table_info('guests') WHERE name = 'admin'").get()) db.exec('ALTER TABLE guests ADD COLUMN admin INTEGER');

// Ab Version 2.7: Challenges nach Zeitplan mit Extrapunkten
for (const [t, c, d] of [['challenges', 'starts', 'INTEGER'], ['challenges', 'mins', 'INTEGER NOT NULL DEFAULT 15'], ['challenges', 'bonus', 'INTEGER NOT NULL DEFAULT 0'], ['challenges', 'after', 'INTEGER NOT NULL DEFAULT 0'],
  ['challenges', 'secret', 'INTEGER NOT NULL DEFAULT 0'], ['uploads', 'bonus', 'INTEGER NOT NULL DEFAULT 0'], ['media', 'bonus', 'INTEGER NOT NULL DEFAULT 0']]) {
  if (!db.prepare(`SELECT 1 x FROM pragma_table_info('${t}') WHERE name = ?`).get(c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${d}`);
}

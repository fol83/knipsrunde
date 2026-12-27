# Knipsrunde

**Alle knipsen, alle sehen es.** Gäste scannen einen QR-Code, tragen ihren Namen ein und knipsen. Alle Bilder landen in einer gemeinsamen Galerie bei dir zu Hause, auf Wunsch live auf dem Fernseher. Ohne App-Store, ohne Konto, ohne fremde Cloud.

**[Handbuch mit allen Funktionen und Sicherheitsregeln](docs/handbuch.md)**, in der App unter „Hilfe“

*[English summary below](#english)*

- **Für Feiern:** Einladungskarten, Challenges mit Rangliste, Slideshow, Fotobox mit Ausdruck, Erinnerungsfilm
- **Für Reisen:** Tagebuch, das alle füllen, Landkarte, Reisebuch als PDF
- **Im Hintergrund:** Filter für Nacktaufnahmen, Altersfreigabe, doppelte und unscharfe Bilder, mehrere Admins, 8 Sprachen für Gäste

Die Knipsrunde ist ein Freizeitprojekt: kostenlos, quelloffen, ohne Gewähr. Fragen beantworte ich nach Lust und Zeit.

## Installieren mit Docker

Für NAS, Mini-PC und Raspberry Pi mit 64-Bit-System (amd64 und arm64).

1. Einen Ordner anlegen und die [`docker-compose.yml`](docker-compose.yml) hineinlegen.
2. `PUID` und `PGID` an deinen Benutzer anpassen und `docker compose up -d` ausführen, oder in der Docker-App deines NAS ein Projekt damit anlegen.
3. `http://<IP-des-Servers>:8430/admin` im Heimnetz öffnen und ein Passwort festlegen. Das geht nur im Heimnetz. Mach es, **bevor** du die App von außen erreichbar machst. Danach führt dich ein Assistent durch den Rest: Name, Zugang von unterwegs, Passkeys, Voreinstellungen und Rechtliches.

Windows und Mac: mit Docker Desktop und derselben Datei. Der Rechner muss während der Feier eingeschaltet bleiben.

## Installieren in Home Assistant

Braucht Home Assistant OS (amd64 oder aarch64).

1. **Einstellungen > Apps > App installieren**, oben rechts über die drei Punkte **Repositories** öffnen und `https://github.com/fol83/knipsrunde` hinzufügen.
2. „Knipsrunde“ installieren, starten und in der Seitenleiste öffnen. Admins von Home Assistant sind dort gleich angemeldet.
3. Weiter wie in der [Anleitung der App](knipsrunde/DOCS.md).

## Von unterwegs erreichbar machen

Im Heimnetz läuft alles ohne weitere Einrichtung. Sollen Gäste mobil hochladen oder später auf die Bilder zugreifen, braucht die App eine öffentliche https-Adresse.

**Am einfachsten, ohne eigene Domain (Tailscale Funnel, eingebaut):**

1. In der Verwaltung **Server** öffnen und bei **Von unterwegs erreichbar** auf **Einschalten** tippen.
2. Bei Tailscale anmelden oder ein kostenloses Konto anlegen und auf „Connect“ tippen.
3. Bei Tailscale erlauben, dass die App im Internet erreichbar ist. Beim ersten Mal dauert es bis zu zehn Minuten, dann zeigen QR-Codes und Links auf die neue Adresse.
4. Bei Tailscale unter „Machines“ beim Gerät `knipsrunde` einmal **Disable key expiry** einschalten. Sonst endet die Verbindung nach etwa einem halben Jahr.

Deine Gäste brauchen kein Konto und keine App. Der kostenlose Tarif von Tailscale gilt nur für nicht kommerzielle Nutzung. Tailscale leitet die Daten verschlüsselt weiter und kann sie nicht mitlesen, begrenzt aber die Geschwindigkeit. Viele Videos auf einmal können deshalb unterwegs länger brauchen als im WLAN.

**Andere Wege:** Unter **Server**, **Von unterwegs erreichbar**, **Andere Wege** wählst du dein Gerät aus und bekommst die passenden Schritte. Danach trägst du dort die Adresse ein. Die App prüft sie und verwendet sie sofort.

| Weg | Du brauchst | Router |
|---|---|---|
| Tailscale (eingebaut) | kostenloses Konto | nichts |
| Cloudflare-Tunnel | eigene Domain bei Cloudflare | nichts |
| Home Assistant: Cloudflared-App | eigene Domain bei Cloudflare | nichts |
| Home Assistant: Nginx Proxy Manager | Namen aus DDNS, zum Beispiel Duck DNS | Ports 80 und 443 an Home Assistant |
| Synology: DDNS und Reverse Proxy des NAS | kostenlose Adresse `name.synology.me` | Port 443 an das NAS |
| UGREEN, Raspberry Pi, Mini-PC: [`docker-compose.https.yml`](docker-compose.https.yml) | Namen aus DDNS (Router, NAS oder DuckDNS) | Port 443 an Port 8443 |
| Vorhandener Reverse Proxy | Domain | wie bisher |

Portfreigaben funktionieren nur mit eigener öffentlicher IPv4-Adresse. Fehlt sie, nimm Tailscale oder Cloudflare. QuickConnect und UGREENlink öffnen nur die eigenen Dienste des NAS und reichen nicht. Der Raspberry Pi braucht ein 64-Bit-System.

Ein eigener Proxy muss `Host` und `X-Forwarded-Proto` weitergeben und Uploads bis 10 MB erlauben. Statt in der Verwaltung kannst du die Adresse auch als `PUBLIC_URL` in die Compose-Datei schreiben. Fällt das Internet aus, geht es im Heimnetz weiter: einmal `?lokal=1` anhängen, z. B. `http://<IP-des-Servers>:8430/admin?lokal=1`.

Port 8430 nicht direkt am Router freigeben, denn dann wären Passwort und Bilder unverschlüsselt unterwegs.

## Nur im WLAN feiern

Ohne Internetadresse müssen alle Gäste im selben Netz sein wie der Server. Ein Gäste-WLAN trennt sie davon. Welche Firewallregel hilft und was sicherer ist, steht im [Handbuch](docs/handbuch.md#netzwerk).

## Reihenfolge der Bilder

Es zählt das Aufnahmedatum aus der Datei, auch bei Bildern aus der Mediathek. Fehlt es (z. B. bei Bildern aus WhatsApp oder Screenshots), gilt das Dateidatum des Handys.

## Konto und Sicherheit

In der Verwaltung **Anmeldung** öffnen. Dort gibt es E-Mail als Login, Passwort ändern, Passkeys (nur über die öffentliche https-Adresse) und die Liste der angemeldeten Geräte. Ein Passkey gilt nur für die Adresse, unter der er angelegt wurde.

**Passwort vergessen:** Im Datenordner eine Textdatei `neues-passwort.txt` anlegen, in der nur das neue Passwort steht (mindestens 8 Zeichen), und sich damit anmelden. Die Datei wird dabei gelöscht, die E-Mail und der Schalter „Über das Internet nur mit Passkey“ werden zurückgesetzt, alle Geräte abgemeldet.

## Codewort, Einladung und Sprachen

- **Codewort:** freiwillig je Veranstaltung. Neue Gäste geben es einmal ein. Es steckt nicht im Link, kann aber auf die Einladung gedruckt werden.
- **Einladungskarte:** 19 Layouts für Feste und 8 für Reisen, passend zum Motto. Verschicken per WhatsApp, E-Mail oder Messenger. Drucken von QR-Kärtchen bis A3, auch beidseitig und als Tischaufsteller. Ein Foto-Hinweis bittet um Rücksicht.
- **Slideshow in der App:** Gäste sehen auf dem Handy dieselben Bilder wie auf dem Fernseher. Ohne Fernseher läuft sie von selbst.
- **Sprachen:** Die App folgt der Sprache des Geräts. Gäste: Deutsch, Englisch, Französisch, Spanisch, Italienisch, Niederländisch, Polnisch, Türkisch. Verwaltung: Deutsch und Englisch. Alle anderen Geräte sehen Englisch. Die Texte liegen in `server/sprachen/`; nach Änderungen neu starten.

## Auf den Home-Bildschirm

Gäste finden im Menü (drei Punkte) den Knopf „Auf den Home-Bildschirm“. Nach dem ersten eigenen Bild erscheint zusätzlich ein Hinweis. Symbol und Name passen zur Veranstaltung, und der Gast bleibt angemeldet.

- **iPhone und iPad:** geht auch im Heimnetz ohne https.
- **Android:** Eine echte App-Installation im eigenen Fenster gibt es nur über eine https-Adresse. Ohne https legt Chrome eine Verknüpfung an, die sich im Browser öffnet.

Das Symbol merkt sich die Adresse, unter der es angelegt wurde. Richte eine öffentliche Adresse deshalb **vor** der Feier ein, sonst funktioniert das Symbol unterwegs nicht.

## Auf den Fernseher

- **Mac per AirPlay:** Slideshow auf dem Mac starten, im Kontrollzentrum die Bildschirmsynchronisierung wählen, einmal ins Bild klicken.
- **iPad oder iPhone per AirPlay:** genauso, Gerät quer halten. Automatische Sperre so lange ausschalten.
- **Browser im Fernseher:** `http://<IP-des-Servers>:8430/tv` öffnen und den Zahlencode im Admin-Bereich eingeben. Der Browser darf nicht zu alt sein (etwa Geräte ab 2022).
- **Film:** Der Erinnerungsfilm ist ein normales Video und lässt sich ohne Spiegeln direkt per AirPlay senden.

## Daten, Sicherung, Aktualisierung

- Alles liegt im Datenordner (`data`, bei Home Assistant `share/knipsrunde`). Für ein vollständiges Backup die App kurz stoppen und den ganzen Ordner sichern. Einmal am Tag legt die App zusätzlich eine Kopie der Datenbank in `sicherung` ab.
- Die Originale liegen übersichtlich im Archiv:

  ```
  archiv/2027/2027-07-17_Sommerfest/
    Fotos/   2027-07-17_18-30-05_Sommerfest_Mia_a1b2c.jpg
    Videos/  2027-07-17_19-02-41_Sommerfest_Ben_x9y8z.mov
    2027-07-17_Sommerfest_Erinnerungsfilm.mp4
  ```

  Bitte dort nichts umbenennen oder verschieben, sonst findet die App das Original nicht mehr. Kopieren ist kein Problem.
- **Neue Version:** bei Docker `docker compose pull && docker compose up -d`, bei Home Assistant auf „Aktualisieren“ tippen. Lies vorher das Änderungsprotokoll und sichere deine Daten.

## Speicherlimit und automatisches Löschen

Unter „Einstellungen“ je Veranstaltung:

- **Speicher höchstens** und **Bilder je Gast höchstens** begrenzen neue Uploads. Leer heißt unbegrenzt.
- **Automatisch löschen am** löscht an diesem Tag die ganze Veranstaltung mit allen Originalen endgültig. Das Datum setzt nur die Hauptverwaltung, frühestens sieben Tage nach heute und nach dem Ende. Gäste und Admins sehen vorher einen Hinweis.

## Wenn etwas hakt

1. Das Protokoll des Containers oder der Home-Assistant-App ansehen.
2. „Der Ordner ist nicht beschreibbar“: `PUID` und `PGID` an deinen Benutzer anpassen.
3. Port 8430 belegt: eine andere Zahl links vom Doppelpunkt eintragen.
4. Videos hängen auf „Wird vorbereitet“: Sie werden nacheinander umgewandelt, damit sie überall laufen. Das kann je nach Gerät dauern.

## Hinweis zu den Gästen

Informiere deine Gäste, dass Bilder auf dem Fernseher laufen und gespeichert werden. Bei öffentlichen oder geschäftlichen Veranstaltungen gelten die Regeln der DSGVO. Frage dort vorher nach, was nötig ist.

## Fotobox und Fotodrucker

**Tablet anmelden:** In der Verwaltung die Veranstaltung öffnen, Reiter „Fotobox“. Den QR-Code mit dem Tablet scannen, oder dort `/box` öffnen und Code und PIN eingeben. Die Fotobox kann nur knipsen und drucken. Beenden geht nur mit der PIN. „Neue PIN“ meldet alle Tablets ab. Die Kamera geht nur über die https-Adresse.

**Tablet sperren:** Damit niemand die Seite verlässt, am iPad „Geführter Zugriff“ (Einstellungen, Bedienungshilfen) und auf Android „App anpinnen“ einschalten.

**Drucker:** Der Server druckt selbst über IPP, die Sprache von AirPrint. Er braucht keinen Treiber und keinen Druckdialog. Der Drucker muss vom Server aus erreichbar sein und JPEG annehmen. Unter „Fotodrucker“ die IP-Adresse eintragen, „Verbinden und prüfen“, dann eine Testseite drucken. Gib dem Drucker im Router eine feste IP-Adresse.

**Wann gedruckt wird:** automatisch jedes Bild der Fotobox, auf Knopfdruck der Gäste, oder gar nicht. Bilder vom Handy werden nie von allein gedruckt, du druckst sie einzeln aus der Bildansicht. Ist das Papier leer, warten die Bilder und kommen nach dem Nachlegen.

## Filter für anstößige Bilder

Jedes neue Foto und Video wird geprüft, bevor es jemand sieht. Erkennt der Filter eine Nacktaufnahme, bleibt sie unsichtbar: nicht in der Galerie, nicht auf dem Fernseher, nicht im Film und nicht im Druck. In der Verwaltung erscheint sie unter „Bilder“, „Auffällig“ unscharf, bis ein Admin sie freigibt oder löscht. Der Gast sieht nur „Wartet auf Freigabe“.

- Einstellen je Veranstaltung unter „Einstellungen“: An, Streng (auch freie Oberkörper, dafür mehr Fehlalarme) oder Aus.
- „Vorhandene Bilder prüfen“ untersucht auch, was schon hochgeladen ist. Was ein Admin freigegeben hat, bleibt frei.
- Die Erkennung läuft auf deinem Server (Ordner `server/erkennung`), kein Bild geht ins Internet. Fällt sie aus, werden neue Bilder zurückgehalten.
- Kein Filter ist vollkommen. Er erkennt Nacktheit, aber keine Gesten, Gewalt, Texte oder Symbole. Bei Videos prüft er bis zu 16 Standbilder. Wer sichergehen will, schaltet zusätzlich „Bilder erst freigeben“ ein.

## Wenn ein Gast seine Browserdaten löscht

- Wer die App nach dem Mitmachen auf den Home-Bildschirm gelegt hat, wird beim Öffnen über das Symbol wieder erkannt. Das Symbol enthält einen persönlichen Schlüssel.
- Sonst gibt der Gast seinen alten Namen ein und tippt „Ja, das bin ich“. In der Verwaltung erscheint die Anfrage, ein Admin bestätigt sie. Frühere Geräte dieser Person werden dabei abgemeldet.
- Das gilt für Gäste. Die Verwaltung verlangt nach dem Löschen immer eine neue Anmeldung.

## Doppelte, ähnliche und unscharfe Bilder

- **Doppelt:** Dasselbe Bild gibt es je Veranstaltung nur einmal, egal wer es schickt. Das Handy prüft das schon vor dem Übertragen.
- **Ähnlich:** Serienbilder und Kopien aus dem Messenger bleiben erhalten, liegen in der Galerie aber als Stapel. Obenauf liegt der Favorit, sonst das Bild mit den meisten Herzen, sonst das schärfste. Slideshow und Film zeigen nur dieses. In der Großansicht kannst du ein Bild aus dem Stapel lösen.
- **Unscharf oder verwackelt:** Solche Fotos warten unter „Bilder“, „Unscharf“ auf dein Okay.

Beides lässt sich unter „Einstellungen“ abschalten.

## Altersfreigabe

Unter „Einstellungen“ gilt eine Veranstaltung auf Wunsch erst ab 12, 16 oder 18 Jahren. Gäste bestätigen ihr Alter mit einem Haken, bevor sie etwas sehen. Einzelne Bilder gibst du in der Großansicht „ab 18“ frei: Sie erscheinen nur bei Gästen, die 18 bestätigt haben, und nie auf dem Fernseher, im Film oder in der Zählung. Es ist eine Selbstauskunft, keine Altersprüfung.

## Reise mit Tagebuch

Unter „Reisen“, getrennt von den Veranstaltungen, trägst du ersten und letzten Tag ein und lädst die Familie wie gewohnt ein. In der App gibt es dann den Reiter „Reise“:

- Jeder ergänzt Tag für Tag Bilder, eine eigene Notiz und den Ort. Fotos mit Standort ordnen sich selbst zu.
- Die Landkarte zeigt die Route. Der Server holt die Kartenbilder einmal bei OpenStreetMap und hebt sie in `data/karte` auf. Die Handys der Mitreisenden fragen nur der Server.
- Wechselt der Ort um mehr als 30 km, zoomt in Slideshow, Film und Reisebuch der Globus vom alten zum neuen Ort.
- Das Reisebuch fasst alles zusammen und lässt sich als PDF sichern. Es ist jederzeit abrufbar.
- Standorte sehen Gäste nur bei einer Reise. In heruntergeladenen Bildern stecken sie weiterhin nicht.
- Fehlt der Standort: Auf dem iPhone muss er beim Auswählen unter „Optionen“ eingeschaltet sein. Android entfernt ihn oft, dann den Ort des Tages eintragen.

## Fotobuch

Unter „Bilder“, „Fotobuch“ wählst du eure besten Bilder aus, siehst einen Entwurf in acht Formaten und sicherst ihn als PDF. Dazu gibt es die Fotos in voller Größe als Paket, nummeriert und ohne Standort. Wo du drucken lässt, entscheidest du.

## Aussehen nach Anlass

Es gibt 61 Anlässe in zwei Bereichen, „Feste und Feiern“ und „Urlaub und Ferien“, jeder mit eigenem Motiv: von Geburtstag, Pinkelparty und Einschulung über Konfirmation, Petersilien-, Silber- und Goldhochzeit bis Straßenfest, Feuerwehrfest, Karneval, Halloween und Spieleabend. Beim Planen erkennt die App den Anlass am Namen („Feuerwehrfest 2027“). Mit „Anderen Anlass wählen“ suchst du selbst aus, später auch unter „Einstellungen“. Passt nichts, nimm „Eigenes Fest“.

Der Anlass bestimmt Hintergrund, Schrift und Bildanordnung für Gäste, Fernseher und Fotobox und schlägt Farbe und Challenges vor. Beides lässt sich ändern.

Eigenes Motiv: eine SVG-Datei (600 × 640, oben mittig) mit einem Namen aus Kleinbuchstaben nach `public/motiv/` legen, in `public/anlass.js` eine Zeile und eine Gruppe ergänzen und das Projekt neu starten.

Die Oberfläche passt sich an: kleine und große Handys, hochkant und quer, Klapp-Handys, Tablets, Laptops, große Monitore, Fernseher bis 4K (auch hochkant) und Beamer im Format 4:3.

## Mehrere Admins

**Hauptverwaltung:** Das bist du. Du legst Veranstaltungen an, siehst alle, richtest den Drucker ein und verteilst die Zugänge.

**Admins einer Veranstaltung:** Öffne die Veranstaltung, Reiter „Admins“, und erstelle eine Einladung. Du bekommst einen Link, der einmal und sieben Tage lang gilt. Die Person legt damit E-Mail und Passwort selbst fest und sieht danach nur diese Veranstaltung. Sie kann alles darin einstellen, Bilder freigeben und löschen, aber keine Veranstaltungen anlegen oder löschen, keinen Drucker einrichten und keine Admins verwalten.

Macht ein Admin im selben Browser als Gast mit, steht in der Gäste-App „Admin“ neben dem Namen, und der Knopf „Verwalten“ führt direkt zur Veranstaltung.

Dieselbe Person kann mehrere Veranstaltungen verwalten. Passwort vergessen: der Schlüssel neben dem Namen erstellt einen Link für ein neues. Entfernst du jemanden, endet der Zugang sofort. Ohne weitere Veranstaltung wird auch das Konto gelöscht.

## Datenschutz

Du betreibst die App selbst und bist für die Bilder deiner Gäste verantwortlich. Die App schickt keine Nutzungsdaten an den Entwickler. Nach außen geht nur, was du einrichtest (zum Beispiel der Zugang über Tailscale), und bei Reisen der Abruf von Kartenbildern (`KARTEN_URL: "aus"` schaltet ihn ab).

**Impressum und Datenschutzhinweise:** Ist die App über das Internet erreichbar und machen nicht nur Familie und Freunde mit, brauchst du meist beides. In der Verwaltung unter „Server“ entstehen sie aus ein paar Fragen, du kannst sie vor dem Veröffentlichen ändern. Hol dir bei öffentlichen oder geschäftlichen Veranstaltungen Rat. Diese Hinweise sind keine Rechtsberatung.

Alles, was die Seiten brauchen, liefert dein eigener Server aus, auch die Schriften. Die App lädt nichts von Google oder anderen Diensten nach und setzt nur technisch notwendige Cookies.

## Mitmachen

Fehler und Ideen gern als Issue, Sicherheitslücken bitte [vertraulich](SECURITY.md). Zum Entwickeln: Node 24, `ffmpeg` und `libheif` installieren, dann `npm ci`, `npm test` und `DATA_DIR=./data PORT=8430 npm start`.

## Lizenz

[GNU AGPL-3.0](LICENSE). Du darfst die App nutzen, weitergeben und verändern. Wer eine veränderte Fassung über das Netz anbietet, muss deren Quellcode offenlegen. Verwendete Bausteine stehen in [DRITTE.txt](DRITTE.txt).

Die Knipsrunde ist ein unabhängiges Freizeitprojekt. Genannte Marken wie Apple, AirPlay, Home Assistant oder Docker gehören ihren Inhabern, es besteht keine Verbindung.

<a name="english"></a>
## English

Knipsrunde is a self-hosted photo sharing app for parties and trips. Guests scan a QR code, enter their name and take pictures, no app store or account needed. Everything ends up in one shared gallery on your own server, live on your TV if you like. It includes a travel diary, photo challenges, a photo booth with printing and a nudity filter that runs locally.

- **Docker:** use the [`docker-compose.yml`](docker-compose.yml), run `docker compose up -d`, then open `http://<server-ip>:8430/admin` on your home network and set a password. A setup assistant guides you through the rest.
- **Home Assistant:** add `https://github.com/fol83/knipsrunde` as an app repository and install “Knipsrunde”.
- **Access from anywhere:** turn on “Reachable from anywhere” on the “Server” page. It uses Tailscale Funnel, so you need a free Tailscale account but no domain and no open ports. Guests need no account.
- **Manual:** all features and security rules are in the [manual](docs/manual.md), also in the app under “Help”.
- The guest interface is available in 8 languages, the admin interface in German and English.

Licensed under the GNU AGPL-3.0, provided without warranty.

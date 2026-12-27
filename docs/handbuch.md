# Handbuch der Knipsrunde

Dieses Handbuch steht auch in der App unter „Hilfe“, dort mit Suche und zum Drucken.

- **Loslegen**
  - [Was die Knipsrunde macht](#ueberblick)
  - [Erste Einrichtung](#einrichtung)
  - [Checkliste für die Feier](#ablauf)
- **Veranstaltung**
  - [Veranstaltung planen](#planen)
  - [Gäste einladen](#einladen)
  - [Einladungskarte](#einladungskarte)
  - [Gästeansicht testen](#vorschau)
  - [Gästeliste](#gaesteliste)
  - [Einstellungen der Veranstaltung](#einstellungen)
- **Bilder und Programm**
  - [Bilder ansehen und freigeben](#bilder-freigeben)
  - [Filter für anstößige Bilder](#bilderfilter)
  - [Doppelte und unscharfe Bilder](#doppelte)
  - [Altersfreigabe](#altersfreigabe)
  - [Slideshow auf dem Fernseher](#slideshow)
  - [Challenges](#challenges)
  - [Fotobox](#fotobox)
  - [Fotodrucker](#drucker)
  - [Erinnerungsfilm und Download](#film)
  - [Fotobuch drucken lassen](#fotobuch)
  - [Reise mit Tagebuch](#reise)
- **Zugang und Netzwerk**
  - [Von unterwegs erreichbar](#zugang)
  - [WLAN, Gäste-WLAN, VLAN und Firewall](#netzwerk)
- **Sicherheit**
  - [Die zehn Sicherheitsregeln](#regeln)
  - [Wer darf was?](#rollen)
  - [So schützt die App deine Bilder](#schutz)
  - [Passwort, Passkeys und Geräte](#anmeldung)
  - [Wenn etwas passiert ist](#notfall)
  - [Datenschutz und Impressum](#datenschutz)
- **Server und Daten**
  - [Wo liegen die Bilder?](#daten)
  - [Sichern und wiederherstellen](#sicherung)
  - [Aktualisieren](#update)
  - [Wenn etwas hakt](#probleme)
- **Für Gäste**
  - [Mitmachen](#gast-start)
  - [Deine Bilder](#gast-bilder)
  - [Später wiederkommen](#gast-wieder)

## Loslegen

<a name="ueberblick"></a>
### Was die Knipsrunde macht
Gäste scannen einen QR-Code, tragen ihren Namen ein und knipsen. Alle Bilder landen in einem gemeinsamen Album auf deinem eigenen Server, auf Wunsch live auf dem Fernseher. Niemand braucht eine App aus dem Store oder ein Konto.

Die Verwaltung einer Veranstaltung hat fünf Bereiche:

| Bereich | Das findest du dort |
|---|---|
| Übersicht | die wichtigsten Zahlen, nächste Schritte und alle Funktionen |
| Gäste | Einladen, Einladungskarte, Gästeliste, Admins |
| Bilder | Galerie mit Freigabe, Erinnerungsfilm, Fotobuch |
| Programm | Slideshow, Challenges, Fotobox |
| Einstellungen | Termin, Aussehen, Schutz, Speicher |

Urlaub und Ferien haben einen eigenen Bereich, siehe „Reise mit Tagebuch“.

Das Fragezeichen oben rechts öffnet immer die Hilfe zu der Seite, auf der du gerade bist.

<a name="einrichtung"></a>
### Erste Einrichtung
1. Öffne `http://<IP-des-Servers>:8430/admin` im Heimnetz und lege ein Passwort fest. In Home Assistant öffnest du die Knipsrunde in der Seitenleiste und bist gleich angemeldet.
2. Der Assistent führt dich durch Name, Zugang, Passkeys, Schutz und Rechtliches. Jeder Schritt lässt sich überspringen.
3. Plane deine erste Veranstaltung.

Den Assistenten findest du später unter „Server“.

> Lege das Passwort fest, bevor du die Knipsrunde aus dem Internet erreichbar machst. Aus dem Internet lässt sich kein erstes Passwort festlegen.

<a name="ablauf"></a>
### Checkliste für die Feier
**Eine Woche vorher**

- Veranstaltung planen und den Anlass wählen
- Zugang klären: Internetadresse oder nur WLAN
- Einladungskarte gestalten und verschicken

**Am Tag vorher**

- Mit dem eigenen Handy testen: „Gästeansicht“ öffnen und den Code scannen
- Fernseher verbinden und die Slideshow ansehen
- Karten für die Tische drucken
- Bei Fotobox: Tablet anmelden, Testbild drucken

**Danach**

- Zurückgehaltene Bilder freigeben oder löschen
- Erinnerungsfilm erstellen und für Gäste freigeben
- Alles als ZIP herunterladen und sichern

## Veranstaltung

<a name="planen"></a>
### Veranstaltung planen
Tippe auf „Planen“ und gib Name, Termin und Ort ein. Aus dem Namen erkennt die App den Anlass, zum Beispiel bei „Feuerwehrfest 2027“. Zur Wahl stehen 51 Anlässe für Feste und Feiern und 10 für Reisen. Der Anlass bestimmt Hintergrund, Farbe und passende Aufgaben, alles lässt sich ändern.

Gäste können ab 12 Stunden vor Beginn hochladen und standardmäßig noch 14 Tage nach dem Ende.

<a name="einladen"></a>
### Gäste einladen
Unter „Gäste“, „Einladen“ stehen QR-Code und Link. „Verschicken“ öffnet eine fertige Nachricht mit Termin, Ort und Link. Du kannst sie ändern und dann senden:

- **Teilen:** öffnet das Teilen-Menü deines Handys mit allen Messengern. Das geht nur über eine https-Adresse.
- **WhatsApp, E-Mail, SMS, Telegram:** öffnet die jeweilige App mit der Nachricht. Am Computer startet „E-Mail“ dein Mailprogramm.
- **Kopieren:** Text oder nur den Link, für jede andere App.

**Codewort:** Ist eines gesetzt, müssen neue Gäste es einmal eingeben. Es steckt nicht im Link. Wer den Link weitergibt, gibt also nicht automatisch den Zugang weiter.

<a name="einladungskarte"></a>
### Einladungskarte
Es gibt 19 Layouts für Feste und 8 für Reisen. Oben stehen die, die zu deinem Motto passen, zum Beispiel Lichterkette zum Sommerfest, Blätterkranz zur Hochzeit, Kugeln zu Weihnachten oder Feuerwerk zu Silvester. „Motiv zum Anlass“ zeigt das Bild deines Anlasses. Unter „Motto“ wählst du für die Karte ein anderes. Zu jedem Motto gibt es Textvorschläge.

**Foto-Hinweis:** Unten auf der Karte steht, dass fotografiert und gefilmt wird. Wer nicht aufs Bild möchte, soll es direkt sagen oder einen Admin bitten, Bilder zu löschen. Den Text kannst du ändern oder ausschalten. Bei Reisen ist er zunächst aus.

**Verschicken:** Auf dem Handy schickt „Karte und Text teilen“ das Bild samt Nachricht. Über die Knöpfe für WhatsApp, E-Mail und Telegram gehen nur Text und Link mit. Speichere die Karte und hänge sie dort an.

**Drucken:**

| Format | Wofür |
|---|---|
| A4 | Aushang |
| A5, zwei pro Blatt | Aufsteller |
| A5 beidseitig | durchsichtige Tischaufsteller |
| A6, vier pro Blatt | Postkarten |
| A6 beidseitig | kleine Aufsteller, Handzettel |
| Tischzelt A6 | steht von allein, einmal falten |
| Klappaufsteller A5 | steht wie ein aufgestelltes Buch |
| QR-Kärtchen, zehn pro Blatt | für jeden Platz am Tisch |
| Foto-Hinweis | Aushang für den Eingang |
| A3 | Plakat |

Bei zweiseitigen Formaten wählst du die Rückseite: eine Anleitung mit großem QR-Code oder dieselbe Karte noch einmal. Auf die Anleitung passt auch ein WLAN-Code, mit dem sich Handys ohne Tippen verbinden.

> Stelle im Druckfenster die Ränder auf „Keine“ und die Skalierung auf 100 %. „Als PDF speichern“ geht dort auch, zum Beispiel für den Copyshop.

<a name="vorschau"></a>
### Gästeansicht testen
„Gästeansicht“ oben rechts zeigt die App in einem Fenster, so wie deine Gäste sie sehen. Daneben steht ein QR-Code, mit dem du alles auf dem eigenen Handy ausprobierst. Machst du dabei mit, erscheinst du als Gast. In der Gästeliste kannst du dich wieder entfernen.

In Home Assistant geht die Vorschau nicht im Fenster. Nimm dort den QR-Code oder „Großes Fenster“.

<a name="gaesteliste"></a>
### Gästeliste
Sie zeigt, wer wie viele Bilder und Punkte hat. Die meisten Bilder bringen die Krone. Entfernst du einen Gast, werden auch alle seine Bilder endgültig gelöscht.

**Gast kommt nicht mehr hinein:** Hat jemand seine Browserdaten gelöscht, gibt er seinen alten Namen ein und tippt auf „Ja, das bin ich“. Du bekommst die Anfrage und bestätigst sie. Frage im Zweifel nach, bevor du auf „Ja“ tippst.

<a name="einstellungen"></a>
### Einstellungen der Veranstaltung
- **Hochladen:** automatisch nach Termin, immer offen oder geschlossen
- **Galerie offen bis:** danach sehen Gäste nichts mehr, du schon
- **Herunterladen:** für Gäste erlauben oder verbieten
- **Speicher höchstens** und **Bilder je Gast höchstens:** begrenzen neue Bilder
- **Automatisch löschen am:** löscht an diesem Tag die ganze Veranstaltung mit allen Originalen. Nur die Hauptverwaltung kann das einstellen, frühestens sieben Tage nach dem Ende. Verschiebst du den Termin nach hinten, wandert die Frist mit.

## Bilder und Programm

<a name="bilder-freigeben"></a>
### Bilder ansehen und freigeben
In der Galerie filterst du nach Auffällig, Unscharf, Freigeben, Favoriten, Ab 18 und Ausgeblendet. In der Großansicht kannst du ein Bild freigeben, ausblenden, löschen, drucken oder auf den Fernseher schicken.

Mit „Bilder erst freigeben“ in den Einstellungen sieht niemand ein neues Bild, bevor du zustimmst.

**Reihenfolge:** Es zählt das Aufnahmedatum aus der Datei. Fehlt es, zum Beispiel bei Bildern aus WhatsApp, gilt das Dateidatum.

<a name="bilderfilter"></a>
### Filter für anstößige Bilder
Jedes neue Foto und Video wird auf deinem Server geprüft, kein Bild geht ins Internet. Erkennt der Filter eine Nacktaufnahme, bleibt sie überall unsichtbar, bis ein Admin sie freigibt. Fällt die Prüfung aus, werden neue Bilder zurückgehalten.

- **An:** erkennt Nacktaufnahmen
- **Streng:** auch freie Oberkörper, mit mehr Fehlalarmen
- **Aus:** keine Prüfung

> Kein Filter ist vollkommen. Er erkennt keine Gewalt, Gesten, Texte oder Symbole. Wer sichergehen will, schaltet zusätzlich „Bilder erst freigeben“ ein.

<a name="doppelte"></a>
### Doppelte und unscharfe Bilder
Dasselbe Bild gibt es nur einmal, egal wer es schickt. Ähnliche Serienbilder liegen als Stapel in der Galerie, das beste oben. Slideshow und Film zeigen nur dieses. Unscharfe Fotos warten unter „Unscharf“ auf dein Okay.

<a name="altersfreigabe"></a>
### Altersfreigabe
Eine Veranstaltung kann ab 12, 16 oder 18 Jahren gelten. Gäste bestätigen ihr Alter selbst, das ist keine echte Prüfung. Einzelne Bilder mit „ab 18“ erscheinen nur bei Gästen, die 18 bestätigt haben, und nie auf dem Fernseher oder im Film.

<a name="slideshow"></a>
### Slideshow auf dem Fernseher
1. Öffne auf dem Fernseher oder dem Gerät, das du spiegelst, die Adresse der Knipsrunde mit `/tv` am Ende.
2. Gib den Code, der dort erscheint, in der Verwaltung unter „Slideshow“ ein.

Oder starte die Slideshow auf einem Mac oder iPad und spiegle es per AirPlay. Mit der Fernbedienung in der Verwaltung blätterst du, pausierst oder zeigst die Rangliste. Gäste sehen dieselben Bilder auf Wunsch auf dem Handy.

**Challenges mit Uhrzeit:** Unter „Slideshow“ siehst du den Ablauf: was gerade läuft, was als Nächstes kommt und was vorbei ist. Ist eine Challenge dran, blendet der Fernseher um und bleibt bis zum Ende des Countdowns dabei. Er zeigt die Aufgabe, die Restzeit und die Bilder, die dazu hereinkommen.

- **Vorher groß ankündigen:** auf Wunsch 15, 30 oder 60 Sekunden vor dem Start.
- **Danach das Ergebnis zeigen:** wer bei dieser Challenge dabei war, mit Punkten und Zeit. Bei gleichen Punkten steht vorn, wer schneller war. Der Pokal in der Liste zeigt ein Ergebnis noch einmal.
- **Zurück zur Slideshow:** beendet die Anzeige früher, die Challenge läuft trotzdem weiter.
- Schaltest du „Ganzer Bildschirm bis zum Ende“ aus, läuft nur ein kleiner Countdown über den Bildern.

<a name="challenges"></a>
### Challenges
Kleine Fotoaufgaben mit Punkten, zum Beispiel „Selfie mit dem Gastgeber“. Nimm eine Vorlage oder schreibe eigene. Entwürfe sehen nur Admins. Als Blitz-Challenge läuft eine Aufgabe gegen die Uhr und erscheint groß auf dem Fernseher.

**Zu einer bestimmten Uhrzeit:** Schalte beim Bearbeiten „Zu einer bestimmten Uhrzeit“ ein, zum Beispiel 22:00 Uhr „Fotos vom Buffet“ oder 0:00 Uhr „Dem Geburtstagskind gratulieren“.

- **Start:** Die Aufgabe beginnt von selbst. Gäste sehen den Countdown in der App, auf dem Fernseher erscheint sie groß. Zehn Minuten vorher kündigt die App sie an, fünf Minuten vorher der Fernseher.
- **Extrapunkte:** Wer im Countdown knipst, bekommt sie zusätzlich. Es zählt, wann das Bild geteilt wird.
- **Danach weiter möglich:** Nach dem Countdown gibt es noch die normalen Punkte. Sonst ist die Aufgabe beendet.
- **Bis dahin geheim:** Gäste sehen vorher nur „Überraschung“ und die Uhrzeit.
- **Ideen mit Uhrzeit:** Vorschläge passend zum Anlass, die Zeiten kannst du anpassen.

Verschiebst du eine geplante Feier, wandert der Zeitplan mit. Eine Nachricht aufs gesperrte Handy schickt die App nicht. Ein Fernseher oder eine kurze Ansage hilft, damit es alle mitbekommen.

<a name="fotobox"></a>
### Fotobox
Ein Tablet wird zur Fotobox mit Countdown. Scanne den QR-Code unter „Fotobox“ mit dem Tablet, oder öffne dort `/box` und gib Code und PIN ein. Beenden geht nur mit der PIN.

- Die Kamera funktioniert nur über eine https-Adresse.
- Damit niemand die Seite verlässt: am iPad „Geführter Zugriff“ einschalten, auf Android die App anpinnen.
- „Neue PIN“ meldet alle Tablets ab.

**Rahmen und Filter:** In der Verwaltung unter „Fotobox“ hakst du an, was die Gäste wählen dürfen. Zur Wahl stehen acht Rahmen (Farbe der Feier, Sofortbild, Filmstreifen, Gold, Konfetti, Herzen, Schnee und ohne) und sieben Filter (Original, Schwarz-Weiß, Warm, Kühl, Knallig, Retro und Sepia).

- **Fest vorgeben:** Lass nur eins angehakt. Dann sehen die Gäste dafür keinen Knopf.
- **Damit geht es los:** legt fest, was eingestellt ist. Nach jedem Bild springt die Fotobox darauf zurück.
- Gäste sehen Rahmen und Filter schon in der Vorschau und können sie nach dem Foto noch wechseln. Name und Datum der Feier stehen auf jedem Rahmen.

Änderungen kommen sofort am Tablet an.

<a name="drucker"></a>
### Fotodrucker
Der Server druckt selbst, ohne Treiber. Der Drucker braucht AirPrint oder IPP, muss JPEG annehmen und im selben Netz erreichbar sein. Trage unter „Server“ seine IP-Adresse ein, prüfe die Verbindung und drucke eine Testseite. Ist das Papier leer, warten die Bilder.

<a name="film"></a>
### Erinnerungsfilm und Download
Der Film fügt Fotos und Videos in der richtigen Reihenfolge zusammen. Du bestimmst die Dauer je Bild und ob nur Favoriten vorkommen. Gäste sehen ihn erst, wenn du ihn freigibst.

Unter „Bilder herunterladen“ bekommst du alles als ZIP oder nur eine Auswahl.

<a name="fotobuch"></a>
### Fotobuch drucken lassen
Unter „Bilder“, „Fotobuch“ wählst du eure besten Bilder aus, siehst einen Entwurf und sicherst ihn als PDF. Wo du drucken lässt, entscheidest du.

1. **Bilder auswählen.** Vorgeschlagen werden Favoriten und Bilder mit Herzen, gut über die Zeit verteilt. Doppelte, unscharfe und zurückgehaltene bleiben draußen. Die Auswahl siehst du direkt darunter, ein Tipp nimmt ein Bild dazu oder lässt es weg.
2. **Entwurf ansehen.** Wähle Titel, Format und wie viele Bilder auf eine Seite sollen. Du blätterst durch das ganze Buch. „Entwurf als PDF“ speichert es zum Abstimmen, als Vorlage oder für den Druck zu Hause und im Copyshop.
3. **Bilder für den Druck laden.** Du bekommst eine ZIP-Datei mit JPEG-Fotos in voller Größe, der Reihe nach nummeriert, und eine Textdatei mit Bildunterschriften, bei Reisen auch mit Orten und Notizen.
4. **Drucken lassen.** ZIP entpacken, beim Anbieter ein Buch im gleichen Format anlegen und den Ordner „Fotos“ hochladen. Nach Dateiname sortieren, dann stimmt die Reihenfolge.

| Format | Maße in cm |
|---|---|
| Quadrat | 15 × 15, 21 × 21, 30 × 30 |
| Quer | 19 × 15, 28 × 21, 38 × 29 |
| Hoch | 21 × 28, 28 × 36 |

**Vor dem Bestellen vergleichen:** Format, höchste Seitenzahl, Papier, Bindung, Lieferzeit und den Preis samt Versand. Die Maße weichen je nach Anbieter um einige Millimeter ab.

**Fertige PDF-Seiten:** Manche Anbieter nehmen sie an. Prüfe vorher die Vorgaben zu Maßen und Seitenzahl. Unter „Für die Druckerei“ lassen sich 3 mm Beschnitt dazuschalten. Den Einband verlangen viele als eigene Datei. Die Bilder im PDF sind auf 200 Punkte je Zoll gerechnet, das reicht zum Ansehen und für einfache Drucke. Für die beste Qualität nimm das Bilderpaket.

**Warum kein Knopf „direkt bestellen“?** So bleibt dir die freie Wahl, und du behältst in der Hand, welche Bilder deinen Server verlassen.

**Sicher bestellen:**

- Aus den Fotos im Paket sind Standort und Gerätedaten entfernt.
- Frage alle, die groß zu sehen sind, bevor du Bücher verschenkst oder verkaufst. Bei Kindern die Eltern.
- Lade Software nur von der Seite des Anbieters oder aus dem App-Store.
- Lösche dein Projekt beim Anbieter, wenn das Buch da ist.

<a name="reise"></a>
### Reise mit Tagebuch
Urlaub und Ferien findest du unter „Reisen“, getrennt von den Veranstaltungen und mit eigenem Aussehen. Tippe dort auf „Planen“ und wähle ersten und letzten Tag. Alle Mitreisenden ergänzen Tag für Tag Bilder, Notizen und Orte. Eine Landkarte zeigt die Route, am Ende entsteht ein Reisebuch, das sich als PDF sichern lässt. In der App der Mitreisenden steht die Reise vorn. Für Einladungen gibt es eigene Karten wie Bordkarte, Reiseroute und Kofferanhänger.

Hast du eine Reise versehentlich als Veranstaltung angelegt, schalte in ihren Einstellungen „Als Reise mit Tagebuch führen“ ein.

> Bei einer Reise sehen alle Mitreisenden, wo die Fotos entstanden sind. Bei anderen Veranstaltungen sehen Gäste keine Standorte.

## Zugang und Netzwerk

<a name="zugang"></a>
### Von unterwegs erreichbar
Ohne Internetadresse geht alles nur in deinem WLAN. Unter „Server“ wählst du den Weg nach draußen:

| Weg | Du brauchst | Am Router ändern |
|---|---|---|
| Tailscale, eingebaut | kostenloses Konto | nichts |
| Cloudflare-Tunnel | eigene Domain bei Cloudflare | nichts |
| Synology-NAS | kostenlose Adresse von Synology | Port 443 freigeben |
| UGREEN, Raspberry Pi, Mini-PC | kostenlosen DDNS-Namen | Port 443 freigeben |
| Home Assistant | Cloudflared oder Nginx Proxy Manager | je nach Weg |

Schritt-für-Schritt-Anleitungen stehen dort zu jedem Weg. „Jetzt prüfen“ testet Adresse, Verschlüsselung und Ziel. „Mit dem Handy testen“ zeigt, ob es auch aus dem Mobilfunknetz klappt.

Der kostenlose Tarif von Tailscale gilt nur für nicht kommerzielle Nutzung. Schalte dort beim Gerät „knipsrunde“ einmal „Disable key expiry“ ein, sonst endet die Verbindung nach etwa einem halben Jahr.

**Internet ausgefallen?** Hänge im Heimnetz einmal `?lokal=1` an, zum Beispiel `http://<IP-des-Servers>:8430/admin?lokal=1`.

<a name="netzwerk"></a>
### WLAN, Gäste-WLAN, VLAN und Firewall
Feierst du ohne Internetadresse, müssen deine Gäste im selben Netz sein wie der Server. Mobile Daten reichen nicht.

**Gäste-WLAN:** Es trennt Gäste absichtlich von deinem Heimnetz, auch vom Server. Es gibt drei Lösungen:

1. **Internetadresse einrichten.** Der einfachste und sicherste Weg. Gäste bleiben im Gäste-WLAN, dein Heimnetz bleibt zu.
2. **Eine Ausnahme in der Firewall.** Für Router mit VLANs und eigenen Regeln, zum Beispiel UniFi, OPNsense oder MikroTik.
3. **Den Server ins Gästenetz stellen.** Nur mit einem eigenen kleinen Rechner für die Knipsrunde. Ein NAS mit privaten Daten gehört nicht dorthin.

**Die Regel für Weg 2:**

| Feld | Wert |
|---|---|
| Aktion | Erlauben |
| Von | Gäste-Netz (VLAN der Gäste) |
| Nach | IP-Adresse des Servers, nur dieses eine Gerät |
| Protokoll und Port | TCP 8430 |
| Reihenfolge | vor der Regel, die Gäste vom Heimnetz aussperrt |
| Rückrichtung | nur Antworten auf bestehende Verbindungen |

- Gib dem Server im Router eine feste IP-Adresse.
- Nutze die IP-Adresse. Namen wie „nas.local“ funktionieren über Netzgrenzen hinweg meist nicht.
- Lass die Trennung der Gäste untereinander eingeschaltet. Sie stört nicht, wenn der Server per Kabel angeschlossen ist.
- Steht der Fotodrucker in einem anderen Netz als der Server, braucht er eine eigene Regel: vom Server zum Drucker, meist TCP 631.
- Viele einfache Router, auch die FRITZ!Box, kennen für ihr Gäste-WLAN keine solche Ausnahme. Nimm dann Weg 1.

**Teste es vor der Feier:** Handy ins Gäste-WLAN, mobile Daten aus, QR-Code scannen. Danach prüfen, dass andere Geräte wie dein NAS von dort nicht erreichbar sind.

> Ohne https gehen im WLAN die Kamera der Fotobox und Passkeys nicht. Knipsen und Hochladen mit dem Handy geht.

## Sicherheit

<a name="regeln"></a>
### Die zehn Sicherheitsregeln
1. **Nie Port 8430 am Router freigeben.** Passwort und Bilder wären sonst unverschlüsselt unterwegs. Von außen nur über https.
2. **Gutes Passwort oder Passkey.** Mindestens 12 Zeichen, nirgends sonst benutzt. Am besten auf zwei Geräten einen Passkey.
3. **Codewort setzen,** wenn der Link in großen Gruppen landet. Sage es getrennt vom Link.
4. **Admins sparsam einladen** und nach der Feier wieder entfernen.
5. **Geräte-Codes und persönliche Links nicht weitergeben.** Wer sie hat, ist angemeldet.
6. **Gäste vom Heimnetz trennen.** Gäste-WLAN plus Internetadresse, oder nur die eine Firewallregel aus dem Kapitel Netzwerk.
7. **Updates einspielen.** Vorher das Änderungsprotokoll lesen und die Daten sichern.
8. **Datenordner sichern,** am besten zusätzlich an einem zweiten Ort.
9. **Aufräumen.** Galerie befristen und alte Veranstaltungen löschen, wenn du die Bilder gesichert hast.
10. **Gäste informieren,** dass Bilder gespeichert und gezeigt werden. Der Foto-Hinweis auf Karte und Aushang hilft dabei. Bilder von Personen, die das nicht möchten, löschst du.

<a name="rollen"></a>
### Wer darf was?
| | Hauptverwaltung | Admin einer Veranstaltung | Gast | Fernseher und Fotobox |
|---|---|---|---|---|
| Bilder ansehen | alle | seine Veranstaltung | freigegebene | freigegebene |
| Bilder freigeben, löschen | ja | seine Veranstaltung | nur eigene löschen | nein |
| Einstellungen ändern | ja | seine Veranstaltung | nein | nein |
| Veranstaltung anlegen, löschen | ja | nein | nein | nein |
| Admins, Drucker, Server | ja | nein | nein | nein |

**Admin einladen:** Unter „Gäste“, „Admins“ erstellst du einen Link. Er gilt einmal und sieben Tage. Das Passwort legt die Person selbst fest. Entfernst du sie, endet der Zugang sofort.

In Home Assistant sind alle Admins von Home Assistant hier Hauptverwaltung. Benutzer ohne Adminrechte sehen die Verwaltung nicht.

<a name="schutz"></a>
### So schützt die App deine Bilder
- Bilder bekommt nur, wer als Gast, Admin oder verbundener Fernseher angemeldet ist. Die Adresse eines Bildes allein reicht nicht.
- Für Downloads und AirPlay gibt es Links mit Unterschrift. Sie gelten höchstens zwei Tage, beim QR-Code der Fotobox sieben Tage.
- Passwörter werden nur verschlüsselt als Prüfwert gespeichert. Falsche Anmeldungen werden gebremst.
- Heikle Änderungen verlangen eine frische Bestätigung mit Passwort oder Passkey.
- Bilder aus der Galerie enthalten beim Herunterladen keinen Standort. Die Originale mit allen Angaben bekommen nur Admins und wer sie hochgeladen hat.
- Der eingebaute Zugang über Tailscale gibt nur die Knipsrunde frei, nicht dein Netz.
- Die App lädt nichts von fremden Diensten nach und sendet keine Nutzungsdaten. Ausnahme: Bei Reisen holt der Server Kartenbilder von OpenStreetMap.

<a name="anmeldung"></a>
### Passwort, Passkeys und Geräte
Unter „Anmeldung“ änderst du Passwort und E-Mail, legst Passkeys an und siehst alle angemeldeten Geräte.

**Passkey:** Er braucht die https-Adresse. Der Assistent zeigt für das Handy einen QR-Code. Wo der Passkey landet, bestimmt dein Passwort-Manager: In Apple Passwörter, Google, 1Password oder Bitwarden gilt er auf allen deinen Geräten, bei Windows Hello meist nur an diesem PC.

„Über das Internet nur mit Passkey“ sperrt das Passwort von außen.

<a name="notfall"></a>
### Wenn etwas passiert ist
**Handy oder Laptop verloren:** Unter „Anmeldung“ das Gerät abmelden, seinen Passkey löschen und das Passwort ändern. Das meldet alle anderen Geräte ab.

**Passwort vergessen:** Lege im Datenordner eine Textdatei `neues-passwort.txt` an, in der nur das neue Passwort steht, mindestens 8 Zeichen. Melde dich damit an. Die Datei verschwindet von selbst, alle Geräte werden abgemeldet.

**Link in falsche Hände geraten:** Setze ein Codewort. Es gilt für neue Gäste. Wer schon drin ist und nicht dazugehört, wird in der Gästeliste entfernt.

**Unerwünschtes Bild:** In der Großansicht ausblenden, dann ist es sofort überall weg. Danach in Ruhe löschen.

**Bild fälschlich gelöscht:** Gelöschte Bilder sind endgültig weg. Hole sie aus deiner Sicherung.

<a name="datenschutz"></a>
### Datenschutz und Impressum
Du betreibst die App und bist für die Bilder verantwortlich. Rein private Feiern sind meist von den Pflichten ausgenommen. Bei Vereinen, Firmen und öffentlichen Veranstaltungen brauchst du in der Regel Impressum und Datenschutzhinweise. Der Assistent erstellt beide aus ein paar Fragen.

- Frage Eltern, bevor Bilder von Kindern geteilt werden.
- Lösche Bilder, wenn jemand darum bittet.
- Setze eine Löschfrist.
- Der Foto-Hinweis auf der Karte informiert. Er ersetzt nicht die Einwilligung, wenn du Bilder veröffentlichst.

Das ist eine Hilfe und keine Rechtsberatung.

## Server und Daten

<a name="daten"></a>
### Wo liegen die Bilder?
Alles liegt im Datenordner (`data`, bei Home Assistant `share/knipsrunde`). Die Originale stehen im Unterordner `archiv`, sortiert nach Jahr und Veranstaltung. Kopieren ist erlaubt, umbenennen oder verschieben nicht, sonst findet die App sie nicht mehr.

Wer den Ordner öffnen darf, sieht alle Bilder, auch zurückgehaltene. Gib ihn im Netzwerk nicht für andere frei.

<a name="sicherung"></a>
### Sichern und wiederherstellen
1. App kurz stoppen.
2. Den ganzen Datenordner kopieren.
3. App wieder starten.

Zum Wiederherstellen legst du den Ordner an dieselbe Stelle zurück. Einmal am Tag sichert die App zusätzlich ihre Datenbank im Unterordner `sicherung`. Das ersetzt keine Sicherung der Bilder.

<a name="update"></a>
### Aktualisieren
Bei Docker: `docker compose pull && docker compose up -d` oder „Aktualisieren“ in der Docker-App deines NAS. Bei Home Assistant: auf „Aktualisieren“ tippen. Sichere vorher deine Daten.

<a name="probleme"></a>
### Wenn etwas hakt
| Problem | Lösung |
|---|---|
| Gäste können die Seite nicht öffnen | Sind sie im richtigen WLAN? Siehe Netzwerk. Sonst unter „Server“ auf „Jetzt prüfen“ tippen |
| Alter QR-Code geht nicht mehr | Nach einer neuen Adresse Karten neu drucken und verschicken |
| Kamera der Fotobox bleibt schwarz | https-Adresse benutzen und Kamera im Browser erlauben |
| Video steht auf „Wird vorbereitet“ | Videos werden nacheinander umgewandelt, das dauert je nach Gerät |
| Speicher voll | Unter 5 GB freiem Platz nimmt die App nichts mehr an. Alte Veranstaltungen sichern und löschen |
| Drucker antwortet nicht | Eingeschaltet, im Netz, feste IP-Adresse? Testseite unter „Server“ drucken |
| „Ordner nicht beschreibbar“ | `PUID` und `PGID` in der Compose-Datei anpassen |

## Für Gäste

<a name="gast-start"></a>
### Mitmachen
1. Scanne den QR-Code auf der Einladung oder öffne den Link.
2. Trage deinen Namen ein, wenn nötig auch das Codewort.
3. Knipse direkt in der App oder wähle Bilder aus deiner Mediathek.

**Seite öffnet sich nicht?** Frage nach dem WLAN der Feier und schalte mobile Daten kurz aus.

<a name="gast-bilder"></a>
### Deine Bilder
Fotografiere nur, wer einverstanden ist, und frage bei Kindern die Eltern. Alle Gäste sehen deine Bilder, wenn sie freigegeben sind, auch auf dem Fernseher. Eigene Bilder kannst du in der Großansicht jederzeit löschen. Steht dort „Wartet auf Freigabe“, sieht es noch ein Mensch an.

Bist du auf einem Bild und möchtest das nicht, sag es direkt oder bitte den Gastgeber oder einen Admin, es zu löschen.

<a name="gast-wieder"></a>
### Später wiederkommen
Auf demselben Handy genügt der Link. Lege die Seite über das Menü auf den Home-Bildschirm, dann bleibst du auch angemeldet, wenn du deine Browserdaten löschst. Für ein anderes Gerät gibt es im Menü deinen persönlichen Link. Gib ihn nicht weiter.

# 3.5.0

- Neu: Bericht für jede Veranstaltung und Reise, unter „Bilder“. Verlauf mit Höhepunkt, beliebteste Bilder, Challenges, Vergleich mit früheren Feiern, zum Drucken, als PDF und als Tabelle für Excel
- Neu: Blickwinkel. Der Bericht findet Momente, die mehrere Gäste gleichzeitig geknipst haben, und zeigt sie nebeneinander
- Neu: Auszeichnungen zum Vorlesen, zum Beispiel „Nachteule“ und „Eisbrecher“
- Schneller: Die App lädt ihre Bausteine gleichzeitig statt nacheinander. Landkarte und Editor laden erst, wenn sie gebraucht werden
- Schneller: Große Galerien in der Verwaltung öffnen sich sofort. Gezeigt werden 120 Bilder, weitere auf Knopfdruck
- Schneller: Herzen und Beitritte warten nicht mehr auf die Festplatte. Hochgeladene Bilder sind weiterhin sofort gesichert
- Gäste-App: kompakterer Kopf, alle Filter passen nebeneinander
- Übersicht: Nach der Feier stehen Bericht und Film oben, die Laufzeit weiter unten
- Vorlage für Datenschutzhinweise erwähnt den Bericht. Bereits gespeicherte Texte ändern sich nicht

# 3.4.1

- „Knipsen“ liegt jetzt in der Mitte der Leiste, zwischen den Bildern und den Challenges. Links und rechts bleiben wählbar

# 3.4.0

- Neu: Mit einer Hand knipsen. Die Knöpfe zum Aufnehmen liegen auf Wunsch links oder rechts, dort, wo der Daumen sie erreicht. Umschalten nach dem Tippen auf „Knipsen“ oder im Menü, jedes Handy merkt sich seine Einstellung

# 3.3.1

- Behoben: Nach einer Übertragung an AirPlay oder Chromecast fielen die tägliche Sicherung der Datenbank und das automatische Löschen aus, bis die App neu startete
- Protokoll und Diagnose: Jede Meldung nennt ihre Version, und nach einem Update beginnt die Anzeige bei null
- Protokoll und Diagnose: Gescheiterte Zwischenversuche bei AirPlay, die Suche nach Bildschirmen und langsames Mobilfunknetz beim Hochladen zählen nicht mehr als Fehler des Servers

# 3.3.0

- Neu: „Geräte und Verbindungen“ unter „Server“. Alle Bildschirme, Fotoboxen und Gäste auf einer Karte, getrennt nach Heimnetz und Internet, mit Antwortzeit, Tempo und Hinweisen auf Probleme
- Neu: Auslastung des Servers mit Balken bis zum Limit: Prozessor, Arbeitsspeicher, Speicherplatz, Reaktion, Übertragungen und Bilder in Arbeit
- Neu: Geräte von dort aus trennen, umziehen und zuordnen, auch Bildschirme, die noch auf ihren Code warten
- Neu: Karte der Gäste in jeder Veranstaltung und Reise
- Neu: Laufzeit steuern. Restzeit ansehen, jetzt starten, pausieren, verlängern und vorzeitig beenden
- Neu: Admins vergeben Extrapunkte oder ziehen welche ab, mit Grund und Verlauf
- Neu: Unter „Slideshow“ steht, welches Gerät schon eine andere Veranstaltung nutzt. Wer zuerst verbunden ist, behält es
- Neu: Passkey unter „Anmeldung“ direkt für dieses Gerät oder per QR-Code für das Handy, auch in Home Assistant
- Neu: Uhr bei der Einrichtung von Tailscale und eine Meldung, sobald das Zertifikat ausgestellt ist
- Neu: Protokoll und Diagnose auch bei Veranstaltungen und Reisen, mit Angabe, welche betroffen ist
- Fotobox: Wer vorher Gast war, landete ohne https und damit ohne Kamera. Gast und Fotobox haben jetzt getrennte Anmeldungen
- Fotobox: startet immer mit der Frontkamera, in der Verwaltung auf Rückkamera umstellbar
- Fotobox: Nach Standby, Anruf oder Netzwechsel verbinden sich Kamera, Hochladen und Live-Verbindung auf iPhone, iPad und Android neu
- Bessere Größen auf Handy, Tablet und sehr großen Bildschirmen
- Sicherheit: minimatch aktualisiert

# 3.2.1

- Behoben: Manche Fernseher, zum Beispiel mit Fire TV, blieben beim Senden auf der Ladeanzeige stehen. Sie bekommen jetzt fertige Filme von einigen Minuten, die nacheinander laufen. Neue Bilder erscheinen dort im nächsten Film
- „Slideshow läuft“ erscheint erst, wenn der Fernseher die Übertragung wirklich annimmt

# 3.2.0

Fasst alles seit 3.0.1 zusammen:

- Neu: Der Server sendet die Slideshow selbst an Apple TV, AirPlay-Fernseher, Chromecast und Google TV. Das geht aus jedem Browser, auch Chrome und Edge unter Windows
- Neu: Bildschirme im Heimnetz suchen, einmal mit PIN koppeln, danach genügt ein Tipp
- Neu: Fernbedienung auch für direkt angesteuerte Fernseher
- Neu: Übertragungen gehen nach einem Neustart oder Update von selbst weiter
- Handbuch, README, Touren und die Anleitung für Home Assistant sind auf diesem Stand, mit neuen Bildern

# 3.1.9

- Neu: Die Fernbedienung wirkt auch auf Chromecast, Apple TV und AirPlay-Fernseher: blättern, anhalten, Rangliste, Challenges und einzelne Bilder zeigen
- Direkt angesteuerte Geräte zählen als verbundene Bildschirme

# 3.1.8

- Behoben: Manche Apple TVs hielten die Slideshow direkt nach dem Start an

# 3.1.7

- Behoben: Aktuelle Apple TVs (ab tvOS 26.6) koppelten sich, zeigten aber kein Bild
- Neu: Fernseher wie Fire TV, die den Live-Strom ablehnen, bekommen einen durchgehenden Film. Die Knipsrunde merkt sich je Gerät, was funktioniert
- Laufende Übertragungen gehen nach einem Neustart oder Update von selbst weiter
- Meldungen am Bildschirm nennen den wahren Grund, das Protokoll zeigt jeden Schritt

# 3.1.2

- Behoben: Fire TV und andere AirPlay-Fernseher brachen die Übertragung sofort ab
- Koppeln und Senden ist jetzt ein Schritt: PIN eingeben, dann startet die Slideshow
- Anleitung für Fire TV Sticks über den Silk-Browser

# 3.1.1

- Behoben: Fire TV erschien bei der Suche zusätzlich als Chromecast

# 3.1.0

- Neu: Slideshow vom Server direkt an Chromecast und Google TV senden, ohne Skripte von Google
- Neu: Apple TV und AirPlay-Fernseher steuert der Server jetzt selbst an. Das geht aus jedem Browser, auch Chrome und Edge unter Windows. Einmal mit PIN koppeln, danach genügt ein Tipp
- Neu: Bildschirme im Heimnetz suchen oder per IP-Adresse eintragen, unter „Slideshow“
- Behoben: „An Fernseher senden“ konnte den Videostrom nicht an Chromecast übergeben

# 3.0.1

- Handbuch mit Bildschirmfotos, auf Deutsch und Englisch. Antippen vergrößert sie
- Neu im Handbuch: „So läuft eine Feier ab“ in zehn Schritten mit Bildern, alles Neue in Version 3 und eine vollständige Liste aller Funktionen
- Mehr Hilfe zu Aktualisierung, Benachrichtigungen, AirPlay und langsamen Uploads
- Die kurzen Anleitungen in sechs weiteren Sprachen erklären Benachrichtigungen und Datenvolumen, ebenfalls mit Bildern
- Behoben: Falsch übersetzte und klein geschriebene Überschriften in der englischen Verwaltung

# 3.0.0

- Neu: Editor für eigene Einladungskarten, QR-Kärtchen, Aushänge, Fotobücher und Fotobox-Rahmen. Texte, Fotos, Formen, 61 Motive, sieben Schriften und Muster, mit Finger, Maus und Tastatur. Jede Vorlage lässt sich als Start nehmen
- Neu: Zwölf Übergänge für Slideshow und Erinnerungsfilm, dazu „Zufällig“
- Neu: Slideshow direkt an AirPlay-Fernseher und Apple TV senden, ohne das Handy zu spiegeln
- Neu: Raspberry Pi 5 als Anzeige, Server oder beides. Die App erstellt die fertigen Dateien für die Speicherkarte
- Neu: Der Zugang von außen ist nur noch offen, solange eine Veranstaltung ihn braucht. Ohne geplante Veranstaltung schließt er von selbst. Einstellbar unter „Server“
- Neu: Bei Tailscale abmelden, auf Knopfdruck oder von selbst nach der letzten Veranstaltung. Verwaltung von unterwegs lässt sich sperren
- Neu: Gäste per Schalter zum Admin machen, ohne Passwort. Alter und Namen von Gästen in der Gästeliste berichtigen
- Neu: Push-Meldungen, wenn eine Challenge startet oder rund um die Feier etwas ansteht. Gäste werden beim ersten Beitritt gefragt und können sie jederzeit abschalten
- Neu: Von selbst umschalten zwischen WLAN und Internetadresse, etwa wenn Gäste das WLAN verlassen oder das Internet ausfällt. Unterwegs weist die App auf das Datenvolumen hin und fragt vor großen Uploads
- Neu: Anzeige, wie Gäste verbunden sind und wie viele Daten sie übertragen
- Neu: Protokoll mit Messwerten und Diagnose zum Herunterladen, ohne Namen und Bilder
- Schneller: Beim Laden wird nur noch etwa ein Achtel der Datenmenge übertragen, das Ansichtsbild eines Fotos ist rund neunmal so schnell berechnet
- Der Bildschirm merkt sich seine Feier und macht nach einem Stromausfall ohne neuen Code weiter
- Wichtig nach dem Update: Von unterwegs sind Veranstaltungen, die länger als 30 Tage vorbei sind, nicht mehr erreichbar. Das änderst du unter „Server“, „Wann ist der Zugang offen?“

# 2.9.0

- Neu: Selbst mitfeiern. Admins sind mit einem Tipp als Gast dabei, ohne QR-Code, Codewort und zweite Anmeldung
- Auf jedem Gerät, auf dem du in der Verwaltung angemeldet bist, bist du derselbe Gast. Bist du schon als Gast dabei, wählst du dich aus und behältst deine Bilder

# 2.8.1

- Neu: Sprache selbst wählen, unter „Anmeldung“, in der Hilfe, beim Mitmachen und im Menü der Gäste
- Neu: Hinweis auf das GitHub-Projekt in der App
- Behoben: „Lizenzen“ zeigte in Home Assistant eine Fehlermeldung

# 2.8.0

- Neu: Geführte Touren zeigen dir direkt in der Verwaltung, wo du was findest, von der Einrichtung bis zum Fotobuch. Start über das Fragezeichen, die Startseite oder die Hilfe
- Neu: Hilfe und Touren gibt es auch auf Französisch, Spanisch, Italienisch, Niederländisch, Polnisch und Türkisch
- Neu: Benutzername statt E-Mail-Adresse beim Anmelden. Eine bisherige E-Mail-Adresse gilt als Benutzername weiter
- Neu: Anzeige, wie gut ein Passwort ist. Sehr schwache nimmt die App nicht mehr an, bestehende gelten weiter
- Neu: Wie die Knipsrunde entstand, was ein Vibecoding-Projekt für dich bedeutet und alle Lizenzen
- Handbuch und README überarbeitet, Liste der verwendeten Bausteine vervollständigt

# 2.7.0

- Neu: Challenges nach Zeitplan. Sie starten zu einer festen Uhrzeit mit Countdown bei allen Gästen und auf dem Fernseher, zum Beispiel um 22 Uhr „Fotos vom Buffet“
- Neu: Extrapunkte für alle, die im Countdown knipsen, auf Wunsch auch bei Blitz-Challenges
- Neu: Aufgaben bis zum Start geheim halten, Ideen mit Uhrzeit passend zum Anlass
- Neu: Die Slideshow zeigt Challenges mit Uhrzeit groß auf dem Fernseher, mit Ankündigung, Countdown und danach dem Ergebnis dieser Challenge. Die Verwaltung zeigt den Ablauf
- Neu: Fotobox mit acht Rahmen und sieben Filtern. Was die Gäste wählen dürfen oder was fest vorgegeben ist, stellst du in der Verwaltung ein
- Neu: Fotobuch als Entwurf ansehen und als PDF sichern, in acht üblichen Formaten
- Die Bilderauswahl fürs Fotobuch steht jetzt direkt im ersten Schritt, die Anleitung gilt für jeden Anbieter
- In Home Assistant stimmt der angezeigte Speicherort der Bilder

# 2.6.0

- Neu: Urlaub und Ferien haben einen eigenen Bereich „Reisen“ mit eigenem Aussehen, Übersicht Tag für Tag, Landkarte und eigenen Karten (Bordkarte, Reiseroute, Kofferanhänger)
- Neu: 13 weitere Einladungskarten nach Motto mit Textvorschlägen. Weihnachten und Silvester sind jetzt getrennt, auch bei den Challenges
- Neu: Einladung verschicken per WhatsApp, E-Mail, SMS, Telegram oder über das Teilen-Menü des Handys, mit Link und Nachricht
- Neu: Drucken als A5 und A6 beidseitig, Tischzelt, Klappaufsteller, QR-Kärtchen und A3. Auf die Rückseite passt eine Anleitung, auf Wunsch mit WLAN-Code
- Neu: Foto-Hinweis auf Karten und als Aushang: Hier wird fotografiert, bitte Rücksicht nehmen
- Neu: Fotobuch-Paket mit Fotos in voller Größe
- Neu: Hilfe mit Suche und komplettem Handbuch samt Sicherheitsregeln, auf Deutsch und Englisch
- Die Gästeansicht öffnet sich in einem Fenster, daneben steht ein QR-Code zum Testen mit dem Handy
- Hinweise für Feiern nur im WLAN: Gäste-WLAN, VLAN und die passende Firewallregel

# 2.5.0

- Neu: Einrichtungs-Assistent in sechs kurzen Schritten: Name, Zugang von unterwegs, Passkeys, Voreinstellungen, Rechtliches, Zusammenfassung. Jeder Schritt lässt sich überspringen und später nachholen
- Neu: Impressum und Datenschutzhinweise entstehen aus ein paar Fragen. Vor dem Veröffentlichen kannst du sie ändern
- Neu: Passkey für Handy und PC per QR-Code, mit Hinweisen zu Passwort-Managern
- Neu: Die App prüft auf Knopfdruck, ob deine Adresse bekannt, verschlüsselt und richtig verbunden ist. Dazu ein Test mit dem Handy im Mobilfunknetz
- Neu: Filter, Freigabe und Löschfrist als Voreinstellung für neue Veranstaltungen. Verschiebst du den Termin nach hinten, wandert die Löschfrist mit
- Behoben: Tailscale bekam kein Zertifikat, weil zwei neue Stammzertifikate von Let’s Encrypt fehlten

# 2.4.2

- Behoben: Über Tailscale kam nie ein Zertifikat zustande, die Adresse blieb bei „wird eingerichtet“ stehen
- Beim Einrichten von Tailscale steht die spätere Adresse sofort da, mit klarem Hinweis, worauf noch gewartet wird
- Fehlt bei Tailscale die Freigabe „HTTPS Certificates“ oder klappt das Zertifikat nicht, nennt die App den Grund
- Anleitungen für Home Assistant mit Cloudflared und Nginx Proxy Manager

# 2.4.1

- Behoben: Die Adresse für unterwegs ließ sich in der Verwaltung nicht einstellen, wenn Tailscale nicht beilag
- Eigene Adresse direkt unter „Server“ eintragen, mit Prüfung und Anleitungen für Cloudflare, Synology, UGREEN, Raspberry Pi und vorhandene Proxys
- Fehlt Tailscale, holt die App es beim Einschalten selbst und vergleicht die Prüfsumme
- Fotodrucker auch unter „Server“ einrichten

# 2.4.0

- Die Verwaltung läuft jetzt in der Seitenleiste von Home Assistant. Wer dort Admin ist, ist auch hier gleich angemeldet. Dafür braucht es einen aktuellen Supervisor (geprüft mit 2026.12)
- Verwaltung neu geordnet: fünf Bereiche statt elf Reiter, Seitenleiste am Rechner, Leiste unten am Handy, nächste Schritte in der Übersicht, eigene Seite für den Server
- Admins einer Veranstaltung sind in der Gäste-App als solche gekennzeichnet und kommen mit „Verwalten“ direkt in die Verwaltung

# 2.3.0

- Neu: „Von unterwegs erreichbar“ unter „Konto und Sicherheit“. Ein Knopf und zwei Bestätigungen bei Tailscale, ohne eigene Domain und ohne Portfreigabe
- Von außen ist nur die Knipsrunde erreichbar, die Ersteinrichtung bleibt im Heimnetz

# 2.2.1

- Impressum und Datenschutzhinweise lassen sich in der Verwaltung hinterlegen, mit Vorlagen
- Kartenhinweis verlinkt auf die Lizenz von OpenStreetMap
- Hinweis zu Marken bei den Lizenzen

# 2.2.0

- Bilder werden nur noch an Gäste, Admins und verbundene Fernseher ausgeliefert
- Speicherlimit je Veranstaltung und höchste Zahl an Bildern je Gast
- Veranstaltungen lassen sich an einem Tag deiner Wahl automatisch löschen
- Kartendienst einstellbar oder abschaltbar
- Tägliche Kopie der Datenbank, die letzten drei bleiben erhalten
- Erste Fassung als Home-Assistant-App

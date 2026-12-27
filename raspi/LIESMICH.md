# Raspberry Pi 5 einrichten

Diese Dateien richten einen Raspberry Pi 5 beim ersten Start fertig ein. Bequemer geht es in der App unter „Server“, „Raspberry Pi 5“.

| Ordner | Aufgabe |
|---|---|
| `anzeige` | zeigt die Slideshow einer Knipsrunde, die woanders läuft |
| `server` | die Knipsrunde läuft auf dem Raspberry Pi |
| `beides` | Server und Slideshow über HDMI in einem Gerät |

1. Im Raspberry Pi Imager „Raspberry Pi 5“, „Raspberry Pi OS (other)“, „Raspberry Pi OS Lite (64-bit)“ wählen und Karte oder SSD beschreiben. Die Anpassungen überspringen.
2. Im passenden Ordner in `network-config` WLAN-Name und Passwort eintragen. Bei Netzwerkkabel den Abschnitt `wifis` löschen. Für `anzeige` zusätzlich in `user-data` die Adresse `http://knipsrunde.local:8430` durch die deiner Knipsrunde ersetzen, sie kommt dreimal vor.
3. Karte neu einstecken und beide Dateien auf das Laufwerk „bootfs“ kopieren, die vorhandenen ersetzen.
4. Karte einsetzen, HDMI und Netzteil anschließen, warten. Er startet einmal neu.

Für `server` und `beides` lädt der Raspberry Pi das fertige Image von GitHub. Liegt `knipsrunde.tar.gz` aus der App mit auf „bootfs“, baut er es stattdessen selbst.

Die Dateien werden aus `public/raspi-dateien.js` erzeugt: `npm run doku`.

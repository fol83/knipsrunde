# Knipsrunde für Home Assistant

## Erste Schritte

1. App installieren und starten. Der erste Start dauert etwas.
2. **Weboberfläche öffnen** anklicken und ein Passwort festlegen. Das geht nur im Heimnetz. Erledige es, bevor du die App von außen erreichbar machst.
3. Eine Veranstaltung planen. Danach siehst du den QR-Code für deine Gäste.

Die Anmeldung ist unabhängig von Home Assistant. Deine Gäste bekommen damit keinen Zugang zu deinem Smart Home.

## Von unterwegs erreichbar

Im Heimnetz läuft alles sofort. Für Gäste mit mobilem Internet und für die Kamera der Fotobox braucht die App eine eigene https-Adresse. Bewährt ist ein Cloudflare-Tunnel:

1. Im Tunnel eine weitere Adresse anlegen, zum Beispiel `knipsrunde.example.org`, Ziel `http://<IP-von-Home-Assistant>:8430`.
2. Diese Adresse mit `https://` in der Konfiguration unter **Öffentliche Adresse** eintragen und die App neu starten.

Gib Port 8430 nicht direkt am Router frei, denn dann wären Passwort und Bilder unverschlüsselt unterwegs.

## Wo liegen die Bilder?

Im freigegebenen Ordner unter `share/knipsrunde`. Die Originale stehen nach Jahr und Veranstaltung sortiert in `archiv`. Benenne dort nichts um.

- **Zugriff:** Wer deine Freigabe `share` öffnen darf, kann alle Bilder sehen, auch zurückgehaltene.
- **Backup:** Ein Home-Assistant-Backup enthält die Bilder nur, wenn du den Ordner `share` mit auswählst. Es kann dadurch sehr groß werden.
- **Deinstallieren:** Der Ordner bleibt erhalten. Lösche ihn von Hand, wenn du die Bilder nicht mehr brauchst.

## Leistung

Videos werden für alle Geräte umgewandelt, und jedes Bild läuft durch den Bilderfilter. Auf einem Raspberry Pi dauert das deutlich länger als auf einem Mini-PC. Plane genug freien Speicher ein.

## Passwort vergessen

In `share/knipsrunde` eine Textdatei `neues-passwort.txt` anlegen, in der nur das neue Passwort steht (mindestens 8 Zeichen), und dich damit anmelden. Die Datei wird dabei gelöscht.

# Knipsrunde für Home Assistant

> **Privates Hobbyprojekt:** zum größten Teil von einer KI geschrieben (Vibecoding), ohne Firma dahinter und ohne Gewähr. Sichere deine Bilder und probiere vor der Feier alles aus.

## Erste Schritte

1. App installieren, **In Seitenleiste anzeigen** einschalten und starten. Der erste Start dauert etwas.
2. In der Seitenleiste **Knipsrunde** öffnen. Du bist als Admin von Home Assistant gleich angemeldet, ein Passwort brauchst du nicht.
3. Ein Assistent führt dich durch die Einrichtung: Name, Zugang von unterwegs, Voreinstellungen und Rechtliches. Jeder Schritt lässt sich überspringen.
4. Eine Veranstaltung planen. Danach siehst du den QR-Code für deine Gäste.

Kurze Touren zeigen dir in der Verwaltung, wo du was findest. Du startest sie auf der Startseite oder über das Fragezeichen. Das ganze Handbuch steht unter **Hilfe**.

## Wer darf was?

- **Admins von Home Assistant** sind Hauptverwaltung und dürfen alles. Entziehst du jemandem dort die Adminrechte, endet auch der Zugang zur Knipsrunde. Ein eigenes Passwort der Knipsrunde gilt davon unabhängig weiter.
- **Andere Benutzer von Home Assistant** sehen die Verwaltung nicht.
- **Admins einer Veranstaltung** lädst du in der Knipsrunde ein (Gäste, Admins). Sie brauchen keinen Zugang zu Home Assistant.
- **Gäste** nutzen nur die Adresse der App und kommen nicht in dein Smart Home.

Willst du die Verwaltung auch ohne Home Assistant öffnen, zum Beispiel direkt aus der Gäste-App, lege unter **Anmeldung** Benutzername und Passwort fest.

## Von unterwegs erreichbar

Im Heimnetz läuft alles sofort. Für Gäste mit mobilem Internet und für die Kamera der Fotobox braucht die App eine https-Adresse. Am einfachsten geht es mit dem eingebauten Zugang über Tailscale, ohne eigene Domain und ohne Änderung am Router:

1. In der Verwaltung **Server** öffnen und bei **Von unterwegs erreichbar** auf **Einschalten** tippen.
2. Bei Tailscale anmelden oder ein kostenloses Konto anlegen und auf „Connect“ tippen.
3. Bei Tailscale erlauben, dass die App im Internet erreichbar ist. Beim ersten Mal dauert es bis zu zehn Minuten, dann zeigen QR-Codes und Links auf die neue Adresse.
4. Bei Tailscale unter „Machines“ beim Gerät `knipsrunde` einmal **Disable key expiry** einschalten. Sonst endet die Verbindung nach etwa einem halben Jahr.

Deine Gäste brauchen kein Konto und keine App. Der kostenlose Tarif von Tailscale gilt nur für nicht kommerzielle Nutzung. Tailscale leitet die Daten verschlüsselt weiter und kann sie nicht mitlesen, begrenzt aber die Geschwindigkeit. Viele Videos auf einmal können deshalb unterwegs länger brauchen als im WLAN.

### Eigene Domain mit der Cloudflared-App

Gut, wenn du eine Domain bei Cloudflare hast. Am Router änderst du nichts.

1. Die App **Cloudflared** installieren und nach ihrer Anleitung mit Cloudflare verbinden. Läuft sie schon, weiter mit Schritt 2.
2. In ihrer Konfiguration unter `additional_hosts` ergänzen und die App neu starten. Einen vorhandenen DNS-Eintrag mit demselben Namen überschreibt sie.

   ```yaml
   - hostname: knipsrunde.example.org
     service: http://<IP-von-Home-Assistant>:8430
   ```

   Nutzt Cloudflared einen Tunnel-Token, trägst du Name und Ziel stattdessen im Dashboard von Cloudflare ein.
3. In der Knipsrunde unter **Server**, **Von unterwegs erreichbar**, **Andere Wege** die Adresse eintragen, dann **Prüfen und speichern**.

### Ohne eigene Domain mit Nginx Proxy Manager

Braucht eine eigene öffentliche IPv4-Adresse. Fehlt sie, nimm Tailscale oder Cloudflare.

1. Einen Namen einrichten, der auf deinen Anschluss zeigt, zum Beispiel mit der App **Duck DNS**.
2. Die App **Nginx Proxy Manager** installieren und im Router die Ports 80 und 443 an Home Assistant weiterleiten.
3. Einen „Proxy Host“ mit diesem Namen anlegen, Ziel `http`, `<IP-von-Home-Assistant>`, Port `8430`. Im Reiter „SSL“ ein neues Zertifikat anfordern und „Force SSL“ einschalten.
4. Die Adresse wie oben in der Knipsrunde eintragen.

Sobald eine eigene Adresse eingetragen ist, ist der Zugang über Tailscale abgeschaltet. Steht sie in der Konfiguration der App unter **Öffentliche Adresse**, lässt sie sich nur dort ändern.

**Nabu Casa:** Home Assistant Cloud macht nur Home Assistant selbst erreichbar. Die Verwaltung kannst du darüber auch von unterwegs öffnen. Für Gäste eignet es sich nicht, denn sie bräuchten einen Zugang zu deinem Smart Home.

Gib Port 8430 nicht direkt am Router frei, denn dann wären Passwort und Bilder unverschlüsselt unterwegs.

## Slideshow auf dem Fernseher

Unter **Slideshow** findet „Bildschirme suchen“ Apple TV, AirPlay-Fernseher, Chromecast und Google TV in deinem Heimnetz. Die App sendet direkt dorthin, egal in welchem Browser du sie bedienst. Apple TV und AirPlay koppelst du einmal mit einer PIN. Der Fernseher holt sich das Video über Port 8430, er muss Home Assistant im Netz also erreichen dürfen. Alle anderen Bildschirme, auch Fire TV Sticks, öffnen im Browser die Adresse mit `/tv`.

## Wo liegen die Bilder?

Im freigegebenen Ordner unter `share/knipsrunde`. Die Originale stehen nach Jahr und Veranstaltung sortiert in `archiv`. Benenne dort nichts um.

- **Zugriff:** Wer deine Freigabe `share` öffnen darf, kann alle Bilder sehen, auch zurückgehaltene.
- **Backup:** Ein Home-Assistant-Backup enthält die Bilder nur, wenn du den Ordner `share` mit auswählst. Es kann dadurch sehr groß werden.
- **Deinstallieren:** Der Ordner bleibt erhalten. Lösche ihn von Hand, wenn du die Bilder nicht mehr brauchst.

## Leistung

Videos werden für alle Geräte umgewandelt, und jedes Bild läuft durch den Bilderfilter. Auf einem Raspberry Pi dauert das deutlich länger als auf einem Mini-PC. Plane genug freien Speicher ein.

## Passwort vergessen

In `share/knipsrunde` eine Textdatei `neues-passwort.txt` anlegen, in der nur das neue Passwort steht (mindestens 8 Zeichen), und dich nur mit diesem Passwort anmelden. Die Datei wird dabei gelöscht und der Benutzername entfernt.

## Lizenzen

Die Knipsrunde steht unter der [GNU AGPL-3.0](https://github.com/fol83/knipsrunde/blob/main/LICENSE). Alle verwendeten Bausteine stehen in der App unter **Anmeldung**, **Lizenzen**.

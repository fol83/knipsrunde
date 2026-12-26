# Knipsrunde für Home Assistant

## Erste Schritte

1. App installieren, **In Seitenleiste anzeigen** einschalten und starten. Der erste Start dauert etwas.
2. In der Seitenleiste **Knipsrunde** öffnen. Du bist als Admin von Home Assistant gleich angemeldet, ein Passwort brauchst du nicht.
3. Eine Veranstaltung planen. Danach siehst du den QR-Code für deine Gäste.

## Wer darf was?

- **Admins von Home Assistant** sind Hauptverwaltung und dürfen alles. Entziehst du jemandem dort die Adminrechte, endet auch der Zugang zur Knipsrunde. Ein eigenes Passwort der Knipsrunde gilt davon unabhängig weiter.
- **Andere Benutzer von Home Assistant** sehen die Verwaltung nicht.
- **Admins einer Veranstaltung** lädst du in der Knipsrunde ein (Gäste, Admins). Sie brauchen keinen Zugang zu Home Assistant.
- **Gäste** nutzen nur die Adresse der App und kommen nicht in dein Smart Home.

Willst du die Verwaltung auch ohne Home Assistant öffnen, zum Beispiel direkt aus der Gäste-App, lege unter **Anmeldung** ein Passwort fest.

## Von unterwegs erreichbar

Im Heimnetz läuft alles sofort. Für Gäste mit mobilem Internet und für die Kamera der Fotobox braucht die App eine https-Adresse. Am einfachsten geht es mit dem eingebauten Zugang über Tailscale, ohne eigene Domain und ohne Änderung am Router:

1. In der Verwaltung **Server** öffnen und bei **Von unterwegs erreichbar** auf **Einschalten** tippen.
2. Bei Tailscale anmelden oder ein kostenloses Konto anlegen und auf „Connect“ tippen.
3. Bei Tailscale erlauben, dass die App im Internet erreichbar ist. Beim ersten Mal dauert es bis zu zehn Minuten, dann zeigen QR-Codes und Links auf die neue Adresse.
4. Bei Tailscale unter „Machines“ beim Gerät `knipsrunde` einmal **Disable key expiry** einschalten. Sonst endet die Verbindung nach etwa einem halben Jahr.

Deine Gäste brauchen kein Konto und keine App. Der kostenlose Tarif von Tailscale gilt nur für nicht kommerzielle Nutzung. Tailscale leitet die Daten verschlüsselt weiter und kann sie nicht mitlesen, begrenzt aber die Geschwindigkeit. Viele Videos auf einmal können deshalb unterwegs länger brauchen als im WLAN.

**Eigene Domain:** Mit einem Cloudflare-Tunnel geht es auch. Lege eine Adresse mit dem Ziel `http://<IP-von-Home-Assistant>:8430` an, trage sie in der Verwaltung unter **Server**, **Andere Wege** ein. Oder schreibe sie in die Konfiguration der App unter **Öffentliche Adresse** und starte neu. Der eingebaute Zugang ist dann abgeschaltet.

**Nabu Casa:** Home Assistant Cloud macht nur Home Assistant selbst erreichbar. Die Verwaltung kannst du darüber auch von unterwegs öffnen. Für Gäste eignet es sich nicht, denn sie bräuchten einen Zugang zu deinem Smart Home.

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

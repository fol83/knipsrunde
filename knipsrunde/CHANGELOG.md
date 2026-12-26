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

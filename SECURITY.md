# Sicherheit

**Bitte melde Sicherheitslücken nicht als öffentliches Issue.** Nutze stattdessen auf GitHub im Reiter „Security“ den Knopf „Report a vulnerability“: https://github.com/fol83/knipsrunde/security

Beschreibe kurz, was passiert und wie man es nachstellt. Die Knipsrunde ist ein Freizeitprojekt, eine feste Antwortzeit kann ich nicht zusagen. Unterstützt wird nur die neueste Version.

Der größte Teil des Codes stammt von einer KI. Er wird getestet, aber niemand Unabhängiges hat ihn auf Sicherheit geprüft. Hinweise sind deshalb besonders willkommen.

## Was die App schützt

- Bilder werden nur an Gäste der Veranstaltung, ihre Admins und verbundene Fernseher ausgeliefert. Für AirPlay und Downloads gibt es Adressen mit einer Unterschrift, die höchstens zwei Tage gilt, beim QR-Code der Fotobox sieben Tage. Wer eine solche Adresse weitergibt, gibt das Bild so lange weiter.
- Das erste Passwort lässt sich nur im Heimnetz festlegen. Falsche Anmeldungen werden gebremst, Passkeys sind möglich.
- In Home Assistant gilt dessen Anmeldung. Die Angaben dazu zählen nur an einem eigenen Eingang und nur, wenn sie vom Supervisor kommen. Fehlt die Gruppe der Admins, wird der Zugriff verweigert.
- Heruntergeladene Bilder aus der Galerie enthalten keine Standorte. Originale bekommen nur Admins und wer sie hochgeladen hat.
- Der eingebaute Zugang über Tailscale gibt nur die Knipsrunde frei, nicht dein Netz. Er läuft ohne Sonderrechte, öffnet keinen Port am Router und nimmt nur Aufrufe unter der eigenen Adresse an. Verschlüsselt wird bis zu deinem Server. Der Name der Adresse steht wie bei jedem https-Zertifikat in öffentlichen Listen, er ist also nicht geheim.

## Was du selbst tun musst

- Von außen nur über https erreichbar machen (eingebauter Zugang, Tunnel oder Reverse Proxy), nie Port 8430 direkt freigeben
- Dein Tailscale-Konto gut schützen. Wer es übernimmt, kann den Zugang umleiten
- Updates einspielen und den Datenordner sichern
- Bedenken: Wer den Einladungslink hat, kommt hinein, solange du kein Codewort setzt. Die Altersfreigabe ist eine Selbstauskunft, und der Bilderfilter erkennt nicht alles.

---

*English: Please report vulnerabilities privately through the “Security” tab, not as a public issue. This is a spare-time project; only the latest version is supported. Most of the code was written by an AI and has not been independently audited.*

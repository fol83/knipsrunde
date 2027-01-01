// Texte der geführten Touren. T übersetzt; so kann auch das Handbuch sie verwenden (siehe werkzeug/handbuch.mjs).
// go: Seite der Verwaltung, * steht für die Veranstaltung. hit: Stelle, die hervorgehoben wird. boss: nur Hauptverwaltung.
export const tours = (T) => ({
  einrichtung: { ic: 'gear', boss: true, name: T`Knipsrunde einrichten`, info: T`Zugang, Passwort und Sicherung`, steps: [
    { go: 'server', hit: 'assistent', text: T`Der Assistent führt dich durch alles Wichtige. Jeden Schritt kannst du überspringen und später nachholen.` },
    { go: 'server', hit: 'zugang', text: T`Hier machst du die Knipsrunde von unterwegs erreichbar. Ohne diesen Schritt funktioniert sie nur in deinem WLAN.` },
    { go: 'konto', hit: 'passwort', text: T`Wähle ein gutes Passwort. Der Balken darunter zeigt, wie leicht es zu erraten ist.` },
    { go: 'konto', hit: 'passkey', text: T`Mit einem Passkey meldest du dich mit Gesicht oder Fingerabdruck an. Dafür braucht die Knipsrunde zuerst eine Internetadresse.` },
    { go: 'server', text: T`Alle Bilder liegen auf deinem eigenen Server. Sichere den Datenordner regelmäßig, am besten auf ein zweites Gerät.` },
  ] },
  planen: { ic: 'plus', boss: true, name: T`Erste Feier planen`, info: T`Anlegen und zurechtfinden`, steps: [
    { go: '', hit: 'planen', text: T`Mit diesem Knopf legst du eine Feier an. Name und Termin genügen, das passende Aussehen erkennt die App am Namen.` },
    { go: 'e/*/start', hit: 'zahlen', text: T`Die Übersicht zeigt, wie viele Gäste und Bilder es gibt und was auf deine Freigabe wartet.` },
    { go: 'e/*/start', hit: 'selbst', text: T`Feierst du selbst mit? Mit diesem Knopf bist du als Gast dabei, ohne Code und ohne zweite Anmeldung.` },
    { go: 'e/*/start', hit: 'kacheln', text: T`Von hier kommst du zu allen Funktionen. Du musst keine davon benutzen, Knipsen geht immer.` },
    { go: 'e/*/start', hit: 'hilfe', text: T`Das Fragezeichen erklärt dir jederzeit die Seite, auf der du gerade bist.` },
  ] },
  einladen: { ic: 'share', name: T`Gäste einladen`, info: T`QR-Code, Nachricht und Karte`, steps: [
    { go: 'e/*/einladen', hit: 'qr', text: T`Diesen QR-Code scannen deine Gäste. Sie brauchen weder eine App noch ein Konto.` },
    { go: 'e/*/einladen', hit: 'teilen', text: T`Dieser Knopf öffnet eine fertige Nachricht mit Termin und Link für WhatsApp, E-Mail und andere.` },
    { go: 'e/*/einladen', hit: 'codewort', text: T`Landet der Link in einer großen Gruppe, setze ein Codewort. Dann kommt nur hinein, wer es kennt.` },
    { go: 'e/*/karte', hit: 'karte', text: T`Hier gestaltest du die Einladungskarte. Du kannst sie verschicken oder drucken, auch als Aufsteller für die Tische.` },
    { go: 'e/*/einladen', hit: 'vorschau', text: T`So sieht es für deine Gäste aus. Probiere es vor der Feier einmal mit dem eigenen Handy.` },
  ] },
  bilder: { ic: 'images', name: T`Bilder verwalten`, info: T`Ansehen, freigeben, schützen`, steps: [
    { go: 'e/*/bilder', hit: 'galerie', text: T`Hier kommen alle Bilder an. Tippe eines an, um es freizugeben, auszublenden, zu löschen oder zu drucken.` },
    { go: 'e/*/einstellungen', hit: 'schutz', text: T`Der Filter hält Nacktaufnahmen zurück. Du kannst auch einstellen, dass jedes Bild zuerst auf dein Okay wartet.` },
    { go: 'e/*/gaeste', hit: 'liste', text: T`Hier siehst du, wer dabei ist. Entfernst du jemanden, verschwinden auch alle Bilder dieser Person.` },
    { go: 'e/*/einstellungen', hit: 'aufraeumen', text: T`Begrenze bei Bedarf den Speicher oder lass die Feier an einem bestimmten Tag automatisch löschen.` },
  ] },
  fernseher: { ic: 'tv', name: T`Slideshow auf dem Bildschirm`, info: T`Verbinden und steuern`, steps: [
    { go: 'e/*/slideshow', hit: 'verbinden', text: T`Öffne die Adresse auf einem Bildschirm, Beamer oder Monitor mit Browser und gib den Code, der dort erscheint, hier ein. Oder starte die Slideshow auf einem Laptop und schließe ihn an.` },
    { go: 'e/*/slideshow', hit: 'verbinden', text: T`Chromecast, Apple TV und AirPlay-Fernseher findest du mit „Bildschirme suchen“. Apple TV und AirPlay koppelst du einmal mit einer PIN, danach genügt „Senden“.` },
    { go: 'e/*/slideshow', hit: 'fernbedienung', text: T`Damit steuerst du den Bildschirm vom Handy aus: anhalten, weiterblättern oder die Rangliste zeigen.` },
    { go: 'e/*/slideshow', hit: 'aussehen', text: T`Wie lange ein Bild bleibt und was eingeblendet wird, stellst du hier ein. Der Bildschirm übernimmt es sofort.` },
  ] },
  challenges: { ic: 'trophy', name: T`Challenges mit Uhrzeit`, info: T`Fotoaufgaben, Countdown und Punkte`, steps: [
    { go: 'e/*/challenges', hit: 'neu', text: T`Challenges sind kleine Fotoaufgaben mit Punkten. Lege eigene an oder nimm eine fertige Vorlage.` },
    { go: 'e/*/challenges', hit: 'ideen', text: T`Hier bekommst du Ideen mit Uhrzeit, passend zum Anlass. Zum Beispiel um 22 Uhr Fotos vom Buffet, mit Countdown und Extrapunkten.` },
    { go: 'e/*/slideshow', hit: 'countdown', text: T`Beginnt eine Challenge, zeigt der Bildschirm sie groß bis zum Ende und danach das Ergebnis. Hier stellst du ein, wie lange.` },
  ] },
  fotobox: { ic: 'camera', name: T`Tablet als Fotobox`, info: T`Verbinden, Rahmen und Drucker`, steps: [
    { go: 'e/*/fotobox', hit: 'tablet', text: T`Scanne den Code mit dem Tablet. Es wird zur Fotobox und lässt sich nur mit der PIN wieder beenden.` },
    { go: 'e/*/fotobox', hit: 'rahmen', text: T`Hier legst du fest, welche Rahmen und Filter deine Gäste wählen dürfen.` },
    { go: 'e/*/fotobox', text: T`Die Kamera funktioniert nur über eine https-Adresse. Mache deshalb vor der Feier ein Probebild und, wenn du druckst, einen Probedruck.` },
  ] },
  reise: { ic: 'globe', name: T`Reise mit Tagebuch`, info: T`Urlaub gemeinsam festhalten`, steps: [
    { go: 'reisen', hit: 'planen', text: T`Reisen haben einen eigenen Bereich. Lege hier eine an und wähle den ersten und den letzten Tag.` },
    { go: 'reisen', text: T`Lade alle Mitreisenden ein. Jeder ergänzt Tag für Tag Bilder, Orte und Notizen, eine Landkarte zeigt die Route.` },
    { go: 'reisen', text: T`Am Ende habt ihr ein gemeinsames Reisebuch, das ihr als PDF sichern oder drucken könnt.` },
  ] },
  danach: { ic: 'book', name: T`Nach der Feier`, info: T`Film, Bericht, Fotobuch und Sicherung`, steps: [
    { go: 'e/*/bericht', hit: 'bericht', text: T`Der Bericht zeigt, wie die Feier lief: Höhepunkt, gemeinsame Momente und Auszeichnungen zum Vorlesen.` },
    { go: 'e/*/film', hit: 'film', text: T`Mit einem Tipp entsteht aus allen Bildern ein Film. Deine Gäste sehen ihn erst, wenn du ihn freigibst.` },
    { go: 'e/*/fotobuch', hit: 'fotobuch', text: T`Wähle die schönsten Bilder aus und sieh dir das Fotobuch als Entwurf an. Drucken lässt du es, wo du möchtest.` },
    { go: 'e/*/start', hit: 'laden', text: T`Lade zum Schluss alle Originale herunter und bewahre sie an einem zweiten Ort auf.` },
  ] },
  team: { ic: 'key', boss: true, name: T`Hilfe holen`, info: T`Weitere Admins einladen`, steps: [
    { go: 'e/*/admins', hit: 'admin', text: T`Hier lädst du jemanden ein, der diese Feier mitverwaltet. Der Link gilt nur einmal, das Passwort legt die Person selbst fest.` },
    { go: 'e/*/admins', text: T`Admins einer Feier sehen nur diese. Server, Drucker und andere Feiern bleiben dir vorbehalten.` },
  ] },
});

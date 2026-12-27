// Vorlagen für Challenges: [Titel, Beschreibung, Punkte]
export const TEMPLATES = {
  Party: [
    ['Selfie mit dem Gastgeber', 'Erwische ihn oder sie, wenn es keiner erwartet.', 10], ['Neue Bekanntschaft', 'Ein Foto mit jemandem, den du heute zum ersten Mal triffst.', 15],
    ['Tanzfläche in Bewegung', 'Ein Video von höchstens 10 Sekunden mit dem besten Tanzschritt.', 20], ['Der perfekte Moment', 'Knipse jemanden, der gerade herzhaft lacht.', 10],
    ['Drei Generationen', 'Bring mindestens drei Altersgruppen auf ein Bild.', 20], ['Buffet-Stillleben', 'Der schönste Teller des Abends.', 5], ['Nachgestellt', 'Stellt zu zweit eine berühmte Filmszene nach.', 20],
  ],
  Hochzeit: [
    ['Kuss des Brautpaars', 'Mit Gläserklingen klappt es schneller.', 15], ['Freudentränen', 'Halte einen gerührten Moment fest.', 15], ['Das schönste Detail', 'Ringe, Blumen, Deko: Was fällt dir auf?', 10],
    ['Tischfoto', 'Alle von deinem Tisch auf einem Bild.', 10], ['Rat fürs Leben', 'Ein kurzes Video mit einem Tipp für das Brautpaar.', 20], ['Tanzende Schuhe', 'Nur Füße, viel Schwung.', 10], ['Wie habt ihr euch kennengelernt?', 'Frag ein anderes Paar und filme die Antwort.', 20],
  ],
  Geburtstag: [
    ['Selfie mit dem Geburtstagskind', '', 10], ['Kerzen auspusten', 'Der Moment, bevor sie ausgehen.', 15], ['Glückwunsch im Video', 'In 15 Sekunden, gern gesungen.', 20], ['Das verrückteste Geschenk', '', 10],
    ['Damals und heute', 'Stellt ein altes Foto mit dem Geburtstagskind nach.', 25], ['Kuchenkunst', 'Der beste Bissen in Großaufnahme.', 5], ['Prost', 'Mindestens fünf Gläser auf einem Bild.', 10],
  ],
  Weihnachten: [
    ['Schönster Pullover', 'Je mehr Rentiere, desto besser.', 10], ['Unterm Baum', 'Ein Foto aus der Sicht der Geschenke.', 10], ['Ausgepackt', 'Das ehrlichste Gesicht beim Auspacken.', 15], ['Ein Lied zusammen', 'Singt eine Strophe und filmt es.', 20],
    ['Plätzchen-Porträt', '', 5], ['Lichterzauber', 'Das stimmungsvollste Licht des Abends.', 10], ['Drei Generationen am Baum', 'Von ganz klein bis ganz groß.', 15],
  ],
  Silvester: [
    ['Vorsatz fürs neue Jahr', 'Sag ihn in die Kamera. Es gibt Zeugen.', 15], ['Der letzte Moment', 'Ein Foto in der letzten Minute des Jahres.', 20], ['Prosit Neujahr', 'Alle Gläser auf einem Bild.', 10], ['Umarmung um Mitternacht', '', 15],
    ['Himmel in Farbe', 'Das schönste Feuerwerk, mit sicherem Abstand.', 15], ['Bestes Partyhütchen', '', 5], ['Rückblick', 'Dein schönster Moment des alten Jahres, in 15 Sekunden erzählt.', 20],
  ],
  Kindergeburtstag: [
    ['Lustigste Grimasse', 'Zunge raus zählt.', 10], ['Etwas in Rot', 'Finde etwas Rotes und knipse es.', 5], ['Luftsprung', 'Alle Füße in der Luft.', 15], ['Tier aus Händen', 'Welches Tier könnt ihr mit den Händen formen?', 10],
    ['Riesig und winzig', 'Ein Foto, auf dem jemand riesengroß aussieht.', 20], ['Geheimversteck', 'Zeig das beste Versteck, aber verrate es nicht.', 10], ['Team-Pose', 'Alle zusammen wie Superhelden.', 10],
  ],
  Firmenfeier: [
    ['Bunt gemischt', 'Ein Foto mit drei Leuten aus drei verschiedenen Abteilungen.', 15], ['Der Chef in Bewegung', '', 20], ['Neu dabei', 'Selfie mit jemandem, der dieses Jahr angefangen hat.', 10], ['Teamfoto ohne Krawatte', 'So locker wie möglich.', 10],
    ['Danke sagen', 'Ein kurzes Video-Dankeschön an eine Kollegin oder einen Kollegen.', 20], ['Best of Buffet', '', 5], ['Bürohelden', 'Stellt eine typische Arbeitsszene pantomimisch nach.', 20],
  ],
  Hochzeitstag: [
    ['Das Paar heute', 'Der schönste Blick zwischen den beiden.', 15], ['Wie damals', 'Stellt das alte Hochzeitsfoto nach.', 25], ['Geheimrezept', 'Ein kurzes Video: Was hält eine Ehe zusammen?', 20], ['Schon damals dabei', 'Ein Foto mit jemandem, der bei der Trauung war.', 15],
    ['Ringe von heute', 'Beide Hände in Großaufnahme.', 10], ['Noch ein Tanz', '', 15], ['Alle Generationen', 'Vom Jüngsten bis zum Ältesten auf einem Bild.', 20],
  ],
  Junggesellenabschied: [
    ['Das ganze Team', 'Alle auf ein Bild, die Hauptperson in der Mitte.', 10], ['Fremde Glückwünsche', 'Jemand Unbekanntes gibt im Video einen Ehetipp.', 20], ['Schönstes Outfit', '', 10], ['Anstoßen', 'Alle Gläser auf einem Bild.', 5],
    ['Tanzeinlage', 'Höchstens 10 Sekunden, mitten in der Stadt.', 20], ['Wahrzeichen', 'Ein Gruppenfoto vor etwas Berühmtem.', 15], ['Der Morgen danach', 'Nur mit Einverständnis.', 15],
  ],
  'Baby und Taufe': [
    ['Winzige Hände', 'Eine kleine und eine große Hand auf einem Bild.', 15], ['Stolze Großeltern', '', 10], ['Ganz der Papa, ganz die Mama', 'Wem sieht es ähnlich? Halte den Beweis fest.', 15], ['Wunsch fürs Leben', 'Ein kurzes Video, das man in 18 Jahren zeigen kann.', 20],
    ['Tortenkunst', '', 5], ['Eltern im Glück', 'Ein Moment, in dem sie es nicht merken.', 15], ['Paten-Bild', 'Alle Patinnen und Paten zusammen.', 10],
  ],
  Familienfest: [
    ['Drei Generationen', 'Mindestens drei Altersgruppen auf einem Bild.', 15], ['Familienähnlichkeit', 'Zwei, die sich am ähnlichsten sehen.', 15], ['Weißt du noch?', 'Eine Geschichte von früher als kurzes Video.', 20], ['Der Älteste und die Jüngste', 'Oder umgekehrt.', 15],
    ['Festtafel', 'Der gedeckte Tisch, bevor alle zugreifen.', 5], ['Lachanfall', '', 10], ['Alle Cousins und Cousinen', '', 20],
  ],
  'Nachbarschaft und Straßenfest': [
    ['Tür an Tür', 'Ein Bild mit den Nachbarn von nebenan.', 10], ['Neu in der Straße', 'Finde jemanden, der noch kein Jahr hier wohnt.', 20], ['Am längsten hier', 'Ein Foto mit der Person, die am längsten hier wohnt.', 20], ['Selbst gemacht', 'Der beste Salat oder Kuchen vom Buffet.', 5],
    ['Alle Hausnummern', 'Fünf Leute mit fünf verschiedenen Hausnummern.', 25], ['Vier Pfoten', 'Das schönste Haustier der Gegend.', 10], ['Fleißige Hände', 'Wer aufbaut, kocht oder abwäscht, gehört aufs Bild.', 15],
  ],
  Vereinsfest: [
    ['Mannschaftsbild', 'So viele Mitglieder wie möglich.', 15], ['Fahrzeug oder Gerät', 'Das Prachtstück des Vereins, schön in Szene gesetzt.', 10], ['Nachwuchs', 'Kinder nur mit Einverständnis der Eltern.', 15], ['Wer schmeißt den Laden?', 'Theke, Grill oder Kasse: ein Bild mit den Helfern.', 15],
    ['Treueste Seele', 'Selfie mit dem dienstältesten Mitglied.', 20], ['Volltreffer', 'Der beste Moment bei Spiel oder Wettkampf.', 20], ['Prost Gemeinde', '', 5],
  ],
  'Sommer und Garten': [
    ['Grillmeister', 'In Aktion, mit Zange.', 10], ['Barfuß', 'Mindestens sechs Füße im Gras oder Sand.', 10], ['Goldene Stunde', 'Das schönste Bild kurz vor Sonnenuntergang.', 15], ['Abkühlung', 'Wasser muss zu sehen sein.', 15],
    ['Der bunteste Teller', '', 5], ['Schattenspiel', 'Ein Bild nur mit Schatten.', 20], ['Lagerfeuerlied', 'Ein kurzes Video, alle singen mit.', 20],
  ],
  Halloween: [
    ['Bestes Kostüm', '', 10], ['Erschreckt', 'Der Moment, in dem jemand zusammenzuckt.', 20], ['Schnitzkunst', 'Der schaurigste Kürbis.', 10], ['Geisterlicht', 'Ein Gesicht, nur von unten beleuchtet.', 15],
    ['Gruselfilm', '10 Sekunden, höchstens drei Darsteller.', 25], ['Giftiges Buffet', '', 5], ['Wer steckt dahinter?', 'Ein Bild, auf dem man niemanden erkennt.', 15],
  ],
  Spieleabend: [
    ['Pokerface', 'Verrate nichts.', 10], ['Siegerpose', '', 10], ['Schlechtester Verlierer', 'Mit Humor nehmen.', 15], ['Der entscheidende Zug', 'Genau im richtigen Moment.', 20],
    ['Würfelglück', 'Ein Sechserpasch im Bild.', 20], ['Regeldiskussion', '', 10], ['Snackberg', '', 5],
  ],
  Reise: [
    ['Abfahrt', 'Alle startklar, Koffer im Bild.', 10], ['Erster Blick', 'Der Moment, in dem ihr ankommt.', 10], ['Fremdes Essen', 'Etwas, das es zu Hause nicht gibt.', 10], ['Wie die Einheimischen', 'Frag jemanden nach dem Lieblingsort und fotografiere ihn.', 25],
    ['Postkarte', 'Ein Bild so schön wie vom Kiosk.', 15], ['Schild gefunden', 'Das lustigste Schild der Reise.', 10], ['Sonnenuntergang', '', 10], ['Alle zusammen', 'Selbstauslöser zählt doppelt schön.', 15], ['Fundstück', 'Muschel, Stein oder Eintrittskarte: Was kommt mit nach Hause?', 10], ['Pannenbild', 'Was schiefging und trotzdem lustig war.', 15],
  ],
};

// Baut Impressum und Datenschutzhinweise aus den Angaben des Betreibers. Hilfe zum Selbermachen, keine Rechtsberatung.
// Die Texte sind für Deutschland gemacht und deshalb nur auf Deutsch.
const lines = (...l) => l.filter((x) => x !== null && x !== undefined && x !== false && x !== '').join('\n');
const parts = (...l) => l.filter(Boolean).join('\n\n');
const who = (o) => lines(o.use !== 'privat' && o.org, o.use !== 'privat' && o.name ? `vertreten durch ${o.name}` : o.name, o.street, o.town);

export const imprint = (o) => parts('Angaben zum Anbieter', who(o), lines(o.mail && `E-Mail: ${o.mail}`, o.phone && `Telefon: ${o.phone}`),
  o.use !== 'privat' && lines(o.register && `Registereintrag: ${o.register}`, o.vat && `Umsatzsteuer-Identifikationsnummer: ${o.vat}`));

const ROUTE = {
  tailscale: 'Von außen läuft die Verbindung über den technischen Dienstleister Tailscale Inc. (Kanada). Er leitet sie verschlüsselt weiter und kann die Bilder nicht sehen, erfährt aber deine IP-Adresse. Dabei können Daten auch außerhalb der EU verarbeitet werden.',
  cloudflare: 'Von außen läuft die Verbindung über den technischen Dienstleister Cloudflare, Inc. (USA). Er nimmt sie entgegen, schützt sie und leitet sie an den Server weiter. Dabei können Daten auch außerhalb der EU verarbeitet werden.',
};
/** route: tailscale, cloudflare, direkt oder keine. months: Löschfrist, 0 = keine feste. maps: Karten von OpenStreetMap */
export function privacy(o, { route = 'direkt', months = 0, maps = false } = {}) {
  const we = o.use !== 'privat', part = (title, text) => `${title}\n${text}`;
  return parts(
    part('Verantwortlich', lines(who(o), o.mail && `E-Mail: ${o.mail}`, o.phone && `Telefon: ${o.phone}`)),
    we && o.dpo && part('Datenschutzbeauftragte Person', o.dpo),
    part('Welche Daten verarbeitet werden', lines('- der Name, den du beim Mitmachen einträgst', '- deine Fotos und Videos mit Aufnahmezeit, Bildtexten, Herzen und Notizen',
      '- der Aufnahmeort, wenn er in der Datei steht. Andere Gäste sehen ihn nur bei einer Reise. Beim Download aus der Galerie ist er entfernt.',
      '- technische Daten, die beim Aufruf jeder Internetseite anfallen, zum Beispiel deine IP-Adresse\n- wann du zuletzt da warst, ob du im WLAN oder über das Internet verbunden bist und wie viele Daten du übertragen hast')),
    part('Wozu und auf welcher Grundlage', lines('Sie dienen dazu, die Bilder der Veranstaltung mit den anderen Gästen zu teilen, vor Ort zu zeigen und als Erinnerung aufzubewahren.',
      '- Dein Name und deine Bilder: deine Einwilligung, wenn du mitmachst und etwas hochlädst (Art. 6 Abs. 1 Buchst. a DSGVO)',
      '- Aufnahmen, auf denen andere zu sehen sind, sowie sicherer Betrieb und Schutz vor Missbrauch: berechtigtes Interesse an gemeinsamen Erinnerungen und einem funktionierenden Angebot (Art. 6 Abs. 1 Buchst. f DSGVO)',
      'Kinder unter 16 Jahren machen bitte nur mit, wenn ihre Eltern einverstanden sind.')),
    part('Wer die Bilder sieht', lines('Die Gäste und die Admins der jeweiligen Veranstaltung. Alles liegt auf einem eigenen Server' + (o.place ? `, Standort: ${o.place}.` : '.'), ROUTE[route])),
    part('Benachrichtigungen', 'Schaltest du Benachrichtigungen ein, speichert der Server die Zustelladresse deines Browsers. Zugestellt wird über den Dienst des Browser-Herstellers, zum Beispiel Apple, Google, Mozilla oder Microsoft. Der Inhalt ist verschlüsselt und für ihn nicht lesbar. Dabei können Daten auch außerhalb der EU verarbeitet werden. Du kannst das jederzeit im Menü ausschalten, dann wird die Adresse gelöscht.'),
    maps && part('Karten', 'Bei Reisen zeigt die App eine Landkarte. Die Kartenbilder holt der Server bei OpenStreetMap. Deine IP-Adresse wird dabei nicht weitergegeben.'),
    part('Automatische Prüfung', 'Neue Bilder können auf dem Server automatisch auf Nacktheit, Unschärfe und Doppelte geprüft werden. Dabei werden keine Gesichter erkannt und keine Bilder weitergegeben. Über auffällige Bilder entscheidet ein Mensch.'),
    part('Cookies', 'Es gibt nur technisch notwendige Cookies, damit du angemeldet bleibst. Es gibt keine Werbung und niemand verfolgt, was du sonst im Internet machst.'),
    part('Bericht für den Gastgeber', 'Der Gastgeber sieht eine Zusammenfassung der Veranstaltung: wann wie viele Bilder entstanden sind, die beliebtesten Bilder und wer besonders viel geknipst hat. Sie bleibt auf diesem Server.'),
    part('Wie lange', `${months ? `Die Bilder werden ${months} Monate nach dem Ende der Veranstaltung gelöscht, wenn vor Ort nichts anderes gesagt wird.` : 'Die Bilder bleiben gespeichert, bis die Veranstaltung in der App gelöscht wird oder du die Löschung verlangst.'} Eigene Bilder kannst du jederzeit selbst löschen.`),
    part('Deine Rechte', `Du kannst Auskunft, Berichtigung, Löschung, Einschränkung und Übertragung deiner Daten verlangen und der Verarbeitung widersprechen. Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen. Schreib dafür an die Adresse oben. Du kannst dich auch bei einer Datenschutz-Aufsichtsbehörde beschweren${o.authority ? `, zuständig ist: ${o.authority}` : ''}.`),
    'Bist du auf einem Bild zu sehen und möchtest das nicht, sag Bescheid. Es wird dann entfernt.');
}

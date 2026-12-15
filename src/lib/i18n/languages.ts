// The website's languages: English plus 24 more. `code` is the short label in the
// switcher, `tag` the standard language tag (for <html lang> and the translator).
// The voice server keeps the same list in voice/src/i18n.ts: change both together.
export type Lang = { code: string; tag: string; name: string; english: string };

export const LANGS: Lang[] = [
  { code: "ENG", tag: "en", name: "English", english: "English" },
  { code: "GAE", tag: "ga", name: "Gaeilge", english: "Irish" },
  { code: "ESP", tag: "es", name: "Español", english: "Spanish" },
  { code: "FRA", tag: "fr", name: "Français", english: "French" },
  { code: "DEU", tag: "de", name: "Deutsch", english: "German" },
  { code: "ITA", tag: "it", name: "Italiano", english: "Italian" },
  { code: "POR", tag: "pt", name: "Português", english: "Portuguese" },
  { code: "NED", tag: "nl", name: "Nederlands", english: "Dutch" },
  { code: "POL", tag: "pl", name: "Polski", english: "Polish" },
  { code: "SWE", tag: "sv", name: "Svenska", english: "Swedish" },
  { code: "DAN", tag: "da", name: "Dansk", english: "Danish" },
  { code: "NOR", tag: "nb", name: "Norsk", english: "Norwegian" },
  { code: "FIN", tag: "fi", name: "Suomi", english: "Finnish" },
  { code: "CES", tag: "cs", name: "Čeština", english: "Czech" },
  { code: "SLK", tag: "sk", name: "Slovenčina", english: "Slovak" },
  { code: "HUN", tag: "hu", name: "Magyar", english: "Hungarian" },
  { code: "ROM", tag: "ro", name: "Română", english: "Romanian" },
  { code: "BUL", tag: "bg", name: "Български", english: "Bulgarian" },
  { code: "HRV", tag: "hr", name: "Hrvatski", english: "Croatian" },
  { code: "LIT", tag: "lt", name: "Lietuvių", english: "Lithuanian" },
  { code: "LAV", tag: "lv", name: "Latviešu", english: "Latvian" },
  { code: "EST", tag: "et", name: "Eesti", english: "Estonian" },
  { code: "ELL", tag: "el", name: "Ελληνικά", english: "Greek" },
  { code: "UKR", tag: "uk", name: "Українська", english: "Ukrainian" },
  { code: "TUR", tag: "tr", name: "Türkçe", english: "Turkish" },
];

export const langByTag = (tag: string | null | undefined) => LANGS.find((l) => l.tag === tag) ?? null;

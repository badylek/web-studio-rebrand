// Dane firmy w jednym miejscu: używane w danych dla Google (schema) i w meta.
export const firma = {
  nazwa: 'web-studio.pl',
  nazwaPrawna: 'WEB-STUDIO.PL Marcin Badyński',
  wlasciciel: 'Marcin Badyński',
  telefon: '+48603579545',
  email: 'mb@web-studio.pl',
  nip: '6681820611',
  miasto: 'Turek',
  kodPocztowy: '62-700',
  wojewodztwo: 'wielkopolskie',
  od: '2008',
  obszar: ['Turek', 'Konin', 'Koło', 'Uniejów'],
  // Uzupełnij, gdy będą adresy profili (pojawią się w danych dla Google):
  profile: ['https://www.facebook.com/webstudio.turek/', 'https://share.google/j5ckMn0tj1WqO3Ck2'] as string[],
  // Linki w stopce (przyciski Facebook i Wizytówka Google). Puste = przycisk ukryty.
  facebook: 'https://www.facebook.com/webstudio.turek/',
  wizytowkaGoogle: 'https://share.google/j5ckMn0tj1WqO3Ck2',
  // Pływający przycisk kontaktu (components/KontaktSzybki.astro)
  whatsapp: '48603579545',
  messenger: 'https://m.me/webstudio.turek',
  // Kontener Menedżera tagów Google (GA4 G-J6EM4CB32G, Clarity itd. ustawiane w GTM). Pusty = brak tagów.
  // Kontener ładuje się od razu ze zgodami domyślnie odrzuconymi; baner aktualizuje zgody (Consent Mode v2).
  gtm: 'GTM-K6TPS2GB',
};

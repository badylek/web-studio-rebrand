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
  profile: [] as string[],
  // Identyfikator Google Analytics (G-XXXXXXX). Pusty = statystyki wyłączone; ładują się tylko po zgodzie w banerze cookies.
  ga4: 'G-J6EM4CB32G',
};

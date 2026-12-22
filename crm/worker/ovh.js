// Odczyt domen i hostingów z OVH. Tylko zapytania GET, wystarczy klucz z prawem odczytu.
// Dokumentacja: https://docs.ovhcloud.com/en/guides/manage-and-operate/api/first-steps
export class BladOvh extends Error {}

const RODZAJE = { domena: '/domain', hosting: '/hosting/web' };

async function pobierz(env, sciezka) {
  const [app, sekret, klient] = ['OVH_APP_KEY', 'OVH_APP_SECRET', 'OVH_CONSUMER_KEY'].map((n) => (env[n] || '').trim());
  if (!app || !sekret || !klient) throw new BladOvh('Połączenie z OVH nie jest jeszcze ustawione. Dodaj sekrety OVH_APP_KEY, OVH_APP_SECRET i OVH_CONSUMER_KEY (instrukcja w README).');
  const adres = (env.OVH_URL || 'https://eu.api.ovh.com/1.0') + sciezka;
  const czas = Math.floor(Date.now() / 1000);
  const skrot = await crypto.subtle.digest('SHA-1', new TextEncoder().encode([sekret, klient, 'GET', adres, '', czas].join('+')));
  const r = await fetch(adres, {
    headers: {
      'x-ovh-application': app,
      'x-ovh-consumer': klient,
      'x-ovh-timestamp': String(czas),
      'x-ovh-signature': '$1$' + [...new Uint8Array(skrot)].map((b) => b.toString(16).padStart(2, '0')).join(''),
    },
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (r?.ok && d) return d;
  const e = new BladOvh(
    r?.status === 401 || r?.status === 403
      ? 'OVH odrzuciło klucze. Sprawdź trzy sekrety OVH albo wygeneruj nowe, bo klucz mógł wygasnąć lub nie mieć prawa odczytu domen i hostingów.'
      : 'OVH nie odpowiada. Spróbuj za chwilę.'
  );
  e.brak = r?.status === 404 || r?.status === 460; // 460: usługa wygasła
  throw e;
}

export async function uslugiOvh(env, rodzaj) {
  const nazwy = await pobierz(env, RODZAJE[rodzaj]);
  const uslugi = [];
  const nieudane = [];
  for (let i = 0; i < nazwy.length; i += 5) {
    await Promise.all(
      nazwy.slice(i, i + 5).map(async (nazwa) => {
        try {
          const d = await pobierz(env, `${RODZAJE[rodzaj]}/${encodeURIComponent(nazwa)}/serviceInfos`);
          const termin = String(d.expiration || '').slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(termin)) uslugi.push({ nazwa: nazwa.toLowerCase(), termin });
          else nieudane.push(nazwa);
        } catch (e) {
          if (!e.brak) throw e;
          nieudane.push(nazwa);
        }
      })
    );
  }
  return { uslugi, nieudane };
}

// Wizytówki w Mapach Google przez DataForSEO: wyszukiwanie firm i pozycje na frazy. Zapytanie kosztuje ok. 0,002 USD.
// Dokumentacja: https://docs.dataforseo.com/v3/serp/google/maps/live/advanced
export class BladMap extends Error {}

export const GLEBOKOSC = 20;
const POLSKA = 2616;

async function szukaj(env, fraza, gdzie, ile) {
  const [login, haslo] = ['DATAFORSEO_LOGIN', 'DATAFORSEO_HASLO'].map((n) => (env[n] || '').trim());
  if (!login || !haslo) throw new BladMap('Połączenie z DataForSEO nie jest jeszcze ustawione. Dodaj sekrety DATAFORSEO_LOGIN i DATAFORSEO_HASLO (instrukcja w README).');
  const r = await fetch((env.DATAFORSEO_URL || 'https://api.dataforseo.com') + '/v3/serp/google/maps/live/advanced', {
    method: 'POST',
    headers: { authorization: 'Basic ' + btoa(`${login}:${haslo}`), 'content-type': 'application/json' },
    body: JSON.stringify([{ keyword: fraza, language_code: 'pl', device: 'mobile', os: 'android', depth: ile, ...gdzie }]),
    signal: AbortSignal.timeout(45000),
  }).catch(() => null);
  const d = await r?.json().catch(() => null);
  const t = d?.tasks?.[0];
  const kod = t?.status_code || d?.status_code;
  if (r?.status === 401 || kod === 40100) throw new BladMap('DataForSEO odrzuciło login lub hasło. Hasło do API jest inne niż do panelu, znajdziesz je w zakładce API Access.');
  if (kod === 40200 || kod === 40210) throw new BladMap('Skończyły się środki na koncie DataForSEO.');
  if (kod === 40102) return []; // brak wyników
  if (!r?.ok || kod !== 20000) throw new BladMap(`DataForSEO nie odpowiada${kod || r ? ` (błąd ${kod || r.status})` : ''}. Spróbuj za chwilę.`);
  return (t.result?.[0]?.items || []).filter((x) => x.type === 'maps_search' && x.place_id);
}

const wizytowka = (x) => ({
  place_id: x.place_id,
  nazwa: x.title || '',
  adres: x.address || '',
  strona: x.url || '',
  telefon: x.phone || '',
  kategoria: x.category || '',
  lat: x.latitude,
  lng: x.longitude,
  ocena: x.rating?.value ?? null,
  opinie: x.rating?.votes_count || 0,
  godziny: !!x.work_hours?.timetable,
  potwierdzona: !!x.is_claimed,
  zamknieta: /closed/.test(x.work_hours?.current_status || ''),
});

export const znajdzFirme = async (env, nazwa) => (await szukaj(env, nazwa, { location_code: POLSKA }, 10)).slice(0, 5).map(wizytowka);

// Pozycje szukamy z miejsca, w którym stoi firma, na obszarze mniej więcej miasta
export async function zmierz(env, w, frazy) {
  const gdzie = { location_coordinate: `${w.lat.toFixed(5)},${w.lng.toFixed(5)},13z` };
  let firma = null;
  const pozycje = await Promise.all(
    frazy.map(async (fraza) => {
      const l = await szukaj(env, fraza, gdzie, GLEBOKOSC);
      const i = l.findIndex((x) => x.place_id === w.place_id);
      if (i >= 0) firma ||= wizytowka(l[i]);
      return { fraza, pozycja: i >= 0 && i < GLEBOKOSC ? i + 1 : null, wyzej: l.slice(0, i < 0 ? 3 : Math.min(i, 3)).map((x) => x.title) };
    })
  );
  // Gdy firmy nie ma na żadną frazę, opinie czytamy, szukając jej po nazwie
  if (!firma) {
    const x = (await szukaj(env, `${w.nazwa} ${w.adres}`.trim(), gdzie, 10)).find((y) => y.place_id === w.place_id);
    if (x) firma = wizytowka(x);
  }
  return { pozycje, firma };
}

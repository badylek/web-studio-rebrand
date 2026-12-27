// Odczyt klientów z iFirmy. Tylko zapytania GET, więc nic nie zmieniamy na koncie.
// Dokumentacja: https://api.ifirma.pl/naglowek-autoryzacji/, /lista-faktur/, /pobieranie-danych-kontrahenta/

export class BladIfirma extends Error {}

const NA_STRONIE = 20;
const KOMUNIKATY = {
  400: 'iFirma odrzuciła nagłówek autoryzacji.',
  401: 'iFirma nie zna tego loginu. Sprawdź sekret IFIRMA_LOGIN.',
  402: 'W iFirmie nie ma wygenerowanego klucza „faktura”.',
  403: 'Klucz iFirmy się nie zgadza. Sprawdź sekret IFIRMA_KLUCZ.',
  500: 'To konto iFirmy nie ma uprawnień do API.',
};

// Podpis: HMAC-SHA1 z adresu bez parametrów, loginu, nazwy klucza i treści (przy GET pustej)
async function podpis(kluczHex, wiadomosc) {
  const bajty = Uint8Array.from(kluczHex.match(/../g), (b) => parseInt(b, 16));
  const klucz = await crypto.subtle.importKey('raw', bajty, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const wynik = await crypto.subtle.sign('HMAC', klucz, new TextEncoder().encode(wiadomosc));
  return [...new Uint8Array(wynik)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function pobierz(env, sciezka, parametry) {
  const login = (env.IFIRMA_LOGIN || '').trim();
  const klucz = (env.IFIRMA_KLUCZ || '').trim();
  if (!login || !klucz) throw new BladIfirma('Połączenie z iFirmą nie jest jeszcze ustawione. Dodaj sekrety IFIRMA_LOGIN i IFIRMA_KLUCZ (instrukcja w README).');
  if (!/^([0-9a-f]{2})+$/i.test(klucz)) throw new BladIfirma('Sekret IFIRMA_KLUCZ ma zły format. Skopiuj z iFirmy klucz „faktura”.');
  const adres = `${env.IFIRMA_URL || 'https://www.ifirma.pl/iapi'}/${sciezka}.json`;
  const r = await fetch(parametry ? `${adres}?${new URLSearchParams(parametry)}` : adres, {
    headers: {
      accept: 'application/json',
      authentication: `IAPIS user=${login}, hmac-sha1=${await podpis(klucz, adres + login + 'faktura')}`,
    },
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const odp = (await r?.json().catch(() => null))?.response;
  if (!odp) {
    const e = new BladIfirma('iFirma nie odpowiada. Spróbuj za chwilę.');
    // Brak odpowiedzi lub przeciążenie minie, a np. 404 dla dziwnego identyfikatora już nie
    e.chwilowy = !r || r.status === 429 || r.status >= 500;
    throw e;
  }
  if (Number(odp.Kod) !== 0) {
    const e = new BladIfirma(KOMUNIKATY[odp.Kod] || `iFirma: ${odp.Informacja || 'błąd ' + odp.Kod}`);
    e.dostep = Number(odp.Kod) in KOMUNIKATY;
    throw e;
  }
  return odp.Wynik || [];
}

// Jedna strona listy faktur: kto i kiedy dostał fakturę.
// Część faktur nie ma identyfikatora kontrahenta, wtedy rozpoznajemy klienta po NIP-ie lub nazwie.
export async function faktury(env, rok, strona) {
  const lista = await pobierz(env, 'faktury', { dataOd: `${rok}-01-01`, dataDo: `${rok}-12-31`, strona, iloscNaStronie: NA_STRONIE });
  return {
    faktury: lista
      .filter((f) => (f.IdentyfikatorKontrahenta || f.NazwaKontrahenta) && !f.CzySzkic)
      .map((f) => ({ id: f.IdentyfikatorKontrahenta || '', nazwa: f.NazwaKontrahenta, nip: f.NIPKontrahenta, data: f.DataWystawienia })),
    dalej: lista.length >= NA_STRONIE,
  };
}

const setne = (v) => Math.round((parseFloat(String(v ?? 0).replace(',', '.')) || 0) * 100);

// Strona listy faktur z kwotami i terminami, do ekranu „Faktury”
export async function fakturyZKwotami(env, rok, strona) {
  const naStronie = 100;
  const lista = await pobierz(env, 'faktury', { dataOd: `${rok}-01-01`, dataDo: `${rok}-12-31`, strona, iloscNaStronie: naStronie });
  return {
    faktury: lista
      .filter((f) => f.FakturaId && f.DataWystawienia && !f.CzySzkic)
      .map((f) => ({
        id: String(f.FakturaId),
        numer: f.PelnyNumer || '',
        nazwa: f.NazwaKontrahenta || '',
        nip: f.NIPKontrahenta || '',
        data: f.DataWystawienia.slice(0, 10),
        termin: f.TerminPlatnosci?.slice(0, 10) || null,
        brutto: setne(f.Brutto),
        zaplacono: setne(f.Zaplacono),
        waluta: f.Waluta || 'PLN',
        // Lista faktur nie zawiera korekt, a jedynie numer korekty przy fakturze, której dotyczy.
        // Rodzaj „prz_kor…” iFirma wpisuje przy każdej fakturze, więc o korekcie świadczy dopiero numer
        korekta: /^prz_kor/.test(f.RodzajPowiazanegoPrzychodu || '') ? f.NumerPowiazanegoPrzychodu || null : null,
      })),
    dalej: lista.length >= naStronie,
  };
}

// Pełne dane klientów. Gdy iFirma nie zna identyfikatora, zostają nazwa i NIP z faktury.
// Gdy chwilowo nie odpowiada, klient trafia do „nieudane” i panel spróbuje ponownie.
// Przy ostatniej próbie (zFaktury) nikogo nie gubimy: zapisujemy to, co jest na fakturze.
export async function kontrahenci(env, lista, zFaktury = false) {
  const wynik = [];
  const nieudane = [];
  for (const k of lista) {
    let d = {};
    try {
      if (k.id) d = [await pobierz(env, `kontrahenci/id/${encodeURIComponent(k.id)}`)].flat()[0] || {};
    } catch (e) {
      if (!(e instanceof BladIfirma) || e.dostep) throw e;
      if (e.chwilowy && !zFaktury) {
        nieudane.push(k);
        continue;
      }
    }
    wynik.push({
      firma: d.Nazwa || k.nazwa,
      nip: d.NIP || k.nip,
      email: d.Email,
      telefon: d.Telefon,
      ostatni_kontakt: k.data,
      zrodlo: 'iFirma',
    });
  }
  return { wynik, nieudane };
}

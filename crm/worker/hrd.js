// Odczyt domen z HRD.pl. Wysyłamy wyłącznie login, domain/list i domain/info, więc niczego nie zamawiamy ani nie zmieniamy.
// Protokół API v2 (github.com/HRD/apiv2): TLS na porcie 9999, 4 bajty długości + SHA-512(XML + klucz) + XML.
import { connect } from 'cloudflare:sockets';

export class BladHrd extends Error {}

const LIMIT_MS = 25000;
const MAX_ODPOWIEDZ = 5e6;
const koduj = (t) => new TextEncoder().encode(t);
const xml = (t) => String(t).replace(/[<>&]/g, (z) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[z]);
const pole = (t, nazwa) => t.match(new RegExp(`<${nazwa}>([^<]*)</${nazwa}>`))?.[1].trim() || '';

function sklej(...czesci) {
  const w = new Uint8Array(czesci.reduce((s, c) => s + c.length, 0));
  let i = 0;
  for (const c of czesci) {
    w.set(c, i);
    i += c.length;
  }
  return w;
}

function polacz(env, klucz) {
  // HRD_ADRES służy testom: lokalna atrapa bez TLS
  const gniazdo = env.HRD_ADRES
    ? connect(env.HRD_ADRES)
    : connect({ hostname: 'api.hrd.pl', port: 9999 }, { secureTransport: 'on' });
  const pisz = gniazdo.writable.getWriter();
  const czytaj = gniazdo.readable.getReader();
  let bufor = new Uint8Array();

  const wez = async (ile) => {
    const czesci = [bufor];
    let mam = bufor.length;
    while (mam < ile) {
      const { value, done } = await czytaj.read();
      if (done) throw new BladHrd('HRD przerwało połączenie. Sprawdź, czy w panelu HRD API jest włączone i nie ma ograniczenia do wybranych adresów IP.');
      czesci.push(value);
      mam += value.length;
    }
    const razem = sklej(...czesci);
    bufor = razem.slice(ile);
    return razem.slice(0, ile);
  };

  return {
    async zapytaj(tresc) {
      const dane = koduj(`<?xml version="1.0" encoding="utf-8"?>\n<api xmlns="http://api.hrd.pl/api/">${tresc}</api>`);
      const skrot = new Uint8Array(await crypto.subtle.digest('SHA-512', sklej(dane, klucz)));
      const dlugosc = new Uint8Array(4);
      new DataView(dlugosc.buffer).setUint32(0, skrot.length + dane.length);
      await pisz.write(sklej(dlugosc, skrot, dane));
      const n = new DataView((await wez(4)).buffer).getUint32(0);
      if (n > MAX_ODPOWIEDZ) throw new BladHrd('HRD zwróciło nieoczekiwaną odpowiedź.');
      const odp = new TextDecoder().decode(await wez(n));
      if (/<message>/.test(odp) || pole(odp, 'status') === 'error') {
        const e = new BladHrd(`HRD: ${pole(odp, 'message') || 'błąd'}`);
        e.odpowiedz = true;
        throw e;
      }
      return odp;
    },
    zamknij: () => gniazdo.close().catch(() => {}),
  };
}

async function czytajDomeny(p, login, haslo) {
  await p.zapytaj(`<login><login>${xml(login)}</login><pass>${xml(haslo)}</pass><type>partnerApi</type></login>`);
  const nazwy = new Set();
  for (let ostatnia = ''; ; ) {
    const odp = await p.zapytaj(`<domain><list>${ostatnia && `<lastName>${xml(ostatnia)}</lastName>`}</list></domain>`);
    const strona = [...odp.matchAll(/<name>([^<]+)<\/name>/g)].map((x) => x[1].trim().toLowerCase());
    const przed = nazwy.size;
    strona.forEach((n) => nazwy.add(n));
    if (nazwy.size === przed) break; // pusta strona albo powtórka
    ostatnia = strona.at(-1);
  }
  const uslugi = [];
  const nieudane = [];
  for (const nazwa of nazwy) {
    try {
      const termin = pole(await p.zapytaj(`<domain><info><name>${xml(nazwa)}</name></info></domain>`), 'exDate').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(termin)) uslugi.push({ nazwa, termin });
      else nieudane.push(nazwa);
    } catch (e) {
      if (!e.odpowiedz) throw e;
      nieudane.push(nazwa); // np. domena właśnie wytransferowana
    }
  }
  return { uslugi, nieudane };
}

export async function domenyHrd(env) {
  const [login, haslo, klucz] = ['HRD_API_LOGIN', 'HRD_API_PASS', 'HRD_API_HASH'].map((n) => (env[n] || '').trim());
  if (!login || !haslo || !klucz) throw new BladHrd('Połączenie z HRD nie jest jeszcze ustawione. Dodaj sekrety HRD_API_LOGIN, HRD_API_PASS i HRD_API_HASH (instrukcja w README).');
  if (!/^([0-9a-f]{2})+$/i.test(klucz)) throw new BladHrd('Sekret HRD_API_HASH ma zły format. Skopiuj z panelu HRD klucz API (hash).');
  let p;
  let budzik;
  try {
    p = polacz(env, Uint8Array.from(klucz.match(/../g), (b) => parseInt(b, 16)));
    const limit = new Promise((_, nie) => (budzik = setTimeout(() => nie(new BladHrd('HRD nie odpowiada. Spróbuj za chwilę.')), LIMIT_MS)));
    return await Promise.race([czytajDomeny(p, login, haslo), limit]);
  } catch (e) {
    if (e instanceof BladHrd) throw e;
    throw new BladHrd('Nie udało się połączyć z HRD. Spróbuj za chwilę.');
  } finally {
    clearTimeout(budzik);
    p?.zamknij();
  }
}

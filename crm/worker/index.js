// API CRM web-studio.pl (Cloudflare Worker + D1). Panel to statyczne pliki z public/.

import { BladHrd, domenyHrd } from './hrd.js';
import { BladIfirma, faktury, fakturyZKwotami, kontrahenci } from './ifirma.js';
import { BladMail, WARIANTY, mailOdnowienia, przegladDnia, wyslijDoMnie } from './mail.js';
import { BladMap, domenaZ, zmierz, znajdzFirme } from './mapy.js';
import { BladOvh, domenyOvh } from './ovh.js';

const SESJA_DNI = 60;
const MAX_PROB = 5;
const BLOKADA_S = 15 * 60;
const ETAPY = { nowe: 'Nowe zapytanie', rozmowa: 'Rozmowa', wycena: 'Wycena wysłana', wygrane: 'Zlecone', przegrane: 'Rezygnacja' };

const json = (dane, status = 200, naglowki = {}) =>
  new Response(JSON.stringify(dane), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...naglowki },
  });
const blad = (komunikat, status = 400) => json({ blad: komunikat }, status);
class Blad extends Error {
  constructor(komunikat, status = 400) {
    super(komunikat);
    this.status = status;
  }
}

const teraz = () => Math.floor(Date.now() / 1000);
// Dzisiejsza data w Polsce (Worker działa w UTC)
const dzis = (plusDni = 0) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date(Date.now() + plusDni * 86400000));
const hex = (bufor) => [...new Uint8Array(bufor)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
// Porównujemy skróty, żeby czas odpowiedzi nie zdradzał sekretu
const rowne = async (a, b) => (await sha256(String(a))) === (await sha256(String(b)));
const tekst = (v, max = 300) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const cyfry = (t) => {
  const c = String(t || '').replace(/\D/g, '');
  return c.length === 11 && c.startsWith('48') ? c.slice(2) : c;
};

// ---------- logowanie ----------

async function zaloguj(request, env) {
  if (!env.HASLO) throw new Blad('Ustaw sekret HASLO (instrukcja w README).', 500);
  const ip = request.headers.get('cf-connecting-ip') || 'lokalnie';
  const t = teraz();
  await env.DB.prepare('DELETE FROM logowania WHERE do_kiedy < ?').bind(t).run();
  // Próbę liczymy przed sprawdzeniem hasła, żeby równoległe żądania nie ominęły limitu
  const w = await env.DB.prepare(
    'INSERT INTO logowania (ip, proby, do_kiedy) VALUES (?, 1, ?) ON CONFLICT(ip) DO UPDATE SET proby = proby + 1 RETURNING proby'
  )
    .bind(ip, t + BLOKADA_S)
    .first();
  if (w.proby > MAX_PROB) throw new Blad('Za dużo prób. Spróbuj za 15 minut.', 429);

  const { haslo } = await request.json().catch(() => ({}));
  if (!(await rowne(haslo ?? '', env.HASLO))) throw new Blad('Nieprawidłowe hasło', 401);

  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare('DELETE FROM logowania WHERE ip = ?').bind(ip),
    env.DB.prepare('DELETE FROM sesje WHERE wygasa < ?').bind(t),
    env.DB.prepare('INSERT INTO sesje (token_hash, wygasa) VALUES (?, ?)').bind(await sha256(token), t + SESJA_DNI * 86400),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': ciastko(request, token, SESJA_DNI * 86400) });
}

const ciastko = (request, wartosc, wiek) =>
  `crm=${wartosc}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${wiek}${request.url.startsWith('https:') ? '; Secure' : ''}`;
const token = (request) => (request.headers.get('cookie') || '').match(/(?:^|;\s*)crm=([0-9a-f]{64})/)?.[1];

async function zalogowany(request, env) {
  const t = token(request);
  if (!t) return false;
  return !!(await env.DB.prepare('SELECT 1 FROM sesje WHERE token_hash = ? AND wygasa > ?').bind(await sha256(t), teraz()).first());
}

// ---------- tabele: jedna definicja pól dla dodawania i edycji ----------

const T = (max = 300) => (v) => tekst(v, max);
const KWOTA = (v) => {
  const n = Math.round(Number(v) || 0);
  if (n < 0 || n > 1e11) throw new Blad('Nieprawidłowa kwota');
  return n;
};
const FLAGA = (v) => (v ? 1 : 0);
const LICZBA = (min, max) => (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Blad(`Podaj liczbę od ${min} do ${max}`);
  return n;
};
const DATA = (v) => {
  if (!v) return null;
  const d = new Date(v + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== v) throw new Blad('Nieprawidłowa data');
  return v;
};
const REF = (v) => v || null;
const MAX_FRAZ = 8;
const FRAZY = (v) => {
  const l = [...new Set(tekst(v, 2000).toLowerCase().split(/[\n,;]/).map((f) => tekst(f.replace(/\s+/g, ' '), 80)).filter(Boolean))];
  if (l.length > MAX_FRAZ) throw new Blad(`Najwyżej ${MAX_FRAZ} fraz na wizytówkę`);
  return l.join('\n');
};
const Z = (...lista) => (v) => {
  if (!lista.includes(v)) throw new Blad('Nieprawidłowa wartość: ' + tekst(v, 40));
  return v;
};

const TABELE = {
  kontakty: {
    wymagane: { nazwa: 'Podaj imię i nazwisko albo nazwę firmy' },
    pola: { nazwa: T(), firma: T(), email: (v) => tekst(v).toLowerCase(), telefon: T(60), nip: T(20), zrodlo: T(60), typ: Z('lead', 'klient', 'byly'), notatki: T(10000), ostatni_kontakt: DATA, kontakt_co_dni: LICZBA(0, 3650), odloz_do: DATA },
  },
  szanse: {
    wymagane: { tytul: 'Podaj tytuł', kontakt_id: 'Wybierz kontakt' },
    pola: { kontakt_id: REF, tytul: T(), wartosc: KWOTA, etap: Z(...Object.keys(ETAPY)), notatka: T(10000) },
  },
  projekty: {
    wymagane: { nazwa: 'Podaj nazwę projektu' },
    pola: { kontakt_id: REF, nazwa: T(), status: Z('w_trakcie', 'materialy', 'zakonczony', 'wstrzymany'), budzet: KWOTA, repo: T(500), staging: T(500), domena: T(), notatka: T(10000) },
  },
  odnowienia: {
    wymagane: { nazwa: 'Podaj nazwę usługi', kontakt_id: 'Wybierz klienta', termin: 'Podaj termin' },
    pola: { kontakt_id: REF, rodzaj: Z('domena', 'hosting', 'poczta', 'opieka', 'inne'), nazwa: T(), dostawca: T(), serwer: T(), termin: DATA, co_miesiecy: LICZBA(1, 120), koszt: KWOTA, cena: KWOTA, oplacone: FLAGA, notatka: T(10000) },
  },
  zadania: {
    wymagane: { tresc: 'Wpisz treść zadania' },
    pola: { tresc: T(1000), termin: DATA, zrobione: FLAGA, kontakt_id: REF, projekt_id: REF },
  },
  // Resztę danych wizytówki wpisuje pomiar z Google
  wizytowki: {
    wymagane: { nazwa: 'Podaj nazwę wizytówki' },
    pola: { kontakt_id: REF, nazwa: T(), frazy: FRAZY },
  },
};

const LISTY = {
  kontakty: 'SELECT * FROM kontakty ORDER BY nazwa COLLATE NOCASE',
  szanse: 'SELECT s.*, k.nazwa AS kontakt, k.firma FROM szanse s JOIN kontakty k ON k.id = s.kontakt_id ORDER BY s.zmieniono DESC',
  projekty: 'SELECT p.*, k.nazwa AS kontakt, k.firma FROM projekty p LEFT JOIN kontakty k ON k.id = p.kontakt_id ORDER BY p.utworzono DESC',
  odnowienia: 'SELECT o.*, k.nazwa AS kontakt, k.firma FROM odnowienia o JOIN kontakty k ON k.id = o.kontakt_id ORDER BY o.termin',
  zadania: `SELECT z.*, k.nazwa AS kontakt, p.nazwa AS projekt FROM zadania z LEFT JOIN kontakty k ON k.id = z.kontakt_id
            LEFT JOIN projekty p ON p.id = z.projekt_id ORDER BY z.zrobione, z.termin IS NULL, z.termin, z.utworzono DESC`,
  wizytowki: 'SELECT w.*, k.nazwa AS kontakt FROM wizytowki w LEFT JOIN kontakty k ON k.id = w.kontakt_id ORDER BY w.nazwa COLLATE NOCASE',
};

function przygotuj(tabela, dane, nowy) {
  const { pola, wymagane } = TABELE[tabela];
  const w = {};
  for (const [pole, czysc] of Object.entries(pola)) if (Object.hasOwn(dane, pole)) w[pole] = czysc(dane[pole]);
  for (const [pole, komunikat] of Object.entries(wymagane)) if ((nowy || pole in w) && !w[pole]) throw new Blad(komunikat);
  return w;
}

const wstaw = (env, tabela, w) => {
  const k = Object.keys(w);
  return env.DB.prepare(`INSERT INTO ${tabela} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`).bind(...Object.values(w));
};
const zapisz = (env, tabela, id, w) =>
  env.DB.prepare(`UPDATE ${tabela} SET ${Object.keys(w).map((k) => k + ' = ?').join(', ')} WHERE id = ?`).bind(...Object.values(w), id);
const wpis = (env, kontaktId, typ, tresc) =>
  env.DB.prepare('INSERT INTO aktywnosci (kontakt_id, typ, tresc) VALUES (?, ?, ?)').bind(kontaktId, typ, tekst(tresc, 2000));
const wiersz = async (env, tabela, id) => {
  const r = await env.DB.prepare(`SELECT * FROM ${tabela} WHERE id = ?`).bind(id).first();
  if (!r) throw new Blad('Nie ma takiego wpisu', 404);
  return r;
};

async function dodaj(env, tabela, dane) {
  const id = crypto.randomUUID();
  const w = { id, ...przygotuj(tabela, dane, true) };
  const kroki = [wstaw(env, tabela, w)];
  if (tabela === 'projekty') kroki.push(wpis(env, w.kontakt_id || null, 'projekt', `Nowy projekt: ${w.nazwa}`));
  if (tabela === 'szanse') kroki.push(wpis(env, w.kontakt_id, 'etap', `${w.tytul}: ${ETAPY[w.etap || 'nowe']}`));
  if (tabela === 'kontakty') kroki.push(wpis(env, id, 'kontakt', 'Dodano kontakt'));
  await env.DB.batch(kroki);
  return { id };
}

async function zmien(env, tabela, id, dane) {
  const stary = await wiersz(env, tabela, id);
  const w = przygotuj(tabela, dane, false);
  if (!Object.keys(w).length) return { ok: true };
  const kroki = [];
  if (tabela === 'szanse' && w.etap && w.etap !== stary.etap) {
    kroki.push(zapisz(env, tabela, id, w));
    kroki.push(env.DB.prepare("UPDATE szanse SET zmieniono = datetime('now') WHERE id = ?").bind(id));
    kroki.push(wpis(env, w.kontakt_id || stary.kontakt_id, 'etap', `${w.tytul || stary.tytul}: ${ETAPY[w.etap]}`));
    // Wygrana szansa zamienia zapytanie w klienta
    if (w.etap === 'wygrane') kroki.push(env.DB.prepare("UPDATE kontakty SET typ = 'klient' WHERE id = ?").bind(w.kontakt_id || stary.kontakt_id));
  } else {
    // Późniejszy termin to nowy okres, więc poprzedni mail o odnowieniu już się nie liczy
    if (tabela === 'odnowienia' && w.termin > stary.termin) w.mail_dnia = null;
    kroki.push(zapisz(env, tabela, id, w));
  }
  await env.DB.batch(kroki);
  return { ok: true };
}

async function usun(env, tabela, id) {
  if (tabela === 'kontakty') {
    const r = await env.DB.prepare(
      'SELECT (SELECT COUNT(*) FROM projekty WHERE kontakt_id = ?1) AS p, (SELECT COUNT(*) FROM odnowienia WHERE kontakt_id = ?1) AS o'
    )
      .bind(id)
      .first();
    if (r.p || r.o) throw new Blad('Ten kontakt ma projekty lub odnowienia. Najpierw je usuń albo zmień typ na „Były klient”.', 409);
  }
  await env.DB.prepare(`DELETE FROM ${tabela} WHERE id = ?`).bind(id).run();
  return { ok: true };
}

// ---------- zapytania: formularz ze strony i szybkie dodanie z telefonu ----------

async function przyjmijZapytanie(env, d, zrodlo) {
  let nazwa = tekst(d.name);
  const email = tekst(d.email).toLowerCase();
  const telefon = tekst(d.phone, 60);
  const wiadomosc = tekst(d.message, 10000);
  if (!nazwa) nazwa = email || telefon;
  if (!nazwa) throw new Blad('Podaj nazwę, e-mail albo telefon');

  const nr = cyfry(telefon);
  let k = email ? await env.DB.prepare('SELECT * FROM kontakty WHERE email = ? LIMIT 1').bind(email).first() : null;
  if (!k && nr.length >= 9) {
    const { results } = await env.DB.prepare("SELECT * FROM kontakty WHERE telefon <> ''").all();
    k = results.find((x) => cyfry(x.telefon) === nr);
  }

  const kontaktId = k?.id || crypto.randomUUID();
  const szansaId = crypto.randomUUID();
  const kroki = [];
  if (!k) kroki.push(wstaw(env, 'kontakty', { id: kontaktId, nazwa, firma: tekst(d.company), email, telefon, zrodlo }));
  else {
    // Znany kontakt: uzupełniamy tylko puste pola
    const brak = {};
    if (!k.email && email) brak.email = email;
    if (!k.telefon && telefon) brak.telefon = telefon;
    if (Object.keys(brak).length) kroki.push(zapisz(env, 'kontakty', kontaktId, brak));
  }
  kroki.push(
    wstaw(env, 'szanse', {
      id: szansaId,
      kontakt_id: kontaktId,
      tytul: tekst(d.title) || `Zapytanie: ${nazwa}`.slice(0, 300),
      wartosc: KWOTA(d.value),
      notatka: wiadomosc,
      strona: tekst(d.source_page, 500),
    }),
    wpis(env, kontaktId, 'lead', `Nowe zapytanie (${zrodlo})${wiadomosc ? ': ' + wiadomosc.slice(0, 200) : ''}`)
  );
  await env.DB.batch(kroki);
  return { ok: true, kontakt_id: kontaktId, szansa_id: szansaId, nowy_kontakt: !k };
}

async function webhook(request, env) {
  const klucz = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || request.headers.get('x-api-key') || '';
  if (!env.WEBHOOK_KLUCZ || !(await rowne(klucz, env.WEBHOOK_KLUCZ))) return blad('Brak dostępu', 401);
  const d = await request.json().catch(() => null);
  if (!d || typeof d !== 'object') return blad('Oczekiwano JSON');
  return json(await przyjmijZapytanie(env, d, 'strona WWW'), 201);
}

// ---------- widoki złożone ----------

const DO_ODEZWANIA = `FROM kontakty WHERE typ IN ('klient','byly') AND kontakt_co_dni > 0
  AND (odloz_do IS NULL OR odloz_do <= ?1)
  AND (ostatni_kontakt IS NULL OR date(ostatni_kontakt, '+' || kontakt_co_dni || ' days') <= ?1)`;

async function pulpit(env) {
  const d = dzis();
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p);
  const [starzy, ile, zadania, odnowienia, szanse, rozmowy] = await env.DB.batch([
    // Najpierw ci, o których wiemy, że milczymy najdłużej, potem bez daty
    q(`SELECT id, nazwa, firma, email, telefon, ostatni_kontakt ${DO_ODEZWANIA} ORDER BY ostatni_kontakt IS NULL, ostatni_kontakt, nazwa LIMIT 5`, d),
    q(`SELECT COUNT(*) AS n ${DO_ODEZWANIA}`, d),
    q(`SELECT z.*, k.nazwa AS kontakt, p.nazwa AS projekt FROM zadania z LEFT JOIN kontakty k ON k.id = z.kontakt_id
       LEFT JOIN projekty p ON p.id = z.projekt_id WHERE z.zrobione = 0 AND z.termin <= ? ORDER BY z.termin`, d),
    q(`SELECT o.*, k.nazwa AS kontakt, k.firma FROM odnowienia o JOIN kontakty k ON k.id = o.kontakt_id
       WHERE o.termin <= ? ORDER BY o.termin`, dzis(30)),
    q(`SELECT etap, COUNT(*) AS ile, SUM(wartosc) AS suma FROM szanse WHERE etap IN ('nowe','rozmowa','wycena') GROUP BY etap`),
    // Tylko to, co Marcin sam zapisał. Zmiany etapów i odnowienia są na karcie klienta
    q(`SELECT a.*, k.nazwa AS kontakt FROM aktywnosci a JOIN kontakty k ON k.id = a.kontakt_id WHERE a.typ IN ('kontakt','notatka') AND a.tresc <> 'Dodano kontakt' ORDER BY a.id DESC LIMIT 5`),
  ]);
  return {
    dzis: d,
    starzy: starzy.results,
    starzy_ile: ile.results[0].n,
    zadania: zadania.results,
    odnowienia: odnowienia.results,
    szanse: szanse.results,
    rozmowy: rozmowy.results,
    zalegle: (await listaFaktur(env)).filter((f) => f.termin && f.termin < d && f.zaplacono < f.brutto && !f.korekta).reverse(),
  };
}

async function kartaKontaktu(env, id) {
  const kontakt = await wiersz(env, 'kontakty', id);
  const q = (sql) => env.DB.prepare(sql).bind(id);
  const [szanse, projekty, odnowienia, zadania, aktywnosci] = await env.DB.batch([
    q('SELECT * FROM szanse WHERE kontakt_id = ? ORDER BY utworzono DESC'),
    q('SELECT * FROM projekty WHERE kontakt_id = ? ORDER BY utworzono DESC'),
    q('SELECT * FROM odnowienia WHERE kontakt_id = ? ORDER BY termin'),
    q(`SELECT * FROM zadania WHERE kontakt_id = ?1 OR projekt_id IN (SELECT id FROM projekty WHERE kontakt_id = ?1) ORDER BY zrobione, termin IS NULL, termin`),
    q('SELECT * FROM aktywnosci WHERE kontakt_id = ? ORDER BY id DESC LIMIT 50'),
  ]);
  return {
    kontakt,
    szanse: szanse.results,
    projekty: projekty.results,
    odnowienia: odnowienia.results,
    zadania: zadania.results,
    aktywnosci: aktywnosci.results,
    faktury: (await listaFaktur(env)).filter((f) => f.kontakt_id === id),
  };
}

// Dodaje miesiące, pilnując końca miesiąca (31.01 + 1 mies. = 28.02)
function dodajMiesiace(data, ile) {
  const [r, m, d] = data.split('-').map(Number);
  const ostatni = new Date(Date.UTC(r, m - 1 + ile + 1, 0)).getUTCDate();
  return new Date(Date.UTC(r, m - 1 + ile, Math.min(d, ostatni))).toISOString().slice(0, 10);
}

async function odnow(env, id) {
  const o = await wiersz(env, 'odnowienia', id);
  const termin = dodajMiesiace(o.termin, o.co_miesiecy);
  // Warunek na stary termin: podwójne kliknięcie nie przesunie daty o dwa okresy
  const r = await env.DB.prepare('UPDATE odnowienia SET termin = ?, oplacone = 0, mail_dnia = NULL WHERE id = ? AND termin = ?').bind(termin, id, o.termin).run();
  if (r.meta.changes) await wpis(env, o.kontakt_id, 'odnowienie', `Odnowiono ${o.nazwa} do ${termin}`).run();
  return { termin };
}

// Gotowy mail o odnowieniu. Usługi tego samego klienta z bliskim terminem idą w jednej wiadomości.
const RAZEM_DNI = 45;
async function przygotujMail(env, id, p) {
  const o = await wiersz(env, 'odnowienia', id);
  const k = await wiersz(env, 'kontakty', o.kontakt_id);
  if (k.nazwa === DO_PRZYPISANIA) throw new Blad('Najpierw przypisz usługę do klienta');
  const { results } = await env.DB.prepare(
    `SELECT * FROM odnowienia WHERE id = ?1 OR (kontakt_id = ?2 AND oplacone = 0 AND abs(julianday(termin) - julianday(?3)) <= ?4) ORDER BY id <> ?1, termin`
  )
    .bind(id, o.kontakt_id, o.termin, RAZEM_DNI)
    .all();
  const wariant = Z(...WARIANTY)(p.get('wariant') || 'pytanie');
  const wybrane = p.has('uslugi') ? new Set(p.get('uslugi').split(',')) : null;
  const uslugi = results.filter((u) => u.id === id || !wybrane || wybrane.has(u.id));
  return {
    do: k.email,
    konto: env.MAIL_DO,
    ...mailOdnowienia(uslugi, wariant, env.KONTO, dzis()),
    uslugi: results.map((u) => ({ id: u.id, nazwa: u.nazwa, termin: u.termin, cena: u.cena, wybrana: uslugi.includes(u) })),
  };
}

// Mail wysyła Marcin z Gmaila, CRM zapisuje tylko, że treść została przygotowana
async function zapiszMail(env, id, ids) {
  const o = await wiersz(env, 'odnowienia', id);
  if (!Array.isArray(ids) || ids.length > 50) throw new Blad('Nieprawidłowe dane');
  const { results } = await env.DB.prepare('SELECT id, nazwa FROM odnowienia WHERE kontakt_id = ?').bind(o.kontakt_id).all();
  const uslugi = results.filter((u) => u.id === id || ids.includes(u.id));
  await env.DB.batch([
    ...uslugi.map((u) => zapisz(env, 'odnowienia', u.id, { mail_dnia: dzis() })),
    wpis(env, o.kontakt_id, 'odnowienie', `Przygotowano mail o odnowieniu: ${uslugi.map((u) => u.nazwa).join(', ')}`),
  ]);
  return { ok: true };
}

// Poranny mail do Marcina
async function wyslijPrzeglad(env) {
  const d = dzis();
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p);
  const [odnowienia, zadania, oferty] = await env.DB.batch([
    q('SELECT o.*, k.nazwa AS kontakt FROM odnowienia o JOIN kontakty k ON k.id = o.kontakt_id WHERE o.termin <= ? ORDER BY o.termin', dzis(30)),
    q('SELECT z.*, k.nazwa AS kontakt FROM zadania z LEFT JOIN kontakty k ON k.id = z.kontakt_id WHERE z.zrobione = 0 AND z.termin <= ? ORDER BY z.termin', d),
    // Wycena bez odpowiedzi od tygodnia albo zapytanie, na które Marcin jeszcze nie odpisał
    q(`SELECT s.*, k.nazwa AS kontakt FROM szanse s JOIN kontakty k ON k.id = s.kontakt_id
       WHERE s.etap = 'nowe' OR (s.etap = 'wycena' AND date(s.zmieniono) <= ?) ORDER BY s.etap, s.zmieniono`, dzis(-7)),
  ]);
  const mail = przegladDnia({ dzis: d, odnowienia: odnowienia.results, zadania: zadania.results, oferty: oferty.results }, env.PANEL);
  if (mail) await wyslijDoMnie(env, mail);
  return { wyslano: !!mail };
}

// Pusty, „brak” albo „-” w polu NIP nie może połączyć różnych klientów
const nipKlucz = (v) => {
  const n = String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^PL(?=\d{10}$)/, '');
  return n.replace(/\D/g, '').length >= 8 ? n : '';
};
const nazwaKlucz = (k) => (k.firma || k.nazwa).toLowerCase().replace(/\s+/g, ' ').trim();
// Ten sam NIP to ten sam klient. Gdy któraś strona nie ma NIP-u, decyduje e-mail albo nazwa.
// Dwie firmy z różnymi NIP-ami i wspólnym e-mailem zostają osobno.
const tenSam = (a, b) => {
  const na = nipKlucz(a.nip);
  const nb = nipKlucz(b.nip);
  if (na && nb) return na === nb;
  return (!!a.email && a.email === b.email) || nazwaKlucz(a) === nazwaKlucz(b);
};

async function importuj(env, wiersze) {
  if (!Array.isArray(wiersze) || wiersze.length > 1000) throw new Blad('Importuj maksymalnie 1000 wierszy naraz');
  const { results: znani } = await env.DB.prepare('SELECT id, nazwa, firma, email, telefon, nip, ostatni_kontakt FROM kontakty').all();
  const nowi = new Set();
  const zmiany = new Map();
  let pominiete = 0;
  for (const x of wiersze) {
    const firma = tekst(x?.firma);
    const w = { nazwa: tekst(x?.nazwa) || firma, firma, email: tekst(x?.email).toLowerCase(), telefon: tekst(x?.telefon, 60), nip: tekst(x?.nip, 20), notatki: tekst(x?.notatki, 2000), ostatni_kontakt: DATA(x?.ostatni_kontakt), zrodlo: tekst(x?.zrodlo, 60) || 'import' };
    if (!w.nazwa) {
      pominiete++;
      continue;
    }
    const k = znani.find((z) => tenSam(z, w));
    if (!k) {
      const nowy = { id: crypto.randomUUID(), ...w, typ: 'klient' };
      znani.push(nowy);
      nowi.add(nowy);
      continue;
    }
    // Znany klient: uzupełniamy puste pola i nowszą datę kontaktu
    const brak = {};
    for (const p of ['email', 'telefon', 'nip']) if (!k[p] && w[p]) brak[p] = w[p];
    if (w.ostatni_kontakt && w.ostatni_kontakt > (k.ostatni_kontakt || '')) brak.ostatni_kontakt = w.ostatni_kontakt;
    Object.assign(k, brak);
    if (nowi.has(k) || !Object.keys(brak).length) pominiete++;
    else zmiany.set(k.id, { ...zmiany.get(k.id), ...brak });
  }
  const kroki = [...nowi].map((k) => wstaw(env, 'kontakty', k));
  for (const [id, w] of zmiany) kroki.push(zapisz(env, 'kontakty', id, w));
  if (nowi.size) kroki.push(wpis(env, null, 'kontakt', `Zaimportowano kontakty: ${nowi.size}`));
  if (kroki.length) await env.DB.batch(kroki);
  return { dodane: nowi.size, nowi: [...nowi].map((k) => k.nazwa), uzupelnione: zmiany.size, pominiete };
}

// Faktury są kopią z iFirmy. Po ostatniej stronie roku znikają te, których w iFirmie już nie ma.
async function pobierzFaktury(env, rok, strona, start) {
  const { faktury: lista, dalej } = await fakturyZKwotami(env, rok, strona);
  const kroki = lista.map((f) =>
    env.DB.prepare(`INSERT OR REPLACE INTO faktury (id, numer, nazwa, nip, data, termin, brutto, zaplacono, waluta, korekta, pobrano) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(f.id, f.numer, f.nazwa, f.nip, f.data, f.termin, f.brutto, f.zaplacono, f.waluta, f.korekta, start)
  );
  if (!dalej) kroki.push(env.DB.prepare('DELETE FROM faktury WHERE data BETWEEN ? AND ? AND pobrano < ?').bind(`${rok}-01-01`, `${rok}-12-31`, start));
  if (kroki.length) await env.DB.batch(kroki);
  return { ile: lista.length, dalej };
}

// Faktury razem z klientem z CRM, dopasowanym po NIP-ie, a bez niego po nazwie
async function listaFaktur(env) {
  const [f, k] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM faktury ORDER BY data DESC, numer DESC'),
    env.DB.prepare('SELECT id, nazwa, firma, nip FROM kontakty'),
  ]);
  // Klucze liczymy raz: przy każdej parze faktura i klient zabrakłoby czasu procesora Workera
  const poNip = new Map(k.results.map((z) => [nipKlucz(z.nip), z]));
  const poNazwie = new Map(k.results.map((z) => [nazwaKlucz(z), z]));
  return f.results.map((x) => {
    const nip = nipKlucz(x.nip);
    const imiennik = poNazwie.get(nazwaKlucz(x));
    const kto = (nip && poNip.get(nip)) || (imiennik && !(nip && nipKlucz(imiennik.nip)) ? imiennik : null);
    return { ...x, kontakt_id: kto?.id, kontakt: kto?.nazwa };
  });
}

// Terminy usług prosto od dostawcy. Nowe usługi czekają pod kontaktem „Do przypisania”, aż wybierzesz klienta.
const DO_PRZYPISANIA = 'Do przypisania';
async function odDostawcy(env, dostawca, rodzaj, { uslugi, nieudane }, dodawaj = true) {
  const { results: znane } = await env.DB.prepare('SELECT id, kontakt_id, nazwa, dostawca, termin FROM odnowienia WHERE rodzaj = ?').bind(rodzaj).all();
  const kroki = [];
  const nowe = [];
  let zmienione = 0;
  for (const d of uslugi) {
    // Ta sama domena bywa podczas przenosin u dwóch dostawców, więc najpierw szukamy wpisu tego dostawcy
    const pasujace = znane.filter((z) => z.nazwa.trim().toLowerCase() === d.nazwa);
    const o = pasujace.find((z) => z.dostawca === dostawca) || pasujace.find((z) => !z.dostawca);
    if (!o) nowe.push(d);
    else if (o.termin !== d.termin || !o.dostawca) {
      zmienione++;
      const w = { termin: d.termin, dostawca };
      // Późniejszy termin to odnowiona usługa, więc wpłata dotyczy już kolejnego okresu
      if (d.termin > o.termin) {
        w.oplacone = 0;
        w.mail_dnia = null;
        kroki.push(wpis(env, o.kontakt_id, 'odnowienie', `Odnowiono ${o.nazwa} do ${d.termin}`));
      }
      kroki.push(zapisz(env, 'odnowienia', o.id, w));
    }
  }
  if (dodawaj && nowe.length) {
    let k = await env.DB.prepare('SELECT id FROM kontakty WHERE nazwa = ?').bind(DO_PRZYPISANIA).first();
    if (!k) {
      k = { id: crypto.randomUUID() };
      kroki.push(wstaw(env, 'kontakty', { id: k.id, nazwa: DO_PRZYPISANIA, typ: 'klient', kontakt_co_dni: 0 }));
    }
    for (const d of nowe) kroki.push(wstaw(env, 'odnowienia', { id: crypto.randomUUID(), kontakt_id: k.id, rodzaj, dostawca, ...d }));
  }
  if (kroki.length) await env.DB.batch(kroki);
  return { dodane: dodawaj ? nowe.length : 0, obce: dodawaj ? 0 : nowe.length, zmienione, bez_zmian: uslugi.length - nowe.length - zmienione, nieudane: dodawaj ? nieudane : nieudane.filter((n) => znane.some((z) => z.nazwa.trim().toLowerCase() === n)) };
}

// ---------- wizytówki Google ----------

const POMIAR_CO_DNI = 7;
const CRON_WIZYTOWKI = '*/5 2 * * *'; // taki sam jak w wrangler.jsonc

// Lista wszystkich wizytówek z historią ostatnich dwóch miesięcy, porównania liczy panel
async function wizytowki(env) {
  const [lista, pozycje, opinie] = await env.DB.batch([
    env.DB.prepare(LISTY.wizytowki),
    env.DB.prepare('SELECT wizytowka_id, dzien, fraza, pozycja FROM pozycje WHERE dzien >= ? ORDER BY dzien').bind(dzis(-70)),
    env.DB.prepare('SELECT * FROM opinie WHERE dzien >= ? ORDER BY dzien').bind(dzis(-70)),
  ]);
  return { lista: lista.results, pozycje: pozycje.results, opinie: opinie.results };
}

async function kartaWizytowki(env, id) {
  const w = await wiersz(env, 'wizytowki', id);
  const q = (sql) => env.DB.prepare(sql).bind(id);
  const [kontakt, pozycje, opinie] = await env.DB.batch([
    q('SELECT k.id, k.nazwa FROM kontakty k JOIN wizytowki w ON w.kontakt_id = k.id WHERE w.id = ?'),
    q('SELECT * FROM pozycje WHERE wizytowka_id = ? ORDER BY dzien DESC LIMIT 500'),
    q('SELECT * FROM opinie WHERE wizytowka_id = ? ORDER BY dzien DESC LIMIT 60'),
  ]);
  return { wizytowka: { ...w, kontakt: kontakt.results[0]?.nazwa }, pozycje: pozycje.results.reverse(), opinie: opinie.results.reverse() };
}

// Do kogo należy wizytówka: po domenie strony, telefonie, domenie e-maila, a na końcu po nazwie. Gdy pasuje kilku klientów, wybiera Marcin.
const WSPOLNE_SKRZYNKI = /^(gmail|googlemail|wp|o2|onet|op|interia|poczta|tlen|vp|autograf|buziaczek|outlook|hotmail|yahoo|icloud|me|t-online|gmx)\./;
const slowa = (t) => String(t || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((s) => s.length > 2);
const OGOLNE = new Set(slowa('firma usługi handel sklep gabinet biuro zakład przedsiębiorstwo spółka sp zoo phu fhu pphu turek koło konin uniejów polska lekarski lekarz centrum dr med lek oraz pokoje transport komornik sądowy przy sądzie rejonowym'));
async function rozpoznajKlienta(env) {
  const [k, d] = await env.DB.batch([
    env.DB.prepare('SELECT id, nazwa, firma, email, telefon FROM kontakty WHERE nazwa <> ?').bind(DO_PRZYPISANIA),
    env.DB.prepare("SELECT o.nazwa, o.kontakt_id FROM odnowienia o JOIN kontakty k ON k.id = o.kontakt_id WHERE k.nazwa <> ? AND o.nazwa LIKE '%.%'").bind(DO_PRZYPISANIA),
  ]);
  const kontakty = k.results.map((x) => ({
    id: x.id,
    telefony: x.telefon.split(/[,;/]/).map(cyfry).filter((t) => t.length >= 9),
    skrzynka: x.email.split('@')[1] || '',
    nazwy: [x.nazwa, x.firma].map((t) => slowa(t).filter((s) => !OGOLNE.has(s))).filter((s) => s.length),
  }));
  const jeden = (ids) => (new Set(ids).size === 1 ? ids[0] : null);
  return (w) => {
    const domena = domenaZ(w.strona);
    const nr = cyfry(w.telefon);
    const s = new Set(slowa(w.nazwa));
    const zDomeny = domena ? d.results.filter((o) => o.nazwa.trim().toLowerCase() === domena) : [];
    const zPoddomeny = domena ? d.results.filter((o) => domena.endsWith('.' + o.nazwa.trim().toLowerCase())) : [];
    return (
      jeden(zDomeny.map((o) => o.kontakt_id)) ||
      jeden(zPoddomeny.map((o) => o.kontakt_id)) ||
      (nr.length >= 9 && jeden(kontakty.filter((x) => x.telefony.includes(nr)).map((x) => x.id))) ||
      (domena && jeden(kontakty.filter((x) => x.skrzynka && !WSPOLNE_SKRZYNKI.test(x.skrzynka) && x.skrzynka === domena).map((x) => x.id))) ||
      // Wszystkie znaczące słowa z nazwiska lub firmy, pojedyncze słowo tylko gdy jest długie
      jeden(kontakty.filter((x) => x.nazwy.some((n) => (n.length > 1 || n[0].length > 5) && n.every((y) => s.has(y)))).map((x) => x.id)) ||
      null
    );
  };
}

// Plik „Eksportuj” z business.google.com. Ponowne wczytanie odświeża dane, ale nie rusza klienta ani fraz.
async function wczytajWizytowki(env, wiersze) {
  if (!Array.isArray(wiersze) || !wiersze.length || wiersze.length > 300) throw new Blad('Wczytaj od 1 do 300 wizytówek naraz');
  const { results: znane } = await env.DB.prepare('SELECT id, kod, nazwa, adres, kontakt_id FROM wizytowki').all();
  const klient = await rozpoznajKlienta(env);
  const klucz = (t) => slowa(t).join(' ');
  const kroki = [];
  const bez = [];
  let dodane = 0;
  for (const x of wiersze) {
    const miasto = tekst(x?.miasto);
    const dane = { ...przygotuj('wizytowki', { nazwa: x?.nazwa }, true), kod: tekst(x.kod, 60), adres: tekst(x.adres), kraj: tekst(x.kraj, 2).toUpperCase() || 'PL', strona: tekst(x.strona, 500), telefon: tekst(x.telefon, 60), kategoria: tekst(x.kategoria), godziny: FLAGA(x.godziny), stan: tekst(x.stan, 60) };
    const stara =
      znane.find((z) => dane.kod && z.kod === dane.kod) ||
      znane.find((z) => !(z.kod && dane.kod) && klucz(z.nazwa) === klucz(dane.nazwa) && klucz(z.adres).includes(klucz(miasto)));
    const kontakt_id = stara?.kontakt_id || klient(dane);
    if (!kontakt_id) bez.push(dane.nazwa);
    if (stara) {
      znane.splice(znane.indexOf(stara), 1); // dwa wiersze z pliku nie mogą trafić w tę samą wizytówkę
      const { nazwa, ...w } = dane;
      kroki.push(zapisz(env, 'wizytowki', stara.id, { ...w, kontakt_id }));
    } else {
      dodane++;
      kroki.push(wstaw(env, 'wizytowki', { id: crypto.randomUUID(), ...dane, kontakt_id, potwierdzona: 1, frazy: FRAZY(x.frazy) }));
    }
  }
  await env.DB.batch(kroki);
  return { dodane, odswiezone: wiersze.length - dodane, bez_klienta: bez };
}

async function dodajWizytowke(env, d) {
  const [lat, lng] = [Number(d.lat), Number(d.lng)];
  if (!tekst(d.place_id) || !lat || !lng || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Blad('Nieprawidłowe dane wizytówki');
  if (await env.DB.prepare('SELECT 1 FROM wizytowki WHERE place_id = ?').bind(tekst(d.place_id)).first()) throw new Blad(`Ta wizytówka już jest w CRM: ${tekst(d.nazwa)}`, 409);
  const w = {
    id: crypto.randomUUID(),
    ...przygotuj('wizytowki', { nazwa: d.nazwa, frazy: d.frazy || d.kategoria }, true),
    place_id: tekst(d.place_id),
    adres: tekst(d.adres),
    strona: tekst(d.strona, 500),
    telefon: tekst(d.telefon, 60),
    kategoria: tekst(d.kategoria),
    lat,
    lng,
    ocena: Number(d.ocena) || null,
    opinie: Math.max(0, Math.round(Number(d.opinie) || 0)),
    godziny: FLAGA(d.godziny),
    potwierdzona: FLAGA(d.potwierdzona),
    zamknieta: FLAGA(d.zamknieta),
  };
  w.kontakt_id = (await rozpoznajKlienta(env))(w);
  await wstaw(env, 'wizytowki', w).run();
  return { id: w.id };
}

async function pomiar(env, id) {
  const w = await wiersz(env, 'wizytowki', id);
  const d = dzis();
  await zapisz(env, 'wizytowki', id, { proba: d }).run();
  const { pozycje, firma: znaleziona } = await zmierz(env, w, w.frazy.split('\n').filter(Boolean));
  // To samo miejsce nie może mieć dwóch wpisów, np. gdy Google ma duplikat wizytówki
  const zajete = znaleziona && !w.place_id && (await env.DB.prepare('SELECT 1 FROM wizytowki WHERE place_id = ?').bind(znaleziona.place_id).first());
  const firma = zajete ? null : znaleziona;
  const kroki = (zajete ? [] : pozycje).map((p) =>
    env.DB.prepare('INSERT OR REPLACE INTO pozycje (wizytowka_id, dzien, fraza, pozycja, wyzej) VALUES (?,?,?,?,?)').bind(id, d, p.fraza, p.pozycja, JSON.stringify(p.wyzej))
  );
  const nowe = { zmierzono: d };
  if (firma) {
    if (!w.place_id) Object.assign(nowe, { place_id: firma.place_id, lat: firma.lat, lng: firma.lng });
    // Nazwę Marcin mógł skrócić, więc jej nie nadpisujemy
    for (const p of ['adres', 'strona', 'telefon', 'kategoria', 'ocena', 'opinie']) nowe[p] = firma[p];
    for (const p of ['godziny', 'potwierdzona', 'zamknieta']) nowe[p] = FLAGA(firma[p]);
    kroki.push(env.DB.prepare('INSERT OR REPLACE INTO opinie (wizytowka_id, dzien, ocena, ile) VALUES (?,?,?,?)').bind(id, d, firma.ocena, firma.opinie));
  }
  await env.DB.batch([...kroki, zapisz(env, 'wizytowki', id, nowe)]);
  return { ok: true, znaleziona: !!firma };
}

// Cron mierzy po dwie wizytówki naraz. Nieudana próba czeka do następnego dnia, żeby nie blokować pozostałych.
async function pomiarTygodniowy(env) {
  if (!env.DATAFORSEO_LOGIN) return;
  const { results } = await env.DB.prepare(
    `SELECT id FROM wizytowki WHERE stan = '' AND (zmierzono IS NULL OR zmierzono <= ?) AND (proba IS NULL OR proba < ?) ORDER BY zmierzono IS NOT NULL, zmierzono LIMIT 2`
  )
    .bind(dzis(-POMIAR_CO_DNI), dzis())
    .all();
  for (const { id } of results) await pomiar(env, id).catch((e) => console.error('pomiar wizytówki', id, e.message));
}

async function eksport(env) {
  const tabele = [...Object.keys(TABELE), 'aktywnosci', 'pozycje', 'opinie'];
  const wyniki = await env.DB.batch(tabele.map((t) => env.DB.prepare(`SELECT * FROM ${t}`)));
  return json(Object.fromEntries(tabele.map((t, i) => [t, wyniki[i].results])), 200, {
    'content-disposition': `attachment; filename="crm-kopia-${dzis()}.json"`,
  });
}

// ---------- router ----------

async function api(request, env, sciezka) {
  const m = request.method;
  if (sciezka === '/api/webhook/lead' && m === 'POST') return webhook(request, env);
  if (sciezka === '/api/zaloguj' && m === 'POST') return zaloguj(request, env);
  if (!(await zalogowany(request, env))) return blad('Zaloguj się', 401);

  const [zasob, id, akcja] = sciezka.slice('/api/'.length).split('/');
  const dane = async () => {
    const d = await request.json().catch(() => null);
    if (!d || typeof d !== 'object') throw new Blad('Nieprawidłowe dane');
    return d;
  };

  if (m === 'POST' && zasob === 'wyloguj') {
    await env.DB.prepare('DELETE FROM sesje WHERE token_hash = ?').bind(await sha256(token(request))).run();
    return json({ ok: true }, 200, { 'set-cookie': ciastko(request, '', 0) });
  }
  if (m === 'GET' && zasob === 'pulpit') return json(await pulpit(env));
  if (m === 'POST' && zasob === 'przeglad') return json(await wyslijPrzeglad(env));
  if (m === 'GET' && zasob === 'eksport') return eksport(env);
  if (m === 'POST' && zasob === 'import') return json(await importuj(env, (await dane()).wiersze));
  // Konto HRD jest wspólne z drugą osobą, więc nieznanych domen nie dodajemy
  if (m === 'POST' && zasob === 'hrd') return json(await odDostawcy(env, 'HRD', 'domena', await domenyHrd(env), false));
  if (m === 'POST' && zasob === 'ovh') return json(await odDostawcy(env, 'OVH', 'domena', await domenyOvh(env)));
  if (zasob === 'ifirma' && id === 'faktury' && m === 'GET') {
    const p = new URL(request.url).searchParams;
    return json(await faktury(env, LICZBA(2005, 2100)(p.get('rok')), LICZBA(1, 500)(p.get('strona'))));
  }
  if (m === 'GET' && zasob === 'faktury') return json(await listaFaktur(env));
  if (zasob === 'ifirma' && id === 'faktury' && m === 'POST') {
    const d = await dane();
    return json(await pobierzFaktury(env, LICZBA(2005, 2100)(d.rok), LICZBA(1, 500)(d.strona), LICZBA(1, 9e15)(d.start)));
  }
  if (zasob === 'ifirma' && id === 'klienci' && m === 'POST') {
    const { lista, zFaktury } = await dane();
    // Limit zapytań Workera na jedno wywołanie, panel wysyła kolejne porcje
    if (!Array.isArray(lista) || lista.length > 20) throw new Blad('Maksymalnie 20 klientów naraz');
    // Klientów z kompletem danych nie odpytujemy drugi raz, więc przerwane pobieranie szybko rusza dalej
    const { results } = await env.DB.prepare("SELECT nazwa, firma, email, nip, ostatni_kontakt FROM kontakty WHERE email <> ''").all();
    const doPobrania = lista.filter((k) => {
      const f = { nazwa: tekst(k?.nazwa), nip: k?.nip };
      return !results.some((z) => tenSam(z, f) && (z.ostatni_kontakt || '') >= tekst(k?.data));
    });
    const { wynik, nieudane } = await kontrahenci(env, doPobrania, zFaktury === true);
    const r = await importuj(env, wynik);
    return json({ ...r, pominiete: r.pominiete + lista.length - doPobrania.length, nieudane });
  }
  if (m === 'POST' && zasob === 'szybkie') {
    const d = await dane();
    return json(await przyjmijZapytanie(env, d, tekst(d.zrodlo, 60) || 'telefon'), 201);
  }

  if (zasob === 'wizytowki') {
    if (m === 'GET') return json(id ? await kartaWizytowki(env, id) : await wizytowki(env));
    if (m === 'POST' && !id) return json(await dodajWizytowke(env, await dane()), 201);
    if (m === 'POST' && id === 'szukaj') {
      const nazwa = tekst((await dane()).nazwa);
      if (!nazwa) throw new Blad('Podaj nazwę firmy');
      return json(await znajdzFirme(env, nazwa));
    }
    if (m === 'POST' && id === 'plik') return json(await wczytajWizytowki(env, (await dane()).wiersze));
    if (m === 'POST' && akcja === 'pomiar') return json(await pomiar(env, id));
  }

  if (Object.hasOwn(TABELE, zasob)) {
    if (!id) {
      if (m === 'GET') return json((await env.DB.prepare(LISTY[zasob]).all()).results);
      if (m === 'POST') return json(await dodaj(env, zasob, await dane()), 201);
    } else if (!akcja) {
      if (m === 'GET' && zasob === 'kontakty') return json(await kartaKontaktu(env, id));
      if (m === 'PUT') return json(await zmien(env, zasob, id, await dane()));
      if (m === 'DELETE') return json(await usun(env, zasob, id));
    } else if (m === 'POST' && zasob === 'kontakty' && akcja === 'odezwalem') {
      await wiersz(env, 'kontakty', id);
      const notatka = tekst((await dane()).notatka, 2000);
      await env.DB.batch([
        env.DB.prepare('UPDATE kontakty SET ostatni_kontakt = ?, odloz_do = NULL WHERE id = ?').bind(dzis(), id),
        wpis(env, id, 'kontakt', notatka || 'Kontakt z klientem'),
      ]);
      return json({ ok: true });
    } else if (m === 'POST' && zasob === 'kontakty' && akcja === 'odloz') {
      await env.DB.prepare('UPDATE kontakty SET odloz_do = ? WHERE id = ?').bind(dzis(30), id).run();
      return json({ ok: true });
    } else if (m === 'POST' && zasob === 'kontakty' && akcja === 'notatka') {
      const { tresc } = await dane();
      if (!tekst(tresc)) throw new Blad('Wpisz notatkę');
      await wiersz(env, 'kontakty', id);
      await wpis(env, id, 'notatka', tresc).run();
      return json({ ok: true }, 201);
    } else if (m === 'POST' && zasob === 'odnowienia' && akcja === 'odnow') {
      return json(await odnow(env, id));
    } else if (zasob === 'odnowienia' && akcja === 'mail') {
      if (m === 'GET') return json(await przygotujMail(env, id, new URL(request.url).searchParams));
      if (m === 'POST') return json(await zapiszMail(env, id, (await dane()).uslugi));
    }
  }
  return blad('Nie ma takiego adresu', 404);
}

export default {
  // Cron działa w UTC, więc budzi się o 5 i 6, a mail wychodzi tylko o 7 rano czasu polskiego
  async scheduled({ cron, scheduledTime }, env) {
    if (cron === CRON_WIZYTOWKI) return pomiarTygodniowy(env);
    const godzina = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(scheduledTime);
    if (godzina === '07') await wyslijPrzeglad(env);
  },
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await api(request, env, pathname);
    } catch (e) {
      if (e instanceof Blad) return blad(e.message, e.status);
      if (e instanceof BladIfirma || e instanceof BladHrd || e instanceof BladOvh || e instanceof BladMail || e instanceof BladMap) return blad(e.message, 502);
      if (/FOREIGN KEY/i.test(e.message)) return blad('Powiązany kontakt lub projekt nie istnieje', 409);
      console.error(e);
      return blad('Coś poszło nie tak. Spróbuj ponownie.', 500);
    }
  },
};

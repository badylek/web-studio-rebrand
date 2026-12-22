// Testy głównych ścieżek na działającym Workerze i osobnej, tymczasowej bazie. Uruchom: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { onRequestPost } from '../../strona/functions/api/kontakt.js';

const PORT = 8799;
const URL_ = `http://localhost:${PORT}`;
const katalog = mkdtempSync(join(tmpdir(), 'crm-test-'));
const wrangler = join(import.meta.dirname, '../node_modules/wrangler/bin/wrangler.js');
const cwd = join(import.meta.dirname, '..');
let serwer;
const IFIRMA_KLUCZ = 'EAB0D8ACF3308F3B';
let ifirma;
let ciastko = '';

const api = async (sciezka, metoda = 'GET', cialo, naglowki = {}) => {
  const r = await fetch(`${URL_}/api/${sciezka}`, {
    method: metoda,
    headers: { cookie: ciastko, 'content-type': 'application/json', ...naglowki },
    body: cialo && JSON.stringify(cialo),
  });
  return { status: r.status, d: await r.json(), naglowki: r.headers };
};
const dzis = (plus = 0) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date(Date.now() + plus * 86400000));
const klucz = { authorization: 'Bearer test-klucz' };

before(async () => {
  execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'crm', '--local', '--persist-to', katalog, '--file=schema.sql'], { cwd, stdio: 'pipe' });
  // Atrapa iFirmy: sprawdza podpis i oddaje zmyślone dane
  ifirma = createServer((req, res) => {
    const u = new URL(req.url, `http://${req.headers.host}`);
    const hash = createHmac('sha1', Buffer.from(IFIRMA_KLUCZ, 'hex')).update(u.origin + u.pathname + 'jan' + 'faktura').digest('hex');
    const odp = (o) => res.end(JSON.stringify({ response: { Kod: 0, Informacja: '', ...o } }));
    if (req.headers.authentication !== `IAPIS user=jan, hmac-sha1=${hash}`) return odp({ Kod: 403 });
    if (u.pathname.endsWith('/faktury.json')) {
      const f = (id, data) => ({ IdentyfikatorKontrahenta: id, KontrahentNazwa: id, NIPKontrahenta: null, DataWystawienia: data });
      return odp({ Wynik: u.searchParams.get('strona') === '1' ? Array.from({ length: 20 }, () => f('ŻUK 1', '2026-02-01')) : [f('BRAK', '2026-03-01')] });
    }
    if (decodeURIComponent(u.pathname).endsWith('/kontrahenci/id/ŻUK 1.json')) return odp({ Wynik: [{ Nazwa: 'Żuk Testowy', NIP: '1111111111', Email: 'zuk@example.com', Telefon: '600' }] });
    if (u.pathname.endsWith('/PADA.json')) return res.writeHead(503).end('przerwa');
    return odp({ Kod: 208, Informacja: 'Brak' });
  });
  await new Promise((r) => ifirma.listen(0, '127.0.0.1', r));
  serwer = spawn(process.execPath, [wrangler, 'dev', '--port', PORT, '--persist-to', katalog, '--var', 'HASLO:tajne-haslo', '--var', 'WEBHOOK_KLUCZ:test-klucz', '--var', 'IFIRMA_LOGIN:jan', '--var', `IFIRMA_KLUCZ:${IFIRMA_KLUCZ}`, '--var', `IFIRMA_URL:http://127.0.0.1:${ifirma.address().port}/iapi`], { cwd, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    if (await fetch(URL_ + '/api/pulpit').catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Serwer nie wystartował');
});
after(async () => {
  const koniec = new Promise((r) => serwer.once('exit', r));
  ifirma.close();
  serwer.kill();
  await koniec;
  rmSync(katalog, { recursive: true, force: true, maxRetries: 5 });
});

test('bez logowania nie ma dostępu, z hasłem jest', async () => {
  assert.equal((await api('kontakty')).status, 401);
  assert.equal((await api('eksport')).status, 401);
  assert.equal((await api('zaloguj', 'POST', { haslo: 'zle' })).status, 401);
  const r = await api('zaloguj', 'POST', { haslo: 'tajne-haslo' });
  assert.equal(r.status, 200);
  assert.match(r.naglowki.get('set-cookie'), /HttpOnly/);
  ciastko = r.naglowki.get('set-cookie').split(';')[0];
  assert.equal((await api('kontakty')).status, 200);
});

test('webhook wymaga klucza i nie dubluje kontaktu', async () => {
  const lead = { name: 'Ola Test', email: 'Ola@Example.com', phone: '+48 600 700 800', message: 'Nowa strona', source_page: '/kontakt' };
  assert.equal((await api('webhook/lead', 'POST', lead)).status, 401);
  const a = await api('webhook/lead', 'POST', lead, klucz);
  assert.equal(a.status, 201);
  const b = await api('webhook/lead', 'POST', { name: 'Ola', phone: '600700800', message: 'Ponawiam' }, klucz);
  assert.equal(b.d.kontakt_id, a.d.kontakt_id);
  const k = (await api('kontakty/' + a.d.kontakt_id)).d;
  assert.equal(k.kontakt.typ, 'lead');
  assert.equal(k.szanse.length, 2);
  assert.ok(k.szanse.every((s) => s.etap === 'nowe'));
});

test('formularz strony: zapytanie trafia do CRM, spam nie', async () => {
  const wyslij = async (pola) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(pola)) f.set(k, v);
    const czekaj = [];
    await onRequestPost({
      request: new Request('https://www.web-studio.pl/api/kontakt', { method: 'POST', body: f, headers: { accept: 'application/json', referer: 'https://www.web-studio.pl/kontakt' } }),
      env: { CRM_URL: URL_, CRM_KLUCZ: 'test-klucz' },
      waitUntil: (p) => czekaj.push(p),
    });
    await Promise.all(czekaj);
  };
  const zt = (Date.now() - 10000).toString(36);
  await wyslij({ imie: 'Zenon Formularz, Zakład Zenon', kontakt: 'tel. 511 222 333', wiadomosc: 'Proszę o kontakt', zt });
  await wyslij({ imie: 'Spamer', kontakt: 'spam@example.com', wiadomosc: '<a href="x">x</a>', zt });
  const { d } = await api('kontakty');
  const z = d.find((k) => k.nazwa === 'Zenon Formularz');
  assert.equal(z.firma, 'Zakład Zenon');
  assert.equal(z.telefon, '511 222 333');
  assert.ok(!d.some((k) => k.nazwa === 'Spamer'));
});

test('wygrana szansa zamienia zapytanie w klienta', async () => {
  const { d } = await api('szybkie', 'POST', { name: 'Adam Telefon', phone: '500 111 222', value: 250000 });
  assert.equal((await api('szanse/' + d.szansa_id, 'PUT', { etap: 'nieznany' })).status, 400);
  assert.equal((await api('pulpit')).d.szanse.find((s) => s.etap === 'nowe').suma, 250000);
  await api('szanse/' + d.szansa_id, 'PUT', { etap: 'wygrane' });
  assert.equal((await api('kontakty/' + d.kontakt_id)).d.kontakt.typ, 'klient');
});

test('odnowienie przesuwa termin o okres i czeka na nową płatność', async () => {
  const k = (await api('kontakty', 'POST', { nazwa: 'Klient Domena', typ: 'klient' })).d.id;
  const o = (await api('odnowienia', 'POST', { kontakt_id: k, nazwa: 'example.pl', termin: '2028-02-29', cena: 10000, koszt: 5099, oplacone: true })).d.id;
  assert.equal((await api(`odnowienia/${o}/odnow`, 'POST')).d.termin, '2029-02-28');
  const w = (await api('odnowienia')).d.find((x) => x.id === o);
  assert.equal(w.oplacone, 0);
  assert.equal((await api('odnowienia/' + o, 'PUT', { termin: '2027-02-31' })).status, 400);
  // kontaktu z odnowieniami nie da się skasować przez pomyłkę
  assert.equal((await api('kontakty/' + k, 'DELETE')).status, 409);
});

test('pulpit przypomina o dawnych klientach', async () => {
  const k = (await api('kontakty', 'POST', { nazwa: 'Dawny Klient', typ: 'klient', ostatni_kontakt: dzis(-200) })).d.id;
  await api('kontakty', 'POST', { nazwa: 'Świeży Klient', typ: 'klient', ostatni_kontakt: dzis(-10) });
  const nazwy = async () => (await api('pulpit')).d.starzy.map((x) => x.nazwa);
  assert.ok((await nazwy()).includes('Dawny Klient'));
  assert.ok(!(await nazwy()).includes('Świeży Klient'));
  await api(`kontakty/${k}/odezwalem`, 'POST', { notatka: 'Rozmowa o nowej stronie' });
  assert.ok(!(await nazwy()).includes('Dawny Klient'));
  assert.equal((await api('kontakty/' + k)).d.aktywnosci[0].tresc, 'Rozmowa o nowej stronie');
});

test('zadania: zaległe widać na pulpicie, zrobione znikają', async () => {
  const z = (await api('zadania', 'POST', { tresc: 'Zaległe', termin: dzis(-1) })).d.id;
  await api('zadania', 'POST', { tresc: 'Jutro', termin: dzis(1) });
  assert.deepEqual((await api('pulpit')).d.zadania.map((x) => x.tresc), ['Zaległe']);
  await api('zadania/' + z, 'PUT', { zrobione: true });
  assert.equal((await api('pulpit')).d.zadania.length, 0);
});

test('import pomija duplikaty, eksport zawiera wszystko', async () => {
  const wiersze = [{ firma: 'Firma A', nip: '111-222-33-44' }, { firma: 'Firma A sp. z o.o.', nip: '1112223344' }, { firma: 'Firma B', email: 'ola@example.com' }, { firma: '' }];
  assert.deepEqual((await api('import', 'POST', { wiersze })).d, { dodane: 1, uzupelnione: 0, pominiete: 3 });
  const { d } = await api('eksport');
  assert.ok(d.kontakty.some((k) => k.firma === 'Firma A'));
  assert.ok(!('sesje' in d));
});

test('iFirma: klienci z faktur, bez dubli, z danymi awaryjnymi', async () => {
  const a = await api('ifirma/faktury?rok=2026&strona=1');
  assert.equal(a.d.faktury.length, 20);
  assert.equal(a.d.dalej, true);
  const b = await api('ifirma/faktury?rok=2026&strona=2');
  assert.equal(b.d.dalej, false);
  const lista = [a.d.faktury[0], b.d.faktury[0], { id: 'PADA', nazwa: 'PADA', data: '2026-03-01' }];
  const nieudane = [lista[2]];
  assert.deepEqual((await api('ifirma/klienci', 'POST', { lista })).d, { dodane: 2, uzupelnione: 0, pominiete: 0, nieudane });
  assert.deepEqual((await api('ifirma/klienci', 'POST', { lista })).d, { dodane: 0, uzupelnione: 0, pominiete: 2, nieudane });
  const zuk = (await api('kontakty')).d.find((k) => k.nip === '1111111111');
  assert.equal(zuk.email, 'zuk@example.com');
  assert.equal(zuk.ostatni_kontakt, '2026-02-01');
  assert.equal(zuk.zrodlo, 'iFirma');
});

test('import: łączy tego samego klienta, nie skleja różnych', async () => {
  const w = (o) => ({ telefon: '', ...o });
  const a = await api('import', 'POST', { wiersze: [
    w({ firma: 'Alfa', nip: '222-222-22-22', ostatni_kontakt: '2021-05-01' }),
    w({ firma: 'Beta', nip: '3333333333', email: 'wspolny@example.com' }),
    w({ firma: 'Gama', nip: '4444444444', email: 'wspolny@example.com' }),
    w({ firma: 'Osoba Pierwsza', nip: '-' }),
    w({ firma: 'Osoba Druga', nip: '-' }),
  ] });
  assert.deepEqual(a.d, { dodane: 5, uzupelnione: 0, pominiete: 0 });
  const b = await api('import', 'POST', { wiersze: [w({ firma: 'Alfa Nowa', nip: 'PL2222222222', email: 'alfa@example.com', ostatni_kontakt: '2026-05-01' })] });
  assert.deepEqual(b.d, { dodane: 0, uzupelnione: 1, pominiete: 0 });
  const alfa = (await api('kontakty')).d.find((k) => k.firma === 'Alfa');
  assert.equal(alfa.email, 'alfa@example.com');
  assert.equal(alfa.ostatni_kontakt, '2026-05-01');
});

test('po 5 błędnych hasłach logowanie jest zablokowane', async () => {
  for (let i = 0; i < 5; i++) await api('zaloguj', 'POST', { haslo: 'zle' });
  assert.equal((await api('zaloguj', 'POST', { haslo: 'tajne-haslo' })).status, 429);
});

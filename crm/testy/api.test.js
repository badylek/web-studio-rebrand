// Testy głównych ścieżek na działającym Workerze i osobnej, tymczasowej bazie. Uruchom: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { createServer as createTcp } from 'node:net';
import { createHash, createHmac } from 'node:crypto';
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
const HRD_KLUCZ = 'deadbeef';
const hrdZapytania = [];
let hrdDaty = { 'stara.pl': '2027-05-01 10:00:00', 'nowa.pl': '2027-06-01 10:00:00', 'znikla.pl': null };
let hrd;
let ovh;
let resend;
let mapy;
let miejsca = {};
const mapyZapytania = [];
const maile = [];
let fakturyIfirma = [];
let bezPrawa = false;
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
  execFileSync(process.execPath, [wrangler, 'd1', 'migrations', 'apply', 'crm', '--local', '--persist-to', katalog], { cwd, stdio: 'pipe' });
  // Atrapa iFirmy: sprawdza podpis i oddaje zmyślone dane
  ifirma = createServer((req, res) => {
    const u = new URL(req.url, `http://${req.headers.host}`);
    const hash = createHmac('sha1', Buffer.from(IFIRMA_KLUCZ, 'hex')).update(u.origin + u.pathname + 'jan' + 'faktura').digest('hex');
    const odp = (o) => res.end(JSON.stringify({ response: { Kod: 0, Informacja: '', ...o } }));
    if (req.headers.authentication !== `IAPIS user=jan, hmac-sha1=${hash}`) return odp({ Kod: 403 });
    if (u.pathname.endsWith('/faktury.json')) {
      const f = (id, data) => ({ IdentyfikatorKontrahenta: id, NazwaKontrahenta: id, NIPKontrahenta: null, DataWystawienia: data });
      if (u.searchParams.get('iloscNaStronie') === '100') return odp({ Wynik: fakturyIfirma });
      return odp({ Wynik: u.searchParams.get('strona') === '1' ? Array.from({ length: 20 }, () => f('ŻUK 1', '2026-02-01')) : [f('BRAK', '2026-03-01'), { ...f('Bez Identyfikatora', '2026-04-01'), IdentyfikatorKontrahenta: null }] });
    }
    if (decodeURIComponent(u.pathname).endsWith('/kontrahenci/id/ŻUK 1.json')) return odp({ Wynik: [{ Nazwa: 'Żuk Testowy', NIP: '1111111111', Email: 'zuk@example.com', Telefon: '600' }] });
    if (u.pathname.endsWith('/PADA.json')) return res.writeHead(503).end('przerwa');
    return odp({ Kod: 208, Informacja: 'Brak' });
  });
  await new Promise((r) => ifirma.listen(0, '127.0.0.1', r));
  // Atrapa HRD: sprawdza podpis i oddaje odpowiedź w kawałkach
  hrd = createTcp((s) => {
    let b = Buffer.alloc(0);
    s.on('error', () => {});
    s.on('data', (d) => {
      b = Buffer.concat([b, d]);
      while (b.length >= 4 && b.length >= 4 + b.readUInt32BE(0)) {
        const n = b.readUInt32BE(0);
        const skrot = b.subarray(4, 68);
        const x = b.subarray(68, 4 + n);
        b = b.subarray(4 + n);
        const t = x.toString();
        hrdZapytania.push(t);
        const nazwa = t.match(/<name>(.*?)<\/name>/)?.[1];
        let odp = '<status>ok</status>';
        if (!createHash('sha512').update(x).update(Buffer.from(HRD_KLUCZ, 'hex')).digest().equals(skrot)) odp = '<status>error</status><message>Zły podpis</message>';
        else if (t.includes('<login>')) odp += t.includes('<pass>a&amp;b</pass>') ? '<token>t</token>' : '<message>Złe hasło</message>';
        else if (t.includes('<list>')) odp += `<domain><list>${t.includes('lastName') ? '' : Object.keys(hrdDaty).map((d) => `<name>${d}</name>`).join('')}</list></domain>`;
        else odp += hrdDaty[nazwa] ? `<domain><info><name>${nazwa}</name><exDate>${hrdDaty[nazwa]}</exDate></info></domain>` : '<message>Brak domeny</message>';
        const o = Buffer.from(`<api xmlns="http://api.hrd.pl/api/">${odp}</api>`);
        const dl = Buffer.alloc(4);
        dl.writeUInt32BE(o.length);
        s.write(Buffer.concat([dl, o.subarray(0, 9)]));
        setTimeout(() => s.write(o.subarray(9)), 5);
      }
    });
  });
  await new Promise((r) => hrd.listen(0, '127.0.0.1', r));
  ovh = createServer((req, res) => {
    const h = req.headers;
    const podpis = '$1$' + createHash('sha1').update(['as', 'ck', 'GET', `http://${h.host}${req.url}`, '', h['x-ovh-timestamp']].join('+')).digest('hex');
    const odp = (kod, o) => res.writeHead(kod).end(JSON.stringify(o));
    if (req.method !== 'GET' || h['x-ovh-signature'] !== podpis || h['x-ovh-application'] !== 'ak' || h['x-ovh-consumer'] !== 'ck') return odp(403, {});
    if (req.url === '/1.0/domain') return odp(200, ['ovh-stara.pl', 'nowa.pl', 'wygasla.pl']);
    if (bezPrawa) return odp(403, { errorCode: 'NOT_GRANTED_CALL', message: 'This call has not been granted' });
    if (req.url.includes('wygasla')) return odp(460, {});
    odp(200, { expiration: '2027-07-01' });
  });
  await new Promise((r) => ovh.listen(0, '127.0.0.1', r));
  resend = createServer((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => {
      maile.push({ klucz: req.headers.authorization, ...JSON.parse(b) });
      res.end('{"id":"1"}');
    });
  });
  await new Promise((r) => resend.listen(0, '127.0.0.1', r));
  mapy = createServer((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => {
      const [z] = JSON.parse(b);
      mapyZapytania.push({ auth: req.headers.authorization, ...z });
      const items = miejsca[z.keyword];
      res.end(JSON.stringify({ status_code: 20000, tasks: [items ? { status_code: 20000, result: [{ items }] } : { status_code: 40102 }] }));
    });
  });
  await new Promise((r) => mapy.listen(0, '127.0.0.1', r));
  serwer = spawn(process.execPath, [wrangler, 'dev', '--port', PORT, '--var', 'RESEND_API_KEY:re_test', '--var', `RESEND_URL:http://127.0.0.1:${resend.address().port}/emails`, '--persist-to', katalog, '--var', 'DATAFORSEO_LOGIN:jan', '--var', 'DATAFORSEO_HASLO:tajne', '--var', `DATAFORSEO_URL:http://127.0.0.1:${mapy.address().port}`, '--var', 'HASLO:tajne-haslo', '--var', 'WEBHOOK_KLUCZ:test-klucz', '--var', 'IFIRMA_LOGIN:jan', '--var', `IFIRMA_KLUCZ:${IFIRMA_KLUCZ}`, '--var', `IFIRMA_URL:http://127.0.0.1:${ifirma.address().port}/iapi`, '--var', 'HRD_API_LOGIN:jan', '--var', 'HRD_API_PASS:a&b', '--var', `HRD_API_HASH:${HRD_KLUCZ}`, '--var', `HRD_ADRES:127.0.0.1:${hrd.address().port}`, '--var', 'OVH_APP_KEY:ak', '--var', 'OVH_APP_SECRET:as', '--var', 'OVH_CONSUMER_KEY:ck', '--var', `OVH_URL:http://127.0.0.1:${ovh.address().port}/1.0`], { cwd, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    if (await fetch(URL_ + '/api/pulpit').catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Serwer nie wystartował');
});
after(async () => {
  const koniec = new Promise((r) => serwer.once('exit', r));
  ifirma.close();
  hrd.close();
  ovh.close();
  resend.close();
  mapy.close();
  serwer.kill();
  await koniec;
  rmSync(katalog, { recursive: true, force: true, maxRetries: 5 });
});

// Wynik importu bez listy nazw
const liczby = ({ nowi, ...reszta }) => {
  assert.equal(nowi.length, reszta.dodane);
  return reszta;
};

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
  const o = (await api('odnowienia', 'POST', { kontakt_id: k, nazwa: 'example.pl', serwer: 'Serwer A', termin: '2028-02-29', cena: 10000, koszt: 5099, oplacone: true })).d.id;
  assert.equal((await api(`odnowienia/${o}/odnow`, 'POST')).d.termin, '2029-02-28');
  const w = (await api('odnowienia')).d.find((x) => x.id === o);
  assert.equal(w.oplacone, 0);
  assert.equal(w.serwer, 'Serwer A');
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
  const { rozmowy } = (await api('pulpit')).d;
  assert.equal(rozmowy[0].tresc, 'Rozmowa o nowej stronie');
  assert.equal(rozmowy[0].kontakt, 'Dawny Klient');
  assert.ok(rozmowy.every((a) => ['kontakt', 'notatka'].includes(a.typ) && a.tresc !== 'Dodano kontakt'));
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
  assert.deepEqual(liczby((await api('import', 'POST', { wiersze })).d), { dodane: 1, uzupelnione: 0, pominiete: 3 });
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
  // Faktura bez identyfikatora kontrahenta nie może przepaść
  assert.deepEqual(liczby((await api('ifirma/klienci', 'POST', { lista: [b.d.faktury[1]] })).d), { dodane: 1, uzupelnione: 0, pominiete: 0, nieudane: [] });
  const lista = [a.d.faktury[0], b.d.faktury[0], { id: 'PADA', nazwa: 'PADA', data: '2026-03-01' }];
  const nieudane = [lista[2]];
  assert.deepEqual(liczby((await api('ifirma/klienci', 'POST', { lista })).d), { dodane: 2, uzupelnione: 0, pominiete: 0, nieudane });
  assert.deepEqual(liczby((await api('ifirma/klienci', 'POST', { lista })).d), { dodane: 0, uzupelnione: 0, pominiete: 2, nieudane });
  // Ostatnia próba: klient, którego danych iFirma nie oddaje, zostaje z nazwą z faktury
  assert.deepEqual(liczby((await api('ifirma/klienci', 'POST', { lista: nieudane, zFaktury: true })).d), { dodane: 1, uzupelnione: 0, pominiete: 0, nieudane: [] });
  const zuk = (await api('kontakty')).d.find((k) => k.nip === '1111111111');
  assert.equal(zuk.email, 'zuk@example.com');
  assert.equal(zuk.ostatni_kontakt, '2026-02-01');
  assert.equal(zuk.zrodlo, 'iFirma');
});

test('faktury: kwoty, klient po NIP-ie, usunięte w iFirmie znikają', async () => {
  const f = (id, plus) => ({ FakturaId: id, PelnyNumer: `${id}/2026`, NazwaKontrahenta: 'Inna nazwa', NIPKontrahenta: '111-111-11-11', DataWystawienia: '2026-01-10', TerminPlatnosci: '2026-01-17', Brutto: 123.45, Zaplacono: 0, Waluta: 'PLN', CzySzkic: false, ...plus });
  fakturyIfirma = [f(1), f(2, { Zaplacono: 123.45 }), f(3, { CzySzkic: true })];
  assert.deepEqual((await api('ifirma/faktury', 'POST', { rok: 2026, strona: 1, start: 1000 })).d, { ile: 2, dalej: false });
  const l = (await api('faktury')).d;
  assert.equal(l.length, 2);
  assert.equal(l.find((x) => x.id === '1').brutto, 12345);
  assert.equal(l[0].kontakt, 'Żuk Testowy');
  assert.deepEqual((await api('pulpit')).d.zalegle.map((x) => x.id), ['1']);
  assert.equal((await api('kontakty/' + l[0].kontakt_id)).d.faktury.length, 2);
  fakturyIfirma = [f(1, { Zaplacono: '123,45' })];
  await api('ifirma/faktury', 'POST', { rok: 2026, strona: 1, start: 2000 });
  assert.equal((await api('faktury')).d.length, 1);
  assert.equal((await api('pulpit')).d.zalegle.length, 0);
  // Skorygowana faktura nie jest zaległością, a powiązanie z zaliczką lub bez numeru niczego nie zmienia
  fakturyIfirma = [f(1, { RodzajPowiazanegoPrzychodu: 'prz_kor_faktura_kraj', NumerPowiazanegoPrzychodu: '3/2026' }), f(2, { RodzajPowiazanegoPrzychodu: 'prz_faktura_zal', NumerPowiazanegoPrzychodu: '9/2026' }), f(4, { RodzajPowiazanegoPrzychodu: 'prz_kor_faktura_kraj', NumerPowiazanegoPrzychodu: '' })];
  await api('ifirma/faktury', 'POST', { rok: 2026, strona: 1, start: 3000 });
  assert.deepEqual((await api('pulpit')).d.zalegle.map((x) => x.id).sort(), ['2', '4']);
  assert.equal((await api('faktury')).d.find((x) => x.id === '1').korekta, '3/2026');
});

test('HRD: aktualizuje znane domeny, cudzych nie dodaje, tylko odczyt', async () => {
  const k = (await api('kontakty', 'POST', { nazwa: 'Klient domeny' })).d.id;
  const o = (await api('odnowienia', 'POST', { kontakt_id: k, nazwa: 'Stara.pl', termin: '2026-05-01', cena: 10000, oplacone: 1 })).d.id;
  assert.deepEqual((await api('hrd', 'POST')).d, { dodane: 0, obce: 1, zmienione: 1, bez_zmian: 0, nieudane: [] });
  const l = (await api('odnowienia')).d;
  const stara = l.find((x) => x.id === o);
  assert.deepEqual([stara.termin, stara.dostawca, stara.oplacone, stara.cena, stara.kontakt_id], ['2027-05-01', 'HRD', 0, 10000, k]);
  assert.ok(!l.some((x) => x.nazwa === 'nowa.pl'));
  await api('odnowienia', 'POST', { kontakt_id: k, nazwa: 'nowa.pl', dostawca: 'HRD', termin: '2027-06-01' });
  assert.deepEqual((await api('hrd', 'POST')).d, { dodane: 0, obce: 0, zmienione: 0, bez_zmian: 2, nieudane: [] });
  assert.ok(hrdZapytania.every((t) => /<(login|list|info)>/.test(t) && !/<(renew|create|update|delete|transfer)/.test(t)));
});

test('OVH: domeny, wpis z HRD zostaje bez zmian', async () => {
  const k = (await api('kontakty', 'POST', { nazwa: 'Klient OVH' })).d.id;
  const o = (await api('odnowienia', 'POST', { kontakt_id: k, nazwa: 'ovh-stara.pl', termin: '2027-07-01', oplacone: 1 })).d.id;
  assert.deepEqual((await api('ovh', 'POST')).d, { dodane: 1, obce: 0, zmienione: 1, bez_zmian: 0, nieudane: ['wygasla.pl'] });
  bezPrawa = true;
  const brakPrawa = await api('ovh', 'POST');
  assert.equal(brakPrawa.status, 502);
  assert.match(brakPrawa.d.blad, /nie ma prawa odczytu.*NOT_GRANTED_CALL/);
  const l = (await api('odnowienia')).d;
  const stara = l.find((x) => x.id === o);
  assert.deepEqual([stara.dostawca, stara.oplacone, stara.kontakt_id], ['OVH', 1, k]);
  assert.deepEqual(l.filter((x) => x.nazwa === 'nowa.pl').map((x) => [x.dostawca, x.termin]), [['HRD', '2027-06-01'], ['OVH', '2027-07-01']]);
  assert.equal(l.find((x) => x.nazwa === 'nowa.pl' && x.dostawca === 'OVH').kontakt, 'Do przypisania');
  assert.equal((await api('kontakty')).d.filter((x) => x.nazwa === 'Do przypisania').length, 1);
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
  assert.deepEqual(liczby(a.d), { dodane: 5, uzupelnione: 0, pominiete: 0 });
  const b = await api('import', 'POST', { wiersze: [w({ firma: 'Alfa Nowa', nip: 'PL2222222222', email: 'alfa@example.com', ostatni_kontakt: '2026-05-01' })] });
  assert.deepEqual(liczby(b.d), { dodane: 0, uzupelnione: 1, pominiete: 0 });
  const alfa = (await api('kontakty')).d.find((k) => k.firma === 'Alfa');
  assert.equal(alfa.email, 'alfa@example.com');
  assert.equal(alfa.ostatni_kontakt, '2026-05-01');
});

test('mail o odnowieniu: łączy usługi klienta, nie zakłada faktury, niczego nie wysyła', async () => {
  const k = (await api('kontakty', 'POST', { nazwa: 'Klient Mailowy', typ: 'klient', email: 'klient@example.com' })).d.id;
  const nowa = async (o) => (await api('odnowienia', 'POST', { kontakt_id: k, termin: dzis(10), ...o })).d.id;
  const a = await nowa({ nazwa: 'mailowy.pl', cena: 10050 });
  const b = await nowa({ nazwa: 'Hosting mailowy', rodzaj: 'hosting', cena: 35000, termin: dzis(20) });
  await nowa({ nazwa: 'daleka.pl', termin: dzis(200) });
  await nowa({ nazwa: 'oplacona.pl', oplacone: 1 });
  const m = (await api(`odnowienia/${a}/mail`)).d;
  assert.equal(m.do, 'klient@example.com');
  assert.deepEqual(m.uslugi.map((u) => u.id), [a, b]);
  assert.match(m.tresc, /domena mailowy\.pl: termin .*, 100,50 zł za rok\n- Hosting mailowy.*\n\nRazem: 450,50 zł/);
  assert.doesNotMatch(m.tresc, /faktur|Konto/i);
  const sama = (await api(`odnowienia/${a}/mail?wariant=przelew&uslugi=`)).d;
  assert.equal(sama.temat, 'Przedłużenie domeny mailowy.pl');
  assert.match(sama.tresc, /Konto \(mBank\): 97/);
  assert.doesNotMatch(sama.tresc, /faktur|Hosting/i);
  assert.match((await api(`odnowienia/${a}/mail?wariant=faktura`)).d.tresc, /W załączniku przesyłam fakturę/);
  assert.equal((await api(`odnowienia/${a}/mail?wariant=inny`)).status, 400);
  await api('odnowienia/' + b, 'PUT', { cena: 0 });
  assert.match((await api(`odnowienia/${a}/mail`)).d.tresc, /\[WPISZ KWOTĘ\]/);

  const stan = async (id) => (await api('odnowienia')).d.find((x) => x.id === id).mail_dnia;
  await api(`odnowienia/${a}/mail`, 'POST', { uslugi: [a, b] });
  assert.deepEqual([await stan(a), await stan(b)], [dzis(), dzis()]);
  await api(`odnowienia/${a}/odnow`, 'POST');
  await api('odnowienia/' + b, 'PUT', { termin: dzis(400) });
  assert.deepEqual([await stan(a), await stan(b)], [null, null]);
  assert.equal(maile.length, 0);
});

test('poranny mail: tylko o 7:00 i tylko do Marcina', async () => {
  const k = (await api('kontakty', 'POST', { nazwa: 'Klient <b>Poranny</b>', typ: 'klient', email: 'poranny@example.com' })).d.id;
  const o = (d) => api('odnowienia', 'POST', { kontakt_id: k, ...d });
  await o({ nazwa: 'spozniona.pl', termin: dzis(-60), cena: 29000 });
  await o({ nazwa: 'zaplacona.pl', termin: dzis(-3), oplacone: 1 });
  await o({ nazwa: 'odlegla.pl', termin: dzis(90) });
  await api('zadania', 'POST', { tresc: 'Poranne zadanie', termin: dzis() });
  const cron = (iso) => fetch(`${URL_}/cdn-cgi/handler/scheduled?cron=x&time=${Date.parse(iso)}`);
  await cron('2026-12-28T05:00:00Z'); // 6:00 zimą
  await cron('2026-07-01T06:00:00Z'); // 8:00 latem
  assert.equal(maile.length, 0);
  await cron('2026-12-28T06:00:00Z');
  await cron('2026-07-01T05:00:00Z');
  assert.equal(maile.length, 2);
  const m = maile[0];
  assert.deepEqual(m.to, ['05marcin@gmail.com']);
  assert.equal(m.klucz, 'Bearer re_test');
  assert.match(m.text, /Po terminie i bez wpłaty[^]*spozniona\.pl: .*60 dni temu\) · 290 zł/);
  assert.match(m.text, /Opłacone, sprawdź odnowienie[^]*zaplacona\.pl/);
  assert.match(m.text, /Poranne zadanie/);
  assert.doesNotMatch(m.text, /odlegla\.pl/);
  assert.ok(!m.html.includes('<b>Poranny'));
  assert.deepEqual((await api('przeglad', 'POST')).d, { wyslano: true });
});

test('wizytówki: dodanie, pomiar, opinie i cotygodniowy cron', async () => {
  const firma = (place_id, title, d = {}) => ({ type: 'maps_search', place_id, title, address: 'Rynek 1, Turek', latitude: 52.01, longitude: 18.5, category: 'Dentysta', ...d });
  const moja = firma('moja', 'Gabinet Nowak', { url: 'https://www.gabinet-nowak.pl/?utm_source=google', is_claimed: true, work_hours: { current_status: 'temporarily_closed' }, rating: { value: 4.8, votes_count: 12 } });
  miejsca = { 'nowak turek': [moja], dentysta: [firma('a', 'Konkurent A'), moja], stomatolog: [firma('a', 'Konkurent A')] };
  const k = (await api('kontakty', 'POST', { nazwa: 'Jan Nowak', typ: 'klient' })).d.id;
  await api('odnowienia', 'POST', { kontakt_id: k, nazwa: 'gabinet-nowak.pl', rodzaj: 'domena', termin: dzis(300) });

  const [znaleziona] = (await api('wizytowki/szukaj', 'POST', { nazwa: 'nowak turek' })).d;
  assert.equal(mapyZapytania.at(-1).auth, 'Basic ' + Buffer.from('jan:tajne').toString('base64'));
  const { status, d } = await api('wizytowki', 'POST', { ...znaleziona, frazy: 'Dentysta, stomatolog, dentysta' });
  assert.equal(status, 201);
  assert.equal((await api('wizytowki', 'POST', znaleziona)).status, 409);
  const karta = async () => (await api('wizytowki/' + d.id)).d;
  assert.equal((await karta()).wizytowka.kontakt, 'Jan Nowak');
  assert.equal((await karta()).wizytowka.zamknieta, 1);
  assert.equal((await karta()).wizytowka.frazy, 'dentysta\nstomatolog');

  assert.equal((await api(`wizytowki/${d.id}/pomiar`, 'POST')).status, 200);
  assert.equal(mapyZapytania.at(-1).location_coordinate, '52.01000,18.50000,13z');
  const r = await karta();
  assert.deepEqual(r.pozycje.map((p) => [p.fraza, p.pozycja, JSON.parse(p.wyzej)]).sort(), [['dentysta', 2, ['Konkurent A']], ['stomatolog', null, ['Konkurent A']]]);
  assert.deepEqual(r.opinie.map((o) => [o.ocena, o.ile]), [[4.8, 12]]);
  const lista = (await api('wizytowki')).d;
  assert.equal(lista.lista.length, 1);
  assert.equal(lista.pozycje.length, 2);

  // Cron mierzy tylko nowe i te sprzed tygodnia, a poranny mail wtedy nie wychodzi
  const nowa = (await api('wizytowki', 'POST', { ...znaleziona, place_id: 'druga', frazy: '' })).d.id;
  const ile = maile.length;
  await fetch(`${URL_}/cdn-cgi/handler/scheduled?cron=${encodeURIComponent('*/5 2 * * *')}&time=${Date.parse('2026-12-28T06:00:00Z')}`);
  const przed = mapyZapytania.length;
  await fetch(`${URL_}/cdn-cgi/handler/scheduled?cron=${encodeURIComponent('*/5 2 * * *')}`);
  assert.equal(mapyZapytania.length, przed);
  assert.equal(maile.length, ile);
  assert.equal((await api('wizytowki/' + nowa)).d.pozycje.length, 1);

  assert.equal((await api('wizytowki/' + d.id, 'PUT', { frazy: '1,2,3,4,5,6,7,8,9' })).status, 400);
  assert.equal((await api('wizytowki/' + d.id, 'DELETE')).status, 200);
  assert.equal((await api('wizytowki')).d.pozycje.length, 1);
});

test('wizytówki z pliku Google: klienci, miejsce w Mapach, ponowne wczytanie', async () => {
  const kontakt = async (d) => (await api('kontakty', 'POST', { typ: 'klient', ...d })).d.id;
  const poTel = await kontakt({ nazwa: 'Ewa Telefon', telefon: '+48 601 602 603' });
  const poNazwie = await kontakt({ nazwa: 'Adam Ślusarczyk' });
  const poDomenie = await kontakt({ nazwa: 'Firma Domenowa' });
  await api('odnowienia', 'POST', { kontakt_id: poDomenie, nazwa: 'domenowa.pl', rodzaj: 'domena', termin: dzis(200) });
  const w = (nazwa, d = {}) => ({ nazwa, miasto: 'Turek', adres: 'Rynek 5, 62-700 Turek', frazy: 'ślusarz', ...d });
  const plik = [w('Serwis', { telefon: '601 602 603', kod: '77' }), w('Warsztat Slusarczyk Adam'), w('Sklep', { strona: 'https://sklep.domenowa.pl/x' }), w('Nieznana', { stan: 'Zawieszony' })];
  const r = (await api('wizytowki/plik', 'POST', { wiersze: plik })).d;
  assert.deepEqual(r, { dodane: 4, odswiezone: 0, bez_klienta: ['Nieznana'] });
  const lista = async () => Object.fromEntries((await api('wizytowki')).d.lista.map((x) => [x.nazwa, x]));
  const l = await lista();
  assert.deepEqual([l.Serwis.kontakt_id, l['Warsztat Slusarczyk Adam'].kontakt_id, l.Sklep.kontakt_id], [poTel, poNazwie, poDomenie]);

  const m = (place_id, title, d = {}) => ({ type: 'maps_search', place_id, title, address: 'Rynek 5, 62-700 Turek', latitude: 52, longitude: 18.5, ...d });
  const serwis = m('serwis', 'Serwis Inna Nazwa', { phone: '+48601602603', rating: { value: 5, votes_count: 3 } });
  miejsca = { 'Serwis Rynek 5, 62-700 Turek': [m('obcy', 'Obcy'), serwis], ślusarz: [serwis] };
  assert.deepEqual((await api(`wizytowki/${l.Serwis.id}/pomiar`, 'POST')).d, { ok: true, znaleziona: true });
  const s = (await lista()).Serwis;
  assert.deepEqual([s.place_id, s.opinie, s.lat], ['serwis', 3, 52]);
  assert.equal((await api('wizytowki/' + s.id)).d.pozycje[0].pozycja, 1);
  assert.deepEqual((await api(`wizytowki/${l.Sklep.id}/pomiar`, 'POST')).d, { ok: true, znaleziona: false });

  await api('wizytowki/' + s.id, 'PUT', { frazy: 'moja fraza', kontakt_id: poNazwie });
  plik[0] = { ...plik[0], nazwa: 'Serwis po zmianie' };
  assert.deepEqual((await api('wizytowki/plik', 'POST', { wiersze: plik })).d, { dodane: 0, odswiezone: 4, bez_klienta: ['Nieznana'] });
  const po = (await lista()).Serwis;
  assert.deepEqual([po.frazy, po.kontakt_id, po.place_id], ['moja fraza', poNazwie, 'serwis']);
});

test('po 5 błędnych hasłach logowanie jest zablokowane', async () => {
  for (let i = 0; i < 5; i++) await api('zaloguj', 'POST', { haslo: 'zle' });
  assert.equal((await api('zaloguj', 'POST', { haslo: 'tajne-haslo' })).status, 429);
});

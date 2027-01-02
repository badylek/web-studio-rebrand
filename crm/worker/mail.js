// Treść maili: gotowy mail o odnowieniu (Marcin wysyła go sam) i poranny przegląd dnia do Marcina.

export class BladMail extends Error {}

const zl = (gr) => (gr / 100).toLocaleString('pl-PL', { minimumFractionDigits: gr % 100 ? 2 : 0, maximumFractionDigits: 2 }) + ' zł';
const data = (d) => d.slice(0, 10).split('-').reverse().join('.');
const RODZAJE = { domena: 'domena', hosting: 'hosting', poczta: 'poczta', opieka: 'opieka nad stroną', inne: 'usługa' };
const OKRESY = { 1: 'miesiąc', 3: 'kwartał', 6: '6 miesięcy', 12: 'rok', 24: '2 lata', 36: '3 lata' };
const BRAK_KWOTY = '[WPISZ KWOTĘ]';

export const WARIANTY = ['pytanie', 'faktura', 'przelew'];

// Część klientów rozlicza się bez faktury, więc domyślna treść tylko pyta o przedłużenie
export function mailOdnowienia(uslugi, wariant, konto, dzis) {
  const wiele = uslugi.length > 1;
  const nazwy = uslugi.map((o) => o.nazwa).join(', ');
  const temat = wiele ? `Przedłużenie usług: ${nazwy}` : uslugi[0].rodzaj === 'domena' ? `Przedłużenie domeny ${nazwy}` : `Przedłużenie usługi: ${nazwy}`;
  const poTerminie = uslugi.every((o) => o.termin < dzis);
  const lista = uslugi.map((o) => {
    // „Hosting gabinetu” ma już rodzaj w nazwie
    const nazwa = o.nazwa.toLowerCase().startsWith(RODZAJE[o.rodzaj]) ? o.nazwa : `${RODZAJE[o.rodzaj]} ${o.nazwa}`;
    const okres = OKRESY[o.co_miesiecy] || `${o.co_miesiecy} mies.`;
    return `- ${nazwa}: termin ${data(o.termin)}, ${o.cena ? zl(o.cena) : BRAK_KWOTY} za ${okres}`;
  });
  const razem = wiele && uslugi.every((o) => o.cena) ? [`Razem: ${zl(uslugi.reduce((s, o) => s + o.cena, 0))}`, ''] : [];
  const prosba = {
    pytanie: ['Proszę o krótką informację, czy przedłużamy na kolejny okres.'],
    faktura: [`W załączniku przesyłam fakturę na kolejny okres. Jeżeli chcą Państwo przedłużyć ${wiele ? 'usługi' : 'usługę'}, proszę o jej opłacenie.`, '', `Konto (mBank): ${konto}`],
    przelew: [`Jeżeli chcą Państwo przedłużyć ${wiele ? 'usługi' : 'usługę'}, proszę o przelew.`, '', `Konto (mBank): ${konto}`, `Tytuł przelewu: przedłużenie ${nazwy}`],
  }[wariant];
  const tresc = [
    'Dzień dobry,',
    '',
    `dziękuję za współpracę! ${poTerminie ? 'Minął' : 'Zbliża się'} termin odnowienia ${wiele ? 'usług' : 'usługi'}:`,
    '',
    ...lista,
    '',
    ...razem,
    ...prosba,
    '',
    'W razie pytań jestem do dyspozycji.',
    '',
    // Imię i dane są w stopce Gmaila
    'Pozdrawiam serdecznie',
  ].join('\n');
  return { temat, tresc };
}

// ---------- poranny przegląd ----------

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LIMIT = 12;
const odmiana = (n, [jeden, kilka, wiele]) => `${n} ${n === 1 ? jeden : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? kilka : wiele}`;
const dni = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const zaIle = (d, dzis) => {
  const n = dni(d, dzis);
  return n === 0 ? 'dziś' : n === 1 ? 'jutro' : n > 0 ? `za ${n} dni` : n === -1 ? 'wczoraj' : `${-n} dni temu`;
};

// Zwraca null, gdy nie ma o czym pisać
export function przegladDnia({ dzis, odnowienia, zadania, oferty }, panel) {
  const link = (o) => (o.rodzaj === 'domena' ? `#/domena/${o.id}` : `#/kontakt/${o.kontakt_id}`);
  const usluga = (o) => ({
    tytul: o.nazwa,
    link: link(o),
    opis: [o.kontakt, `${data(o.termin)} (${zaIle(o.termin, dzis)})`, o.cena ? zl(o.cena) : 'brak ceny', !o.oplacone && o.mail_dnia && `mail przygotowany ${data(o.mail_dnia)}`].filter(Boolean).join(' · '),
  });
  const nie = odnowienia.filter((o) => !o.oplacone);
  const poTerminie = nie.filter((o) => o.termin < dzis);
  const wkrotce = nie.filter((o) => o.termin >= dzis);
  const sekcje = [
    ['Po terminie i bez wpłaty', poTerminie.map(usluga)],
    ['Opłacone, sprawdź odnowienie u dostawcy', odnowienia.filter((o) => o.oplacone && dni(o.termin, dzis) <= 14).map(usluga)],
    ['Kończą się w ciągu 30 dni', wkrotce.map(usluga)],
    ['Zadania na dziś', zadania.map((z) => ({ tytul: z.tresc, link: '#/zadania', opis: [z.kontakt, z.termin < dzis && `zaległe od ${data(z.termin)}`].filter(Boolean).join(' · ') }))],
    ['Oferty bez odpowiedzi', oferty.map((s) => ({ tytul: s.tytul, link: `#/kontakt/${s.kontakt_id}`, opis: [s.kontakt, s.wartosc && zl(s.wartosc), s.etap === 'nowe' ? 'nowe zapytanie, czeka na Ciebie' : `wycena wysłana ${zaIle(s.zmieniono.slice(0, 10), dzis)}`].filter(Boolean).join(' · ') }))],
  ].filter(([, w]) => w.length);
  if (!sekcje.length) return null;

  const skrot = [
    poTerminie.length && `${poTerminie.length} po terminie`,
    wkrotce.length && odmiana(wkrotce.length, ['odnowienie', 'odnowienia', 'odnowień']),
    zadania.length && odmiana(zadania.length, ['zadanie', 'zadania', 'zadań']),
    oferty.length && odmiana(oferty.length, ['oferta', 'oferty', 'ofert']),
  ].filter(Boolean);
  const reszta = (w) => (w.length > LIMIT ? `i jeszcze ${w.length - LIMIT}, zobacz w CRM` : '');
  const text = sekcje.map(([t, w]) => [`${t} (${w.length})`, ...w.slice(0, LIMIT).map((x) => `- ${x.tytul}${x.opis && `: ${x.opis}`}`), reszta(w)].filter(Boolean).join('\n')).join('\n\n') + `\n\n${panel}`;
  const html = `<div style="font:15px/1.5 system-ui,-apple-system,sans-serif;color:#1c2033;max-width:600px">${sekcje
    .map(
      ([t, w]) => `<h2 style="font-size:16px;color:#151a52;margin:24px 0 8px">${esc(t)} (${w.length})</h2>${w
        .slice(0, LIMIT)
        .map((x) => `<p style="margin:0 0 10px"><a href="${esc(panel + '/' + x.link)}" style="color:#151a52;font-weight:600">${esc(x.tytul)}</a>${x.opis && `<br><span style="color:#5b6078;font-size:13px">${esc(x.opis)}</span>`}</p>`)
        .join('')}${reszta(w) && `<p style="margin:0;color:#5b6078;font-size:13px">${esc(reszta(w))}</p>`}`
    )
    .join('')}<p style="margin:28px 0 0"><a href="${esc(panel)}" style="background:#151a52;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Otwórz CRM</a></p></div>`;
  return { temat: `CRM ${data(dzis).slice(0, 5)}: ${skrot.join(', ') || 'usługi do odnowienia'}`, text, html };
}

// Jedyny adresat to właściciel CRM. Do klientów Worker nic nie wysyła.
export async function wyslijDoMnie(env, { temat, text, html }) {
  if (!env.RESEND_API_KEY) throw new BladMail('Brak sekretu RESEND_API_KEY w Cloudflare (instrukcja w README).');
  const r = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_OD, to: [env.MAIL_DO], subject: temat, text, html }),
    signal: AbortSignal.timeout(15000),
  }).catch((e) => {
    throw new BladMail('Resend nie odpowiada: ' + e.message);
  });
  if (!r.ok) throw new BladMail(`Resend odrzucił mail (${r.status}): ${(await r.text()).slice(0, 200)}`);
}

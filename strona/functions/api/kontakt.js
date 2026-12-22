// Cloudflare Pages Function: POST /api/kontakt
// Wysyła treść formularza mailem przez Resend (https://resend.com).
// Zmienne w Cloudflare Pages -> Settings -> Variables and Secrets:
//   RESEND_API_KEY  (sekret)          klucz API z Resend
//   KONTAKT_TO      np. mb@web-studio.pl
//   KONTAKT_FROM    np. "Formularz web-studio.pl <formularz@web-studio.pl>" (domena zweryfikowana w Resend)
//   CRM_URL, CRM_KLUCZ (sekret)       opcjonalnie: zapytanie trafia też do CRM (folder crm/)

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
// Filtr spamu. Wiadomość odrzucona po cichu dostaje odpowiedź „wysłano”, żeby bot nie próbował dalej.
const MIN_MS = 3000; // człowiek nie wypełni formularza szybciej
const MAX_MS = 24 * 60 * 60 * 1000;
const powodSpamu = ({ imie, wiadomosc, zt }) => {
  const start = parseInt(zt, 36);
  const czas = Date.now() - start;
  if (!zt || !Number.isFinite(start) || czas < MIN_MS || czas > MAX_MS) return 'brak tokenu JS lub za szybko';
  const tekst = `${imie}\n${wiadomosc}`;
  if (/<\s*\/?\s*(a|b|i|u|p|br|center|img|font|size|list|url|div|span|strong)\b|\[\/?(url|link|b|img)\b/i.test(tekst)) return 'znaczniki HTML/BBCode';
  if ((tekst.match(/https?:\/\/|www\./gi) || []).length > 2) return 'za dużo linków';
  const litery = tekst.match(/\p{L}/gu) || [];
  const cyrylica = tekst.match(/\p{Script=Cyrillic}/gu) || [];
  if (litery.length && cyrylica.length / litery.length > 0.3) return 'cyrylica';
  return '';
};
// Kontakt musi być e-mailem albo numerem telefonu (min. 9 cyfr).
const kontaktOk = (k) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k) || (k.match(/\d/g) || []).length >= 9;

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Zapytanie do CRM. Błąd CRM nie może zatrzymać maila, dlatego tylko go logujemy.
const doCrm = async (env, { imie, kontakt, wiadomosc, temat, strona }) => {
  const mail = kontakt.match(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/)?.[0] || '';
  const telefon = kontakt.replace(mail, '').match(/\+?\d[\d\s()-]{7,}\d/)?.[0] || '';
  // Pole formularza to „imię i firma”, np. „Anna, gabinet stomatologiczny”
  const [name, ...firma] = imie.split(',');
  try {
    const res = await fetch(new URL('/api/webhook/lead', env.CRM_URL), {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.CRM_KLUCZ}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() || imie, company: firma.join(',').trim(), email: mail, phone: telefon, title: temat, message: wiadomosc, source_page: strona }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error('CRM', res.status);
  } catch (e) {
    console.error('CRM', e.message);
  }
};

export async function onRequestPost(context) {
  const { request, env } = context;
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const back = (ok) => (wantsJson ? json({ ok }, ok ? 200 : 400) : Response.redirect(new URL(ok ? '/kontakt?wyslano=1' : '/kontakt?blad=1', request.url), 303));

  let form;
  try {
    form = await request.formData();
  } catch {
    return back(false);
  }
  // pułapka na boty: prawdziwy człowiek nie widzi tego pola
  if (clean(form.get('firma_www'), 200)) return back(true);

  const imie = clean(form.get('imie'), 200);
  const kontakt = clean(form.get('kontakt'), 200);
  const wiadomosc = clean(form.get('wiadomosc'), 5000);
  const temat = clean(form.get('temat'), 100);
  if (!imie || !kontakt || !wiadomosc || !kontaktOk(kontakt)) return back(false);

  const spam = powodSpamu({ imie, wiadomosc, zt: clean(form.get('zt'), 20) });
  if (spam) {
    console.log('Odrzucony spam:', spam, '|', imie.slice(0, 60));
    return back(true);
  }

  const strona = request.headers.get('referer') || '';
  if (env.CRM_URL && env.CRM_KLUCZ) context.waitUntil(doCrm(env, { imie, kontakt, wiadomosc, temat, strona }));

  if (!env.RESEND_API_KEY || !env.KONTAKT_TO || !env.KONTAKT_FROM) {
    console.error('Brak konfiguracji RESEND_API_KEY / KONTAKT_TO / KONTAKT_FROM');
    return wantsJson ? json({ ok: false }, 500) : back(false);
  }

  const text = `Temat: ${temat || '-'}\nImię i firma: ${imie}\nKontakt: ${kontakt}\n\n${wiadomosc}\n\nWysłano ze strony: ${strona}`;
  const replyTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kontakt) ? kontakt : undefined;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.KONTAKT_FROM,
      to: [env.KONTAKT_TO],
      reply_to: replyTo,
      subject: `Zapytanie ze strony${temat ? `: ${temat}` : ''} (${imie})`,
      text,
      html: `<pre style="font:15px/1.6 system-ui,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`,
    }),
  });
  if (!res.ok) {
    console.error('Resend', res.status, await res.text());
    return wantsJson ? json({ ok: false }, 502) : back(false);
  }
  return back(true);
}

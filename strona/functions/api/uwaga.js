// Uwagi klienta z dymku na projektach podglądowych (uwagi.js w folderze projektu w /projekty/), wysyłane mailem do Marcina.
// Te same zmienne co formularz: RESEND_API_KEY, KONTAKT_TO, KONTAKT_FROM. Niczego nie zapisuje na serwerze.

// Klucz to data-p z uwagi.js; sciezka: pierwsza grupa to podstrona.
const PROJEKTY = {
  'brzecki-1': { strona: 'gabinet-brzecki.pl, projekt 1', temat: 'projektu 1', sciezka: /^\/projekty\/brzecki-c17401\/projekt-1\/([a-z0-9-]*)(?:\.html)?$/ },
  'bakalarz': { strona: 'specjalistaneurolog.pl', temat: 'projektu neurologa', sciezka: /^\/projekty\/bakalarz-91e9ad\/([a-z0-9-]*)(?:\.html)?$/ },
};

const json = (ok, status = 200) => new Response(JSON.stringify({ ok }), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const tekst = (v, max) => (typeof v === 'string' ? v : '').replace(/\r/g, '').trim().slice(0, max);
const linia = (v, max) => tekst(v, max).replace(/[\u0000-\u001f\u007f\s]+/g, ' ');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export async function onRequestPost({ request, env }) {
  const { origin } = new URL(request.url);
  if (request.headers.get('origin') !== origin) return json(false, 403);
  if (!env.RESEND_API_KEY || !env.KONTAKT_TO || !env.KONTAKT_FROM) return json(false, 503);

  let d;
  try { d = await request.json(); } catch { return json(false, 400); }
  const projekt = d && Object.hasOwn(PROJEKTY, d.p) ? PROJEKTY[d.p] : null;
  const uwaga = tekst(d?.uwaga, 2000);
  const sciezka = linia(d?.sciezka, 200);
  const m = projekt?.sciezka.exec(sciezka);
  if (!uwaga || !m) return json(false, 400);
  if (tekst(d.www, 100)) return json(true); // pułapka na boty

  const podstrona = m[1] && m[1] !== 'index' ? m[1] : 'strona główna';
  const szerokosc = Number.isInteger(d.szerokosc) && d.szerokosc > 0 && d.szerokosc < 20000 ? `${d.szerokosc} px` : '-';
  const text = [
    uwaga, '',
    `Projekt: ${projekt.strona}`,
    `Podstrona: ${podstrona}`,
    `Link: ${origin}${sciezka}`,
    `Nagłówek w pobliżu: ${linia(d.naglowek, 120) || '-'}`,
    `Kliknięty element: ${linia(d.element, 200) || 'uwaga ogólna'}`,
    `Szerokość ekranu: ${szerokosc}`,
    `Data: ${new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })}`,
  ].join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.KONTAKT_FROM,
        to: [env.KONTAKT_TO],
        subject: `Uwaga do ${projekt.temat}: ${podstrona}`,
        text,
        html: `<pre style="font:15px/1.6 system-ui,sans-serif;white-space:pre-wrap">${esc(text)}</pre>`,
      }),
    });
    if (!res.ok) console.error('Resend', res.status);
    return json(res.ok, res.ok ? 200 : 502);
  } catch {
    return json(false, 502);
  }
}

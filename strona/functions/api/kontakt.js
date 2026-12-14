// Cloudflare Pages Function: POST /api/kontakt
// Wysyła treść formularza mailem przez Resend (https://resend.com).
// Zmienne w Cloudflare Pages -> Settings -> Variables and Secrets:
//   RESEND_API_KEY  (sekret)          klucz API z Resend
//   KONTAKT_TO      np. mb@web-studio.pl
//   KONTAKT_FROM    np. "Formularz web-studio.pl <formularz@web-studio.pl>" (domena zweryfikowana w Resend)

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export async function onRequestPost({ request, env }) {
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
  if (!imie || !kontakt || !wiadomosc) return back(false);

  if (!env.RESEND_API_KEY || !env.KONTAKT_TO || !env.KONTAKT_FROM) {
    console.error('Brak konfiguracji RESEND_API_KEY / KONTAKT_TO / KONTAKT_FROM');
    return wantsJson ? json({ ok: false }, 500) : back(false);
  }

  const strona = request.headers.get('referer') || '';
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

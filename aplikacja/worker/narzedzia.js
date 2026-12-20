// Drobne funkcje wspólne dla całego Workera

export const json = (dane, status = 200, naglowki = {}) =>
  new Response(JSON.stringify(dane), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...naglowki },
  });

export const blad = (komunikat, status = 400) => json({ blad: komunikat }, status);

export const noweId = () => crypto.randomUUID();

export async function sha256(tekst) {
  const bajty = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tekst));
  return [...new Uint8Array(bajty)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function losowyToken(dlugosc = 32) {
  const b = crypto.getRandomValues(new Uint8Array(dlugosc));
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function czytajCiastko(request, nazwa) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + nazwa + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}

export const parsuj = (tekst, domyslnie) => {
  try {
    return JSON.parse(tekst);
  } catch {
    return domyslnie;
  }
};

export function base64(bufor) {
  const bajty = new Uint8Array(bufor);
  let s = '';
  for (let i = 0; i < bajty.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, bajty.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

export async function zapiszKoszt(env, firmaId, rodzaj, model, koszt) {
  await env.DB.prepare('INSERT INTO koszty (firma_id, rodzaj, model, koszt_usd) VALUES (?, ?, ?, ?)')
    .bind(firmaId, rodzaj, model || '', Number(koszt) || 0)
    .run();
}

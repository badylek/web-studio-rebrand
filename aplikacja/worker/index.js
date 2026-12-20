// API aplikacji social media web-studio.pl (Cloudflare Worker)
import { json, blad, noweId, sha256, losowyToken, czytajCiastko, parsuj } from './narzedzia.js';
import { opiszZdjecie, transkrybuj, generujPomysly, generujPost } from './ai.js';
import { pobierzInspiracje } from './apify.js';

const DZIEN = 86400;
const SESJA_DNI = 90;
const MAX_PLIK = 25 * 1024 * 1024;

// ---------- logowanie kodem z maila ----------

async function wyslijKod(request, env) {
  const { email } = await request.json().catch(() => ({}));
  const adres = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adres)) return blad('Podaj poprawny adres e-mail');

  const teraz = Math.floor(Date.now() / 1000);
  const uzytkownik = await env.DB.prepare('SELECT id FROM uzytkownicy WHERE email = ?').bind(adres).first();
  // Ta sama odpowiedź, gdy adresu nie ma: nie zdradzamy, kto ma konto
  if (!uzytkownik) return json({ ok: true });

  const poprzedni = await env.DB.prepare('SELECT wyslano FROM kody WHERE email = ?').bind(adres).first();
  if (poprzedni && teraz - poprzedni.wyslano < 60) return blad('Kod został już wysłany. Spróbuj za minutę.', 429);

  const kod = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  await env.DB.prepare(
    'INSERT OR REPLACE INTO kody (email, kod_hash, wygasa, proby, wyslano) VALUES (?, ?, ?, 0, ?)'
  )
    .bind(adres, await sha256(adres + ':' + kod), teraz + 600, teraz)
    .run();

  if (!env.RESEND_API_KEY) {
    console.log(`[tryb deweloperski] kod dla ${adres}: ${kod}`);
    return json({ ok: true });
  }
  const odp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_OD,
      to: adres,
      subject: `Kod logowania: ${kod}`,
      text: `Twój kod do aplikacji web-studio.pl: ${kod}\n\nKod jest ważny 10 minut. Jeśli to nie Ty, zignoruj tę wiadomość.`,
    }),
  });
  if (!odp.ok) return blad('Nie udało się wysłać maila. Spróbuj ponownie.', 502);
  return json({ ok: true });
}

async function zaloguj(request, env) {
  const { email, kod } = await request.json().catch(() => ({}));
  const adres = String(email || '').trim().toLowerCase();
  const teraz = Math.floor(Date.now() / 1000);
  const wpis = await env.DB.prepare('SELECT * FROM kody WHERE email = ?').bind(adres).first();
  if (!wpis || wpis.wygasa < teraz || wpis.proby >= 5) return blad('Kod wygasł. Poproś o nowy.', 401);

  if ((await sha256(adres + ':' + String(kod || '').trim())) !== wpis.kod_hash) {
    await env.DB.prepare('UPDATE kody SET proby = proby + 1 WHERE email = ?').bind(adres).run();
    return blad('Nieprawidłowy kod', 401);
  }
  await env.DB.prepare('DELETE FROM kody WHERE email = ?').bind(adres).run();

  const u = await env.DB.prepare('SELECT * FROM uzytkownicy WHERE email = ?').bind(adres).first();
  const token = losowyToken();
  await env.DB.prepare('INSERT INTO sesje (token_hash, uzytkownik_id, firma_id, wygasa) VALUES (?, ?, ?, ?)')
    .bind(await sha256(token), u.id, u.firma_id, teraz + SESJA_DNI * DZIEN)
    .run();
  return json({ ok: true }, 200, {
    'set-cookie': `sesja=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESJA_DNI * DZIEN}`,
  });
}

async function wyloguj(request, env) {
  const token = czytajCiastko(request, 'sesja');
  if (token) await env.DB.prepare('DELETE FROM sesje WHERE token_hash = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'set-cookie': 'sesja=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
}

async function sesja(request, env) {
  const token = czytajCiastko(request, 'sesja');
  if (!token) return null;
  const hash = await sha256(token);
  const s = await env.DB.prepare(
    `SELECT s.token_hash, s.firma_id AS aktywna_firma, u.id, u.email, u.rola, u.firma_id
     FROM sesje s JOIN uzytkownicy u ON u.id = s.uzytkownik_id
     WHERE s.token_hash = ? AND s.wygasa > ?`
  )
    .bind(hash, Math.floor(Date.now() / 1000))
    .first();
  if (!s) return null;
  // Klient widzi tylko swoją firmę; admin tę, którą wybrał
  s.firmaId = s.rola === 'admin' ? s.aktywna_firma || s.firma_id : s.firma_id;
  return s;
}

// ---------- dane firmy ----------

async function wczytajFirme(env, id) {
  const f = await env.DB.prepare('SELECT * FROM firmy WHERE id = ?').bind(id).first();
  if (!f) return null;
  return { ...f, marka: parsuj(f.marka, {}), filary: parsuj(f.filary, []), obserwowane: parsuj(f.obserwowane, []) };
}

async function materialyFirmy(env, firmaId, limit = 25) {
  const { results } = await env.DB.prepare(
    `SELECT id, typ, tekst, opis_ai, fokus_x, fokus_y, klucz, status, utworzono FROM materialy
     WHERE firma_id = ? ORDER BY utworzono DESC LIMIT ?`
  )
    .bind(firmaId, limit)
    .all();
  return results;
}

async function postowWMiesiacu(env, firmaId) {
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM koszty WHERE firma_id = ? AND rodzaj IN ('post','pomysly') AND utworzono >= date('now','start of month')"
  )
    .bind(firmaId)
    .first();
  return r?.n || 0;
}

async function sprawdzLimit(env, firmaId) {
  const limit = Number(env.LIMIT_POSTOW_MIESIECZNIE) || 60;
  if ((await postowWMiesiacu(env, firmaId)) >= limit)
    throw Object.assign(new Error(`Wykorzystano limit ${limit} generowań w tym miesiącu.`), { status: 429 });
}

async function zapiszPomysly(env, firmaId, pomysly) {
  const wstaw = env.DB.prepare(
    'INSERT INTO pomysly (id, firma_id, tytul, opis, filar, szablon, material_ids, zrodlo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const z = pomysly.map((p) => ({ id: noweId(), ...p }));
  if (z.length)
    await env.DB.batch(
      z.map((p) => wstaw.bind(p.id, firmaId, p.tytul, p.opis, p.filar, p.szablon, JSON.stringify(p.material_ids), p.zrodlo))
    );
  return z;
}

async function kontekstPomyslow(env, firma) {
  const materialy = (await materialyFirmy(env, firma.id, 30)).filter((m) => m.status === 'gotowy');
  const { results: inspiracje } = await env.DB.prepare(
    'SELECT * FROM inspiracje WHERE firma_id = ? ORDER BY (reakcje + 3 * komentarze) DESC LIMIT 15'
  )
    .bind(firma.id)
    .all();
  const { results: ostatniePosty } = await env.DB.prepare(
    'SELECT naglowek, filar, utworzono FROM posty WHERE firma_id = ? ORDER BY utworzono DESC LIMIT 12'
  )
    .bind(firma.id)
    .all();
  return { firma, materialy, inspiracje, ostatniePosty };
}

// ---------- przetwarzanie wgranych plików (w tle) ----------

async function przetworzMaterial(env, firma, id, typ, klucz, mime) {
  try {
    const obj = await env.PLIKI.get(klucz);
    const bajty = await obj.arrayBuffer();
    if (typ === 'zdjecie') {
      const o = await opiszZdjecie(env, firma, bajty, mime);
      await env.DB.prepare("UPDATE materialy SET opis_ai = ?, fokus_x = ?, fokus_y = ?, status = 'gotowy' WHERE id = ?")
        .bind(o.opis, o.fokus_x, o.fokus_y, id)
        .run();
    } else if (typ === 'glosowka') {
      const tekst = await transkrybuj(env, firma.id, bajty);
      await env.DB.prepare("UPDATE materialy SET tekst = ?, status = 'gotowy' WHERE id = ?").bind(tekst, id).run();
    }
  } catch (e) {
    console.error('przetwarzanie', id, e.message);
    await env.DB.prepare("UPDATE materialy SET status = 'blad', opis_ai = ? WHERE id = ?").bind(e.message.slice(0, 300), id).run();
  }
}

async function dodajMaterial(env, ctx, s, form) {
  const firma = await wczytajFirme(env, s.firmaId);
  if (!firma) throw Object.assign(new Error('Brak firmy'), { status: 400 });
  const plik = form.get('plik');
  const tekst = String(form.get('tekst') || '').slice(0, 5000);
  let typ = String(form.get('typ') || '');
  const id = noweId();

  if (plik && typeof plik === 'object' && plik.size) {
    if (plik.size > MAX_PLIK) throw Object.assign(new Error('Plik jest za duży (max 25 MB)'), { status: 413 });
    const mime = plik.type || 'application/octet-stream';
    if (!typ) typ = mime.startsWith('audio/') ? 'glosowka' : 'zdjecie';
    if (typ === 'zdjecie' && !mime.startsWith('image/')) throw Object.assign(new Error('To nie jest zdjęcie'), { status: 400 });
    const rozszerzenie = (mime.split('/')[1] || 'bin').split(';')[0].replace('jpeg', 'jpg');
    const klucz = `${firma.id}/${id}.${rozszerzenie}`;
    await env.PLIKI.put(klucz, plik.stream(), { httpMetadata: { contentType: mime } });
    await env.DB.prepare("INSERT INTO materialy (id, firma_id, typ, klucz, tekst, status) VALUES (?, ?, ?, ?, ?, 'przetwarzanie')")
      .bind(id, firma.id, typ, klucz, tekst)
      .run();
    ctx.waitUntil(przetworzMaterial(env, firma, id, typ, klucz, mime));
  } else {
    if (!tekst.trim()) throw Object.assign(new Error('Dodaj zdjęcie, nagranie albo tekst'), { status: 400 });
    await env.DB.prepare("INSERT INTO materialy (id, firma_id, typ, tekst) VALUES (?, ?, 'notatka', ?)")
      .bind(id, firma.id, tekst)
      .run();
  }
  return id;
}

// ---------- router ----------

async function api(request, env, ctx, url) {
  const { pathname: p } = url;
  const m = request.method;

  if (p === '/api/auth/kod' && m === 'POST') return wyslijKod(request, env);
  if (p === '/api/auth/zaloguj' && m === 'POST') return zaloguj(request, env);
  if (p === '/api/auth/wyloguj' && m === 'POST') return wyloguj(request, env);

  const s = await sesja(request, env);
  if (!s) return blad('Zaloguj się', 401);
  const admin = s.rola === 'admin';
  const body = async () => request.json().catch(() => ({}));

  // --- konto i firmy ---
  if (p === '/api/ja' && m === 'GET') {
    const firma = s.firmaId ? await wczytajFirme(env, s.firmaId) : null;
    const firmy = admin ? (await env.DB.prepare('SELECT id, nazwa FROM firmy ORDER BY nazwa').all()).results : [];
    const limit = Number(env.LIMIT_POSTOW_MIESIECZNIE) || 60;
    const uzyte = firma ? await postowWMiesiacu(env, firma.id) : 0;
    return json({ email: s.email, rola: s.rola, firma, firmy, limit, uzyte });
  }
  if (p === '/api/firma/wybierz' && m === 'POST' && admin) {
    const { firma_id } = await body();
    await env.DB.prepare('UPDATE sesje SET firma_id = ? WHERE token_hash = ?').bind(firma_id, s.token_hash).run();
    return json({ ok: true });
  }
  if (p === '/api/firmy' && m === 'POST' && admin) {
    const { nazwa, branza } = await body();
    if (!nazwa) return blad('Podaj nazwę firmy');
    const id = noweId();
    await env.DB.prepare('INSERT INTO firmy (id, nazwa, branza) VALUES (?, ?, ?)').bind(id, nazwa, branza || '').run();
    await env.DB.prepare('UPDATE sesje SET firma_id = ? WHERE token_hash = ?').bind(id, s.token_hash).run();
    return json({ id });
  }
  if (p === '/api/firma' && m === 'PUT' && admin) {
    const d = await body();
    await env.DB.prepare('UPDATE firmy SET nazwa = ?, branza = ?, marka = ?, filary = ?, obserwowane = ? WHERE id = ?')
      .bind(
        String(d.nazwa || ''),
        String(d.branza || ''),
        JSON.stringify(d.marka || {}),
        JSON.stringify(Array.isArray(d.filary) ? d.filary : []),
        JSON.stringify((Array.isArray(d.obserwowane) ? d.obserwowane : []).map(String).filter(Boolean)),
        s.firmaId
      )
      .run();
    return json({ ok: true });
  }
  if (p === '/api/firma/logo' && m === 'POST' && admin) {
    const form = await request.formData();
    const plik = form.get('plik');
    if (!plik || !plik.type?.startsWith('image/')) return blad('Wybierz plik z logo (PNG lub SVG)');
    const klucz = `${s.firmaId}/logo-${noweId()}.${plik.type.includes('svg') ? 'svg' : 'png'}`;
    await env.PLIKI.put(klucz, plik.stream(), { httpMetadata: { contentType: plik.type } });
    return json({ klucz });
  }
  if (p === '/api/uzytkownicy' && m === 'GET' && admin) {
    const { results } = await env.DB.prepare('SELECT id, email, rola FROM uzytkownicy WHERE firma_id = ?').bind(s.firmaId).all();
    return json(results);
  }
  if (p === '/api/uzytkownicy' && m === 'POST' && admin) {
    const { email } = await body();
    const adres = String(email || '').trim().toLowerCase();
    if (!adres.includes('@')) return blad('Podaj e-mail');
    await env.DB.prepare("INSERT OR IGNORE INTO uzytkownicy (id, email, firma_id, rola) VALUES (?, ?, ?, 'klient')")
      .bind(noweId(), adres, s.firmaId)
      .run();
    return json({ ok: true });
  }

  if (!s.firmaId) return blad('Najpierw wybierz lub dodaj firmę', 400);

  // --- pliki z R2 (tylko własnej firmy) ---
  if (p.startsWith('/api/pliki/') && m === 'GET') {
    const klucz = decodeURIComponent(p.slice('/api/pliki/'.length));
    if (!klucz.startsWith(s.firmaId + '/')) return blad('Brak dostępu', 403);
    const obj = await env.PLIKI.get(klucz);
    if (!obj) return blad('Nie ma pliku', 404);
    return new Response(obj.body, {
      headers: { 'content-type': obj.httpMetadata?.contentType || 'application/octet-stream', 'cache-control': 'private, max-age=86400' },
    });
  }

  // --- baza wiedzy ---
  if (p === '/api/materialy' && m === 'GET') return json(await materialyFirmy(env, s.firmaId, 100));
  if (p === '/api/materialy' && m === 'POST') {
    const id = await dodajMaterial(env, ctx, s, await request.formData());
    return json({ id });
  }
  if (p.startsWith('/api/materialy/') && m === 'DELETE') {
    const id = p.split('/').pop();
    const mat = await env.DB.prepare('SELECT klucz FROM materialy WHERE id = ? AND firma_id = ?').bind(id, s.firmaId).first();
    if (!mat) return blad('Nie ma takiego materiału', 404);
    if (mat.klucz) await env.PLIKI.delete(mat.klucz);
    await env.DB.prepare('DELETE FROM materialy WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  // --- pomysły ---
  if (p === '/api/pomysly' && m === 'GET') {
    const { results } = await env.DB.prepare(
      "SELECT * FROM pomysly WHERE firma_id = ? AND status = 'nowy' ORDER BY utworzono DESC LIMIT 20"
    )
      .bind(s.firmaId)
      .all();
    return json(results);
  }
  if (p === '/api/pomysly/generuj' && m === 'POST') {
    await sprawdzLimit(env, s.firmaId);
    const firma = await wczytajFirme(env, s.firmaId);
    const nowe = await generujPomysly(env, { ...(await kontekstPomyslow(env, firma)), ile: 3 });
    return json(await zapiszPomysly(env, firma.id, nowe));
  }
  if (p.startsWith('/api/pomysly/') && m === 'DELETE') {
    await env.DB.prepare("UPDATE pomysly SET status = 'odrzucony' WHERE id = ? AND firma_id = ?").bind(p.split('/').pop(), s.firmaId).run();
    return json({ ok: true });
  }

  // --- inspiracje z branży ---
  if (p === '/api/inspiracje' && m === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT zrodlo, profil, tekst, url, reakcje, komentarze, data_posta, obrazek FROM inspiracje WHERE firma_id = ? ORDER BY (reakcje + 3 * komentarze) DESC LIMIT 200'
    )
      .bind(s.firmaId)
      .all();
    return json(results);
  }
  if (p === '/api/inspiracje/odswiez' && m === 'POST' && admin) {
    const firma = await wczytajFirme(env, s.firmaId);
    return json({ pobrano: await pobierzInspiracje(env, firma) });
  }

  // --- posty ---
  if (p === '/api/posty' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM posty WHERE firma_id = ? ORDER BY utworzono DESC LIMIT 50')
      .bind(s.firmaId)
      .all();
    return json(results);
  }
  if (p === '/api/posty/generuj' && m === 'POST') {
    await sprawdzLimit(env, s.firmaId);
    const d = await body();
    const firma = await wczytajFirme(env, s.firmaId);
    let temat = { tytul: String(d.temat || '').slice(0, 600), opis: '', filar: '', szablon: '' };
    let wybrane = Array.isArray(d.material_ids) ? d.material_ids.map(String) : [];
    if (d.pomysl_id) {
      const pom = await env.DB.prepare('SELECT * FROM pomysly WHERE id = ? AND firma_id = ?').bind(d.pomysl_id, firma.id).first();
      if (pom) {
        temat = pom;
        wybrane = [...wybrane, ...parsuj(pom.material_ids, [])];
      }
    }
    if (!temat.tytul) return blad('Wpisz temat albo wybierz pomysł');

    const wszystkie = (await materialyFirmy(env, firma.id, 40)).filter((x) => x.status === 'gotowy');
    // Najpierw materiały wskazane, potem najświeższe jako tło
    const materialy = [...wszystkie.filter((x) => wybrane.includes(x.id)), ...wszystkie.filter((x) => !wybrane.includes(x.id)).slice(0, 12)];
    const post = await generujPost(env, { firma, temat, materialy, wariantPoprzedni: d.poprzedni || '' });
    const id = noweId();
    await env.DB.prepare(
      'INSERT INTO posty (id, firma_id, pomysl_id, szablon, naglowek, podtytul, tekst, hashtagi, filar, material_ids) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(id, firma.id, d.pomysl_id || null, post.szablon, post.naglowek, post.podtytul, post.tekst, post.hashtagi, post.filar, JSON.stringify(post.material_ids))
      .run();
    if (d.pomysl_id) await env.DB.prepare("UPDATE pomysly SET status = 'uzyty' WHERE id = ?").bind(d.pomysl_id).run();
    return json({ id, ...post, status: 'szkic' });
  }
  if (p.startsWith('/api/posty/') && m === 'PUT') {
    const d = await body();
    await env.DB.prepare('UPDATE posty SET tekst = ?, hashtagi = ?, naglowek = ?, podtytul = ?, status = ? WHERE id = ? AND firma_id = ?')
      .bind(String(d.tekst || ''), String(d.hashtagi || ''), String(d.naglowek || ''), String(d.podtytul || ''), String(d.status || 'szkic'), p.split('/').pop(), s.firmaId)
      .run();
    return json({ ok: true });
  }
  if (p.startsWith('/api/posty/') && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM posty WHERE id = ? AND firma_id = ?').bind(p.split('/').pop(), s.firmaId).run();
    return json({ ok: true });
  }

  // --- koszty (admin) ---
  if (p === '/api/koszty' && m === 'GET' && admin) {
    const { results } = await env.DB.prepare(
      `SELECT f.nazwa, k.rodzaj, COUNT(*) AS ile, ROUND(SUM(k.koszt_usd), 4) AS usd FROM koszty k
       LEFT JOIN firmy f ON f.id = k.firma_id WHERE k.utworzono >= date('now','start of month')
       GROUP BY f.nazwa, k.rodzaj ORDER BY f.nazwa`
    ).all();
    return json(results);
  }

  return blad('Nie ma takiej ścieżki', 404);
}

// Zdjęcie udostępnione z galerii telefonu („Udostępnij” → aplikacja)
async function udostepnij(request, env, ctx) {
  const s = await sesja(request, env);
  if (!s || !s.firmaId) return Response.redirect(new URL('/', request.url), 303);
  const form = await request.formData();
  const pliki = form.getAll('pliki').filter((f) => typeof f === 'object' && f.size);
  const tekst = [form.get('title'), form.get('text'), form.get('url')].filter(Boolean).join('\n');
  for (const plik of pliki.slice(0, 10)) {
    const f = new FormData();
    f.set('plik', plik);
    f.set('tekst', tekst);
    await dodajMaterial(env, ctx, s, f);
  }
  if (!pliki.length && tekst) {
    const f = new FormData();
    f.set('tekst', tekst);
    await dodajMaterial(env, ctx, s, f);
  }
  return Response.redirect(new URL('/#baza', request.url), 303);
}

// Co tydzień: świeże inspiracje z Apify + 3 nowe pomysły dla każdej firmy
async function tygodniowo(env) {
  const { results } = await env.DB.prepare('SELECT id FROM firmy').all();
  for (const { id } of results) {
    try {
      const firma = await wczytajFirme(env, id);
      if (firma.obserwowane.length && env.APIFY_TOKEN) await pobierzInspiracje(env, firma);
      const nowe = await generujPomysly(env, { ...(await kontekstPomyslow(env, firma)), ile: 3, zrodlo: 'tygodniowe' });
      await zapiszPomysly(env, id, nowe);
    } catch (e) {
      console.error('cron', id, e.message);
    }
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/share' && request.method === 'POST') return await udostepnij(request, env, ctx);
      if (url.pathname.startsWith('/api/')) return await api(request, env, ctx, url);
      return env.ASSETS.fetch(request);
    } catch (e) {
      console.error(e);
      return blad(e.status ? e.message : `Błąd serwera: ${e.message}`, e.status || 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(tygodniowo(env));
  },
};

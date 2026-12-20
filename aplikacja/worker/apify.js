// Inspiracje z branży: Apify pobiera ostatnie publiczne posty z obserwowanych profili FB/IG
import { noweId, zapiszKoszt } from './narzedzia.js';

async function uruchomAktora(env, aktor, wejscie) {
  const url = `https://api.apify.com/v2/acts/${aktor}/run-sync-get-dataset-items?timeout=240&clean=true`;
  const odp = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.APIFY_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(wejscie),
  });
  if (!odp.ok) throw new Error(`Apify ${aktor} ${odp.status}: ${(await odp.text()).slice(0, 200)}`);
  return odp.json();
}

const liczba = (...w) => w.map(Number).find((x) => Number.isFinite(x) && x >= 0) || 0;

// Różne aktory zwracają różne pola, sprowadzamy je do jednego kształtu
function normalizuj(el, zrodlo) {
  return {
    zrodlo,
    profil: el.pageName || el.ownerUsername || el.user?.name || el.facebookUrl || '',
    tekst: el.text || el.caption || el.postText || '',
    url: el.url || el.postUrl || el.topLevelUrl || '',
    reakcje: liczba(el.likes, el.likesCount, el.reactionsCount, el.reactions),
    komentarze: liczba(el.comments, el.commentsCount),
    data_posta: el.time || el.timestamp || el.date || '',
  };
}

export async function pobierzInspiracje(env, firma) {
  if (!env.APIFY_TOKEN) throw new Error('Brak APIFY_TOKEN');
  const limit = Number(env.APIFY_POSTOW_NA_PROFIL) || 8;
  const fb = firma.obserwowane.filter((u) => /facebook\.com/i.test(u));
  const ig = firma.obserwowane.filter((u) => /instagram\.com/i.test(u));
  const wyniki = [];

  if (fb.length) {
    const dane = await uruchomAktora(env, env.APIFY_AKTOR_FACEBOOK, {
      startUrls: fb.map((url) => ({ url })),
      resultsLimit: limit,
    });
    wyniki.push(...dane.map((e) => normalizuj(e, 'facebook')));
  }
  if (ig.length) {
    const dane = await uruchomAktora(env, env.APIFY_AKTOR_INSTAGRAM, {
      directUrls: ig,
      resultsType: 'posts',
      resultsLimit: limit,
    });
    wyniki.push(...dane.map((e) => normalizuj(e, 'instagram')));
  }

  const posty = wyniki.filter((p) => p.tekst.trim().length > 20);
  // Nadpisujemy stare inspiracje firmy świeżymi
  await env.DB.prepare('DELETE FROM inspiracje WHERE firma_id = ?').bind(firma.id).run();
  if (posty.length) {
    const wstaw = env.DB.prepare(
      'INSERT INTO inspiracje (id, firma_id, zrodlo, profil, tekst, url, reakcje, komentarze, data_posta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    await env.DB.batch(
      posty.map((p) =>
        wstaw.bind(noweId(), firma.id, p.zrodlo, p.profil, p.tekst.slice(0, 2000), p.url, p.reakcje, p.komentarze, String(p.data_posta))
      )
    );
  }
  await zapiszKoszt(env, firma.id, 'apify', 'apify', 0);
  return posty.length;
}

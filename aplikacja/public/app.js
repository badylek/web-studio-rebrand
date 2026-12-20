// Panel aplikacji: logowanie, pomysły, baza wiedzy, posty, marka (admin)
import { renderuj } from './szablony.js';

const $app = document.getElementById('app');
const stan = { ja: null, widok: 'pomysly', email: '' };

// ---------- narzędzia ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function api(sciezka, opcje = {}) {
  const o = { credentials: 'same-origin', ...opcje };
  if (o.body && !(o.body instanceof FormData)) {
    o.body = JSON.stringify(o.body);
    o.headers = { 'content-type': 'application/json' };
  }
  const odp = await fetch('/api' + sciezka, o);
  const dane = await odp.json().catch(() => ({}));
  if (odp.status === 401 && !sciezka.startsWith('/auth')) {
    stan.ja = null;
    widokLogowania();
    throw new Error('Zaloguj się ponownie');
  }
  if (!odp.ok) throw new Error(dane.blad || 'Coś poszło nie tak');
  return dane;
}

function toast(tekst, czyBlad = false) {
  const t = document.getElementById('toast');
  t.textContent = tekst;
  t.className = 'widoczny' + (czyBlad ? ' blad' : '');
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.className = ''), 3500);
}

// Przycisk w stanie „pracuję”, z obsługą błędu
async function zajety(btn, tekst, fn) {
  const stary = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = tekst;
  try {
    return await fn();
  } catch (e) {
    toast(e.message, true);
  } finally {
    btn.disabled = false;
    btn.innerHTML = stary;
  }
}

const plikUrl = (klucz) => (klucz ? '/api/pliki/' + encodeURIComponent(klucz) : '');
const parsuj = (t, d) => {
  try {
    return JSON.parse(t);
  } catch {
    return d;
  }
};

// Zmniejszenie zdjęcia z telefonu przed wysłaniem (max 2048 px, JPEG)
async function zmniejsz(plik) {
  if (!plik.type.startsWith('image/') || plik.type.includes('svg')) return plik;
  try {
    const bmp = await createImageBitmap(plik, { imageOrientation: 'from-image' });
    const skala = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    if (skala === 1 && plik.size < 1.5e6) return plik;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * skala);
    c.height = Math.round(bmp.height * skala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    return new File([blob], 'zdjecie.jpg', { type: 'image/jpeg' });
  } catch {
    return plik; // np. HEIC w przeglądarce, która go nie zna: wysyłamy oryginał
  }
}

// ---------- logowanie ----------
function widokLogowania(krok = 'email') {
  $app.innerHTML = `
  <div class="logowanie">
    <div class="logo"><img src="/ikony/symbol-w.svg" alt=""> Social · web-studio.pl</div>
    <div class="karta">
      ${
        krok === 'email'
          ? `<h2>Zaloguj się</h2>
             <form id="f"><label for="email">Twój e-mail</label>
             <input id="email" type="email" autocomplete="email" required value="${esc(stan.email)}">
             <p class="pomoc">Wyślemy 6-cyfrowy kod. Bez haseł.</p>
             <button class="glowny duzy" style="margin-top:1rem">Wyślij kod</button></form>`
          : `<h2>Wpisz kod z maila</h2>
             <p class="pomoc">Wysłaliśmy go na ${esc(stan.email)}.</p>
             <form id="f"><input id="kod" class="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required>
             <button class="glowny duzy" style="margin-top:1rem">Zaloguj</button></form>
             <p style="margin-top:1rem"><a href="#" id="wstecz">Inny adres</a></p>`
      }
    </div>
  </div>`;
  const f = document.getElementById('f');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button');
    if (krok === 'email') {
      stan.email = f.email.value.trim();
      await zajety(btn, 'Wysyłam…', async () => {
        await api('/auth/kod', { method: 'POST', body: { email: stan.email } });
        widokLogowania('kod');
      });
    } else {
      await zajety(btn, 'Sprawdzam…', async () => {
        await api('/auth/zaloguj', { method: 'POST', body: { email: stan.email, kod: f.kod.value } });
        await start();
      });
    }
  };
  if (krok === 'kod') {
    document.getElementById('kod').focus();
    document.getElementById('wstecz').onclick = (e) => {
      e.preventDefault();
      widokLogowania('email');
    };
  }
}

// ---------- szkielet ----------
// Ikony (styl liniowy, 24x24)
const SCIEZKI = {
  pomysly: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z"/>',
  baza: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  posty: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  marka: '<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7H16a6 6 0 0 0 6-6C22 6 17.5 2 12 2z"/>',
  iskra: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
  strzalka: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  aparat: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
  mikrofon: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 0 1-14 0M12 17v5"/>',
  notatka: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  pobierz: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  kopiuj: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  odswiez: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5"/>',
  kosz: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  wyloguj: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  inspiracje: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
};
const ik = (n, kl = '') => `<svg class="ik ${kl}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SCIEZKI[n]}</svg>`;

const ZAKLADKI = [
  ['pomysly', 'Pomysły'],
  ['baza', 'Baza wiedzy'],
  ['posty', 'Posty'],
  ['inspiracje', 'Inspiracje'],
  ['marka', 'Marka', true],
];

function szkielet() {
  const { ja } = stan;
  const admin = ja.rola === 'admin';
  const linki = ZAKLADKI.filter((z) => !z[2] || admin)
    .map(([id, nazwa]) => `<a href="#${id}" data-w="${id}">${ik(id)}<span>${nazwa}</span></a>`)
    .join('');
  const wybor =
    admin && ja.firmy.length
      ? `<select class="firmaWybor" aria-label="Wybierz firmę">
          ${ja.firmy.map((f) => `<option value="${f.id}" ${f.id === ja.firma?.id ? 'selected' : ''}>${esc(f.nazwa)}</option>`).join('')}</select>`
      : `<div class="firmaNazwa">${esc(ja.firma?.nazwa || 'Brak firmy')}</div>`;
  const proc = ja.firma ? Math.min(100, Math.round((ja.uzyte / ja.limit) * 100)) : 0;
  $app.innerHTML = `
  <div class="uklad">
    <aside class="bok">
      <div class="marka-app"><img src="/ikony/symbol-w.svg" alt=""><span>Social</span></div>
      <div class="bok-firma">${wybor}${admin ? `<button class="ikonka nowaFirma" title="Dodaj firmę">${ik('plus')}</button>` : ''}</div>
      <nav class="menu">${linki}</nav>
      <div class="bok-dol">
        ${ja.firma ? `<div class="limit"><div class="limit-txt"><span>Generowania w tym miesiącu</span><b class="licznik">${ja.uzyte}/${ja.limit}</b></div><div class="pasek"><i style="width:${proc}%"></i></div></div>` : ''}
        <button class="link wyloguj">${ik('wyloguj')} Wyloguj</button>
      </div>
    </aside>
    <header class="gora">
      <img src="/ikony/symbol-w.svg" alt="" class="gora-logo">
      ${wybor}
      ${admin ? `<button class="ikonka nowaFirma" title="Dodaj firmę">${ik('plus')}</button>` : ''}
    </header>
    <main id="tresc"></main>
    <nav class="dol">${linki}</nav>
  </div>`;
  document.querySelectorAll('.firmaWybor').forEach(
    (sel) =>
      (sel.onchange = async () => {
        await api('/firma/wybierz', { method: 'POST', body: { firma_id: sel.value } });
        await start();
      })
  );
  document.querySelectorAll('.nowaFirma').forEach((b) => (b.onclick = () => formularzFirmy(document.getElementById('tresc'))));
  document.querySelector('.wyloguj').onclick = async () => {
    await api('/auth/wyloguj', { method: 'POST' });
    stan.ja = null;
    widokLogowania();
  };
  pokaz();
}

async function odswiezJa() {
  stan.ja = await api('/ja');
  document.querySelectorAll('.licznik').forEach((l) => (l.textContent = `${stan.ja.uzyte}/${stan.ja.limit}`));
  const i = document.querySelector('.pasek i');
  if (i) i.style.width = Math.min(100, Math.round((stan.ja.uzyte / stan.ja.limit) * 100)) + '%';
}

function pokaz() {
  const t = document.getElementById('tresc');
  document.querySelectorAll('[data-w]').forEach((a) => a.classList.toggle('aktywny', a.dataset.w === stan.widok));
  window.scrollTo(0, 0);
  if (!stan.ja.firma) {
    if (stan.ja.rola === 'admin') return formularzFirmy(t);
    t.innerHTML = '<div class="pusto">Konto nie jest jeszcze przypisane do firmy.</div>';
    return;
  }
  ({ pomysly: widokPomyslow, baza: widokBazy, posty: widokPostow, inspiracje: widokInspiracji, marka: widokMarki }[stan.widok] || widokPomyslow)(t);
}

window.addEventListener('hashchange', () => {
  stan.widok = location.hash.slice(1) || 'pomysly';
  if (stan.ja) pokaz();
});

// Dodanie firmy (admin)
function formularzFirmy(t) {
  t.insertAdjacentHTML(
    'afterbegin',
    `<form id="fFirma" class="karta">
      <h2>Nowa firma</h2>
      <label for="nf">Nazwa</label><input id="nf" required placeholder="np. Zawmark">
      <label for="nb">Branża</label><input id="nb" placeholder="np. producent betonu">
      <button class="glowny" style="margin-top:1rem">Dodaj firmę</button>
    </form>`
  );
  const f = document.getElementById('fFirma');
  f.scrollIntoView({ behavior: 'smooth' });
  f.nf.focus();
  f.onsubmit = (e) => {
    e.preventDefault();
    zajety(f.querySelector('button'), 'Dodaję…', async () => {
      await api('/firmy', { method: 'POST', body: { nazwa: f.nf.value.trim(), branza: f.nb.value.trim() } });
      location.hash = 'marka';
      await start();
    });
  };
}

// ---------- pomysły ----------
async function widokPomyslow(t) {
  const h = new Date().getHours();
  const powitanie = h < 5 || h >= 18 ? 'Dobry wieczór' : h < 12 ? 'Dzień dobry' : 'Cześć';
  t.innerHTML = `
    <section class="hero">
      <h1><span class="wyroznienie">${powitanie}!</span><br><span class="szary">Co dziś publikujemy?</span></h1>
    </section>
    <form id="wlasny" class="pole-ai">
      ${ik('iskra', 'fiolet')}
      <input id="temat" placeholder="Temat posta, np. nowy dach w Koninie" autocomplete="off">
      <button class="okragly" aria-label="Zrób post">${ik('strzalka')}</button>
    </form>
    <div class="siatka2">
      <button class="kafel akcja" id="daj">
        <span class="etykieta">${ik('iskra')} Pomysły od AI</span>
        <strong>Daj mi 3 pomysły na posty</strong>
        <span class="opis">Z Twoich zdjęć, notatek, sezonu i tego, co działa w branży.</span>
      </button>
      <a class="kafel" href="#baza">
        <span class="etykieta">${ik('baza')} Baza wiedzy</span>
        <div id="miniatury" class="miniatury"></div>
        <span class="opis">Dodaj zdjęcia z ostatnich realizacji</span>
      </a>
    </div>
    <section class="sekcja">
      <div class="sekcja-gora"><h2>Pomysły <span class="licz" id="ilePom"></span></h2></div>
      <div id="lista" class="lista-pom"><p class="pusto">Ładowanie…</p></div>
    </section>`;

  api('/materialy').then((m) => {
    const zd = m.filter((x) => x.typ === 'zdjecie').slice(0, 4);
    const el = document.getElementById('miniatury');
    if (el) el.innerHTML = zd.length ? zd.map((x) => `<img src="${plikUrl(x.klucz)}" alt="">`).join('') : `<span class="pusty-kafel">${ik('aparat')}</span>`;
  });

  const lista = document.getElementById('lista');
  const rysuj = (pomysly) => {
    lista.innerHTML = pomysly.length
      ? pomysly
          .map(
            (p) => `<div class="karta" data-id="${p.id}">
              <div class="pigulki">${p.filar ? `<span class="pig">${esc(p.filar)}</span>` : ''}<span class="pig szara">${esc(p.szablon)}</span>${p.zrodlo === 'tygodniowe' ? '<span class="pig zielona">pomysł tygodnia</span>' : ''}</div>
              <h3>${esc(p.tytul)}</h3><p class="opis">${esc(p.opis)}</p>
              <div class="wiersz"><button class="glowny maly zrob">${ik('iskra')} Zrób post</button><button class="drugi maly odrzuc">Nie teraz</button></div></div>`
          )
          .join('')
      : '<p class="pusto">Brak pomysłów. Kliknij „Daj mi 3 pomysły”.</p>';
    const ile = document.getElementById('ilePom');
    if (ile) ile.textContent = pomysly.length || '';
    lista.querySelectorAll('.zrob').forEach((b) => (b.onclick = () => zrobPost(b, { pomysl_id: b.closest('[data-id]').dataset.id })));
    lista.querySelectorAll('.odrzuc').forEach(
      (b) =>
        (b.onclick = async () => {
          const k = b.closest('[data-id]');
          await api('/pomysly/' + k.dataset.id, { method: 'DELETE' });
          k.remove();
        })
    );
  };
  rysuj(await api('/pomysly'));

  document.getElementById('daj').onclick = (e) =>
    zajety(e.currentTarget, 'Myślę nad pomysłami… (ok. 15 s)', async () => {
      await api('/pomysly/generuj', { method: 'POST' });
      rysuj(await api('/pomysly'));
      odswiezJa();
    });
  document.getElementById('wlasny').onsubmit = (e) => {
    e.preventDefault();
    const temat = document.getElementById('temat').value.trim();
    if (temat) zrobPost(e.target.querySelector('button'), { temat });
  };
}

// ---------- inspiracje z branży ----------
const NA_STRONE = 10;

async function widokInspiracji(t) {
  const admin = stan.ja.rola === 'admin';
  t.innerHTML = `
    <h1 class="tytul">Inspiracje z branży</h1>
    <p class="pomoc" style="margin-bottom:1rem">Najmocniejsze posty z obserwowanych profili. Kliknij „Zrób taki post”, a powstanie gotowy post z grafiką w stylu Twojej marki.</p>
    ${admin ? `<div class="pobieranie"><button class="drugi maly" id="odswiezInsp">${ik('odswiez')} Pobierz teraz z Apify</button><div class="postep" id="postep" hidden><div class="postep-txt"><b id="postepTxt">Pobieram posty…</b><span id="postepCzas">0:00</span></div><div class="postep-pasek"><i id="postepI"></i></div></div></div>` : ''}
    <div id="inspLista"><p class="pusto">Ładowanie…</p></div>`;

  const el = document.getElementById('inspLista');
  const data = (d) => {
    const x = new Date(d);
    return isNaN(x) ? '' : x.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
  };
  const karta = (i, n) => `<div class="insp" data-n="${n}">
      <div class="insp-foto">${i.obrazek ? `<img src="${plikUrl(i.obrazek)}" alt="" loading="lazy">` : `<span>${esc(i.zrodlo)}</span>`}</div>
      <div class="insp-tresc">
        <div class="insp-profil"><b>${esc(i.profil)}</b><span>${esc(i.zrodlo)} · ${data(i.data_posta)}</span></div>
        <p>${esc(String(i.tekst).slice(0, 140))}${String(i.tekst).length > 140 ? '…' : ''}</p>
        <div class="insp-liczby"><span>♥ ${i.reakcje}</span><span>💬 ${i.komentarze}</span>${/^https:\/\//.test(i.url) ? `<a class="insp-link" href="${esc(i.url)}" target="_blank" rel="noopener">Zobacz post →</a>` : ''}</div>
        <button class="glowny maly insp-zrob">${ik('iskra')} Zrób taki post</button>
      </div></div>`;

  let dane = [];
  let pokazane = 0;
  const dorysuj = () => {
    const siatka = el.querySelector('.inspiracje');
    const nowe = dane.slice(pokazane, pokazane + NA_STRONE);
    siatka.insertAdjacentHTML('beforeend', nowe.map((i, k) => karta(i, pokazane + k)).join(''));
    siatka.querySelectorAll('.insp-zrob:not([data-ok])').forEach((btn) => {
      btn.dataset.ok = 1;
      const i = dane[btn.closest('[data-n]').dataset.n];
      btn.onclick = () =>
        zrobPost(btn, { temat: `Post w podobnym formacie jak ten z branży (nie kopiuj treści, przenieś pomysł na naszą firmę): ${String(i.tekst).slice(0, 220)}` });
    });
    pokazane += nowe.length;
    const wiecej = document.getElementById('wiecej');
    wiecej.hidden = pokazane >= dane.length;
    wiecej.textContent = `Pokaż więcej (${dane.length - pokazane})`;
  };
  const wczytaj = async () => {
    dane = await api('/inspiracje');
    pokazane = 0;
    if (!dane.length) {
      el.innerHTML = '<p class="pusto">Brak danych. Inspiracje pobierają się co poniedziałek z profili ustawionych w zakładce Marka.</p>';
      return;
    }
    el.innerHTML = `<div class="inspiracje"></div><div class="wiecej-wrap"><button class="drugi" id="wiecej"></button></div>`;
    document.getElementById('wiecej').onclick = dorysuj;
    dorysuj();
  };
  await wczytaj();

  const b = document.getElementById('odswiezInsp');
  if (!b) return;
  b.onclick = async () => {
    const box = document.getElementById('postep');
    const pasek = document.getElementById('postepI');
    const txt = document.getElementById('postepTxt');
    const czas = document.getElementById('postepCzas');
    const profili = (stan.ja.firma?.obserwowane || []).length;
    const start = Date.now();
    const SZACUNEK = 180; // sekund, zwykle 2–4 min
    b.disabled = true;
    box.hidden = false;
    box.classList.remove('gotowe');
    txt.textContent = profili ? `Pobieram posty z ${profili} profili…` : 'Pobieram posty…';
    const zegar = setInterval(() => {
      const s = Math.floor((Date.now() - start) / 1000);
      czas.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      // dochodzi do 95%, resztę dopełnia koniec pobierania
      pasek.style.width = Math.min(95, (100 * (1 - Math.exp(-s / (SZACUNEK / 2))))).toFixed(1) + '%';
      if (s > 20) txt.textContent = 'Kopiuję miniatury i liczę, co działa najlepiej…';
    }, 1000);
    try {
      const r = await api('/inspiracje/odswiez', { method: 'POST' });
      pasek.style.width = '100%';
      box.classList.add('gotowe');
      txt.textContent = `Gotowe: ${r.pobrano} postów`;
      await wczytaj();
    } catch (e) {
      txt.textContent = 'Nie udało się pobrać';
      toast(e.message, true);
    } finally {
      clearInterval(zegar);
      b.disabled = false;
    }
  };
}

async function zrobPost(btn, dane) {
  await zajety(btn, 'Piszę post…', async () => {
    await api('/posty/generuj', { method: 'POST', body: dane });
    await odswiezJa();
    location.hash = 'posty';
  });
}

// ---------- baza wiedzy ----------
let nagrywarka = null;

async function widokBazy(t) {
  t.innerHTML = `
    <h1 class="tytul">Baza wiedzy</h1>
    <p class="pomoc" style="margin-bottom:1rem">Wrzucaj zdjęcia z realizacji, nagraj głosówkę, co zrobiliście, albo dopisz notatkę. Z tego powstają posty.</p>
    <div class="dodaj">
      <button id="bZdj">${ik('aparat')}Zdjęcia</button>
      <button id="bGlos">${ik('mikrofon')}Głosówka</button>
      <button id="bNot">${ik('notatka')}Notatka</button>
    </div>
    <input type="file" id="pliki" accept="image/*" multiple hidden>
    <form id="fNot" class="karta" hidden>
      <label for="tNot">Notatka</label>
      <textarea id="tNot" placeholder="np. Dla pani Ani z Turku zrobiliśmy nową łazienkę w 5 dni, klientka zachwycona płytkami 120x60"></textarea>
      <button class="glowny" style="margin-top:.6rem">Zapisz</button>
    </form>
    <div id="mat" class="materialy"></div>`;

  const odswiez = async () => {
    const lista = await api('/materialy');
    const el = document.getElementById('mat');
    if (!el) return;
    el.innerHTML = lista.length
      ? lista
          .map(
            (m) => `<div class="material" data-id="${m.id}">
              ${m.typ === 'zdjecie' ? `<img src="${plikUrl(m.klucz)}" alt="" loading="lazy">` : ''}
              <div class="tresc"><div class="typ">${{ zdjecie: 'Zdjęcie', glosowka: 'Głosówka', notatka: 'Notatka' }[m.typ]}</div>
              ${esc(m.status === 'przetwarzanie' ? 'AI analizuje…' : m.typ === 'zdjecie' ? m.opis_ai : m.tekst).slice(0, 220)}</div>
              <div class="stopka"><span>${m.utworzono.slice(0, 10)} ${m.status === 'blad' ? '<span class="status blad">błąd</span>' : ''}</span>
              <button title="Usuń" class="usun">${ik('kosz')}</button></div></div>`
          )
          .join('')
      : '<p class="pusto" style="grid-column:1/-1">Jeszcze nic tu nie ma.</p>';
    el.querySelectorAll('.usun').forEach(
      (b) =>
        (b.onclick = async () => {
          if (!confirm('Usunąć ten materiał?')) return;
          await api('/materialy/' + b.closest('[data-id]').dataset.id, { method: 'DELETE' });
          odswiez();
        })
    );
    if (lista.some((m) => m.status === 'przetwarzanie')) setTimeout(odswiez, 4000);
  };
  odswiez();

  const wyslij = async (plik, typ, tekst = '') => {
    const f = new FormData();
    if (plik) f.set('plik', plik);
    if (typ) f.set('typ', typ);
    f.set('tekst', tekst);
    await api('/materialy', { method: 'POST', body: f });
  };

  const inp = document.getElementById('pliki');
  document.getElementById('bZdj').onclick = () => inp.click();
  inp.onchange = () =>
    zajety(document.getElementById('bZdj'), 'Wysyłam…', async () => {
      for (const p of inp.files) await wyslij(await zmniejsz(p), 'zdjecie');
      inp.value = '';
      toast('Dodano. AI opisze zdjęcia w kilka sekund.');
      odswiez();
    });

  document.getElementById('bNot').onclick = () => {
    const f = document.getElementById('fNot');
    f.hidden = !f.hidden;
    if (!f.hidden) f.tNot.focus();
  };
  document.getElementById('fNot').onsubmit = (e) => {
    e.preventDefault();
    zajety(e.target.querySelector('button'), 'Zapisuję…', async () => {
      await wyslij(null, 'notatka', e.target.tNot.value);
      e.target.reset();
      e.target.hidden = true;
      odswiez();
    });
  };

  const bGlos = document.getElementById('bGlos');
  bGlos.onclick = async () => {
    if (nagrywarka) return nagrywarka.stop();
    try {
      const strumien = await navigator.mediaDevices.getUserMedia({ audio: true });
      const kawalki = [];
      nagrywarka = new MediaRecorder(strumien);
      nagrywarka.ondataavailable = (e) => kawalki.push(e.data);
      nagrywarka.onstop = async () => {
        strumien.getTracks().forEach((s) => s.stop());
        const typ = nagrywarka.mimeType || 'audio/webm';
        nagrywarka = null;
        bGlos.classList.remove('nagrywanie');
        bGlos.innerHTML = ik('mikrofon') + 'Głosówka';
        await zajety(bGlos, 'Wysyłam…', async () => {
          await wyslij(new File([new Blob(kawalki, { type: typ })], 'glosowka', { type: typ }), 'glosowka');
          toast('Nagranie dodane, trwa zamiana na tekst.');
          odswiez();
        });
      };
      nagrywarka.start();
      bGlos.classList.add('nagrywanie');
      bGlos.innerHTML = ik('stop') + 'Zakończ nagranie';
    } catch {
      toast('Brak dostępu do mikrofonu', true);
    }
  };
}

// ---------- posty ----------
async function grafikaPosta(post, materialyMapa) {
  const marka = { ...stan.ja.firma.marka, logo: plikUrl(stan.ja.firma.marka.logo) };
  const zdjecia = parsuj(post.material_ids, [])
    .map((id) => materialyMapa[id])
    .filter(Boolean)
    .map((m) => ({ url: plikUrl(m.klucz), fx: m.fokus_x, fy: m.fokus_y }));
  return renderuj(post, marka, zdjecia);
}

async function widokPostow(t) {
  t.innerHTML = '<h1 class="tytul">Posty</h1><div id="posty"><p class="pusto">Ładowanie…</p></div>';
  const [posty, materialy] = await Promise.all([api('/posty'), api('/materialy')]);
  const mapa = Object.fromEntries(materialy.map((m) => [m.id, m]));
  const el = document.getElementById('posty');
  if (!posty.length) {
    el.innerHTML = '<p class="pusto">Nie ma jeszcze postów. Zacznij od zakładki Pomysły.</p>';
    return;
  }
  el.innerHTML = posty
    .map(
      (p) => `<div class="karta" data-id="${p.id}">
      <div class="meta">${p.utworzono.slice(0, 16).replace('T', ' ')} · ${esc(p.filar)} · <span class="pig status ${p.status}">${p.status}</span></div>
      <div class="post">
        <div><img class="grafika" alt="Grafika posta"></div>
        <div>
          <label>Tekst na grafice</label><input class="nag" value="${esc(p.naglowek)}">
          <input class="pod" value="${esc(p.podtytul)}" placeholder="druga linia (opcjonalnie)" style="margin-top:.4rem">
          <label>Treść posta</label><textarea class="txt" rows="9">${esc(p.tekst)}</textarea>
          <input class="hash" value="${esc(p.hashtagi)}" style="margin-top:.4rem">
          <div class="wiersz" style="margin-top:.8rem">
            <button class="glowny maly pobierz">${ik('pobierz')} Grafika</button>
            <button class="maly kopiuj">${ik('kopiuj')} Kopiuj tekst</button>
            <button class="drugi maly wariant">${ik('odswiez')} Inna wersja</button>
            <button class="drugi maly zapisz">Zapisz</button>
            <button class="drugi maly opublikowany">${ik('ok')} Opublikowany</button>
            <button class="drugi maly usun" title="Usuń">${ik('kosz')}</button>
          </div>
        </div>
      </div></div>`
    )
    .join('');

  for (const p of posty) {
    const k = el.querySelector(`[data-id="${p.id}"]`);
    const img = k.querySelector('img.grafika');
    let blob = null;
    const odrysuj = async () => {
      const dane = { ...p, naglowek: k.querySelector('.nag').value, podtytul: k.querySelector('.pod').value };
      blob = await grafikaPosta(dane, mapa);
      if (img.src) URL.revokeObjectURL(img.src);
      img.src = URL.createObjectURL(blob);
    };
    odrysuj();
    let opoznienie;
    k.querySelectorAll('.nag, .pod').forEach((i) => (i.oninput = () => (clearTimeout(opoznienie), (opoznienie = setTimeout(odrysuj, 400)))));

    const zapis = (status) =>
      api('/posty/' + p.id, {
        method: 'PUT',
        body: {
          tekst: k.querySelector('.txt').value,
          hashtagi: k.querySelector('.hash').value,
          naglowek: k.querySelector('.nag').value,
          podtytul: k.querySelector('.pod').value,
          status: status || p.status,
        },
      });

    k.querySelector('.pobierz').onclick = async () => {
      if (!blob) await odrysuj();
      const plik = new File([blob], `post-${p.utworzono.slice(0, 10)}.png`, { type: 'image/png' });
      // na telefonie: systemowe „Udostępnij” (zapis do galerii, wysłanie na FB/IG)
      if (navigator.canShare?.({ files: [plik] })) {
        try {
          await navigator.share({ files: [plik], text: k.querySelector('.txt').value });
          return;
        } catch {
          /* użytkownik zamknął okno udostępniania */
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = plik.name;
      a.click();
    };
    k.querySelector('.kopiuj').onclick = async () => {
      await navigator.clipboard.writeText(`${k.querySelector('.txt').value}\n\n${k.querySelector('.hash').value}`.trim());
      toast('Skopiowano tekst posta');
    };
    k.querySelector('.zapisz').onclick = (e) => zajety(e.currentTarget, 'Zapisuję…', async () => (await zapis('gotowy'), toast('Zapisano')));
    k.querySelector('.opublikowany').onclick = (e) =>
      zajety(e.currentTarget, '…', async () => {
        await zapis('opublikowany');
        widokPostow(t);
      });
    k.querySelector('.wariant').onclick = (e) =>
      zajety(e.currentTarget, 'Piszę…', async () => {
        await api('/posty/generuj', {
          method: 'POST',
          body: { temat: p.naglowek, material_ids: parsuj(p.material_ids, []), poprzedni: p.tekst.slice(0, 600) },
        });
        await odswiezJa();
        widokPostow(t);
      });
    k.querySelector('.usun').onclick = async () => {
      if (!confirm('Usunąć post?')) return;
      await api('/posty/' + p.id, { method: 'DELETE' });
      k.remove();
    };
  }
}

// ---------- marka (tylko admin) ----------
const FONTY = ['Plus Jakarta Sans', 'Inter', 'Montserrat', 'Poppins', 'Lato', 'Roboto', 'Raleway', 'Nunito', 'Oswald', 'Playfair Display', 'Merriweather'];

async function widokMarki(t) {
  const f = stan.ja.firma;
  const m = f.marka || {};
  const filaryTekst = f.filary.map((x) => `${x.nazwa} | ${x.udzial || ''} | ${x.opis || ''}`).join('\n');
  t.innerHTML = `
  <form id="fm" class="karta">
    <h2>Profil marki</h2>
    <label>Nazwa firmy</label><input name="nazwa" value="${esc(f.nazwa)}" required>
    <label>Branża</label><input name="branza" value="${esc(f.branza)}" placeholder="np. producent betonu, gabinet stomatologiczny">
    <label>O firmie (fakty, oferta, obszar)</label><textarea name="opis">${esc(m.opis)}</textarea>
    <label>Do kogo mówimy</label><input name="grupa" value="${esc(m.grupa)}" placeholder="np. inwestorzy budujący dom, firmy budowlane z regionu">
    <label>Ton komunikacji</label><input name="ton" value="${esc(m.ton)}" placeholder="np. rzeczowy, spokojny, po imieniu z klientem">
    <label>Wezwanie do działania</label><input name="cta" value="${esc(m.cta)}" placeholder="np. Zadzwoń: 600 000 000 albo napisz na Messengerze">
    <label>Czego nie pisać</label><input name="zakazy" value="${esc(m.zakazy)}" placeholder="np. cen, nazwisk klientów, słowa „tani”">
    <label>Emoji w postach</label><select name="emoji"><option value="nie">Nie</option><option value="tak" ${m.emoji === 'tak' ? 'selected' : ''}>Tak, z umiarem</option></select>

    <h3 style="margin-top:1.4rem">Wygląd grafik</h3>
    <div class="kolory">
      <div><label>Główny</label><input type="color" name="kolor_glowny" value="${esc(m.kolor_glowny || '#151a52')}"></div>
      <div><label>Akcent</label><input type="color" name="kolor_akcent" value="${esc(m.kolor_akcent || '#d02424')}"></div>
      <div><label>Tło</label><input type="color" name="kolor_tlo" value="${esc(m.kolor_tlo || '#ffffff')}"></div>
    </div>
    <label>Font</label><select name="font">${FONTY.map((x) => `<option ${x === (m.font || 'Plus Jakarta Sans') ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <label>Logo (PNG z przezroczystością albo SVG)</label>
    <div class="wiersz">${m.logo ? `<img src="${plikUrl(m.logo)}" alt="logo" style="height:48px;background:#eee;padding:4px;border-radius:6px">` : ''}<input type="file" id="logo" accept="image/png,image/svg+xml,image/webp" style="flex:1"></div>
    <input type="hidden" name="logo" value="${esc(m.logo || '')}">

    <h3 style="margin-top:1.4rem">Filary treści</h3>
    <textarea name="filary" placeholder="Realizacje | 40 | zdjęcia i opisy skończonych prac">${esc(filaryTekst)}</textarea>
    <p class="pomoc">Jeden filar w linii: nazwa | udział w % | opis.</p>

    <h3 style="margin-top:1.4rem">Profile z branży do obserwowania</h3>
    <textarea name="obserwowane" placeholder="https://www.facebook.com/...&#10;https://www.instagram.com/...">${esc(f.obserwowane.join('\n'))}</textarea>
    <p class="pomoc">Adresy stron na Facebooku i kont na Instagramie, jeden w linii. Apify pobiera ich posty co poniedziałek.</p>

    <button class="glowny duzy" style="margin-top:1.2rem">Zapisz profil</button>
  </form>

  <div class="karta"><h3>Podgląd szablonów</h3><div id="podglad" class="materialy"></div></div>

  <div class="karta">
    <h3>Dostęp dla klienta</h3>
    <div id="uz"></div>
    <form id="fu" class="wiersz" style="margin-top:.6rem"><input type="email" name="email" placeholder="e-mail osoby z firmy" required style="flex:1"><button class="maly">Dodaj</button></form>
  </div>
  <div class="karta"><h3>Koszty AI w tym miesiącu</h3><div id="koszty"></div></div>
  <p style="text-align:center"><button class="drugi" id="wyloguj">Wyloguj</button></p>`;

  const fm = document.getElementById('fm');
  fm.onsubmit = (e) => {
    e.preventDefault();
    zajety(fm.querySelector('button.glowny'), 'Zapisuję…', async () => {
      const d = Object.fromEntries(new FormData(fm));
      const plikLogo = document.getElementById('logo').files[0];
      if (plikLogo) {
        const fd = new FormData();
        fd.set('plik', plikLogo);
        d.logo = (await api('/firma/logo', { method: 'POST', body: fd })).klucz;
      }
      const marka = {};
      ['opis', 'grupa', 'ton', 'cta', 'zakazy', 'emoji', 'kolor_glowny', 'kolor_akcent', 'kolor_tlo', 'font', 'logo'].forEach((k) => (marka[k] = d[k]));
      const filary = d.filary
        .split('\n')
        .map((l) => l.split('|').map((x) => x.trim()))
        .filter((x) => x[0])
        .map(([nazwa, udzial, opis]) => ({ nazwa, udzial: Number(udzial) || null, opis: opis || '' }));
      await api('/firma', {
        method: 'PUT',
        body: { nazwa: d.nazwa, branza: d.branza, marka, filary, obserwowane: d.obserwowane.split('\n').map((x) => x.trim()).filter(Boolean) },
      });
      toast('Zapisano profil marki');
      await start();
    });
  };

  // Podgląd wszystkich 4 szablonów na przykładowych tekstach
  const podglad = document.getElementById('podglad');
  const zdj = (await api('/materialy')).filter((x) => x.typ === 'zdjecie' && x.status === 'gotowy').slice(0, 2);
  const marka = { ...m, logo: plikUrl(m.logo) };
  const przyklady = [
    { szablon: 'foto', naglowek: 'Nowy dach w 4 dni, bez przestojów', podtytul: 'Realizacja z tego tygodnia', filar: 'Realizacje' },
    { szablon: 'porada', naglowek: 'Kiedy najlepiej zacząć prace przed sezonem?', podtytul: 'Krótko: zanim ruszy wiosenny popyt.', filar: 'Porada' },
    { szablon: 'opinia', naglowek: 'Terminowo, czysto i bez niespodzianek w fakturze.', podtytul: 'Pani Anna, Turek', filar: 'Opinie' },
    { szablon: 'przed-po', naglowek: 'Metamorfoza w tydzień', podtytul: '', filar: 'Realizacje' },
  ];
  for (const p of przyklady) {
    const blob = await renderuj(p, marka, zdj.map((x) => ({ url: plikUrl(x.klucz), fx: x.fokus_x, fy: x.fokus_y })));
    const img = document.createElement('img');
    img.src = URL.createObjectURL(blob);
    img.style.cssText = 'width:100%;border-radius:8px';
    podglad.appendChild(img);
  }

  const uz = await api('/uzytkownicy');
  document.getElementById('uz').innerHTML = uz.length ? uz.map((u) => `<div>${esc(u.email)} <span class="status">${u.rola}</span></div>`).join('') : '<p class="pomoc">Nikt z firmy nie ma jeszcze dostępu.</p>';
  document.getElementById('fu').onsubmit = (e) => {
    e.preventDefault();
    zajety(e.target.querySelector('button'), '…', async () => {
      await api('/uzytkownicy', { method: 'POST', body: { email: e.target.email.value } });
      toast('Dodano. Ta osoba loguje się kodem z maila.');
      widokMarki(t);
    });
  };

  const k = await api('/koszty');
  document.getElementById('koszty').innerHTML = k.length
    ? `<table><tr><th>Firma</th><th>Co</th><th>Ile</th><th>USD</th></tr>${k.map((r) => `<tr><td>${esc(r.nazwa)}</td><td>${esc(r.rodzaj)}</td><td>${r.ile}</td><td>${r.usd ?? 0}</td></tr>`).join('')}</table>`
    : '<p class="pomoc">Brak kosztów w tym miesiącu.</p>';

  document.getElementById('wyloguj').onclick = async () => {
    await api('/auth/wyloguj', { method: 'POST' });
    stan.ja = null;
    widokLogowania();
  };
}

// ---------- start ----------
async function start() {
  try {
    stan.ja = await api('/ja');
  } catch {
    return widokLogowania();
  }
  stan.widok = location.hash.slice(1) || 'pomysly';
  szkielet();
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
start();

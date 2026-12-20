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
const ZAKLADKI = [
  ['pomysly', '💡', 'Pomysły'],
  ['baza', '📷', 'Baza'],
  ['posty', '📝', 'Posty'],
  ['marka', '🎨', 'Marka', true],
];

function szkielet() {
  const { ja } = stan;
  const admin = ja.rola === 'admin';
  $app.innerHTML = `
  <header class="gora">
    ${admin && ja.firmy.length ? "<div style=\"flex:1\"></div>" : `<div class="firma">${esc(ja.firma?.nazwa || "Brak firmy")}</div>`}
    ${
      admin && ja.firmy.length
        ? `<select id="firmaWybor" aria-label="Wybierz firmę">
            ${ja.firmy.map((f) => `<option value="${f.id}" ${f.id === ja.firma?.id ? 'selected' : ''}>${esc(f.nazwa)}</option>`).join('')}</select>`
        : ''
    }
    ${admin ? '<button class="maly" id="nowaFirma" title="Dodaj firmę" style="background:#262c6b">+ Firma</button>' : ''}
    ${ja.firma ? `<span class="licznik" title="Generowania w tym miesiącu">${ja.uzyte}/${ja.limit}</span>` : ''}
  </header>
  <main id="tresc"></main>
  <nav class="dol">
    ${ZAKLADKI.filter((z) => !z[3] || admin)
      .map(([id, ik, nazwa]) => `<a href="#${id}" class="${stan.widok === id ? 'aktywny' : ''}"><span>${ik}</span>${nazwa}</a>`)
      .join('')}
  </nav>`;
  const sel = document.getElementById('firmaWybor');
  if (sel)
    sel.onchange = async () => {
      await api('/firma/wybierz', { method: 'POST', body: { firma_id: sel.value } });
      await start();
    };
  const nowa = document.getElementById('nowaFirma');
  if (nowa) nowa.onclick = () => formularzFirmy(document.getElementById('tresc'));
  pokaz();
}

async function odswiezJa() {
  stan.ja = await api('/ja');
  const l = document.querySelector('.licznik');
  if (l) l.textContent = `${stan.ja.uzyte}/${stan.ja.limit}`;
}

function pokaz() {
  const t = document.getElementById('tresc');
  document.querySelectorAll('nav.dol a').forEach((a) => a.classList.toggle('aktywny', a.hash === '#' + stan.widok));
  if (!stan.ja.firma) {
    if (stan.ja.rola === 'admin') return formularzFirmy(t);
    t.innerHTML = '<div class="pusto">Konto nie jest jeszcze przypisane do firmy.</div>';
    return;
  }
  ({ pomysly: widokPomyslow, baza: widokBazy, posty: widokPostow, marka: widokMarki }[stan.widok] || widokPomyslow)(t);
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
  t.innerHTML = `
    <div class="karta">
      <h2>Co dziś opublikować?</h2>
      <p class="pomoc" style="margin-bottom:.8rem">Pomysły powstają z Twoich zdjęć i notatek, sezonu i tego, co działa w branży.</p>
      <button class="glowny duzy" id="daj">💡 Daj 3 pomysły</button>
      <form id="wlasny" style="margin-top:1rem">
        <label for="temat">…albo wpisz własny temat</label>
        <div class="wiersz"><input id="temat" placeholder="np. skończyliśmy dach w Koninie" style="flex:1"><button class="maly">Zrób post</button></div>
      </form>
    </div>
    <div id="lista"><p class="pusto">Ładowanie…</p></div>
    <details class="karta" id="insp"><summary>Co działa w branży</summary><div id="inspLista" style="margin-top:.8rem"></div></details>`;

  const lista = document.getElementById('lista');
  const rysuj = (pomysly) => {
    lista.innerHTML = pomysly.length
      ? pomysly
          .map(
            (p) => `<div class="karta" data-id="${p.id}">
              <div class="meta">${esc(p.filar)}${p.zrodlo === 'tygodniowe' ? ' · pomysł tygodnia' : ''} · szablon: ${esc(p.szablon)}</div>
              <h3>${esc(p.tytul)}</h3><p>${esc(p.opis)}</p>
              <div class="wiersz"><button class="glowny maly zrob">Zrób post</button><button class="drugi maly odrzuc">Nie teraz</button></div></div>`
          )
          .join('')
      : '<p class="pusto">Brak pomysłów. Kliknij „Daj 3 pomysły”.</p>';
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
    zajety(e.currentTarget, 'Myślę… (ok. 15 s)', async () => {
      await api('/pomysly/generuj', { method: 'POST' });
      rysuj(await api('/pomysly'));
      odswiezJa();
    });
  document.getElementById('wlasny').onsubmit = (e) => {
    e.preventDefault();
    const temat = document.getElementById('temat').value.trim();
    if (temat) zrobPost(e.target.querySelector('button'), { temat });
  };

  document.getElementById('insp').ontoggle = async (e) => {
    if (!e.target.open) return;
    const el = document.getElementById('inspLista');
    const dane = await api('/inspiracje');
    el.innerHTML =
      (stan.ja.rola === 'admin' ? '<button class="drugi maly" id="odswiezInsp">Pobierz teraz z Apify</button>' : '') +
      (dane.length
        ? dane
            .slice(0, 10)
            .map(
              (i) => `<div style="border-top:1px solid var(--ramka);padding:.6rem 0">
                <div class="meta">${esc(i.zrodlo)} · ${esc(i.profil)} · ${i.reakcje} reakcji · ${i.komentarze} kom.</div>
                <div>${esc(String(i.tekst).slice(0, 240))}${String(i.tekst).length > 240 ? '…' : ''}</div></div>`
            )
            .join('')
        : '<p class="pusto">Brak danych. Inspiracje pobierają się co poniedziałek z profili ustawionych w zakładce Marka.</p>');
    const b = document.getElementById('odswiezInsp');
    if (b)
      b.onclick = () =>
        zajety(b, 'Pobieram (do 4 min)…', async () => {
          const r = await api('/inspiracje/odswiez', { method: 'POST' });
          toast(`Pobrano ${r.pobrano} postów`);
          e.target.open = false;
          e.target.open = true;
        });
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
    <h2>Baza wiedzy</h2>
    <p class="pomoc" style="margin-bottom:1rem">Wrzucaj zdjęcia z realizacji, nagraj głosówkę, co zrobiliście, albo dopisz notatkę. Z tego powstają posty.</p>
    <div class="dodaj">
      <button id="bZdj"><span>📷</span>Zdjęcia</button>
      <button id="bGlos"><span>🎙️</span>Głosówka</button>
      <button id="bNot"><span>✍️</span>Notatka</button>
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
              <button title="Usuń" class="usun">🗑</button></div></div>`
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
        bGlos.innerHTML = '<span>🎙️</span>Głosówka';
        await zajety(bGlos, 'Wysyłam…', async () => {
          await wyslij(new File([new Blob(kawalki, { type: typ })], 'glosowka', { type: typ }), 'glosowka');
          toast('Nagranie dodane, trwa zamiana na tekst.');
          odswiez();
        });
      };
      nagrywarka.start();
      bGlos.classList.add('nagrywanie');
      bGlos.innerHTML = '<span>⏹</span>Zakończ';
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
  t.innerHTML = '<h2>Posty</h2><div id="posty"><p class="pusto">Ładowanie…</p></div>';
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
      <div class="meta">${p.utworzono.slice(0, 16).replace('T', ' ')} · ${esc(p.filar)} · <span class="status ${p.status}">${p.status}</span></div>
      <div class="post">
        <div><img class="grafika" alt="Grafika posta"></div>
        <div>
          <label>Tekst na grafice</label><input class="nag" value="${esc(p.naglowek)}">
          <input class="pod" value="${esc(p.podtytul)}" placeholder="druga linia (opcjonalnie)" style="margin-top:.4rem">
          <label>Treść posta</label><textarea class="txt" rows="9">${esc(p.tekst)}</textarea>
          <input class="hash" value="${esc(p.hashtagi)}" style="margin-top:.4rem">
          <div class="wiersz" style="margin-top:.8rem">
            <button class="glowny maly pobierz">⬇ Grafika</button>
            <button class="maly kopiuj">📋 Kopiuj tekst</button>
            <button class="drugi maly wariant">↻ Inna wersja</button>
            <button class="drugi maly zapisz">Zapisz</button>
            <button class="drugi maly opublikowany">✓ Opublikowany</button>
            <button class="drugi maly usun">🗑</button>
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

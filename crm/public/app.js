// Panel CRM web-studio.pl. Bez frameworka: adres po # wybiera widok, dane zawsze z API.

const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const okno = $('#okno');

// ---------- drobne ----------

// Szablon HTML, który sam zabezpiecza wstawiane teksty (zapytania z formularza piszą obcy ludzie)
class Html extends String {}
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const wstaw = (v) => (Array.isArray(v) ? v.map(wstaw).join('') : v instanceof Html ? v : v === false || v == null ? '' : esc(v));
const h = (cz, ...w) => new Html(cz.reduce((s, c, i) => s + wstaw(w[i - 1]) + c));

const IKONY = {
  dom: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z',
  ludzie: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  tablica: 'M3 3h18v18H3zM9 3v18M15 3v18M3 8h18',
  projekt: 'M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  serwer: 'M3 4h18v7H3zM3 13h18v7H3zM7 7.5h.01M7 16.5h.01',
  pinezka: 'M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  glob: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
  odnow: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
  zadanie: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h10',
  lupa: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M21 21l-5-5',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  tel: 'M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.5 2.8.7a2 2 0 0 1 1.7 2z',
  edytuj: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  ok: 'M20 6 9 17l-5-5',
  wyjdz: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  faktura: 'M6 2h9l4 4v16l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6M9 16h3',
  menu: 'M4 6h16M4 12h16M4 18h16',
  pobierz: 'M12 3v12M7 10l5 5 5-5M4 21h16',
};
const ik = (n) => new Html(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IKONY[n]}"/></svg>`);
const LOGO = new Html(`<svg viewBox="0 0 120 96" role="img" aria-label="web-studio.pl"><path fill="#151a52" d="M27.1 90.4 6.1 29.2h17.3l14.8 44.2-6-.1 16.4-44.1h14.6l14 35.5.9 25.7H70L53 43.1h5.8L41.7 90.4z"/><path fill="#d02424" d="M76.4 64.7 96.2 5.6h17.7L84.6 90.4h-7.3z"/></svg>`);

const zl = (gr) => (gr / 100).toLocaleString('pl-PL', { minimumFractionDigits: gr % 100 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0zł';
const grosze = (t) => Math.round(parseFloat(String(t).replace(/[^\d.,-]/g, '').replace(',', '.') || 0) * 100);
const dzis = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(new Date());
const dni = (d) => Math.round((Date.parse(d) - Date.parse(dzis())) / 86400000);
const data = (d) => (d ? d.slice(0, 10).split('-').reverse().join('.') : '');
const kiedy = (d) => {
  const n = dni(d);
  return n === 0 ? 'dziś' : n === 1 ? 'jutro' : n === -1 ? 'wczoraj' : n < 0 ? `${-n} dni po terminie` : `za ${n} dni`;
};
const temu = (d) => {
  if (!d) return 'Brak daty ostatniego kontaktu';
  const n = -dni(d);
  return n <= 0 ? 'Kontakt dzisiaj' : n < 60 ? `Ostatni kontakt ${n} ${n === 1 ? 'dzień' : 'dni'} temu` : `Ostatni kontakt ${Math.round(n / 30.4)} mies. temu`;
};
const czas = (utc) => new Date(utc.replace(' ', 'T') + 'Z').toLocaleString('pl-PL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const osoba = (k) => (k.firma && k.firma !== k.nazwa ? `${k.nazwa}, ${k.firma}` : k.nazwa);
const awatar = (t, duzy) => {
  const lit = t.split(/\s+/).filter((x) => /^\p{L}|\d/u.test(x)).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
  return h`<span class="avatar b${[...t].reduce((a, c) => a + c.charCodeAt(0), 0) % 6}" ${duzy ? new Html('data-size="lg"') : ''} aria-hidden="true"><span>${lit}</span></span>`;
};
const chip = ([nazwa, kolor]) => h`<span class="badge st ${kolor}" data-variant="outline">${nazwa}</span>`;
const tag = (nazwa) => h`<span class="badge" data-variant="secondary">${nazwa}</span>`;
const KOLOR_MIEJSCA = { Hostido: 'ziel', OVH: 'nieb', HRD: 'roz', Cyber_Folks: 'zolt' };
const gdzie = (d) => d && h`<span class="badge st ${KOLOR_MIEJSCA[d] || ''}" data-variant="outline" title="Gdzie jest usługa">${d}</span>`;
// Link tylko http(s): adres wpisany bez protokołu dostaje https
const adres = (u) => (!u ? '' : /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^[a-z]+:\/*/i, ''));

const toast = (title, category = 'success') => $('#toaster').toast({ title, category });

async function api(sciezka, metoda = 'GET', cialo) {
  const r = await fetch('/api/' + sciezka, {
    method: metoda,
    headers: cialo ? { 'content-type': 'application/json' } : {},
    body: cialo && JSON.stringify(cialo),
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && sciezka !== 'zaloguj') {
    logowanie();
    throw new Error('Zaloguj się ponownie');
  }
  if (!r.ok) throw new Error(d.blad || 'Brak połączenia');
  return d;
}

// ---------- słowniki ----------

const TYPY = { lead: ['Zapytanie', 'nieb'], klient: ['Klient', 'ziel'], byly: ['Były klient', ''] };
const ETAPY = { nowe: ['Nowe zapytanie', 'nieb'], rozmowa: ['Rozmowa', 'zolt'], wycena: ['Wycena wysłana', 'roz'], wygrane: ['Zlecone', 'ziel'], przegrane: ['Rezygnacja', ''] };
const STATUSY = { w_trakcie: ['W trakcie', 'nieb'], materialy: ['Oczekiwanie na materiały', 'zolt'], zakonczony: ['Zakończony', 'ziel'], wstrzymany: ['Wstrzymany', ''] };
const RODZAJE = { domena: ['Domena'], hosting: ['Hosting'], poczta: ['Poczta'], opieka: ['Opieka'], inne: ['Inne'] };
const DO_PRZYPISANIA = 'Do przypisania'; // taka sama nazwa jak w worker/index.js
const DOSTAWCY = ['Hostido', 'OVH', 'HRD', 'Cyber_Folks'];
const ZRODLA = ['e-mail', 'telefon', 'strona WWW', 'polecenie', 'Facebook', 'wizytówka Google', 'inne'];
const opcje = (slownik) => Object.entries(slownik).map(([k, [n]]) => [k, n]);

// ---------- formularze ----------

const F = {
  kontakty: {
    nazwa: 'kontakt',
    pola: [
      ['nazwa', 'Imię i nazwisko', { wym: 1 }],
      ['firma', 'Firma'],
      ['email', 'E-mail', { typ: 'email', pol: 1 }],
      ['telefon', 'Telefon', { typ: 'tel', pol: 1 }],
      ['typ', 'Typ', { opcje: opcje(TYPY), pol: 1, dom: 'klient' }],
      ['zrodlo', 'Źródło', { opcje: [['', 'Nie wiem'], ...ZRODLA.map((z) => [z, z])], pol: 1 }],
      ['nip', 'NIP', { pol: 1 }],
      ['ostatni_kontakt', 'Ostatni kontakt', { typ: 'date', pol: 1 }],
      ['kontakt_co_dni', 'Przypominaj o kontakcie', { opcje: [['90', 'co 3 miesiące'], ['180', 'co pół roku'], ['365', 'co rok'], ['0', 'nie przypominaj']], dom: '180', liczba: 1 }],
      ['notatki', 'Notatki', { typ: 'dlugi' }],
    ],
  },
  szanse: {
    nazwa: 'oferta',
    pola: [
      ['tytul', 'Tytuł', { wym: 1 }],
      ['kontakt_id', 'Kontakt', { ref: 'kontakty', wym: 1 }],
      ['wartosc', 'Szacowana wartość (zł)', { typ: 'kwota', pol: 1 }],
      ['etap', 'Etap', { opcje: opcje(ETAPY), pol: 1 }],
      ['notatka', 'Notatka', { typ: 'dlugi' }],
    ],
  },
  projekty: {
    nazwa: 'projekt',
    pola: [
      ['nazwa', 'Nazwa projektu', { wym: 1 }],
      ['kontakt_id', 'Klient', { ref: 'kontakty' }],
      ['status', 'Status', { opcje: opcje(STATUSY), pol: 1 }],
      ['budzet', 'Budżet (zł)', { typ: 'kwota', pol: 1 }],
      ['domena', 'Adres domeny'],
      ['staging', 'Wersja testowa'],
      ['repo', 'Repozytorium GitHub'],
      ['notatka', 'Notatka', { typ: 'dlugi' }],
    ],
  },
  odnowienia: {
    nazwa: 'odnowienie',
    pola: [
      ['kontakt_id', 'Klient', { ref: 'kontakty', wym: 1 }],
      ['nazwa', 'Usługa (np. adres domeny, pakiet)', { wym: 1 }],
      ['rodzaj', 'Rodzaj', { opcje: opcje(RODZAJE), pol: 1 }],
      ['dostawca', 'Gdzie jest kupione', { opcje: [['', 'Nie wiem'], ...DOSTAWCY.map((d) => [d, d]), ['Inne', 'Inne']], pol: 1 }],
      ['serwer', 'Serwer (ta sama nazwa przy hostingu i domenach)'],
      ['termin', 'Termin odnowienia', { typ: 'date', wym: 1, pol: 1 }],
      ['co_miesiecy', 'Okres', { opcje: [['12', '1 rok'], ['24', '2 lata'], ['36', '3 lata'], ['6', '6 miesięcy'], ['3', 'kwartał'], ['1', 'miesiąc']], pol: 1, liczba: 1 }],
      ['koszt', 'Mój koszt netto (zł)', { typ: 'kwota', pol: 1 }],
      ['cena', 'Cena dla klienta netto (zł)', { typ: 'kwota', pol: 1 }],
      ['oplacone', 'Klient zapłacił za nowy okres', { typ: 'zazn' }],
      ['notatka', 'Notatka', { typ: 'dlugi' }],
    ],
  },
  zadania: {
    nazwa: 'zadanie',
    pola: [
      ['tresc', 'Co jest do zrobienia?', { wym: 1 }],
      ['termin', 'Termin', { typ: 'date' }],
      ['kontakt_id', 'Kontakt', { ref: 'kontakty' }],
      ['projekt_id', 'Projekt', { ref: 'projekty' }],
    ],
  },
  wizytowki: {
    nazwa: 'wizytówka',
    pola: [
      ['nazwa', 'Nazwa', { wym: 1 }],
      ['kontakt_id', 'Klient', { ref: 'kontakty' }],
      ['frazy', 'Frazy do sprawdzania, każda w osobnym wierszu (najwyżej 8)', { typ: 'dlugi' }],
    ],
  },
};

// Lista z wyszukiwaniem: ukryte pole trzyma id, widoczne służy do pisania
let nrListy = 0;
const wyborZListy = (klucz, lista, v = '', o = {}) => {
  const id = `lista-${++nrListy}`;
  const nazwa = lista.find(([k]) => k === String(v))?.[1] || '';
  return h`<div class="wybor"><input type="hidden" name="${klucz}" value="${v}" ${o.przypisz ? new Html(`data-przypisz="${esc(o.przypisz)}"`) : ''}>
    <input class="input" type="text" id="${id}" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}-l" ${o.opis ? new Html(`aria-label="${esc(o.opis)}"`) : ''} placeholder="Wpisz, żeby wyszukać" autocomplete="off" value="${nazwa}" data-nazwa="${nazwa}" ${o.wym ? 'required' : ''}>
    <div role="listbox" id="${id}-l" hidden>${lista.map(([k, n], i) => h`<div role="option" id="${id}-${i}" data-v="${k}">${n}</div>`)}<p class="szary" hidden>Nic nie pasuje.</p></div></div>`;
};
const lista = {
  widoczne: (w) => [...w.querySelectorAll('[role=option]:not([hidden])')],
  zaznacz(w, el) {
    w.querySelector('[aria-selected=true]')?.removeAttribute('aria-selected');
    el?.setAttribute('aria-selected', 'true');
    el?.scrollIntoView({ block: 'nearest' });
    if (el) $('[role=combobox]', w).setAttribute('aria-activedescendant', el.id);
    else $('[role=combobox]', w).removeAttribute('aria-activedescendant');
  },
  otworz(w, szukaj = '') {
    const slowa = bezOgonkow(szukaj).split(/\s+/).filter(Boolean);
    for (const o of w.querySelectorAll('[role=option]')) o.hidden = !slowa.every((s) => bezOgonkow(o.textContent).includes(s));
    const pasujace = lista.widoczne(w);
    $('[role=listbox] > p', w).hidden = pasujace.length > 0;
    $('[role=listbox]', w).hidden = false;
    $('[role=combobox]', w).setAttribute('aria-expanded', 'true');
    lista.zaznacz(w, slowa.length ? pasujace[0] : pasujace.find((o) => o.dataset.v === $('[type=hidden]', w).value));
  },
  zamknij(w) {
    $('[role=listbox]', w).hidden = true;
    $('[role=combobox]', w).setAttribute('aria-expanded', 'false');
    lista.zaznacz(w);
  },
  wybierz(w, v, nazwa) {
    const t = $('[role=combobox]', w);
    const u = $('[type=hidden]', w);
    t.value = t.dataset.nazwa = nazwa;
    lista.zamknij(w);
    if (u.value === v) return;
    u.value = v;
    u.dispatchEvent(new Event('change', { bubbles: true }));
  },
};
const wListy = (e) => e.target.closest?.('.wybor');
const poleListy = (e) => e.target.getAttribute?.('role') === 'combobox' && wListy(e);
document.addEventListener('input', (e) => {
  const w = poleListy(e);
  if (w) lista.otworz(w, e.target.value);
});
document.addEventListener('focusout', (e) => {
  const w = poleListy(e);
  if (!w) return;
  // Puste pole czyści wybór, a niedokończone szukanie wraca do poprzedniego
  if (!e.target.value.trim()) lista.wybierz(w, '', '');
  else e.target.value = e.target.dataset.nazwa;
  lista.zamknij(w);
});
document.addEventListener('mousedown', (e) => {
  // Kliknięcie w listę nie może zabrać kursora z pola
  if (wListy(e) && e.target.closest('[role=listbox]')) e.preventDefault();
});
document.addEventListener('click', (e) => {
  const o = wListy(e) && e.target.closest('[role=option]');
  if (o) return lista.wybierz(wListy(e), o.dataset.v, o.textContent);
  const w = poleListy(e);
  if (w && $('[role=listbox]', w).hidden) {
    e.target.select();
    lista.otworz(w);
  }
});
document.addEventListener('keydown', (e) => {
  const w = poleListy(e);
  if (!w) return;
  const otwarta = !$('[role=listbox]', w).hidden;
  const akt = w.querySelector('[aria-selected=true]');
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!otwarta) return lista.otworz(w);
    const l = lista.widoczne(w);
    const i = l.indexOf(akt);
    lista.zaznacz(w, l[e.key === 'ArrowDown' ? Math.min(i + 1, l.length - 1) : Math.max(i - 1, 0)]);
  } else if (e.key === 'Enter' && otwarta) {
    e.preventDefault();
    if (akt) lista.wybierz(w, akt.dataset.v, akt.textContent);
  } else if (e.key === 'Escape' && otwarta) {
    e.preventDefault();
    e.stopPropagation();
    e.target.value = e.target.dataset.nazwa;
    lista.zamknij(w);
  }
});

function pole([klucz, etykieta, o = {}], w, listy) {
  const v = w[klucz] ?? o.dom ?? '';
  const wym = o.wym ? 'required' : '';
  if (o.typ === 'zazn') return h`<label class="zazn"><input class="input" type="checkbox" name="${klucz}" ${v ? 'checked' : ''}>${etykieta}</label>`;
  if (o.ref) {
    const wybor = wyborZListy(klucz, listy[o.ref].map((x) => [x.id, osoba(x)]), v, { wym: o.wym });
    return h`<div class="field ${o.pol ? 'pol' : ''}"><label class="label" for="lista-${nrListy}">${etykieta}</label>${wybor}</div>`;
  }
  let el;
  if (o.typ === 'dlugi') el = h`<textarea class="textarea" name="${klucz}">${v}</textarea>`;
  else if (o.opcje) {
    const opcje = [...o.opcje];
    if (v !== '' && !opcje.some(([k]) => k === String(v))) opcje.push([String(v), String(v)]);
    el = h`<select class="select" name="${klucz}" ${wym}>${opcje.map(([k, n]) => h`<option value="${k}" ${k === String(v) ? 'selected' : ''}>${n}</option>`)}</select>`;
  } else if (o.typ === 'kwota') el = h`<input class="input" name="${klucz}" inputmode="decimal" autocomplete="off" value="${v ? String(v / 100).replace('.', ',') : ''}">`;
  else el = h`<input class="input" name="${klucz}" type="${o.typ || 'text'}" autocomplete="off" value="${v}" ${wym}>`;
  return h`<label class="field ${o.pol ? 'pol' : ''}"><span class="label">${etykieta}</span>${el}</label>`;
}

function pokazOkno(tytul, srodek, stopka, wyslij) {
  okno.innerHTML = h`<form><header><h2>${tytul}</h2></header>
    <section class="pola">${srodek}<p class="blad" role="alert"></p></section><footer>${stopka}</footer>
    <button class="btn" data-variant="ghost" data-size="icon-sm" type="button" data-zamknij aria-label="Zamknij">${ik('x')}</button></form>`;
  const form = $('form', okno);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const b = $('[type=submit]', form);
    b.disabled = true;
    try {
      const wynik = await wyslij(form);
      // Dłuższy wynik (np. lista dodanych) zostaje na ekranie, dopóki nie zamkniesz okna
      if (wynik) {
        $('.pola', form).innerHTML = wynik;
        $('footer', form).innerHTML = h`<button class="btn" type="button" data-zamknij>Zamknij</button>`;
      } else okno.close();
      rysuj();
    } catch (x) {
      $('.blad', form).textContent = x.message;
    }
    b.disabled = false;
  };
  if (!okno.open) okno.showModal();
  return form;
}
okno.addEventListener('click', (e) => (e.target === okno || e.target.closest('[data-zamknij]')) && okno.close());

async function formularz(tabela, w = {}) {
  const def = F[tabela];
  const listy = {};
  await Promise.all([...new Set(def.pola.map((p) => p[2]?.ref).filter(Boolean))].map(async (r) => (listy[r] = await api(r))));
  const form = pokazOkno(
    (w.id ? 'Edytuj: ' : 'Dodaj: ') + def.nazwa,
    def.pola.map((p) => pole(p, w, listy)),
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Zapisz</button>
      ${w.id && h`<button class="btn usun" data-variant="destructive" type="button">Usuń</button>`}`,
    async (f) => {
      const d = {};
      for (const [k, , o = {}] of def.pola) {
        const el = f.elements[k];
        d[k] = o.typ === 'zazn' ? el.checked : o.typ === 'kwota' ? grosze(el.value) : o.liczba || k === 'co_miesiecy' ? Number(el.value) : el.value;
      }
      await api(tabela + (w.id ? '/' + w.id : ''), w.id ? 'PUT' : 'POST', d);
      toast('Zapisano');
    }
  );
  const u = $('.usun', form);
  // Usunięcie wymaga drugiego kliknięcia w ten sam przycisk
  if (u)
    u.onclick = async () => {
      if (!u.dataset.pewne) {
        u.dataset.pewne = 1;
        u.textContent = 'Na pewno usunąć?';
        return;
      }
      try {
        await api(`${tabela}/${w.id}`, 'DELETE');
        okno.close();
        toast('Usunięto');
        if (tabela === 'kontakty' || tabela === 'wizytowki') location.hash = '#/' + tabela;
        rysuj();
      } catch (x) {
        $('.blad', form).textContent = x.message;
      }
    };
}

// Zapytanie z telefonu lub maila: jeden ekran tworzy kontakt i szansę
const szybkie = () =>
  pokazOkno(
    'Nowe zapytanie',
    [
      ['name', 'Kto?', { wym: 1 }],
      ['company', 'Firma'],
      ['phone', 'Telefon', { typ: 'tel', pol: 1 }],
      ['email', 'E-mail', { typ: 'email', pol: 1 }],
      ['title', 'Czego potrzebuje? (np. nowa strona)'],
      ['value', 'Szacowana wartość (zł)', { typ: 'kwota', pol: 1 }],
      ['zrodlo', 'Skąd przyszło', { opcje: ZRODLA.map((z) => [z, z]), pol: 1, dom: 'telefon' }],
      ['message', 'Notatka z rozmowy', { typ: 'dlugi' }],
    ].map((p) => pole(p, {}, {})),
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Dodaj zapytanie</button>`,
    async (f) => {
      const d = Object.fromEntries(new FormData(f));
      const r = await api('szybkie', 'POST', { ...d, value: grosze(d.value) });
      toast(r.nowy_kontakt ? 'Dodano zapytanie' : 'Dodano zapytanie do istniejącego kontaktu');
    }
  );

const odezwalem = (id, nazwa) =>
  pokazOkno(
    'Rozmowa: ' + nazwa,
    pole(['notatka', 'O czym rozmawialiście? (opcjonalnie)', { typ: 'dlugi' }], {}, {}),
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Zapisz</button>`,
    async (f) => {
      await api(`kontakty/${id}/odezwalem`, 'POST', { notatka: f.elements.notatka.value });
      toast('Zapisano dzisiejszą rozmowę');
    }
  );

// Gotowy mail o odnowieniu. Wysyła go Marcin ze swojego Gmaila, CRM tylko układa treść.
const mailOdnowienia = async (id) => {
  const pobierz = (p = '') => api(`odnowienia/${id}/mail${p}`);
  const m = await pobierz();
  const telefon = matchMedia('(pointer: coarse)').matches;
  const form = pokazOkno(
    'Mail o odnowieniu',
    h`${m.uslugi.length > 1 && h`<div class="field"><span class="label">Usługi w tej wiadomości</span>${m.uslugi.map((u) => h`<label class="zazn"><input class="input" type="checkbox" name="usluga" value="${u.id}" checked ${u.id === id ? 'disabled' : ''}><span>${u.nazwa} <span class="szary">do ${data(u.termin)} · ${u.cena ? zl(u.cena) : 'brak ceny'}</span></span></label>`)}</div>`}
      ${pole(['wariant', 'Prośba do klienta', { opcje: [['pytanie', 'Pytanie, czy przedłużamy'], ['faktura', 'Faktura w załączniku i dane do przelewu'], ['przelew', 'Dane do przelewu, bez faktury']] }], {}, {})}
      ${pole(['do', 'Do', { typ: 'email' }], m, {})}${pole(['temat', 'Temat'], m, {})}
      <label class="field"><span class="label">Treść</span><textarea class="textarea" name="tresc" rows="14">${m.tresc}</textarea></label>
      <p class="szary">Treść skopiuje się sama. W nowej wiadomości wklej ją${telefon ? '' : ' (Ctrl+V)'} nad swoją stopką.</p>`,
    h`<button class="btn" data-variant="outline" type="button" data-kopiuj>Kopiuj treść</button><a class="btn" target="_blank" rel="noopener" data-wyslij>${ik('mail')}Skopiuj i otwórz pocztę</a>`,
    async () => {}
  );
  const el = form.elements;
  const uwaga = $('.blad', form);
  const link = $('[data-wyslij]', form);
  const odswiez = () => {
    const [d, t] = [el.do.value.trim(), el.temat.value].map(encodeURIComponent);
    // Na telefonie mailto otwiera aplikację poczty, na komputerze otwiera się nowa wiadomość w Gmailu.
    // Bez treści w adresie, bo z nią Gmail nie dodaje stopki
    link.target = telefon ? '_self' : '_blank';
    link.href = telefon
      ? `mailto:${d}?subject=${t}`
      : `https://mail.google.com/mail/?authuser=${encodeURIComponent(m.konto)}&view=cm&fs=1&to=${d}&su=${t}`;
    uwaga.textContent = [!d && 'Klient nie ma adresu e-mail w CRM.', el.tresc.value.includes('[WPISZ KWOTĘ]') && 'Uzupełnij kwotę w treści, bo usługa nie ma ceny.'].filter(Boolean).join(' ');
  };
  const wybrane = () => m.uslugi.filter((u) => u.id === id || form.querySelector(`[name=usluga][value="${u.id}"]`)?.checked).map((u) => u.id);
  let ktory = 0;
  form.addEventListener('change', async (e) => {
    if (!['usluga', 'wariant'].includes(e.target.name)) return;
    const moj = ++ktory;
    try {
      const n = await pobierz(`?wariant=${el.wariant.value}&uslugi=${wybrane().join(',')}`);
      if (moj !== ktory) return;
      el.temat.value = n.temat;
      el.tresc.value = n.tresc;
      odswiez();
    } catch (x) {
      uwaga.textContent = x.message;
    }
  });
  form.addEventListener('input', odswiez);
  const zapisz = () => akcja(() => api(`odnowienia/${id}/mail`, 'POST', { uslugi: wybrane() }));
  link.onclick = (e) => {
    // Kopiowanie od razu, bo za chwilę kartę przejmie poczta
    el.tresc.select();
    if (!document.execCommand('copy')) {
      e.preventDefault();
      uwaga.textContent = 'Nie udało się skopiować. Kliknij „Kopiuj treść”, a potem otwórz pocztę sam.';
      return;
    }
    zapisz();
    setTimeout(() => okno.close());
  };
  $('[data-kopiuj]', form).onclick = async () => {
    try {
      await navigator.clipboard.writeText(el.tresc.value);
      toast('Skopiowano treść');
      zapisz();
    } catch {
      el.tresc.select();
      toast('Zaznaczyłem treść, skopiuj ją ręcznie', 'error');
    }
  };
  odswiez();
};

// ---------- import CSV ----------

function czytajCsv(t) {
  t = t.replace(/^\uFEFF/, '');
  const pierwsza = t.slice(0, t.indexOf('\n') + 1 || undefined);
  const sep = [';', '\t', ','].sort((a, b) => pierwsza.split(b).length - pierwsza.split(a).length)[0];
  const w = [[]];
  let p = '';
  let cud = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (cud) {
      if (c === '"' && t[i + 1] === '"') p += t[++i];
      else if (c === '"') cud = false;
      else p += c;
    } else if (c === '"' && !p) cud = true;
    else if (c === sep || c === '\n') {
      w.at(-1).push(p.trim());
      p = '';
      if (c === '\n') w.push([]);
    } else if (c !== '\r') p += c;
  }
  w.at(-1).push(p.trim());
  return w.filter((x) => x.some(Boolean));
}
const KOLUMNY = [
  ['firma', 'Firma', /nazwa|firma|kontrahent|company/i],
  ['nazwa', 'Imię i nazwisko', /imi[eę]|osoba|nazwisko/i],
  ['email', 'E-mail', /mail/i],
  ['telefon', 'Telefon', /tel|kom[oó]r|phone/i],
  ['nip', 'NIP', /nip/i],
  ['notatki', 'Notatki', /uwagi|notat|opis/i],
];
// Lista faktur daje klientów i datę ostatniej faktury, potem dociągamy ich e-mail i telefon
const zIfirmy = () => {
  const rok = new Date().getFullYear();
  return pokazOkno(
    'Pobierz klientów z iFirmy',
    h`${pole(['od', 'Faktury od roku', { opcje: Array.from({ length: 12 }, (_, i) => [String(rok - i), String(rok - i)]), dom: String(rok - 3) }], {}, {})}
      <p class="szary">Klienci, którzy już są w CRM, nie zdublują się, uzupełnią się tylko ich brakujące dane. Data ostatniej faktury wpisze się jako ostatni kontakt. W iFirmie nic się nie zmieni.</p>
      <p class="szary" id="postep" role="status"></p>`,
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Pobierz</button>`,
    async (f) => {
      const postep = (t) => ($('#postep', f).textContent = t);
      const klienci = new Map();
      for (let r = Number(f.elements.od.value); r <= rok; r++) {
        for (let strona = 1, dalej = true; dalej; strona++) {
          postep(`Czytam faktury z ${r} r.`);
          const w = await api(`ifirma/faktury?rok=${r}&strona=${strona}`);
          for (const k of w.faktury) {
            const kto = k.id || k.nip || k.nazwa;
            if (!(klienci.get(kto)?.data > k.data)) klienci.set(kto, k);
          }
          dalej = w.dalej;
        }
      }
      let lista = [...klienci.values()].sort((a, b) => (a.data < b.data ? 1 : -1)); // najnowsze dane pierwsze
      const razem = lista.length;
      let uzupelnione = 0;
      let dodane = 0;
      let pominiete = 0;
      const nowi = [];
      // Małe porcje zapisują się od razu. Kogo nie udało się pobrać, próbujemy ponownie, a za trzecim razem wystarczą dane z faktury.
      for (let proba = 1; proba <= 3 && lista.length; proba++) {
        if (proba > 1) {
          postep(`iFirma nie oddała danych ${lista.length} klientów. Próbuję ponownie za chwilę.`);
          await new Promise((ok) => setTimeout(ok, 10000));
        }
        const nieudane = [];
        for (let i = 0; i < lista.length; i += 5) {
          postep(`Pobieram dane klientów: ${dodane + uzupelnione + pominiete} z ${razem}`);
          const w = await api('ifirma/klienci', 'POST', { lista: lista.slice(i, i + 5), zFaktury: proba === 3 });
          dodane += w.dodane;
          nowi.push(...w.nowi);
          uzupelnione += w.uzupelnione;
          pominiete += w.pominiete;
          nieudane.push(...w.nieudane);
        }
        lista = nieudane;
      }
      if (lista.length) {
        postep(`Dodano: ${dodane}, uzupełniono: ${uzupelnione}, bez zmian: ${pominiete}.`);
        throw new Error(`iFirma nie oddała danych ${lista.length} klientów. Kliknij „Pobierz” ponownie za kilka minut, pobrani już się zapisali.`);
      }
      return h`<p><b>${dodane ? `Doszło nowych klientów: ${dodane}` : 'Nikt nowy nie doszedł, wszyscy już są w CRM.'}</b></p>
        ${nowi.length > 0 && h`<ul class="lista">${nowi.map((n) => h`<li>${n}</li>`)}</ul>`}
        <p class="szary">Uzupełnione dane: ${uzupelnione}. Bez zmian: ${pominiete}.</p>`;
    }
  );
};
// Terminy z HRD i OVH. Tylko odczyt, u dostawcy nic się nie zmienia
const odswiezTerminy = () =>
  pokazOkno(
    'Odśwież terminy',
    h`${pole(['skad', 'Skąd', { opcje: [['ovh', 'OVH: domeny'], ['hrd', 'HRD: tylko domeny, które są w CRM']] }], {}, {})}
      <p class="szary">Terminy usług, które są w CRM, zaktualizują się. Nowe z OVH trafią pod kontakt „Do przypisania”, gdzie wybierzesz klienta. Z HRD nowe się nie dodają, bo to wspólne konto. U dostawcy nic się nie zmieni.</p>
      <p class="szary" id="postep" role="status"></p>`,
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Odśwież</button>`,
    async (f) => {
      $('#postep', f).textContent = 'Czytam terminy, to potrwa do pół minuty.';
      let s;
      try {
        // Hostingów OVH nie czytamy: to darmowe dodatki do domen
        s = await api(f.elements.skad.value === 'ovh' ? 'ovh' : 'hrd', 'POST');
      } finally {
        $('#postep', f).textContent = '';
      }
      toast(`Dodano: ${s.dodane}, zmieniono: ${s.zmienione}, bez zmian: ${s.bez_zmian}${s.obce ? `, spoza CRM: ${s.obce}` : ''}${s.nieudane.length ? `, bez daty: ${s.nieudane.join(', ')}` : ''}`);
    }
  );
function importuj() {
  let wiersze = [];
  const form = pokazOkno(
    'Importuj klientów z pliku',
    h`<label class="field"><span class="label">Plik CSV</span><input class="input" type="file" name="plik" accept=".csv,.txt,text/csv" required></label>
      <p class="szary">Pierwszy wiersz pliku powinien zawierać nazwy kolumn. Klienci, którzy już są w CRM, nie zdublują się, uzupełnią się tylko ich brakujące dane.</p>
      <div id="mapa"></div>`,
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Importuj</button>`,
    async (f) => {
      const mapa = KOLUMNY.map(([k]) => [k, f.elements['kol_' + k]?.value]).filter(([, v]) => v);
      if (!mapa.length) throw new Error('Wybierz plik i kolumny');
      const lista = wiersze.slice(1).map((w) => Object.fromEntries(mapa.map(([k, i]) => [k, w[i]])));
      let dodane = 0;
      let pominiete = 0;
      for (let i = 0; i < lista.length; i += 500) {
        const r = await api('import', 'POST', { wiersze: lista.slice(i, i + 500) });
        dodane += r.dodane;
        pominiete += r.pominiete;
      }
      toast(`Dodano: ${dodane}, pominięto: ${pominiete}`);
    }
  );
  form.elements.plik.onchange = async (e) => {
    const plik = e.target.files[0];
    if (!plik) return;
    const b = await plik.arrayBuffer();
    let t;
    try {
      t = new TextDecoder('utf-8', { fatal: true }).decode(b);
    } catch {
      t = new TextDecoder('windows-1250').decode(b); // polskie programy często zapisują tak CSV
    }
    wiersze = czytajCsv(t);
    const nagl = wiersze[0] || [];
    const zajete = new Set();
    const trafienia = Object.fromEntries(
      [...KOLUMNY].reverse().map(([k, , re]) => {
        const i = nagl.findIndex((n, j) => !zajete.has(j) && re.test(n));
        if (i >= 0) zajete.add(i);
        return [k, i];
      })
    );
    $('#mapa', form).innerHTML = h`<b>Znaleziono wierszy: ${Math.max(0, wiersze.length - 1)}. Sprawdź kolumny:</b>
      ${KOLUMNY.map(([k, n]) => h`<label class="field pol"><span class="label">${n}</span><select class="select" name="kol_${k}"><option value="">Pomiń</option>
        ${nagl.map((x, i) => h`<option value="${i}" ${i === trafienia[k] ? 'selected' : ''}>${x || 'Kolumna ' + (i + 1)}${wiersze[1]?.[i] ? ` (np. ${wiersze[1][i].slice(0, 30)})` : ''}</option>`)}</select></label>`)}`;
  };
}

// ---------- faktury ----------

// Suma osobno dla każdej waluty
const kwota = (gr, waluta) => (waluta === 'PLN' ? zl(gr) : `${(gr / 100).toLocaleString('pl-PL', { minimumFractionDigits: 2 })}\u00a0${waluta}`);
const sumaFaktur = (lista, ile) => {
  const s = {};
  for (const f of lista) s[f.waluta] = (s[f.waluta] || 0) + ile(f);
  return Object.entries(s).map(([w, gr]) => kwota(gr, w)).join(' + ') || zl(0);
};
// Skorygowana faktura nie czeka na zapłatę
const zostalo = (f) => (f.korekta ? 0 : Math.max(0, f.brutto - f.zaplacono));
const stanFaktury = (f) => {
  if (f.korekta && f.zaplacono < f.brutto) return chip([`Korekta ${f.korekta}`, '']);
  if (!zostalo(f)) return chip(['Opłacona', 'ziel']);
  const n = f.termin ? dni(f.termin) : 0;
  return chip([n < 0 ? `${-n} dni po terminie` : f.zaplacono > 0 ? 'Zapłacona częściowo' : 'Czeka na zapłatę', n < 0 ? 'czer' : 'zolt']);
};
const faktura = (f, zKlientem) => h`<div class="poz"><div class="tresc">${zKlientem ? linkKontakt(f.kontakt_id, f.kontakt) || f.nazwa : f.numer}<small>${zKlientem && `${f.numer} · `}z ${data(f.data)}</small></div>${stanFaktury(f)}<b>${kwota(f.brutto, f.waluta)}</b></div>`;
async function pobierzFaktury(przycisk) {
  przycisk.disabled = true;
  const start = Date.now();
  const rok = new Date().getFullYear();
  let ile = 0;
  try {
    for (let r = rok - 3; r <= rok; r++)
      for (let strona = 1, dalej = true; dalej; strona++) {
        przycisk.textContent = `Pobieram ${r}…`;
        const w = await api('ifirma/faktury', 'POST', { rok: r, strona, start });
        ile += w.ile;
        dalej = w.dalej;
      }
    toast(`Pobrano faktur: ${ile}`);
  } catch (e) {
    toast(e.message, 'error');
  }
  rysuj();
}

// ---------- wizytówki Google ----------

const MIESIAC = 28; // porównujemy z pomiarem sprzed co najmniej czterech tygodni
const POZA = 21; // brak w pierwszej dwudziestce liczymy do średniej jako 21
const srednia = (l) => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : null);
const liczba = (x) => x.toLocaleString('pl-PL', { maximumFractionDigits: 1 });

// Ostatni pomiar i ten sprzed miesiąca. Nowa wizytówka porównuje się z najstarszym, jaki ma.
function okres(pomiary) {
  const teraz = pomiary.at(-1);
  const przed = pomiary.filter((p) => dni(p.dzien) <= dni(teraz?.dzien) - MIESIAC).at(-1) || pomiary[0];
  return { teraz, przed: przed === teraz ? null : przed };
}
function wynikWizytowki(w, pozycje, opinie) {
  const frazy = w.frazy.split('\n').filter(Boolean).map((fraza) => ({ fraza, ...okres(pozycje.filter((p) => p.fraza === fraza)) }));
  const zmierzone = frazy.filter((f) => f.teraz);
  const porownane = zmierzone.filter((f) => f.przed);
  const o = okres(opinie);
  return {
    frazy,
    ile: zmierzone.length,
    top3: zmierzone.filter((f) => f.teraz.pozycja && f.teraz.pozycja <= 3).length,
    srednia: srednia(zmierzone.map((f) => f.teraz.pozycja || POZA)),
    zmiana: porownane.length ? srednia(porownane.map((f) => (f.przed.pozycja || POZA) - (f.teraz.pozycja || POZA))) : null,
    noweOpinie: o.przed ? o.teraz.ile - o.przed.ile : null,
    uwagi: [
      w.stan === 'Zawieszony' && 'Google zawiesił wizytówkę, trzeba złożyć odwołanie',
      w.stan === 'Nie opublikowano' && 'Wizytówka nie jest opublikowana, wymaga weryfikacji',
      w.stan === 'Duplikat' && 'Google uznaje ją za duplikat innej wizytówki',
      !w.stan && w.zmierzono && !w.place_id && 'Nie udało się znaleźć jej w Mapach Google, sprawdź nazwę',
      w.zamknieta && 'Google pokazuje firmę jako zamkniętą',
      !w.potwierdzona && 'Google nie pokazuje właściciela wizytówki, sprawdź weryfikację',
      !w.strona && 'Brak adresu strony',
      !w.telefon && 'Brak telefonu',
      !w.godziny && !w.zamknieta && 'Brak godzin otwarcia',
      w.place_id && w.opinie < 10 && `Mało opinii (${w.opinie}), poproś klientów o kolejne`,
      w.ocena && w.ocena < 4.2 && `Niska ocena (${liczba(w.ocena)}), odpowiedz na słabsze opinie`,
      !frazy.length && 'Nie ma fraz do sprawdzania',
    ].filter(Boolean),
  };
}
const zmianaMiejsc = (n) => {
  const r = n == null ? null : Math.round(n * 10) / 10;
  return r == null ? '' : r === 0 ? h`<span class="szary">bez zmian</span>` : h`<span class="${r > 0 ? 'wgore' : 'po'}" title="W porównaniu z poprzednim miesiącem">${r > 0 ? '▲' : '▼'} ${liczba(Math.abs(r))}</span>`;
};
const sredniaPoz = (x) => (x >= POZA ? 'poza 20' : liczba(x));
const miejsce = (p) => (!p ? '' : p.pozycja ? h`<b>${p.pozycja}</b>` : 'poza 20');
const ocena = (w) => (w.opinie ? h`<b>${liczba(w.ocena)}</b> <span class="szary">(${w.opinie})</span>` : h`<span class="szary">brak</span>`);

async function zmierzWizytowki(przycisk, ids) {
  przycisk.disabled = true;
  let gotowe = 0;
  const kolejka = [...ids];
  const postep = () => (przycisk.textContent = ids.length > 1 ? `Sprawdzam ${gotowe} z ${ids.length}…` : 'Sprawdzam…');
  const pracownik = async () => {
    while (kolejka.length) {
      await api(`wizytowki/${kolejka.shift()}/pomiar`, 'POST');
      gotowe++;
      postep();
    }
  };
  postep();
  try {
    await Promise.all([1, 2, 3].map(pracownik));
    toast(ids.length > 1 ? `Sprawdzono wizytówek: ${gotowe}` : 'Sprawdzono pozycje i opinie');
  } catch (e) {
    kolejka.length = 0;
    toast(e.message, 'error');
  }
  rysuj();
}

// Plik „Eksportuj” z business.google.com. Kolumnę „Frazy” można dopisać samemu.
const ZLY_STAN = ['Zawieszony', 'Nie opublikowano', 'Duplikat'];
function wizytowkiZPliku(tekst) {
  const [nagl = [], ...w] = czytajCsv(tekst);
  const k = (n) => nagl.indexOf(n);
  if (k('Nazwa firmy') < 0) throw new Error('To nie jest plik z listą wizytówek. Potrzebny jest „Eksportuj” z business.google.com po polsku.');
  const godziny = nagl.flatMap((n, i) => (/^Godziny otwarcia/.test(n) ? [i] : []));
  return w.map((x) => {
    const p = (n) => x[k(n)] || '';
    const miasto = p('Miejscowość');
    const kategoria = p('Kategoria podstawowa');
    const stan = ZLY_STAN.find((s) => p('Stan') === s) || '';
    return { nazwa: p('Nazwa firmy'), kod: p('Kod sklepu'), stan, miasto, adres: [p('Wiersz adresu 1'), `${p('Kod pocztowy')} ${miasto}`.trim()].filter(Boolean).join(', '), kraj: p('Kraj/region'), telefon: p('Podstawowy telefon'), strona: p('Witryna'), kategoria, godziny: godziny.some((i) => x[i]), frazy: k('Frazy') >= 0 ? p('Frazy') : stan ? '' : [kategoria, miasto && `${kategoria} ${miasto}`].filter(Boolean).join(', ') };
  }).filter((x) => x.nazwa);
}
function wczytajWizytowki() {
  let lista = [];
  const form = pokazOkno(
    'Wczytaj wizytówki z pliku Google',
    h`<label class="field"><span class="label">Plik CSV z business.google.com</span><input class="input" type="file" name="plik" accept=".csv,text/csv" required></label>
      <p class="szary">CRM sam dopasuje klientów po stronie, telefonie i nazwie. Wizytówki, które już są, tylko się odświeżą. W Google nic się nie zmieni.</p><div id="lista-wizytowek"></div>`,
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Wczytaj</button>`,
    async (f) => {
      const wybrane = lista.filter((_, i) => f.elements['w' + i].checked);
      if (!wybrane.length) throw new Error('Zaznacz przynajmniej jedną wizytówkę');
      const r = await api('wizytowki/plik', 'POST', { wiersze: wybrane });
      return h`<p>Dodane: <b>${r.dodane}</b>, odświeżone: <b>${r.odswiezone}</b>, z klientem: <b>${wybrane.length - r.bez_klienta.length}</b>.</p>
        ${r.bez_klienta.length > 0 && h`<p>Bez klienta zostały, wybierzesz go w zakładce „Bez klienta”:</p><ul class="lista">${r.bez_klienta.map((n) => h`<li>${n}</li>`)}</ul>`}`;
    }
  );
  form.elements.plik.onchange = async (e) => {
    $('.blad', form).textContent = '';
    try {
      lista = wizytowkiZPliku(await e.target.files[0].text());
      $('#lista-wizytowek', form).innerHTML = h`<p class="szary">Znaleziono ${lista.length}. Odznacz te, których nie chcesz w CRM.</p>${lista.map((x, i) => h`<label class="zazn"><input class="input" type="checkbox" name="w${i}" ${x.stan === 'Duplikat' ? '' : 'checked'}><span>${x.nazwa} <span class="szary">${x.miasto}${x.stan && `, ${x.stan.toLowerCase()}`}</span></span></label>`)}`;
    } catch (x) {
      lista = [];
      $('#lista-wizytowek', form).innerHTML = '';
      $('.blad', form).textContent = x.message;
    }
  };
}

// Dwa kroki: lista nazw, potem wybór właściwych firm z Google
function dodajWizytowki() {
  const wiersze = [];
  const form = pokazOkno(
    'Dodaj wizytówki',
    h`${pole(['nazwy', 'Każda wizytówka w osobnym wierszu: nazwa i miasto', { typ: 'dlugi', wym: 1 }], {}, {})}
      <p class="szary">Po kresce możesz dopisać frazy, np. Gabinet Nowak Turek | dentysta, stomatolog turek. Bez nich CRM weźmie kategorię z Google.</p>
      <p class="szary" id="postep" role="status"></p>`,
    h`<button class="btn" data-variant="outline" type="button" data-zamknij>Anuluj</button><button class="btn" type="submit">Szukaj w Google</button>`,
    async (f) => {
      const bledy = [];
      let dodane = 0;
      for (const [i, w] of wiersze.entries()) {
        const v = f.elements['w' + i]?.value;
        if (!v) continue;
        try {
          await api('wizytowki', 'POST', { ...w.firmy[v], frazy: w.frazy });
          dodane++;
        } catch (e) {
          bledy.push(e.message);
        }
      }
      if (dodane) toast(`Dodano wizytówek: ${dodane}`);
      return bledy.length ? h`<p>Dodano: ${dodane}. Pominięto:</p><ul class="lista">${bledy.map((b) => h`<li>${b}</li>`)}</ul>` : null;
    }
  );
  $('textarea', form).rows = 8;
  const zapiszWybrane = form.onsubmit;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const b = $('[type=submit]', form);
    const wpisane = form.elements.nazwy.value.split('\n').map((x) => x.split('|').map((y) => y.trim())).filter(([n]) => n);
    if (!wpisane.length) return;
    b.disabled = true;
    $('.blad', form).textContent = '';
    wiersze.length = 0;
    try {
      for (const [nazwa, frazy = ''] of wpisane) {
        $('#postep', form).textContent = `Szukam ${wiersze.length + 1} z ${wpisane.length}: ${nazwa}`;
        wiersze.push({ nazwa, frazy, firmy: await api('wizytowki/szukaj', 'POST', { nazwa }) });
      }
      $('.pola', form).innerHTML = h`<p class="szary">Sprawdź, czy to właściwe firmy.</p>${wiersze.map((w, i) => w.firmy.length
        ? h`<label class="field"><span class="label">${w.nazwa}</span><select class="select" name="w${i}">${w.firmy.map((x, j) => h`<option value="${j}">${x.nazwa}, ${x.adres}</option>`)}<option value="">Pomiń</option></select></label>`
        : h`<p>${w.nazwa}: <span class="po">nie znaleziono, spróbuj innej nazwy</span></p>`)}<p class="blad" role="alert"></p>`;
      b.textContent = 'Dodaj wybrane';
      form.onsubmit = zapiszWybrane;
    } catch (x) {
      $('.blad', form).textContent = x.message;
      $('#postep', form).textContent = '';
    }
    b.disabled = false;
  };
}

// ---------- widoki ----------

const stan = { szukaj: '', tab: {} };
const pasuje = (...pola) => {
  const s = stan.szukaj.toLowerCase();
  return !s || pola.some((p) => String(p || '').toLowerCase().includes(s));
};
let dane = {}; // wiersze bieżącego widoku, po id

const zapamietaj = (tabela, lista) => {
  dane[tabela] = new Map(lista.map((x) => [x.id, x]));
  return lista;
};
const linkKontakt = (id, nazwa) => id && h`<a class="nazwa" href="#/kontakt/${id}">${nazwa}</a>`;
const edytuj = (tabela, id, nazwa) => h`<button class="nazwa" data-edytuj="${tabela}" data-id="${id}">${nazwa}</button>`;
const linkSerwer = (n) => n && h`<a class="nazwa" href="#/serwery/${encodeURIComponent(n)}">${n}</a>`;
// Domena ma własną stronę, pozostałe usługi otwierają się w okienku edycji
const usluga = (o) => (o.rodzaj === 'domena' ? h`<a class="nazwa" href="#/domena/${o.id}">${o.nazwa}</a>` : edytuj('odnowienia', o.id, o.nazwa));
const pusto = (t) => h`<p class="pusto">${t}</p>`;
const dodajBtn = (tabela, t = 'Dodaj') => h`<button class="btn" data-dodaj="${tabela}">${ik('plus')}${t}</button>`;
const termin = (d, zamkniete) => d && h`<span class="${!zamkniete && dni(d) < 0 ? 'po' : ''}">${data(d)}${!zamkniete && Math.abs(dni(d)) < 60 ? h` <span class="szary">(${kiedy(d)})</span>` : ''}</span>`;

const zadanie = (z) => h`<div class="poz"><input class="input" type="checkbox" data-zrobione="${z.id}" ${z.zrobione ? 'checked' : ''} aria-label="Zrobione: ${z.tresc}">
  <div class="tresc"><button class="nazwa ${z.zrobione ? 'zrobione' : ''}" data-edytuj="zadania" data-id="${z.id}">${z.tresc}</button>
  <small>${termin(z.termin, z.zrobione)}${z.kontakt && h` ${z.termin && '· '}${linkKontakt(z.kontakt_id, z.kontakt)}`}${z.projekt && ` · ${z.projekt}`}</small></div></div>`;

const mailBtn = (o, ikona) => !o.oplacone && o.kontakt !== DO_PRZYPISANIA && h`<button class="btn" data-variant="outline" data-size="${ikona ? 'icon-sm' : 'sm'}" data-mail="${o.id}" title="Przygotuj mail o odnowieniu" aria-label="Przygotuj mail o odnowieniu: ${o.nazwa}">${ik('mail')}${!ikona && 'Mail'}</button>`;
const mailStan = (o) => !o.oplacone && o.mail_dnia && ` · mail: ${data(o.mail_dnia)}`;
const odnowienie = (o) => h`<div class="poz z-akcjami"><div class="tresc">${usluga(o)} ${tag(RODZAJE[o.rodzaj][0])} ${gdzie(o.dostawca)}
  <small>${o.kontakt && h`${linkKontakt(o.kontakt_id, o.kontakt)} · `}${termin(o.termin)} · ${zl(o.cena)}${o.serwer && h` · serwer: ${linkSerwer(o.serwer)}`}${mailStan(o)}</small></div>
  <div class="akcje">${mailBtn(o)}${o.oplacone ? chip(['Opłacone', 'ziel']) : h`<button class="btn" data-variant="outline" data-size="sm" data-oplacone="${o.id}">Jest wpłata</button>`}
  <button class="btn" data-variant="outline" data-size="sm" data-odnow="${o.id}">${ik('odnow')}Odnowione</button></div></div>`;

const skroc = (t) => (t.length > 90 ? t.slice(0, 90).trimEnd() + '…' : t);
const wpisy = (lista, zKontaktem) =>
  lista.length
    ? lista.map((a) => h`<div class="poz">${zKontaktem && a.kontakt && awatar(a.kontakt)}<div class="tresc">${zKontaktem && a.kontakt && h`${linkKontakt(a.kontakt_id, a.kontakt)}<br>`}<span style="white-space:pre-line">${zKontaktem ? skroc(a.tresc) : a.tresc}</span><small>${czas(a.utworzono)}</small></div></div>`)
    : pusto('Tu pojawią się zapytania, notatki i zmiany etapów.');

const zakladki = (widok, lista, akcje) => {
  const akt = lista.length === 1 ? lista[0][0] : stan.tab[widok] ?? lista[0][0];
  return h`<div class="zakl"><div class="tabs"><div role="tablist">${lista.map(([k, n, ile]) => h`<button role="tab" aria-selected="${k === akt}" data-tab="${widok}" data-k="${k}">${n}${ile != null && h`<span class="szary">${ile}</span>`}</button>`)}</div></div><div class="akcje">${akcje}</div></div>`;
};
const szukajka = (t) => h`<div class="input-group szukaj"><input type="search" id="filtr" placeholder="${t}" aria-label="${t}" value="${stan.szukaj}"><span data-align="start">${ik('lupa')}</span></div>`;
const tabela = (kolumny, wiersze, brak) =>
  wiersze.length
    ? h`<div class="table-container"><table class="table"><thead><tr>${kolumny.map((k) => h`<th>${k}</th>`)}</tr></thead>
        <tbody>${wiersze.map((w) => h`<tr>${w.map((c, i) => h`<td ${i ? new Html(`data-n="${esc(kolumny[i])}"`) : ''}>${c}</td>`)}</tr>`)}</tbody></table></div>`
    : pusto(brak);

const WIDOKI = {
  async pulpit() {
    const p = await api('pulpit');
    dane = {};
    zapamietaj('zadania', p.zadania);
    zapamietaj('odnowienia', p.odnowienia);
    const suma = p.szanse.reduce((s, x) => s + x.suma, 0);
    const dzien = new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
    const ile = (e) => p.szanse.find((s) => s.etap === e)?.ile || 0;
    const kafel = (adr, n, w, op, ikona, kolor) => h`<a class="card kafel" href="#/${adr}"><span class="szary">${n}<i class="ikona ${kolor}">${ik(ikona)}</i></span><strong>${w}</strong><small class="szary">${op}</small></a>`;
    return h`<div class="stos"><div class="tytul"><h1>${dzien[0].toUpperCase() + dzien.slice(1)}</h1>
        <button class="btn" data-variant="outline" data-dodaj="zadania">${ik('plus')}Zadanie</button></div>
        <section class="card"><header><h2>Zadania na dziś</h2></header>
          ${p.zadania.length ? p.zadania.map(zadanie) : pusto('Nic na dziś.')}</section>
        <div class="kafle">${kafel('szanse', 'Otwarte oferty', zl(suma), `wycen wysłanych: ${ile('wycena')}`, 'tablica', 'roz')}
          ${kafel('szanse', 'Nowe zapytania', ile('nowe'), 'czekają na odpowiedź', 'mail', 'nieb')}
          ${kafel('odnowienia', 'Odnowienia', zl(p.odnowienia.reduce((s, o) => s + o.cena, 0)), `usług w 30 dni: ${p.odnowienia.length}`, 'odnow', 'ziel')}
          ${kafel('kontakty', 'Dawno bez kontaktu', p.starzy_ile, 'klientów do kontaktu', 'tel', 'zolt')}</div>
        ${p.zalegle.length > 0 && h`<section class="card"><header><h2>Faktury po terminie <span class="szary">${p.zalegle.length}</span></h2><a class="btn" data-variant="outline" data-size="sm" href="#/faktury">Zobacz wszystkie</a></header>${p.zalegle.slice(0, 5).map((f) => faktura(f, true))}</section>`}
        <section class="card"><header><h2>Odnowienia w ciągu 30 dni</h2><button class="btn" data-variant="ghost" data-size="icon-sm" data-dodaj="odnowienia" aria-label="Dodaj odnowienie">${ik('plus')}</button></header>
          ${p.odnowienia.length ? p.odnowienia.map(odnowienie) : pusto('Brak odnowień w najbliższych 30 dniach.')}</section></div>
      <aside class="stos"><section class="card"><header><h2>Ostatnie rozmowy</h2></header>${p.rozmowy.length ? wpisy(p.rozmowy, true) : pusto('Tu pojawią się zapisane rozmowy i notatki.')}</section></aside>`;
  },

  async kontakty() {
    const l = zapamietaj('kontakty', await api('kontakty'));
    const tab = stan.tab.kontakty ?? '';
    const ile = (t) => l.filter((k) => k.typ === t).length;
    const w = l.filter((k) => (!tab || k.typ === tab) && pasuje(k.nazwa, k.firma, k.email, k.telefon, k.nip));
    return h`${zakladki('kontakty', [['', 'Wszystkie', l.length], ['klient', 'Klienci', ile('klient')], ['lead', 'Zapytania', ile('lead')], ['byly', 'Byli klienci', ile('byly')]],
      h`<button class="btn" data-variant="outline" data-ifirma>Z iFirmy</button><button class="btn" data-variant="outline" data-import>Z pliku</button>${dodajBtn('kontakty', 'Dodaj kontakt')}`)}
      <section><div class="narz">${szukajka('Szukaj kontaktu')}</div>
      ${tabela(['Nazwa', 'Status', 'Telefon', 'E-mail', 'Źródło', 'Ostatni kontakt'],
        w.map((k) => [h`<div class="os">${awatar(k.nazwa)}<div>${linkKontakt(k.id, k.nazwa)}${k.firma && k.firma !== k.nazwa && h`<small>${k.firma}</small>`}</div></div>`,
          chip(TYPY[k.typ]), k.telefon, k.email, k.zrodlo, data(k.ostatni_kontakt)]),
        l.length ? 'Nic nie pasuje do wyszukiwania.' : 'Dodaj pierwszy kontakt albo zaimportuj listę klientów z pliku.')}</section>`;
  },

  async szanse() {
    const l = zapamietaj('szanse', await api('szanse')).filter((s) => pasuje(s.tytul, s.kontakt, s.firma, s.notatka));
    const otwarte = l.filter((s) => !['wygrane', 'przegrane'].includes(s.etap));
    return h`<div class="zakl"><h1>Oferty</h1><div class="akcje">${dodajBtn('szanse', 'Dodaj ofertę')}</div></div>
      <section><div class="narz">${szukajka('Szukaj oferty')}<span class="suma">Otwarte: <b>${zl(otwarte.reduce((s, x) => s + x.wartosc, 0))}</b></span></div>
      <div class="tablica">${Object.entries(ETAPY).map(([e, etap]) => {
        const k = l.filter((s) => s.etap === e);
        const zamk = e === 'wygrane' || e === 'przegrane';
        return h`<div class="kol ${etap[1]}" data-etap="${e}"><header>${chip(etap)}${k.length > 0 && h`<span class="szary">${k.length}</span>`}${k.some((x) => x.wartosc) && h`<span class="razem">${zl(k.reduce((s, x) => s + x.wartosc, 0))}</span>`}</header>
          <div class="karty">${(zamk ? k.slice(0, 20) : k).map((s) => h`<article class="card szansa" draggable="true" data-szansa="${s.id}">${s.wartosc > 0 && tag(zl(s.wartosc))}${edytuj('szanse', s.id, s.tytul)}
            ${s.notatka && h`<p class="not">${s.notatka}</p>`}<div class="os">${awatar(s.kontakt)}${linkKontakt(s.kontakt_id, s.kontakt)}</div>
            <footer><select class="select" data-przesun="${s.id}" aria-label="Etap">${opcje(ETAPY).map(([k2, n2]) => h`<option value="${k2}" ${k2 === e ? 'selected' : ''}>${n2}</option>`)}</select>
            ${e === 'wygrane' && h`<button class="btn" data-variant="outline" data-size="sm" data-projekt-z="${s.id}">Projekt</button>`}</footer></article>`)}</div></div>`;
      })}</div></section>`;
  },

  async projekty() {
    const l = zapamietaj('projekty', await api('projekty'));
    const tab = stan.tab.projekty ?? 'otwarte';
    const otw = (p) => p.status !== 'zakonczony';
    const w = l.filter((p) => (tab === 'otwarte' ? otw(p) : !otw(p)) && pasuje(p.nazwa, p.kontakt, p.firma, p.domena));
    const link = (u, t) => u && h`<a class="nazwa" href="${adres(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
    return h`${zakladki('projekty', [['otwarte', 'W toku', l.filter(otw).length], ['zakonczone', 'Zakończone', l.filter((p) => !otw(p)).length]], dodajBtn('projekty', 'Dodaj projekt'))}
      <section><div class="narz">${szukajka('Szukaj projektu')}</div>
      ${tabela(['Projekt', 'Klient', 'Status', 'Budżet', 'Domena', 'Linki'],
        w.map((p) => [edytuj('projekty', p.id, p.nazwa), linkKontakt(p.kontakt_id, p.kontakt), chip(STATUSY[p.status]), p.budzet ? zl(p.budzet) : '', link(p.domena, p.domena),
          (p.staging || p.repo) ? h`<span>${link(p.staging, 'Wersja testowa')} ${link(p.repo, 'GitHub')}</span>` : '']),
        'Brak projektów w tej zakładce.')}</section>`;
  },

  // Ta sama tabela co Odnowienia, tylko domeny i bez rozliczeń
  async domeny() {
    const l = zapamietaj('odnowienia', await api('odnowienia')).filter((o) => o.rodzaj === 'domena').sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
    const tab = stan.tab.domeny ?? '';
    const bez = (o) => o.kontakt === DO_PRZYPISANIA;
    const miejsca = [...new Set(l.map((o) => o.dostawca).filter(Boolean))].sort();
    const w = l.filter((o) => (!tab || (tab === 'bez' ? bez(o) : o.dostawca === tab)) && pasuje(o.nazwa, o.kontakt, o.firma, o.dostawca, o.serwer, o.notatka));
    return h`${zakladki('domeny', [['', 'Wszystkie', l.length], ['bez', 'Bez klienta', l.filter(bez).length], ...miejsca.map((d) => [d, d, l.filter((o) => o.dostawca === d).length])], dodajBtn('odnowienia', 'Dodaj domenę'))}
      <section><div class="narz">${szukajka('Domena, klient lub serwer')}<span class="suma">Domen: <b>${w.length}</b></span></div>
      ${tabela(['Domena', 'Klient', 'Kupiona w', 'Serwer', 'Do kiedy'],
        w.map((o) => [usluga(o),
          bez(o) ? h`<a class="btn" data-variant="outline" data-size="sm" href="#/domena/${o.id}">Wybierz klienta</a> <span class="szary">${o.notatka}</span>` : linkKontakt(o.kontakt_id, osoba({ nazwa: o.kontakt, firma: o.firma })),
          gdzie(o.dostawca), linkSerwer(o.serwer), termin(o.termin)]),
        'Nie ma tu żadnej domeny.')}</section>`;
  },

  async domena(id) {
    const l = zapamietaj('odnowienia', await api('odnowienia'));
    const o = l.find((x) => x.id === id);
    if (!o) return pusto(h`Tej domeny już nie ma. <a href="#/domeny">Zobacz wszystkie domeny</a>`);
    const bez = o.kontakt === DO_PRZYPISANIA;
    const k = bez ? null : (await api('kontakty/' + o.kontakt_id)).kontakt;
    const kontakty = await api('kontakty');
    const wybor = wyborZListy('klient', kontakty.filter((x) => x.id !== o.kontakt_id).map((x) => [x.id, x.nazwa === DO_PRZYPISANIA ? 'Bez klienta' : osoba(x)]), '', { przypisz: o.id, opis: 'Wybierz klienta' });
    const reszta = bez ? [] : l.filter((x) => x.kontakt_id === o.kontakt_id && x.id !== o.id);
    return h`<div class="stos"><section class="card"><div class="kto"><div><h1>${o.nazwa}</h1>${k ? linkKontakt(k.id, osoba(k)) : h`<span class="szary">Bez klienta</span>`}</div>${tag(RODZAJE[o.rodzaj][0])}
        <div class="akcje"><a class="btn" data-variant="outline" href="${adres(o.nazwa)}" target="_blank" rel="noopener">Otwórz stronę</a><button class="btn" data-variant="outline" data-edytuj="odnowienia" data-id="${o.id}">${ik('edytuj')}Edytuj</button></div></div>
        <div class="licz dane"><div>Do kiedy<strong>${termin(o.termin)}</strong></div><div>Kupiona w<strong>${o.dostawca || 'nie wiem'}</strong></div><div>Serwer<strong>${linkSerwer(o.serwer) || 'nie wiem'}</strong></div>
          <div>Mój koszt<strong>${zl(o.koszt)}</strong></div><div>Cena dla klienta<strong>${zl(o.cena)}</strong></div></div>
        ${o.notatka && h`<p class="szary uwaga">${o.notatka}</p>`}
        <div class="akcje dane">${mailBtn(o)}${o.oplacone ? chip(['Opłacone', 'ziel']) : h`<button class="btn" data-variant="outline" data-size="sm" data-oplacone="${o.id}">Jest wpłata</button>`}<button class="btn" data-variant="outline" data-size="sm" data-odnow="${o.id}">${ik('odnow')}Odnowione</button></div></section>
      <div class="rekord"><section class="card"><header><h2>Do kogo należy</h2></header>
        ${k ? h`<div class="kto">${awatar(k.nazwa)}<div>${linkKontakt(k.id, osoba(k))} ${chip(TYPY[k.typ])}</div></div>
          <div class="meta">${k.email && h`<a href="mailto:${k.email}">${ik('mail')}${k.email}</a>`}${k.telefon && h`<a href="tel:${k.telefon.replace(/[^\d+]/g, '')}">${ik('tel')}${k.telefon}</a>`}${k.nip && h`<span>NIP ${k.nip}</span>`}</div>
          <details><summary>Zmień klienta</summary>${wybor}</details>`
          : h`${wybor}
          <p class="szary uwaga">Nie ma go na liście? <button class="nazwa" data-dodaj="kontakty">Dodaj kontakt</button></p>`}</section>
      <section class="card"><header><h2>Inne usługi tego klienta <span class="szary">${reszta.length || ''}</span></h2></header>
        ${reszta.length ? reszta.map((x) => h`<div class="poz"><div class="tresc">${usluga(x)}<small>${RODZAJE[x.rodzaj][0]}${x.serwer && h` · ${linkSerwer(x.serwer)}`} · do ${data(x.termin)}</small></div></div>`) : pusto(bez ? 'Pokażą się po wybraniu klienta.' : 'To jedyna usługa tego klienta.')}</section></div></div>`;
  },

  // Serwer = odnowienie typu hosting; domeny trafiają do niego po nazwie z pola „serwer”
  async serwery(jeden) {
    const l = zapamietaj('odnowienia', await api('odnowienia'));
    const tab = stan.tab.serwery ?? 'moje';
    const grupy = new Map();
    const grupa = (n) => grupy.get(n) || grupy.set(n, { nazwa: n, hosting: null, domeny: [] }).get(n);
    for (const o of l) {
      if (o.rodzaj === 'hosting') grupa(o.serwer || o.nazwa).hosting = o;
      else if (o.rodzaj === 'domena' && o.serwer) grupa(o.serwer).domeny.push(o);
    }
    const wszystkie = [...grupy.values()].sort((a, b) => (a.hosting?.termin || '').localeCompare(b.hosting?.termin || '') || b.domeny.length - a.domeny.length);
    const moje = wszystkie.filter((g) => g.hosting);
    const inne = wszystkie.filter((g) => !g.hosting);
    const w = jeden ? wszystkie.filter((g) => g.nazwa === jeden) : (tab === 'moje' ? moje : inne).filter((g) => pasuje(g.nazwa, g.hosting?.nazwa, g.hosting?.dostawca, g.hosting?.notatka, ...g.domeny.flatMap((o) => [o.nazwa, o.kontakt, o.firma])));
    return h`${zakladki('serwery', jeden ? [['', jeden]] : [['moje', 'Moje serwery', moje.length], ['inne', 'Poza moimi serwerami', inne.length]], h`<button class="btn" data-dodaj="odnowienia" data-rodzaj="hosting">${ik('plus')}Dodaj serwer</button>`)}
      <section><div class="narz">${jeden ? h`<a class="btn" data-variant="outline" href="#/serwery">Pokaż wszystkie serwery</a>` : szukajka('Serwer, domena lub klient')}<span class="suma">Koszt rocznie: <b>${zl(Math.round(w.reduce((s, g) => s + (g.hosting ? (g.hosting.koszt * 12) / g.hosting.co_miesiecy : 0), 0)))}</b></span></div>
      ${w.length ? h`<div class="serwery">${w.map(({ nazwa, hosting: o, domeny }) => h`<section class="card"><header><h2>${linkSerwer(nazwa)}</h2>${o && gdzie(o.dostawca)}<span class="szary">domen: ${domeny.length}</span>${o && h`<button class="btn" data-variant="ghost" data-size="icon-sm" data-edytuj="odnowienia" data-id="${o.id}" aria-label="Edytuj serwer">${ik('edytuj')}</button>`}</header>
        ${o && h`<p class="szary">Do ${termin(o.termin)}${o.koszt ? ` · ${zl(o.koszt)} netto co ${o.co_miesiecy === 12 ? 'rok' : `${o.co_miesiecy} mies.`}` : ''}</p>`}
        ${domeny.sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl')).map((d) => h`<div class="poz"><div class="tresc">${usluga(d)}<small>${linkKontakt(d.kontakt_id, osoba({ nazwa: d.kontakt, firma: d.firma }))} · do ${data(d.termin)}</small></div></div>`)}
        ${o?.notatka && h`<p class="szary uwaga">${o.notatka}</p>`}</section>`)}</div>` : pusto('Nie ma tu żadnego serwera.')}</section>`;
  },

  async odnowienia() {
    const l = zapamietaj('odnowienia', await api('odnowienia'));
    const tab = stan.tab.odnowienia ?? '';
    const filtry = { '': () => true, 30: (o) => dni(o.termin) <= 30, nie: (o) => !o.oplacone && dni(o.termin) <= 30 };
    const miejsca = [...new Set(l.map((o) => o.dostawca).filter(Boolean))].sort();
    const w = l.filter((o) => (filtry[tab] || ((x) => x.dostawca === tab))(o) && pasuje(o.nazwa, o.kontakt, o.firma, o.dostawca, o.serwer));
    const rok = (f) => w.reduce((s, o) => s + (f(o) * 12) / o.co_miesiecy, 0);
    return h`${zakladki('odnowienia', [['', 'Wszystkie', l.length], ['30', 'Najbliższe 30 dni', l.filter(filtry[30]).length], ['nie', 'Nieopłacone', l.filter(filtry.nie).length], ...miejsca.map((d) => [d, d, l.filter((o) => o.dostawca === d).length])], h`<button class="btn" data-variant="outline" data-terminy>Odśwież terminy</button>${dodajBtn('odnowienia', 'Dodaj odnowienie')}`)}
      <section><div class="narz">${szukajka('Szukaj usługi, klienta lub serwera')}<span class="suma">Rocznie: <b>${zl(Math.round(rok((o) => o.cena)))}</b>, zostaje <b>${zl(Math.round(rok((o) => o.cena - o.koszt)))}</b></span></div>
      ${tabela(['Usługa', 'Serwer', 'Klient', 'Termin', 'Koszt', 'Cena', ''],
        w.map((o) => [h`${usluga(o)}<small>${RODZAJE[o.rodzaj][0]}${o.dostawca && ` · ${o.dostawca}`}</small>`, linkSerwer(o.serwer), linkKontakt(o.kontakt_id, osoba({ nazwa: o.kontakt, firma: o.firma })), h`<div>${data(o.termin)}${(o.oplacone || dni(o.termin) <= 60) && h`<small class="${dni(o.termin) < 0 ? 'po' : ''}">${kiedy(o.termin)}</small>`}${!o.oplacone && o.mail_dnia && h`<small>mail: ${data(o.mail_dnia)}</small>`}</div>`, zl(o.koszt), zl(o.cena),
          h`<div class="akcje w-prawo">${dni(o.termin) <= 60 && mailBtn(o, 1)}${o.oplacone ? chip(['Opłacone', 'ziel']) : dni(o.termin) <= 60 ? h`<button class="btn" data-variant="outline" data-size="sm" data-oplacone="${o.id}">Jest wpłata</button>` : ''}<button class="btn" data-variant="outline" data-size="sm" data-odnow="${o.id}">${ik('odnow')}Odnowione</button></div>`]),
        'Dodaj domeny, hostingi i poczty klientów, a CRM przypilnuje terminów.')}</section>`;
  },

  async faktury() {
    const [l, uslugi] = await Promise.all([api('faktury'), api('odnowienia')]);
    const tab = stan.tab.faktury ?? 'nie';
    const nie = l.filter(zostalo).sort((a, b) => (a.termin || '9').localeCompare(b.termin || '9'));
    // Klienci z domeną lub inną usługą, którym od roku nie wystawiono faktury
    const swieze = new Set(l.filter((f) => dni(f.data) > -365).map((f) => f.kontakt_id));
    const bez = new Map();
    for (const o of uslugi) if (o.kontakt !== DO_PRZYPISANIA && !o.kontakt.startsWith('Web-Studio.pl') && !swieze.has(o.kontakt_id)) bez.set(o.kontakt_id, [...(bez.get(o.kontakt_id) || []), o]);
    const lata = [...new Set(l.map((f) => f.data.slice(0, 4)))];
    const stanZ = l.length ? new Date(Math.max(...l.map((f) => f.pobrano))).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    const gora = zakladki('faktury', [['nie', 'Nieopłacone', nie.length], ...lata.map((r) => [r, r, l.filter((f) => f.data.startsWith(r)).length]), ['bez', 'Bez faktury od roku', bez.size]], h`<button class="btn" data-faktury>Pobierz z iFirmy</button>`);
    if (!l.length) return h`${gora}${pusto('Kliknij „Pobierz z iFirmy”, a pojawią się tu faktury z ostatnich 4 lat. W iFirmie nic się nie zmieni.')}`;
    if (tab === 'bez') {
      const w = [...bez].filter(([, u]) => pasuje(u[0].kontakt, u[0].firma, ...u.map((o) => o.nazwa)));
      const ost = (id) => l.find((f) => f.kontakt_id === id);
      return h`${gora}<section><div class="narz">${szukajka('Szukaj klienta lub usługi')}<span class="suma">Mają u Ciebie usługi, ale od roku nie dostali faktury. Pomiń tych, których rozliczasz inaczej.</span></div>
        ${tabela(['Klient', 'Usługi', 'Ostatnia faktura'], w.map(([id, u]) => [linkKontakt(id, osoba({ nazwa: u[0].kontakt, firma: u[0].firma })), u.map((o) => o.nazwa).join(', '), ost(id) ? h`<span>${data(ost(id).data)} · ${kwota(ost(id).brutto, ost(id).waluta)}</span>` : `brak od ${new Date().getFullYear() - 3} r.`]), 'Każdy klient z usługą dostał fakturę w ostatnim roku.')}</section>`;
    }
    const w = (tab === 'nie' ? nie : l.filter((f) => f.data.startsWith(tab))).filter((f) => pasuje(f.nazwa, f.kontakt, f.numer, f.nip));
    return h`${gora}<section><div class="narz">${szukajka('Szukaj klienta lub numeru')}<span class="suma">${tab === 'nie' ? h`Do zapłaty: <b>${sumaFaktur(w, zostalo)}</b>` : h`Razem brutto: <b>${sumaFaktur(w, (f) => f.brutto)}</b>`} · stan z ${stanZ}</span></div>
      ${tabela(['Numer', 'Klient', 'Wystawiona', 'Termin', 'Kwota brutto', 'Zapłata'],
        w.map((f) => [f.numer, linkKontakt(f.kontakt_id, f.kontakt) || f.nazwa, data(f.data), data(f.termin), h`<div><b>${kwota(f.brutto, f.waluta)}</b>${f.zaplacono > 0 && zostalo(f) > 0 && h`<small>zostało ${kwota(zostalo(f), f.waluta)}</small>`}</div>`, stanFaktury(f)]),
        tab === 'nie' ? 'Wszystko opłacone.' : 'Nic nie pasuje do wyszukiwania.')}</section>`;
  },

  // Wszystkie wizytówki naraz: pozycje z Map, opinie i braki do uzupełnienia
  async wizytowki() {
    const r = await api('wizytowki');
    const grupuj = (l) => Map.groupBy(l, (x) => x.wizytowka_id);
    const [poz, op] = [grupuj(r.pozycje), grupuj(r.opinie)];
    const wszystkie = zapamietaj('wizytowki', r.lista).map((w) => ({ ...w, ...wynikWizytowki(w, poz.get(w.id) || [], op.get(w.id) || []) }));
    const przyciski = h`${wszystkie.length > 0 && h`<button class="btn" data-variant="outline" data-zmierz="wszystkie">Sprawdź teraz</button>`}<button class="btn" data-variant="outline" data-plik-wizytowki>Z pliku Google</button><button class="btn" data-nowe-wizytowki>${ik('plus')}Dodaj</button>`;
    if (!wszystkie.length) return h`<div class="zakl"><h1>Wizytówki Google</h1><div class="akcje">${przyciski}</div></div>${pusto('Dodaj wizytówki, którymi zarządzasz. CRM raz w tygodniu sprawdzi ich pozycje w Mapach Google i opinie.')}`;
    const tab = stan.tab.wizytowki ?? '';
    const filtry = { '': () => true, spadek: (w) => w.zmiana < 0, uwagi: (w) => w.uwagi.length > 0, bez: (w) => !w.kontakt_id };
    const w = wszystkie.filter((x) => filtry[tab](x) && pasuje(x.nazwa, x.adres, x.kontakt, x.frazy.map((f) => f.fraza).join(' ')));
    const suma = (f) => wszystkie.reduce((s, x) => s + (f(x) || 0), 0);
    const ile = suma((x) => x.ile);
    const wazona = (pole) => { const l = wszystkie.filter((x) => x[pole] != null); const n = l.reduce((s, x) => s + x.ile, 0); return n ? l.reduce((s, x) => s + x[pole] * x.ile, 0) / n : null; };
    const kafel = (n, v, op2, ikona, kolor) => h`<div class="card kafel"><span class="szary">${n}<i class="ikona ${kolor}">${ik(ikona)}</i></span><strong>${v}</strong><small class="szary">${op2}</small></div>`;
    const ostatni = wszystkie.map((x) => x.zmierzono || '').sort().at(-1);
    return h`<div class="stos"><div class="zakl bez-dolu"><h1>Wizytówki Google</h1><div class="akcje">${przyciski}</div></div>
      <div class="kafle">${kafel('Wizytówki', wszystkie.length, ostatni ? `ostatni pomiar ${data(ostatni)}` : 'jeszcze bez pomiaru', 'pinezka', 'nieb')}
        ${kafel('W pierwszej trójce', ile ? `${suma((x) => x.top3)} z ${ile}` : 'brak danych', 'fraz w Mapach Google', 'ok', 'ziel')}
        ${kafel('Średnia pozycja', ile ? sredniaPoz(wazona('srednia')) : 'brak danych', zmianaMiejsc(wazona('zmiana')) || 'zmiana po kolejnym pomiarze', 'tablica', 'roz')}
        ${kafel('Opinie razem', suma((x) => x.opinie), wszystkie.some((x) => x.noweOpinie != null) ? `nowe w ostatnim miesiącu: ${suma((x) => x.noweOpinie)}` : 'przyrost po kolejnym pomiarze', 'ludzie', 'zolt')}</div>
      <section>${zakladki('wizytowki', [['', 'Wszystkie', wszystkie.length], ['spadek', 'Spadły', wszystkie.filter(filtry.spadek).length], ['uwagi', 'Do poprawy', wszystkie.filter(filtry.uwagi).length], ['bez', 'Bez klienta', wszystkie.filter(filtry.bez).length]], '')}
        <div class="narz">${szukajka('Wizytówka, klient lub fraza')}</div>
      ${tabela(['Wizytówka', 'Klient', 'Opinie', 'W top 3', 'Średnia pozycja', 'Do poprawy'],
        w.map((x) => [h`<a class="nazwa" href="#/wizytowka/${x.id}">${x.nazwa}</a><small>${x.adres}</small>`, linkKontakt(x.kontakt_id, x.kontakt) || h`<button class="btn" data-variant="outline" data-size="sm" data-edytuj="wizytowki" data-id="${x.id}">Wybierz klienta</button>`,
          h`<span>${ocena(x)}${x.noweOpinie > 0 && h` <span class="wgore">+${x.noweOpinie}</span>`}</span>`,
          x.ile ? `${x.top3} z ${x.ile}` : '', x.ile ? h`<span><b>${sredniaPoz(x.srednia)}</b> ${zmianaMiejsc(x.zmiana)}</span>` : h`<span class="szary">bez pomiaru</span>`,
          x.uwagi.length ? h`<span title="${x.uwagi.join(', ')}">${x.uwagi.length}</span>` : '']),
        'Nic tu nie ma.')}</section></div>`;
  },

  async wizytowka(id) {
    const r = await api('wizytowki/' + id);
    const w = r.wizytowka;
    zapamietaj('wizytowki', [w]);
    const s = wynikWizytowki(w, r.pozycje, r.opinie);
    const wyzej = (p) => (p ? JSON.parse(p.wyzej).join(', ') : '');
    const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${w.nazwa} ${w.adres}`)}${w.place_id ? `&query_place_id=${encodeURIComponent(w.place_id)}` : ''}`;
    const historia = [...new Set(r.pozycje.map((p) => p.dzien))].slice(-6);
    return h`<div class="stos"><section class="card"><div class="kto"><div><h1>${w.nazwa}</h1>${w.kontakt ? linkKontakt(w.kontakt_id, w.kontakt) : h`<span class="szary">Bez klienta</span>`}</div>
        <div class="akcje"><a class="btn" data-variant="outline" href="${mapa}" target="_blank" rel="noopener">Otwórz w Mapach</a><button class="btn" data-variant="outline" data-edytuj="wizytowki" data-id="${w.id}">${ik('edytuj')}Edytuj</button><button class="btn" data-zmierz="${w.id}">Sprawdź teraz</button></div></div>
        <div class="meta"><span>${w.adres}</span>${w.telefon && h`<span>${ik('tel')}${w.telefon}</span>`}${w.strona && h`<a href="${adres(w.strona)}" target="_blank" rel="noopener noreferrer">${ik('glob')}${w.strona.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0]}</a>`}<span>${w.kategoria}</span></div>
        <div class="licz"><div>Opinie<strong>${ocena(w)}</strong></div><div>Nowe opinie w miesiąc<strong>${s.noweOpinie ?? 'za wcześnie'}</strong></div><div>W pierwszej trójce<strong>${s.ile ? `${s.top3} z ${s.ile} fraz` : 'bez pomiaru'}</strong></div>
          <div>Średnia pozycja<strong>${s.ile ? h`${sredniaPoz(s.srednia)} ${zmianaMiejsc(s.zmiana)}` : 'bez pomiaru'}</strong></div><div>Ostatni pomiar<strong>${data(w.zmierzono) || 'jeszcze nie'}</strong></div></div></section>
      <section>${tabela(['Fraza', 'Pozycja', 'Zmiana', 'Kto jest wyżej', ...historia.slice(0, -1).reverse().map((d) => data(d).slice(0, 5))],
        s.frazy.map((f) => [f.fraza, miejsce(f.teraz) || h`<span class="szary">bez pomiaru</span>`, f.przed && f.teraz ? zmianaMiejsc((f.przed.pozycja || POZA) - (f.teraz.pozycja || POZA)) : '', wyzej(f.teraz),
          ...historia.slice(0, -1).reverse().map((d) => miejsce(r.pozycje.find((p) => p.dzien === d && p.fraza === f.fraza)))]),
        'Dodaj frazy przyciskiem „Edytuj”.')}<p class="szary uwaga">Pozycje w Mapach Google na telefonie, szukane z okolicy firmy. Klient szukający z innego miejsca może widzieć inną kolejność.</p></section>
      <div class="rekord"><section class="card"><header><h2>Do poprawy</h2></header>${s.uwagi.length ? s.uwagi.map((u) => h`<div class="poz"><div class="tresc">${u}</div><button class="btn" data-variant="outline" data-size="sm" data-zadanie-z="${u}" data-nazwa="${w.nazwa}" data-kontakt="${w.kontakt_id || ''}">Dodaj zadanie</button></div>`) : pusto('Podstawowe dane są uzupełnione.')}</section>
        ${w.place_id && h`<section class="card"><header><h2>Link do wystawienia opinii</h2></header><p class="szary">Wyślij go zadowolonym klientom, otwiera od razu okno z gwiazdkami.</p>
          <div class="akcje dane"><button class="btn" data-variant="outline" data-kopiuj="https://search.google.com/local/writereview?placeid=${w.place_id}">Skopiuj link</button></div></section>`}</div></div>`;
  },

  async zadania() {
    const l = zapamietaj('zadania', await api('zadania'));
    const tab = stan.tab.zadania ?? 'otwarte';
    const w = l.filter((z) => (tab === 'otwarte' ? !z.zrobione : z.zrobione) && pasuje(z.tresc, z.kontakt, z.projekt));
    return h`${zakladki('zadania', [['otwarte', 'Do zrobienia', l.filter((z) => !z.zrobione).length], ['zrobione', 'Zrobione', l.filter((z) => z.zrobione).length]], dodajBtn('zadania', 'Dodaj zadanie'))}
      <section><div class="narz">${szukajka('Szukaj zadania')}</div>${w.length ? w.map(zadanie) : pusto('Nic tu nie ma.')}</section>`;
  },

  async kontakt(id) {
    const r = await api('kontakty/' + id);
    const k = r.kontakt;
    dane = {};
    zapamietaj('kontakty', [k]);
    for (const t of ['szanse', 'projekty', 'odnowienia', 'zadania']) zapamietaj(t, r[t]);
    const rocznie = r.odnowienia.reduce((s, o) => s + (o.cena * 12) / o.co_miesiecy, 0);
    const sekcja = (t, tab, lista) => h`<section class="card"><header><h2>${t} <span class="szary">${r[tab].length || ''}</span></h2><button class="btn" data-variant="ghost" data-size="icon-sm" data-dodaj="${tab}" data-kontakt="${k.id}" aria-label="Dodaj: ${t}">${ik('plus')}</button></header>${lista}</section>`;
    return h`<div class="stos"><section class="card"><div class="kto">${awatar(k.nazwa, 1)}<div><h1>${k.nazwa}</h1>${chip(TYPY[k.typ])}</div>
        <div class="akcje"><button class="btn" data-variant="outline" data-edytuj="kontakty" data-id="${k.id}">${ik('edytuj')}Edytuj</button>
          <button class="btn" data-odezwalem="${k.id}" data-nazwa="${k.nazwa}" title="Zapisz, że dziś rozmawialiście">${ik('ok')}Zapisz rozmowę</button></div></div>
        <div class="meta">${k.firma && h`<span>${ik('projekt')}${k.firma}</span>`}${k.email && h`<a href="mailto:${k.email}">${ik('mail')}${k.email}</a>`}
          ${k.telefon && h`<a href="tel:${k.telefon.replace(/[^\d+]/g, '')}">${ik('tel')}${k.telefon}</a>`}${k.nip && h`<span>NIP ${k.nip}</span>`}${k.zrodlo && h`<span>Źródło: ${k.zrodlo}</span>`}</div>
        <div class="licz"><div>Ostatni kontakt<strong>${k.ostatni_kontakt ? data(k.ostatni_kontakt) : 'brak'}</strong></div><div>Odnowienia rocznie<strong>${zl(Math.round(rocznie))}</strong></div>
          <div>Oferty<strong>${r.szanse.length}</strong></div><div>Projekty<strong>${r.projekty.length}</strong></div></div>
        ${k.notatki && h`<p class="uwagi">${k.notatki}</p>`}</section>
      <div class="rekord"><section class="card"><header><h2>Historia</h2></header>
        <form class="notuj" data-notatka="${k.id}"><textarea class="textarea" name="tresc" placeholder="Dodaj notatkę" aria-label="Notatka" required></textarea><button class="btn">Zapisz notatkę</button></form>${wpisy(r.aktywnosci)}</section>
      <div class="stos">
        ${r.faktury.length > 0 && h`<section class="card"><header><h2>Faktury <span class="szary">${r.faktury.length}</span></h2></header>
          <p class="szary">${[...new Set(r.faktury.map((f) => f.data.slice(0, 4)))].map((y) => `${y}: ${sumaFaktur(r.faktury.filter((f) => f.data.startsWith(y)), (f) => f.brutto)}`).join(' · ')}</p>
          ${r.faktury.slice(0, 5).map((f) => faktura(f))}${r.faktury.length > 5 && h`<details><summary>Pokaż starsze</summary>${r.faktury.slice(5).map((f) => faktura(f))}</details>`}</section>`}
        ${sekcja('Odnowienia', 'odnowienia', r.odnowienia.map(odnowienie))}
        ${sekcja('Oferty', 'szanse', r.szanse.map((s) => h`<div class="poz"><div class="tresc">${edytuj('szanse', s.id, s.tytul)}<small>${zl(s.wartosc)}</small></div>${chip(ETAPY[s.etap])}</div>`))}
        ${sekcja('Projekty', 'projekty', r.projekty.map((p) => h`<div class="poz"><div class="tresc">${edytuj('projekty', p.id, p.nazwa)}<small>${p.domena}</small></div>${chip(STATUSY[p.status])}</div>`))}
        ${sekcja('Zadania', 'zadania', r.zadania.map(zadanie))}</div></div></div>`;
  },
};

const MENU = [['pulpit', 'Pulpit', 'dom'], ['kontakty', 'Kontakty', 'ludzie'], ['szanse', 'Oferty', 'tablica'], ['projekty', 'Projekty', 'projekt'], ['domeny', 'Domeny', 'glob'], ['serwery', 'Serwery', 'serwer'], ['odnowienia', 'Odnowienia', 'odnow'], ['wizytowki', 'Wizytówki', 'pinezka'], ['faktury', 'Faktury', 'faktura'], ['zadania', 'Zadania', 'zadanie']];

function rama() {
  const poz = ([k, n, i]) => h`<li><a href="#/${k}" data-m="${k}">${ik(i)}<span>${n}</span></a></li>`;
  const grupa = (tytul, lista) => h`<div role="group"><h3>${tytul}</h3><ul>${lista}</ul></div>`;
  app.innerHTML = h`<aside class="sidebar" id="menu" aria-label="Główne menu"><nav><header><a class="logo" href="#/pulpit">${LOGO}web-studio.pl</a></header>
      <section>${grupa('Klienci', MENU.slice(0, 3).map(poz))}${grupa('Praca', MENU.slice(3).map(poz))}</section>
      <footer><ul><li><button data-przeglad title="Przychodzi też sam, codziennie o 7:00">${ik('mail')}<span>Wyślij mi przegląd dnia</span></button></li><li><a href="/api/eksport">${ik('pobierz')}<span>Kopia danych</span></a></li><li><button data-wyloguj>${ik('wyjdz')}<span>Wyloguj</span></button></li></ul></footer></nav></aside>
    <div class="strona"><div class="gora"><button class="btn hamburger" data-variant="ghost" data-size="icon" data-menu aria-controls="menu" aria-label="Menu">${ik('menu')}</button><b id="gdzie"></b>
      <button class="btn szybko" data-variant="outline" data-paleta>${ik('lupa')}<span>Szukaj klienta lub domeny</span><kbd class="kbd">Ctrl K</kbd></button>
      <button class="btn" data-szybkie>${ik('plus')}<span>Nowe zapytanie</span></button></div><main></main></div>`;
}

// Szybkie szukanie (Ctrl+K): klienci, domeny, serwery i ekrany. Bez polskich znaków też znajdzie.
const paleta = $('#paleta');
const bezOgonkow = (t) => t.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
async function szukajWszedzie() {
  if (paleta.open || okno.open || !$('main')) return;
  const [kontakty, uslugi] = await Promise.all([api('kontakty'), api('odnowienia')]);
  const poz = (adr, ikona, nazwa, opis = '') => {
    const t = `${nazwa} ${opis}`;
    return h`<a role="option" href="#/${adr}" data-filter="${t.toLowerCase()} ${bezOgonkow(t)}">${ik(ikona)}<span>${nazwa}</span><small>${opis}</small></a>`;
  };
  const grupa = (tytul, lista) => lista.length > 0 && h`<div role="group"><span data-group-label>${tytul}</span>${lista}</div>`;
  const pole = $('input', paleta);
  pole.value = '';
  $('[role=listbox]', paleta).innerHTML = h`${grupa('Ekrany', MENU.map(([k, n, i]) => poz(k, i, n)))}
    ${grupa('Klienci', kontakty.map((k) => poz('kontakt/' + k.id, 'ludzie', k.nazwa, [k.firma !== k.nazwa && k.firma, k.email, k.telefon].filter(Boolean).join(' · '))))}
    ${grupa('Domeny', uslugi.filter((o) => o.rodzaj === 'domena').map((o) => poz('domena/' + o.id, 'glob', o.nazwa, o.kontakt)))}
    ${grupa('Serwery', uslugi.filter((o) => o.rodzaj === 'hosting').map((o) => poz('serwery/' + encodeURIComponent(o.serwer || o.nazwa), 'serwer', o.serwer || o.nazwa, o.dostawca)))}`;
  paleta.showModal();
  $('.command', paleta).refresh?.();
  pole.focus();
}
const otworzPalete = () => szukajWszedzie().catch((e) => toast(e.message, 'error'));
paleta.addEventListener('click', (e) => (e.target === paleta || e.target.closest('[role=option]')) && paleta.close());
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    otworzPalete();
  }
});

let nr = 0;
async function rysuj() {
  const [widok = 'pulpit', id] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const moj = ++nr;
  const w = Object.hasOwn(WIDOKI, widok) ? widok : 'pulpit';
  try {
    const html = await WIDOKI[w](id && decodeURIComponent(id));
    if (moj !== nr) return; // w międzyczasie otwarto inny widok
    if (!$('main')) rama();
    const tab = $('.tablica')?.scrollLeft;
    $('main').innerHTML = html;
    $('main').className = w === 'pulpit' ? 'z-panelem' : '';
    const m = { kontakt: 'kontakty', domena: 'domeny', wizytowka: 'wizytowki' }[w] || w;
    $('#gdzie').textContent = MENU.find(([k]) => k === m)[1];
    if (tab && $('.tablica')) $('.tablica').scrollLeft = tab;
    document.querySelectorAll('nav [data-m]').forEach((a) => (a.dataset.m === m ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  } catch (e) {
    if ($('main')) toast(e.message, 'error');
    else if (!$('.login')) app.innerHTML = h`<div class="login"><form class="card"><p>${e.message}</p><button class="btn" data-variant="outline">Spróbuj ponownie</button></form></div>`;
  }
}

function logowanie() {
  if (okno.open) okno.close();
  if (paleta.open) paleta.close();
  if ($('#haslo')) return;
  app.innerHTML = h`<div class="login"><form class="card">${LOGO}<h1>Zaloguj się</h1><p class="szary">CRM web-studio.pl</p><label><input class="input" id="haslo" placeholder="Hasło" aria-label="Hasło" name="haslo" type="password" autocomplete="current-password" required></label>
    <p class="blad" role="alert"></p><button class="btn">Zaloguj</button></form></div>`;
  $('#haslo').focus();
  $('.login form').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('zaloguj', 'POST', { haslo: f.elements.haslo.value });
      app.innerHTML = '';
      rysuj();
    } catch (x) {
      $('.blad', f).textContent = x.message;
    }
  };
}

// ---------- zdarzenia ----------

const akcja = async (f, komunikat) => {
  try {
    const r = await f();
    if (komunikat) toast(typeof komunikat === 'function' ? komunikat(r) : komunikat);
  } catch (e) {
    toast(e.message, 'error');
  }
  rysuj();
};
const przesun = (id, etap) => akcja(() => api('szanse/' + id, 'PUT', { etap }), 'Przeniesiono: ' + ETAPY[etap][0]);
const otworz = (...a) => formularz(...a).catch((e) => toast(e.message, 'error'));

app.addEventListener('click', (e) => {
  const el = e.target.closest('button, a');
  if (!el) return;
  const d = el.dataset;
  if (d.tab && el.getAttribute('aria-selected') === 'true') return;
  if (d.tab) {
    stan.tab[d.tab] = d.k;
    rysuj();
  } else if (d.dodaj) otworz(d.dodaj, d.kontakt ? { kontakt_id: d.kontakt } : d.rodzaj ? { rodzaj: d.rodzaj } : d.dodaj === 'zadania' ? { termin: dzis() } : {});
  else if (d.edytuj) otworz(d.edytuj, dane[d.edytuj].get(d.id));
  else if ('szybkie' in d) szybkie();
  else if ('paleta' in d) otworzPalete();
  else if ('menu' in d) $('#menu').toggle();
  else if ('import' in d) importuj();
  else if ('ifirma' in d) zIfirmy();
  else if ('faktury' in d) pobierzFaktury(el);
  else if ('terminy' in d) odswiezTerminy();
  else if (d.mail) mailOdnowienia(d.mail).catch((x) => toast(x.message, 'error'));
  else if ('przeglad' in d) akcja(() => api('przeglad', 'POST'), (r) => (r.wyslano ? 'Wysłano przegląd na Twój e-mail' : 'Nic pilnego, mail nie był potrzebny'));
  else if ('noweWizytowki' in d) dodajWizytowki();
  else if ('plikWizytowki' in d) wczytajWizytowki();
  else if (d.zmierz) zmierzWizytowki(el, d.zmierz === 'wszystkie' ? [...dane.wizytowki.values()].filter((w) => !w.stan).map((w) => w.id) : [d.zmierz]);
  else if (d.zadanieZ) otworz('zadania', { tresc: `${d.nazwa}: ${d.zadanieZ}`, kontakt_id: d.kontakt, termin: dzis() });
  else if (d.kopiuj) navigator.clipboard.writeText(d.kopiuj).then(() => toast('Skopiowano link'), () => toast('Nie udało się skopiować', 'error'));
  else if (d.odezwalem) odezwalem(d.odezwalem, d.nazwa);
  else if (d.oplacone) akcja(() => api('odnowienia/' + d.oplacone, 'PUT', { oplacone: 1 }), 'Oznaczono jako opłacone');
  else if (d.odnow) {
    el.disabled = true;
    akcja(() => api(`odnowienia/${d.odnow}/odnow`, 'POST'), (r) => 'Następny termin: ' + data(r.termin));
  } else if (d.projektZ) {
    const s = dane.szanse.get(d.projektZ);
    otworz('projekty', { nazwa: s.tytul, kontakt_id: s.kontakt_id, budzet: s.wartosc });
  } else if ('wyloguj' in d) api('wyloguj', 'POST').finally(logowanie);
});
app.addEventListener('change', (e) => {
  const d = e.target.dataset;
  if (d.zrobione) akcja(() => api('zadania/' + d.zrobione, 'PUT', { zrobione: e.target.checked }), e.target.checked ? 'Zrobione' : 'Przywrócono');
  if (d.przypisz && e.target.value) akcja(() => api('odnowienia/' + d.przypisz, 'PUT', { kontakt_id: e.target.value }), 'Zmieniono klienta');
  if (d.przesun) przesun(d.przesun, e.target.value);
});
app.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.notatka) {
    e.preventDefault();
    akcja(() => api(`kontakty/${f.dataset.notatka}/notatka`, 'POST', { tresc: f.elements.tresc.value }), 'Zapisano notatkę');
  }
});
let filtrT;
app.addEventListener('input', (e) => {
  if (e.target.id !== 'filtr') return;
  stan.szukaj = e.target.value;
  clearTimeout(filtrT);
  filtrT = setTimeout(async () => {
    await rysuj();
    const f = $('#filtr');
    f?.focus();
    f?.setSelectionRange(f.value.length, f.value.length);
  }, 250);
});

// przeciąganie kart (na telefonie służy do tego lista „Etap” na karcie)
let ciagnieta;
app.addEventListener('dragstart', (e) => {
  const k = e.target.closest?.('.szansa');
  if (!k) return;
  ciagnieta = k.dataset.szansa;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', '');
  k.classList.add('ciag');
});
app.addEventListener('dragover', (e) => {
  const kol = e.target.closest('.kol');
  document.querySelectorAll('.kol.cel').forEach((x) => x !== kol && x.classList.remove('cel'));
  if (!kol || !ciagnieta) return;
  e.preventDefault();
  kol.classList.add('cel');
});
app.addEventListener('drop', (e) => {
  const kol = e.target.closest('.kol');
  if (!kol || !ciagnieta) return;
  e.preventDefault();
  const id = ciagnieta;
  if (dane.szanse.get(id).etap !== kol.dataset.etap) przesun(id, kol.dataset.etap);
});
app.addEventListener('dragend', () => {
  ciagnieta = null;
  document.querySelectorAll('.cel, .ciag').forEach((x) => x.classList.remove('cel', 'ciag'));
});

addEventListener('hashchange', () => {
  stan.szukaj = '';
  scrollTo(0, 0);
  rysuj();
});
rysuj();

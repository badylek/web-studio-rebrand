// Dymek „Dodaj uwagę” na projektach podglądowych. Uwaga trafia mailem do Marcina (/api/uwaga),
// a pinezki i treść zostają w localStorage na urządzeniu klienta, osobno dla projektu i podstrony.
(() => {
  const p = document.currentScript.dataset.p;
  const [kolor, akcent, naAkcencie] = ['#0d2b49', '#0d2b49', '#fff'];
  const klucz = `uwagi:${p}:${location.pathname.replace(/(index)?(\.html)?$/, '')}`;
  let uwagi = [];
  try { const z = JSON.parse(localStorage.getItem(klucz)); if (Array.isArray(z)) uwagi = z; } catch {}

  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:40';
  document.body.append(host);
  const r = host.attachShadow({ mode: 'open' });
  r.innerHTML = `<style>
*{box-sizing:border-box;font-family:inherit}[hidden]{display:none!important}
button{font-size:16px;font-weight:600;line-height:1.2;cursor:pointer;border-radius:99px;min-height:48px;padding:0 20px;border:1.5px solid ${kolor};background:#fff;color:${kolor}}
button.g{background:${kolor};color:#fff}button:disabled{opacity:.6;cursor:default}
:focus-visible{outline:3px solid #0d1722;outline-offset:3px}
.d{position:fixed;right:16px;bottom:16px;min-height:56px;display:flex;align-items:center;gap:10px;background:${akcent}!important;color:${naAkcencie}!important;border-color:#fff!important;box-shadow:0 6px 22px rgba(13,23,34,.3)}
.o{position:fixed;right:16px;bottom:16px;width:min(380px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;background:#fff;color:#0d1722;border-radius:20px;padding:22px;box-shadow:0 16px 50px rgba(13,23,34,.32);font-size:17px;line-height:1.5}
.o p{margin:0 48px 16px 0}.x{position:absolute;right:10px;top:10px;width:48px;padding:0;border:0;font-size:28px;color:#0d1722}
label{display:block;font-weight:700;font-size:19px;margin:0 48px 10px 0}
textarea{display:block;width:100%;min-height:130px;padding:12px;font-size:17px;line-height:1.45;border:1.5px solid #7d8a97;border-radius:12px;resize:vertical;color:inherit;background:#fff}
.b{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.s:not(:empty){margin:14px 0 0;font-weight:600}.zle{color:#b3261e}.w{position:absolute;left:-9999px}
ol{list-style:none;margin:18px 0 0;padding:0}li{display:flex;gap:10px;padding:12px 0 0;margin-top:12px;border-top:1.5px solid #d9dfe5;font-size:16px;overflow-wrap:anywhere;white-space:pre-wrap}
li i{flex:none;font-style:normal}li i,.pin{width:32px;height:32px;min-height:32px;padding:0;border-radius:50%;display:grid;place-items:center;background:${akcent};color:${naAkcencie};font-weight:700;font-size:15px}
.pin{position:absolute;margin:-16px 0 0 -16px;border:2px solid #fff;box-shadow:0 3px 10px rgba(13,23,34,.4)}
.t{position:fixed;left:16px;right:16px;bottom:16px;margin:auto;max-width:480px;background:#0d1722;color:#fff;border-radius:16px;padding:12px 14px 12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:17px;line-height:1.4}
.kr{display:none}@media(max-width:520px){.d{width:64px;height:64px;padding:0;flex-direction:column;justify-content:center;gap:2px}.dl{display:none}.kr{display:block;font-size:13px}.d svg{width:22px;height:22px}}
@media(max-width:760px){.d{bottom:84px}} /* nad paskiem „Zadzwoń” */
</style><div class="ps"></div>
<button class="d" type="button" aria-label="Dodaj uwagę"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11h-9l-4 4v-4H4z"/></svg><span class="dl">Dodaj uwagę</span><span class="kr">Uwaga</span></button>
<div class="o" role="dialog" aria-label="Uwagi do projektu" tabindex="-1" hidden><button class="x" type="button" aria-label="Zamknij">×</button>
<div class="start"><p>Kliknij miejsce na stronie, którego dotyczy uwaga, albo napisz ogólnie.</p><div class="b"><button class="g ws" type="button">Wskaż miejsce</button><button class="og" type="button">Uwaga ogólna</button></div></div>
<div class="form" hidden><label for="u">Co zmienić?</label><textarea id="u" maxlength="2000"></textarea><input class="w" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="b"><button class="g wy" type="button">Wyślij</button><button class="an" type="button">Anuluj</button></div></div>
<div class="s" role="status"></div><ol></ol></div>
<div class="t" hidden><span>Kliknij miejsce, którego dotyczy uwaga.</span><button class="at" type="button">Anuluj</button></div>`;
  const q = (s) => r.querySelector(s);
  const dymek = q('.d'), okno = q('.o'), start = q('.start'), form = q('.form'), pole = q('textarea'), stan = q('.s'), pasek = q('.t'), wyslij = q('.wy');
  let szkic = null; // wskazane miejsce, jeszcze niewysłane

  const sciezkaDo = (el) => {
    const c = [];
    for (; el && el !== document.body; el = el.parentElement) {
      let n = 1;
      for (let b = el; (b = b.previousElementSibling);) if (b.tagName === el.tagName) n++;
      c.unshift(`${el.tagName.toLowerCase()}:nth-of-type(${n})`);
    }
    return ['body', ...c].join('>');
  };
  const krotko = (s, n) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const pinezki = () => {
    const ps = q('.ps'), h = host.getBoundingClientRect();
    ps.textContent = '';
    [...uwagi, ...(szkic ? [szkic] : [])].forEach((u, i) => {
      if (!u.sel) return;
      let el; try { el = document.querySelector(u.sel); } catch {}
      const k = el?.getBoundingClientRect();
      if (!k || !k.width) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pin'; b.textContent = i + 1;
      b.setAttribute('aria-label', `Uwaga ${i + 1}`);
      b.style.left = `${Math.min(Math.max(k.left + u.x * k.width, 18), document.documentElement.clientWidth - 18) - h.left}px`;
      b.style.top = `${k.top + u.y * k.height - h.top}px`;
      b.onclick = () => { if (u !== szkic) { if (form.hidden) widokStart(); else pokaz(okno); } };
      ps.append(b);
    });
  };
  const lista = () => {
    const ol = q('ol'); ol.textContent = '';
    uwagi.forEach((u, i) => { const li = document.createElement('li'), n = document.createElement('i'), t = document.createElement('span'); n.textContent = i + 1; t.textContent = u.uwaga; li.append(n, t); ol.append(li); });
  };
  const pokaz = (co) => { for (const e of [dymek, okno, pasek]) e.hidden = e !== co; };
  const komunikat = (t, zle) => { stan.textContent = t; stan.className = zle ? 's zle' : 's'; };
  const widokStart = (t = '') => { start.hidden = false; form.hidden = true; q('ol').hidden = false; komunikat(t); lista(); pokaz(okno); okno.focus(); };
  const widokForm = () => { start.hidden = true; form.hidden = false; q('ol').hidden = true; komunikat(''); pokaz(okno); pole.focus(); };
  const anulujForm = () => { szkic = null; pole.value = ''; pinezki(); widokStart(); };
  const zamknij = () => { pokaz(dymek); dymek.focus(); }; // niewysłany tekst zostaje w polu

  const klik = (e) => {
    if (e.composedPath().includes(host)) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type !== 'click') return;
    const el = e.target, k = el.getBoundingClientRect();
    let s = el; // najbliższy blok, w którym jest nagłówek
    while (s.parentElement && !s.matches('h1,h2,h3') && !s.querySelector('h1,h2,h3')) s = s.parentElement;
    szkic = {
      sel: sciezkaDo(el), x: k.width ? (e.clientX - k.left) / k.width : 0, y: k.height ? (e.clientY - k.top) / k.height : 0,
      naglowek: krotko((s.matches('h1,h2,h3') ? s : s.querySelector('h1,h2,h3'))?.textContent, 120),
      element: el.matches('img') ? `zdjęcie ${el.alt || el.getAttribute('src')}` : `${el.tagName.toLowerCase()}: ${krotko(el.textContent, 150)}`,
    };
    koniecWskazywania(); pinezki(); widokForm();
  };
  const wskazuj = () => { pokaz(pasek); document.documentElement.style.cursor = 'crosshair'; for (const t of ['click', 'mousedown', 'submit']) document.addEventListener(t, klik, true); q('.at').focus(); };
  const koniecWskazywania = () => { document.documentElement.style.cursor = ''; for (const t of ['click', 'mousedown', 'submit']) document.removeEventListener(t, klik, true); };

  dymek.onclick = () => (form.hidden ? widokStart() : pokaz(okno));
  q('.x').onclick = zamknij;
  q('.ws').onclick = wskazuj;
  q('.og').onclick = () => { szkic = null; widokForm(); };
  q('.at').onclick = () => { koniecWskazywania(); widokStart(); };
  q('.an').onclick = anulujForm;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!pasek.hidden) q('.at').click(); else if (!okno.hidden) zamknij();
  });
  wyslij.onclick = async () => {
    const uwaga = pole.value.trim();
    if (!uwaga) { komunikat('Najpierw wpisz treść uwagi.', true); pole.focus(); return; }
    wyslij.disabled = q('.an').disabled = pole.readOnly = true; komunikat('Wysyłam…');
    const { naglowek = '', element = '', sel, x, y } = szkic || {};
    let ok = false;
    try {
      const o = await fetch('/api/uwaga', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ p, uwaga, naglowek, element, sciezka: location.pathname, szerokosc: innerWidth, www: q('.w').value }) });
      ok = o.ok && (await o.json()).ok === true;
    } catch {}
    wyslij.disabled = q('.an').disabled = pole.readOnly = false;
    if (!ok) { komunikat('Nie udało się wysłać, spróbuj ponownie', true); return; }
    uwagi.push({ uwaga, sel, x, y });
    try { localStorage.setItem(klucz, JSON.stringify(uwagi)); } catch {}
    szkic = null; pole.value = ''; pinezki(); widokStart('Dziękuję, uwaga wysłana.');
  };
  pinezki();
  addEventListener('load', pinezki);
  new ResizeObserver(pinezki).observe(document.body);
})();

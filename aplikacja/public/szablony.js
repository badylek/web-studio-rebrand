// Szablony grafik: rysowane w przeglądarce na canvasie, kolory i font z profilu marki.
// Rozmiar 1080x1350 (pion 4:5, najlepiej widoczny na Facebooku i Instagramie).

export const SZER = 1080;
export const WYS = 1350;

const DOMYSLNA_MARKA = {
  kolor_glowny: '#151a52',
  kolor_akcent: '#d02424',
  kolor_tlo: '#ffffff',
  font: 'Plus Jakarta Sans',
};

const wczytaneFonty = new Set(['Plus Jakarta Sans']);

async function zaladujFont(nazwa) {
  if (!wczytaneFonty.has(nazwa)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(nazwa)}:wght@500;700;800&display=swap`;
    document.head.appendChild(link);
    await new Promise((ok) => {
      link.onload = ok;
      link.onerror = ok;
    });
    wczytaneFonty.add(nazwa);
  }
  await Promise.all([
    document.fonts.load(`800 60px "${nazwa}"`),
    document.fonts.load(`500 40px "${nazwa}"`),
  ]).catch(() => {});
}

function wczytajObraz(src) {
  return new Promise((ok, nie) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => nie(new Error('Nie wczytano obrazu ' + src));
    img.src = src;
  });
}

// Kadrowanie „cover” z punktem ostrości (fx, fy od AI), bez ręcznego przesuwania
function rysujZdjecie(ctx, img, x, y, w, h, fx = 0.5, fy = 0.5) {
  const skala = Math.max(w / img.width, h / img.height);
  const sw = w / skala;
  const sh = h / skala;
  const sx = Math.min(Math.max(img.width * fx - sw / 2, 0), img.width - sw);
  const sy = Math.min(Math.max(img.height * fy - sh / 2, 0), img.height - sh);
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function zawijaj(ctx, tekst, maxW) {
  const linie = [];
  for (const akapit of String(tekst).split('\n')) {
    let linia = '';
    for (const slowo of akapit.split(/\s+/).filter(Boolean)) {
      const proba = linia ? linia + ' ' + slowo : slowo;
      if (ctx.measureText(proba).width > maxW && linia) {
        linie.push(linia);
        linia = slowo;
      } else linia = proba;
    }
    linie.push(linia);
  }
  return linie;
}

// Dobiera największy rozmiar fontu, przy którym tekst mieści się w ramce
function dopasujTekst(ctx, tekst, { x, y, w, h, max, min = 28, waga = 800, font, kolor, interlinia = 1.15, wyrownanie = 'left', odDolu = false }) {
  let rozmiar = max;
  let linie;
  while (rozmiar >= min) {
    ctx.font = `${waga} ${rozmiar}px "${font}", sans-serif`;
    linie = zawijaj(ctx, tekst, w);
    if (linie.length * rozmiar * interlinia <= h) break;
    rozmiar -= 2;
  }
  ctx.fillStyle = kolor;
  ctx.textAlign = wyrownanie;
  ctx.textBaseline = 'top';
  const wysokosc = linie.length * rozmiar * interlinia;
  const start = odDolu ? y + h - wysokosc : y;
  const tx = wyrownanie === 'center' ? x + w / 2 : x;
  linie.forEach((l, i) => ctx.fillText(l, tx, start + i * rozmiar * interlinia));
  return { wysokosc, rozmiar, gora: start };
}

function jasnosc(hex) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
const tekstNa = (tlo) => (jasnosc(tlo) > 0.6 ? '#111111' : '#ffffff');

async function rysujLogo(ctx, logo, x, y, maxW, maxH, podkladka) {
  if (!logo) return;
  try {
    const img = await wczytajObraz(logo);
    const skala = Math.min(maxW / img.width, maxH / img.height);
    const w = img.width * skala;
    const h = img.height * skala;
    if (podkladka) {
      ctx.fillStyle = '#ffffff';
      zaokraglony(ctx, x - 20, y - 16, w + 40, h + 32, 18);
      ctx.fill();
    }
    ctx.drawImage(img, x, y, w, h);
  } catch {
    /* brak logo nie blokuje grafiki */
  }
}

function zaokraglony(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function etykieta(ctx, tekst, x, y, m) {
  if (!tekst) return 0;
  ctx.font = `700 30px "${m.font}", sans-serif`;
  const w = ctx.measureText(tekst.toUpperCase()).width + 44;
  ctx.fillStyle = m.kolor_akcent;
  zaokraglony(ctx, x, y, w, 56, 28);
  ctx.fill();
  ctx.fillStyle = tekstNa(m.kolor_akcent);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(tekst.toUpperCase(), x + 22, y + 29);
  return 56;
}

const SZABLONY = {
  // Zdjęcie na całość, na dole pełny pasek w kolorze marki z nagłówkiem
  async foto(ctx, post, m, zdjecia) {
    const pasek = 430;
    if (zdjecia[0]) rysujZdjecie(ctx, zdjecia[0].img, 0, 0, SZER, WYS - pasek + 40, zdjecia[0].fx, zdjecia[0].fy);
    else {
      ctx.fillStyle = m.kolor_tlo;
      ctx.fillRect(0, 0, SZER, WYS);
    }
    ctx.fillStyle = m.kolor_glowny;
    ctx.fillRect(0, WYS - pasek, SZER, pasek);
    ctx.fillStyle = m.kolor_akcent;
    ctx.fillRect(80, WYS - pasek - 28, 160, 56);
    const kol = tekstNa(m.kolor_glowny);
    const n = dopasujTekst(ctx, post.naglowek, { x: 80, y: WYS - pasek + 70, w: SZER - 160, h: post.podtytul ? 190 : 250, max: 76, font: m.font, kolor: kol });
    if (post.podtytul)
      dopasujTekst(ctx, post.podtytul, { x: 80, y: WYS - pasek + 90 + n.wysokosc, w: SZER - 160, h: 100, max: 36, min: 24, waga: 500, font: m.font, kolor: kol, interlinia: 1.3 });
    await rysujLogo(ctx, m.logo, 80, 70, 260, 90, true);
  },

  // Sam tekst na kolorze marki: porady, ciekawostki, FAQ
  async porada(ctx, post, m) {
    ctx.fillStyle = m.kolor_glowny;
    ctx.fillRect(0, 0, SZER, WYS);
    const kol = tekstNa(m.kolor_glowny);
    etykieta(ctx, post.filar || 'Porada', 90, 120, m);
    ctx.fillStyle = m.kolor_akcent;
    ctx.fillRect(90, 260, 120, 12);
    const n = dopasujTekst(ctx, post.naglowek, { x: 90, y: 320, w: SZER - 180, h: 520, max: 104, font: m.font, kolor: kol, interlinia: 1.1 });
    if (post.podtytul)
      dopasujTekst(ctx, post.podtytul, { x: 90, y: 360 + n.wysokosc, w: SZER - 180, h: 260, max: 44, min: 26, waga: 500, font: m.font, kolor: kol, interlinia: 1.35 });
    await rysujLogo(ctx, m.logo, 90, WYS - 190, 300, 100, true);
  },

  // Cytat z opinii klienta
  async opinia(ctx, post, m) {
    ctx.fillStyle = m.kolor_tlo;
    ctx.fillRect(0, 0, SZER, WYS);
    const kol = tekstNa(m.kolor_tlo) === '#ffffff' ? '#ffffff' : m.kolor_glowny;
    ctx.fillStyle = m.kolor_glowny;
    ctx.fillRect(0, 0, 24, WYS);
    ctx.fillStyle = m.kolor_akcent;
    ctx.font = `800 320px "${m.font}", serif`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('„', 90, 0);
    ctx.font = `800 56px "${m.font}", sans-serif`;
    ctx.fillText('★★★★★', 100, 330);
    const n = dopasujTekst(ctx, post.naglowek, { x: 100, y: 440, w: SZER - 200, h: 520, max: 80, font: m.font, kolor: kol, interlinia: 1.2 });
    if (post.podtytul)
      dopasujTekst(ctx, '— ' + post.podtytul, { x: 100, y: 490 + n.wysokosc, w: SZER - 200, h: 120, max: 40, min: 26, waga: 600, font: m.font, kolor: m.kolor_akcent });
    await rysujLogo(ctx, m.logo, 100, WYS - 180, 300, 100, false);
  },

  // Dwa zdjęcia: przed i po
  async 'przed-po'(ctx, post, m, zdjecia) {
    ctx.fillStyle = m.kolor_glowny;
    ctx.fillRect(0, 0, SZER, WYS);
    const h = 880;
    const w = SZER / 2 - 6;
    [0, 1].forEach((i) => {
      const z = zdjecia[i];
      const x = i * (w + 12);
      if (z) rysujZdjecie(ctx, z.img, x, 0, w, h, z.fx, z.fy);
      else {
        ctx.fillStyle = '#dddddd';
        ctx.fillRect(x, 0, w, h);
      }
      const napis = i ? 'PO' : 'PRZED';
      ctx.font = `800 34px "${m.font}", sans-serif`;
      const sz = ctx.measureText(napis).width + 48;
      ctx.fillStyle = i ? m.kolor_akcent : m.kolor_glowny;
      zaokraglony(ctx, x + 30, h - 90, sz, 60, 30);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(napis, x + 54, h - 59);
    });
    const kol = tekstNa(m.kolor_glowny);
    const n = dopasujTekst(ctx, post.naglowek, { x: 80, y: h + 60, w: SZER - 160, h: post.podtytul ? 170 : 230, max: 70, font: m.font, kolor: kol });
    if (post.podtytul)
      dopasujTekst(ctx, post.podtytul, { x: 80, y: h + 80 + n.wysokosc, w: SZER - 160, h: 90, max: 34, min: 24, waga: 500, font: m.font, kolor: kol });
    await rysujLogo(ctx, m.logo, 80, 50, 240, 80, true);
  },
};

// post: {szablon, naglowek, podtytul, filar}; marka: profil marki z logo jako URL; zdjecia: [{url, fx, fy}]
export async function renderuj(post, marka, zdjecia = []) {
  const m = { ...DOMYSLNA_MARKA, ...Object.fromEntries(Object.entries(marka || {}).filter(([, v]) => v)) };
  await zaladujFont(m.font);
  const wczytane = [];
  for (const z of zdjecia) {
    try {
      wczytane.push({ img: await wczytajObraz(z.url), fx: z.fx ?? 0.5, fy: z.fy ?? 0.5 });
    } catch {
      /* pomijamy zdjęcie, które się nie wczytało */
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = SZER;
  canvas.height = WYS;
  const ctx = canvas.getContext('2d');
  await (SZABLONY[post.szablon] || SZABLONY.porada)(ctx, post, m, wczytane);
  return new Promise((ok) => canvas.toBlob(ok, 'image/png'));
}

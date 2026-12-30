// Zamienia style="..." w plikach .astro na klasy w src/styles/elementy.css.
// Użycie: node narzedzia/style-do-klas.mjs [pliki.astro]   (bez plików: całe src)
// Ten sam zestaw deklaracji = jedna klasa. Istniejące klasy są używane ponownie,
// nowe dopisywane na końcu pliku. style={...} ze zmiennymi (--i, --d) zostają bez zmian.
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const ROOT = path.join(import.meta.dirname, '..');
const CSS = path.join(ROOT, 'src/styles/elementy.css');
const NAGLOWEK = '/* Style pojedynczych elementów. Klasy s-*: dopisuje je narzedzia/style-do-klas.mjs, można je też edytować ręcznie. */\n';

const pliki = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? pliki(path.join(d, e.name)) : e.name.endsWith('.astro') ? [path.join(d, e.name)] : []);
const klucz = (css) => postcss.parse(`a{${css}}`).first.nodes.filter((n) => n.type === 'decl')
  .map((n) => `${n.prop}:${n.value.replace(/\s+/g, ' ').trim()}${n.important ? '!important' : ''}`).join(';');

const klasy = new Map(); // deklaracje -> nazwa
const licznik = {};
let css = fs.existsSync(CSS) ? fs.readFileSync(CSS, 'utf8') : NAGLOWEK;
postcss.parse(css).walkRules(/^\.s-[a-z]+-\d+$/, (r) => {
  if (r.parent.type === 'atrule' && r.parent.name === 'media') return;
  const nazwa = r.selector.slice(1);
  const [, rodzaj, nr] = nazwa.match(/^s-([a-z]+)-(\d+)$/);
  licznik[rodzaj] = Math.max(licznik[rodzaj] || 0, +nr);
  const k = klucz(r.nodes.join(';'));
  if (!klasy.has(k)) klasy.set(k, nazwa);
});

function rodzaj(tag, k) {
  const ma = (re) => re.test(';' + k);
  if (/^h[1-6]$/.test(tag)) return 'tytul';
  if (tag === 'svg' || tag === 'path') return 'ikona';
  if (tag === 'img') return 'foto';
  if (['input', 'textarea', 'select', 'label'].includes(tag)) return 'pole';
  if (tag === 'section' || tag === 'footer' || tag === 'header') return 'sekcja';
  if (ma(/;border-radius:50%/)) return 'kolko';
  if ((tag === 'a' || tag === 'button') && ma(/;border-radius/)) return 'przycisk';
  if (tag === 'a') return 'link';
  if (ma(/;border-radius/) && ma(/;padding/)) return 'karta';
  if (ma(/;position:absolute/)) return 'warstwa';
  if (ma(/;display:(inline-)?grid/)) return 'siatka';
  if (ma(/;flex-direction:column/)) return 'kolumna';
  if (ma(/;display:(inline-)?flex/)) return 'rzad';
  if (ma(/;font-|;line-height|;color:/)) return 'tekst';
  return 'blok';
}

const nowe = [];
function klasa(tag, styl) {
  const k = klucz(styl);
  if (!k) return '';
  if (!klasy.has(k)) {
    const r = rodzaj(tag, k);
    licznik[r] = (licznik[r] || 0) + 1;
    klasy.set(k, `s-${r}-${licznik[r]}`);
    nowe.push(`.s-${r}-${licznik[r]} { ${k.replace(/;/g, '; ').replace(/(^|; )([\w-]+):/g, '$1$2: ')} }`);
  }
  return klasy.get(k);
}

// Początek i koniec atrybutów znacznika, z poszanowaniem cudzysłowów i klamer.
function atrybuty(s, i) {
  const out = [];
  for (;;) {
    const m = /^(?:\s|\\n)+/.exec(s.slice(i, i + 400));
    let j = i + (m ? m[0].length : 0);
    if (s[j] === '{') { const e = klamra(s, j); i = e; continue; } // {...reszta}
    const n = /^[A-Za-z_:@][\w:@.-]*/.exec(s.slice(j, j + 80));
    if (!n) return out;
    let e = j + n[0].length;
    const a = { nazwa: n[0], od: i, do: e };
    if (s[e] === '=') {
      e++;
      const esc = s.startsWith('\\"', e);
      if (esc || s[e] === '"' || s[e] === "'") {
        const q = esc ? '\\"' : s[e];
        const kon = s.indexOf(q, e + q.length);
        a.q = q; a.wart = s.slice(e + q.length, kon); e = kon + q.length;
      } else if (s[e] === '{') { const k = klamra(s, e); a.wyr = s.slice(e + 1, k - 1); e = k; }
      else return out;
      a.do = e;
    }
    out.push(a); i = e;
  }
}
function klamra(s, i) {
  let g = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') g++;
    else if (s[j] === '}' && --g === 0) return j + 1;
    else if (s[j] === '"' || s[j] === "'") { const k = s.indexOf(s[j], j + 1); if (k > 0) j = k; }
  }
  return s.length;
}

const mapa = {}; // oryginalny styl -> klasa (dla selektorów [style*=])
let ile = 0;
const cele = process.argv.slice(2).length ? process.argv.slice(2) : pliki(path.join(ROOT, 'src'));
for (const f of cele) {
  const s = fs.readFileSync(f, 'utf8');
  let out = '', ost = 0;
  for (const m of s.matchAll(/<([a-z][\w-]*)(?=[\s\\])/g)) {
    const a = atrybuty(s, m.index + m[0].length);
    const st = a.find((x) => x.nazwa === 'style' && x.q);
    if (!st || m.index < ost) continue;
    const k = klasa(m[1], st.wart);
    if (k) mapa[st.wart] = k;
    const c = a.find((x) => x.nazwa === 'class');
    const zmiany = [];
    if (!c) zmiany.push([st.od, st.do, k ? ` class=${st.q}${k}${st.q}` : '']);
    else {
      zmiany.push([st.od, st.do, '']);
      if (k && c.q) zmiany.push([c.do - c.q.length, c.do - c.q.length, ' ' + k]);
      else if (k) { console.warn('ręcznie:', f, s.slice(m.index, m.index + 120)); continue; }
    }
    for (const [od, d, t] of zmiany.sort((x, y) => x[0] - y[0])) { out += s.slice(ost, od) + t; ost = d; }
    ile++;
  }
  out += s.slice(ost);
  if (out !== s) fs.writeFileSync(f, out);
}
if (nowe.length) fs.writeFileSync(CSS, css.trimEnd() + '\n' + nowe.join('\n') + '\n');
if (process.env.MAPA) fs.writeFileSync(process.env.MAPA, JSON.stringify(mapa));
console.log(`Zamienione atrybuty: ${ile}, nowe klasy: ${nowe.length}`);

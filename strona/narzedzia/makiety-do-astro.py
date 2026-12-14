"""Konwersja makiet .dc.html (płótno Claude) na projekt Astro.
Użycie: python3 -I convert.py <katalog_makiet> <katalog_blobów> <katalog_astro>
"""
import re, sys, os, json, shutil, collections, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

SRC, BLOBS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]

# makieta -> (ścieżka url, plik w src/pages, aktywna pozycja menu)
PAGES = {
    'Main3':             ('/', 'index.astro', None),
    'StronyInternetowe': ('/strony-internetowe', 'strony-internetowe.astro', '/strony-internetowe'),
    'SklepyInternetowe': ('/sklepy-internetowe', 'sklepy-internetowe.astro', '/sklepy-internetowe'),
    'OpiekaNadStrona':   ('/opieka-nad-strona', 'opieka-nad-strona.astro', 'wiecej'),
    'AutomatyzacjeAI':   ('/automatyzacje-ai', 'automatyzacje-ai.astro', '/automatyzacje-ai'),
    'ReklamyIPomiar':    ('/reklamy', 'reklamy.astro', 'wiecej'),
    'WizytowkaGoogle':   ('/wizytowka-google', 'wizytowka-google.astro', 'wiecej'),
    'Realizacje':        ('/realizacje', 'realizacje.astro', '/realizacje'),
    'RealizacjaWzor':    ('/realizacje/tur-trans-gapsa', 'realizacje/tur-trans-gapsa.astro', '/realizacje'),
    'RealizacjaProtex':  ('/realizacje/protex-poland', 'realizacje/protex-poland.astro', '/realizacje'),
    'Kontakt':           ('/kontakt', 'kontakt.astro', '/kontakt'),
    'MiastoTurek':       ('/strony-internetowe-turek', 'strony-internetowe-turek.astro', None),
    'MiastoKonin':       ('/strony-internetowe-konin', 'strony-internetowe-konin.astro', None),
    'MiastoKolo':        ('/strony-internetowe-kolo', 'strony-internetowe-kolo.astro', None),
}

SEO = {
    'Main3': ('Strony internetowe dla firm, sklepy i automatyzacje AI | web-studio.pl',
              'Projektuję strony internetowe i sklepy dla firm, a potem łączę je z zapytaniami, reklamami i automatyzacjami AI. Turek i okolice, od 2008 roku. Tel. 603 579 545.'),
    'StronyInternetowe': ('Tworzenie i projektowanie stron internetowych dla firm | web-studio.pl',
              'Strony internetowe dla firm: jasna oferta, formularze zapytań, widoczność w Google. Prowadzę projekt od pierwszej rozmowy po start i dalszy rozwój.'),
    'SklepyInternetowe': ('Tworzenie sklepów internetowych, rozwiązania e-commerce | web-studio.pl',
              'Projektowanie i tworzenie sklepów internetowych na WooCommerce: dla klientów detalicznych, hurtu i B2B, z płatnościami online i opieką po starcie.'),
    'OpiekaNadStrona': ('Opieka nad stroną internetową, obsługa i aktualizacja WordPress | web-studio.pl',
              'Opieka nad stroną internetową: aktualizacje WordPress, kopie zapasowe, monitoring 24h, poprawki i rozwój. Przejmuję też strony zrobione przez inne firmy.'),
    'AutomatyzacjeAI': ('Automatyzacje i AI w firmie, integracja systemów | web-studio.pl',
              'Automatyzacje i AI, które oszczędzają czas w firmie: zapytania prosto do CRM, połączone programy, raporty i dashboardy z wynikami na jednym ekranie.'),
    'ReklamyIPomiar': ('Reklama Google Ads i Meta, pozyskiwanie leadów i pomiar | web-studio.pl',
              'Kampanie w Google, na Facebooku, Instagramie i LinkedIn z rzetelnym pomiarem. Pozyskujesz klientów i wiesz, co dała każda złotówka.'),
    'WizytowkaGoogle': ('Wizytówka Google: założenie i optymalizacja profilu firmy | web-studio.pl',
              'Zakładam i optymalizuję wizytówkę Google (Profil Firmy w Google), żeby klienci z okolicy znajdowali Cię w Mapach i dzwonili prosto z wyników.'),
    'Realizacje': ('Realizacje stron internetowych i sklepów dla firm | web-studio.pl',
              'Strony, sklepy i systemy rezerwacji dla firm i instytucji. Przy każdym projekcie: wyzwanie klienta, rozwiązanie i to, co firma dzięki niemu zyskała.'),
    'RealizacjaWzor': ('Tur-Trans-Gapsa: strona firmy transportowej z wyceną ładunku | Realizacje',
              'Serwis firmy transportowo-spedycyjnej w trzech językach: szybka wycena ładunku, oferta dla kontrahentów z zagranicy i rekrutacja kierowców.'),
    'RealizacjaProtex': ('Protex Poland: strona z ofertą techniczną i ankietami doboru | Realizacje',
              'Strona producenta rozwiązań filtracyjnych: katalog oferty dla sześciu działów, dwustopniowe formularze techniczne i ankiety doboru.'),
    'Kontakt': ('Kontakt: Marcin Badyński, tel. 603 579 545 | web-studio.pl',
              'Zadzwoń albo napisz: 603 579 545, mb@web-studio.pl. Strony internetowe, sklepy, opieka nad stroną, automatyzacje i reklamy dla firm.'),
    'MiastoTurek': ('Strony internetowe Turek: tworzenie stron i sklepów dla firm | web-studio.pl',
              'Strony internetowe, sklepy i wizytówki Google dla firm z Turku. Projektuję, uruchamiam i opiekuję się stronami lokalnych firm od 2008 roku.'),
    'MiastoKonin': ('Strony internetowe Konin: projektowanie stron dla firm | web-studio.pl',
              'Strony internetowe, sklepy i rozwiązania e-commerce dla firm z Konina, budowane tak, żeby były widoczne w Google i w Mapach.'),
    'MiastoKolo': ('Strony internetowe Koło: tworzenie stron i sklepów dla firm | web-studio.pl',
              'Strony internetowe, sklepy i wizytówki Google dla firm z Koła. Jak firmy z Koła zdobywają klientów z Google i Map.'),
}

EXTRA_IMG_NAMES = {'2c40b010': 'realizacja-wybuchy', 'f27ed60b': 'wlascicielka-sklepu-z-telefonem',
                   '7f0a7a8c': 'realizacja-estetika', '3e3c14c5': 'strona-klinika-estetika', '939b485d': 'strona-tur-trans-gapsa-hero'}


def load(p):
    return open(os.path.join(SRC, p + '.dc.html'), encoding='utf-8').read()


def block(t, start_pat, tag, pos=0):
    m = re.compile(start_pat).search(t, pos)
    if not m:
        return None
    i = m.start(); depth = 0
    for mm in re.finditer(r'<(/?)' + tag + r'\b[^>]*>', t[i:]):
        depth += -1 if mm.group(1) else 1
        if depth == 0:
            return (i, i + mm.end())
    raise Exception('unclosed ' + tag)


def slug(s):
    s = s.replace('ł', 'l').replace('Ł', 'L')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'^zrzut ekranu:\s*', '', s)
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return '-'.join(s.split('-')[:6]) or 'obraz'


def esc_astro(html):
    return html.replace('{', '&#123;').replace('}', '&#125;')


def js(v):
    return json.dumps(v, ensure_ascii=False)


os.makedirs(os.path.join(OUT, 'public/img'), exist_ok=True)

# ---------- obrazki ----------
imgmap = {}; used_names = set()
for p in PAGES:
    t = load(p)
    for m in re.finditer(r'<img[^>]*>', t):
        tag = m.group(0); i = re.search(r'/_blob/([0-9a-f]+)', tag)
        if not i or i.group(1) in imgmap:
            continue
        bid = i.group(1); a = re.search(r'alt="([^"]*)"', tag)
        name = EXTRA_IMG_NAMES.get(bid[:8]) or slug(a.group(1) if a else '')
        base = name; n = 2
        while name in used_names:
            name = f'{base}-{n}'; n += 1
        used_names.add(name)
        imgmap[bid] = f'/img/{name}.jpg'
        shutil.copy(os.path.join(BLOBS, bid + '.jpg'), os.path.join(OUT, 'public', imgmap[bid][1:]))
for p in PAGES:  # bloby poza <img> (np. w CSS)
    for bid in re.findall(r'/_blob/([0-9a-f]+)', load(p)):
        if bid not in imgmap:
            imgmap[bid] = f'/img/{bid[:8]}.jpg'
            shutil.copy(os.path.join(BLOBS, bid + '.jpg'), os.path.join(OUT, 'public', imgmap[bid][1:]))


def fix_imgs(s):
    return re.sub(r'/_blob/([0-9a-f]+)', lambda m: imgmap[m.group(1)], s)


# ---------- style ----------
style_pages = collections.defaultdict(set); page_styles = {}
for p in PAGES:
    t = load(p); h = t[t.index('<helmet>'):t.index('</helmet>')]
    ss = re.findall(r'<style>(.*?)</style>', h, re.S)
    page_styles[p] = ss
    for s in ss:
        style_pages[s].add(p)
shared = []
for p in PAGES:
    for s in page_styles[p]:
        if len(style_pages[s]) >= 13 and s not in shared:
            shared.append(s)

os.makedirs(os.path.join(OUT, 'src/styles'), exist_ok=True)
with open(os.path.join(OUT, 'src/styles/global.css'), 'w', encoding='utf-8') as f:
    f.write('/* Wspólne style ze wszystkich makiet (generowane z makiet, patrz README). */\n')
    f.write('@font-face{font-family:"Plus Jakarta Sans";font-style:normal;font-weight:200 800;font-display:swap;src:url(/fonts/plus-jakarta-sans-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}\n')
    f.write('@font-face{font-family:"Plus Jakarta Sans";font-style:normal;font-weight:200 800;font-display:swap;src:url(/fonts/plus-jakarta-sans-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n')
    f.write('@font-face{font-family:"Caveat";font-style:normal;font-weight:600;font-display:swap;src:url(/fonts/caveat-latin-ext-600.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}\n')
    f.write('@font-face{font-family:"Caveat";font-style:normal;font-weight:600;font-display:swap;src:url(/fonts/caveat-latin-600.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n')
    f.write('.w-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n')
    f.write('.w-form-msg{margin:0;font-size:14px;font-weight:600}\n')
    for s in shared:
        f.write(fix_imgs(s).strip() + '\n')

# ---------- części wspólne ----------
base = load('MiastoTurek')
hs = block(base, r'<header\b', 'header'); header_html = base[hs[0]:hs[1]]
fs = block(base, r'<footer\b', 'footer'); footer_html = base[fs[0]:fs[1]]
footer_html = footer_html.replace('<a class="w-nl" href="/o-mnie" style="color: #ffffff; text-decoration: none; opacity: .9">O mnie</a>', '')
assert '/o-mnie' not in footer_html

os.makedirs(os.path.join(OUT, 'src/components'), exist_ok=True)
with open(os.path.join(OUT, 'src/components/Header.astro'), 'w', encoding='utf-8') as f:
    f.write('''---
// Nagłówek z makiet. `active`: adres pozycji menu do podświetlenia albo "wiecej" (menu Więcej).
interface Props { active?: string | null }
const { active } = Astro.props;
let html = %s;
if (active === 'wiecej') {
  html = html.replace('href="#" aria-haspopup="true" style="', 'href="#" aria-haspopup="true" style="background: #f1f2f7; ');
} else if (active) {
  html = html.replace(`<a class="w-nl" href="${active}" style="`, `<a class="w-nl" href="${active}" aria-current="page" style="background: #f1f2f7; `);
}
---
<Fragment set:html={html} />
''' % js(fix_imgs(header_html)))
with open(os.path.join(OUT, 'src/components/Footer.astro'), 'w', encoding='utf-8') as f:
    f.write('---\n// Stopka z makiet (czerwony blok). Zmiany robimy tylko tutaj.\nconst html = %s;\n---\n<Fragment set:html={html} />\n' % js(fix_imgs(footer_html)))

# FAQ: szablon z jednej strony
ft = load('StronyInternetowe'); s = block(ft, r'<section id="pytania"', 'section'); faq_src = ft[s[0]:s[1]]
details = re.findall(r'<details.*?</details>', faq_src, re.S)
d0 = details[1]
faq_before = faq_src[:faq_src.index(details[0])]
faq_after = faq_src[faq_src.index(details[-1]) + len(details[-1]):]
sum_pre = d0[:d0.index('<span style="flex: 1;')]
sum_pre = sum_pre.replace('<details>', '')
q_open = re.search(r'<span style="flex: 1;[^>]*>', d0).group(0)
mid = d0[d0.index('</span><span class="w-fqp"'):d0.index('<p class="w-fqa"')]
a_open = re.search(r'<p class="w-fqa"[^>]*>', d0).group(0)
h2m = re.search(r'(<h2[^>]*>)(.*?)(</h2>)', faq_before, re.S)
before_a = faq_before[:h2m.start(2)]; before_b = faq_before[h2m.end(2):]
with open(os.path.join(OUT, 'src/components/Faq.astro'), 'w', encoding='utf-8') as f:
    f.write('''---
// Sekcja pytań (FAQ) z makiet. Pytania przychodzą z danych strony; ten sam zestaw idzie do danych FAQPage dla Google.
export interface FaqItem { q: string; a: string }
interface Props { title: string; items: FaqItem[] }
const { title, items } = Astro.props;
const before = %s + title + %s;
const after = %s;
const parts = items.map((it, i) =>
  (i === 0 ? '<details open>' : '<details>') + %s + %s + it.q + %s + %s + it.a + '</p></details>');
const html = before + parts.join('\\n') + after;
---
<Fragment set:html={html} />
''' % tuple(js(fix_imgs(x)) for x in (before_a, before_b, faq_after, sum_pre, q_open, mid, a_open)))

# CTA czerwony
ct = load('StronyInternetowe'); s = block(ct, r'<section style="position: relative; background: #d02424', 'section'); cta_src = ct[s[0]:s[1]]
h2m = re.search(r'(<h2[^>]*>)(.*?)(</h2>)', cta_src, re.S)
pm = re.search(r'(<p style="margin: 0; font-size: 19px[^>]*>)(.*?)(</p>)', cta_src, re.S)
with open(os.path.join(OUT, 'src/components/Cta.astro'), 'w', encoding='utf-8') as f:
    f.write('''---
// Czerwony pas CTA z telefonem. Nie stawiamy go bezpośrednio nad stopką.
interface Props { title: string; text: string }
const { title, text } = Astro.props;
const html = %s + title + %s + text + %s;
---
<Fragment set:html={html} />
''' % (js(cta_src[:h2m.start(2)]), js(cta_src[h2m.end(2):pm.start(2)]), js(cta_src[pm.end(2):])))


def parse_faq(sec):
    h2 = re.search(r'<h2[^>]*>(.*?)</h2>', sec, re.S).group(1)
    items = []
    for d in re.findall(r'<details.*?</details>', sec, re.S):
        q = re.search(r'<span style="flex: 1;[^>]*>(.*?)</span><span class="w-fqp"', d, re.S).group(1)
        a = re.search(r'<p class="w-fqa"[^>]*>(.*?)</p></details>', d, re.S).group(1)
        items.append({'q': q, 'a': a})
    # kontrola: odtworzenie musi dać identyczny HTML
    rebuilt = before_a + h2 + before_b + '\n'.join(
        (('<details open>' if i == 0 else '<details>') + sum_pre + q_open + it['q'] + mid + a_open + it['a'] + '</p></details>')
        for i, it in enumerate(items)) + faq_after
    assert re.sub(r'\s+', '', rebuilt) == re.sub(r'\s+', '', sec), 'FAQ różni się od szablonu'
    return h2, items


def wire_form(html):
    """Formularze: nazwy pól, wysyłka do /api/kontakt, pułapka na boty."""
    def fix(m):
        f = m.group(0)
        f = f.replace('<form ', '<form method="post" action="/api/kontakt" data-kontakt ', 1)
        f = f.replace('<form>', '<form method="post" action="/api/kontakt" data-kontakt>', 1)
        names = iter(['imie', 'kontakt'])
        f = re.sub(r'<input class="w-field" type="text"', lambda _: f'<input class="w-field" type="text" name="{next(names)}" required', f)
        f = f.replace('placeholder="Jak się z Tobą skontaktować"', 'placeholder="Jak się z Tobą skontaktować" autocomplete="on"')
        f = f.replace('<textarea class="w-field"', '<textarea class="w-field" name="wiadomosc" required')
        f = f.replace('<button type="button" class="w-btn', '<button type="submit" class="w-btn')
        f = f.replace('href="#" ', 'href="/polityka-prywatnosci" ').replace('<a href="#"', '<a href="/polityka-prywatnosci"')
        hp = '<input type="hidden" name="temat" value=""><label class="w-sr" aria-hidden="true">Nie wypełniaj<input type="text" name="firma_www" tabindex="-1" autocomplete="off"></label><p class="w-form-msg" role="status" aria-live="polite" hidden></p>'
        return f.replace('</form>', hp + '</form>')
    return re.sub(r'<form\b.*?</form>', fix, html, flags=re.S)


# ---------- strony ----------
faq_schema_note = []
for p, (url, fname, active) in PAGES.items():
    t = load(p)
    w = block(t, r"<div style=\"font-family: 'Plus Jakarta Sans'", 'div')
    wrap_open = re.match(r'<div[^>]*>', t[w[0]:]).group(0)
    body = t[w[0] + len(wrap_open):w[1] - len('</div>')]
    body = body.replace('{{count}}', '60')
    comps = set(['Layout']); front = []

    hs = block(body, r'<header\b', 'header')
    assert hs
    body = body[:hs[0]] + f'<Header active={{{js(active)}}} />' + body[hs[1]:]
    comps.add('Header')
    fs = block(body, r'<footer\b', 'footer')
    body = body[:fs[0]] + '<Footer />' + body[fs[1]:]
    comps.add('Footer')

    faq_items = None
    s = block(body, r'<section id="pytania"', 'section')
    if s:
        h2, faq_items = parse_faq(body[s[0]:s[1]])
        front.append(f'const faqTitle = {js(fix_imgs(h2))};')
        front.append(f'const faq: FaqItem[] = {json.dumps(faq_items, ensure_ascii=False, indent=2)};')
        body = body[:s[0]] + '<Faq title={faqTitle} items={faq} />' + body[s[1]:]
        comps.add('Faq')
    s = block(body, r'<section style="position: relative; background: #d02424', 'section')
    if s:
        sec = body[s[0]:s[1]]
        h2 = re.search(r'<h2[^>]*>(.*?)</h2>', sec, re.S).group(1)
        pp = re.search(r'<p style="margin: 0; font-size: 19px[^>]*>(.*?)</p>', sec, re.S).group(1)
        rebuilt = cta_src[:h2m.start(2)] + h2 + cta_src[h2m.end(2):pm.start(2)] + pp + cta_src[pm.end(2):]
        assert rebuilt == sec, 'CTA różni się od szablonu: ' + p
        front.append(f'const ctaTitle = {js(h2)};\nconst ctaText = {js(pp)};')
        body = body[:s[0]] + '<Cta title={ctaTitle} text={ctaText} />' + body[s[1]:]
        comps.add('Cta')

    body = wire_form(body)
    body = fix_imgs(body)
    # tekst Astro: klamry jako encje (poza naszymi znacznikami komponentów)
    keep = {}
    def protect(m):
        k = f'@@C{len(keep)}@@'; keep[k] = m.group(0); return k
    body = re.sub(r'<(Header|Footer|Faq|Cta) [^>]*/>', protect, body)
    body = esc_astro(body)
    for k, v in keep.items():
        body = body.replace(k, v)
    body = re.sub(r'\n{3,}', '\n\n', body).strip('\n')

    own = [fix_imgs(s) for s in page_styles[p] if s not in shared]
    depth = fname.count('/')
    rel = '../' * (depth + 1)
    title, desc = SEO[p]
    imports = [f"import Layout from '{rel}layouts/Layout.astro';"]
    for c in ['Header', 'Footer', 'Faq', 'Cta']:
        if c in comps:
            imports.append(f"import {c} from '{rel}components/{c}.astro';")
    if faq_items is not None:
        imports[-1] = imports[-1]
        imports.append(f"import type {{ FaqItem }} from '{rel}components/Faq.astro';")
    css = '\n'.join(s.strip() for s in own)
    out = '---\n// Strona wygenerowana z makiety ' + p + '.dc.html. Treść i wygląd zgodne z makietą.\n' + '\n'.join(imports) + '\n'
    out += f'const title = {js(title)};\nconst description = {js(desc)};\n'
    if front:
        out += '\n'.join(front) + '\n'
    out += '---\n'
    out += f'<Layout title={{title}} description={{description}}' + (' faq={faq}' if faq_items is not None else '') + '>\n'
    out += body + '\n</Layout>\n'
    if css:
        out += '\n<style is:global>\n' + css + '\n</style>\n'
    path = os.path.join(OUT, 'src/pages', fname)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(out)
    print(f'{p:20s} -> {url:32s} faq={len(faq_items) if faq_items else 0} css_own={len(own)}')

json.dump(imgmap, open(os.path.join(OUT, 'mapa-obrazkow.json'), 'w'), indent=1)
print('obrazki:', len(imgmap), 'wspólne style:', len(shared))

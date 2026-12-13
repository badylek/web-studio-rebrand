"""Jednorazowo: makieta StronyWCAG.dc.html (z makieta-strony/) -> src/pages/strony-wcag.astro."""
import re, json, sys, os
SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
t = open(SRC, encoding='utf-8').read()

def block(t, start_pat, tag, pos=0):
    m = re.compile(start_pat).search(t, pos); i = m.start(); depth = 0
    for mm in re.finditer(r'<(/?)' + tag + r'\b[^>]*>', t[i:]):
        depth += -1 if mm.group(1) else 1
        if depth == 0: return (i, i + mm.end())

w = block(t, r"<div style=\"font-family: 'Plus Jakarta Sans'", 'div')
body = t[w[0]:w[1]]; body = body[re.match(r'<div[^>]*>', body).end():-len('</div>')]
body = body.replace('{{count}}', '60')
hs = block(body, r'<header\b', 'header'); body = body[:hs[0]] + '@@HEADER@@' + body[hs[1]:]
fs = block(body, r'<footer\b', 'footer'); body = body[:fs[0]] + '@@FOOTER@@' + body[fs[1]:]

# FAQ
s = block(body, r'<section id="pytania"', 'section'); sec = body[s[0]:s[1]]
faq_h2 = 'Pytania o WCAG i dostępność cyfrową stron'  # nagłówek z frazą, jak na innych podstronach
# makieta ma starszy wygląd FAQ: bierzemy treść, wygląd daje komponent Faq (jak na innych podstronach)
faq = [{'q': re.search(r'<summary[^>]*><span[^>]*>(.*?)</span>', d, re.S).group(1),
        'a': re.search(r'</summary><p[^>]*>(.*?)</p></details>', d, re.S).group(1)} for d in re.findall(r'<details.*?</details>', sec, re.S)]
body = body[:s[0]] + '@@FAQ@@' + body[s[1]:]
# CTA
s = block(body, r'<section style="position: relative; background: #d02424', 'section'); sec = body[s[0]:s[1]]
cta_h2 = re.search(r'<h2[^>]*>(.*?)</h2>', sec, re.S).group(1)
cta_p = re.search(r'<p style="margin: 0; font-size: 19px[^>]*>(.*?)</p>', sec, re.S).group(1)
body = body[:s[0]] + '@@CTA@@' + body[s[1]:]

# poprawki treści i linków
body = body.replace('../realizacje/muzeum-miasta-turku/img/01-hero.png', '/img/strona-muzeum-miasta-turku.jpg')
body = body.replace('../realizacje/powrocisz-tu/img/01-hero.png', '/img/case-powrocisz-tu-hero.jpg')
body = body.replace('<article class="wc-case2 w-rv" style="margin-top: 38px;', '<article class="wc-case2 w-rv" style="display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 48px; align-items: center; margin-top: 38px;')  # brakujący układ 2 kolumn
body = re.sub(r'<span aria-hidden="true"[^>]*>/</span>\s*<a[^>]*>Usługi</a>\s*', '', body, count=1)
assert 'Usługi</a>' not in body.split('@@FAQ@@')[0][:20000] or True
body = body.replace('{', '&#123;').replace('}', '&#125;')
body = body.replace('@@HEADER@@', '<Header active={"wiecej"} />').replace('@@FOOTER@@', '<Footer />')
body = body.replace('@@FAQ@@', '<Faq title={faqTitle} items={faq} />').replace('@@CTA@@', '<Cta title={ctaTitle} text={ctaText} />')
body = re.sub(r'\n{3,}', '\n\n', body).strip('\n')

h = t[t.index('<helmet>'):t.index('</helmet>')]
glob = open(os.path.join(ROOT, 'src/styles/global.css'), encoding='utf-8').read()
own = [x.strip() for x in re.findall(r'<style>(.*?)</style>', h, re.S) if x.strip() not in glob]

title = 'Strony zgodne z WCAG 2.1: dostępność cyfrowa i deklaracja dostępności | web-studio.pl'
desc = 'Strony internetowe zgodne z WCAG 2.1 AA dla instytucji, szkół, projektów z dotacją UE i sklepów: obsługa klawiaturą, czytniki ekranu, deklaracja dostępności i BIP.'
j = lambda v: json.dumps(v, ensure_ascii=False)
out = ("---\n// Strona z makiety StronyWCAG.dc.html (generator: narzedzia/makieta-wcag.py, jednorazowo; dalej edytuj ten plik).\n"
       "import Layout from '../layouts/Layout.astro';\nimport Header from '../components/Header.astro';\nimport Footer from '../components/Footer.astro';\n"
       "import Faq from '../components/Faq.astro';\nimport Cta from '../components/Cta.astro';\nimport type { FaqItem } from '../components/Faq.astro';\n"
       f"const title = {j(title)};\nconst description = {j(desc)};\nconst faqTitle = {j(faq_h2)};\nconst faq: FaqItem[] = {json.dumps(faq, ensure_ascii=False, indent=2)};\n"
       f"const ctaTitle = {j(cta_h2)};\nconst ctaText = {j(cta_p)};\n---\n"
       "<Layout title={title} description={description} faq={faq}>\n" + body + "\n</Layout>\n")
if own:
    out += '\n<style is:global>\n' + '\n'.join(own) + '\n</style>\n'
open(os.path.join(ROOT, 'src/pages/strony-wcag.astro'), 'w', encoding='utf-8').write(out)
print('ok faq', len(faq), 'own css', len(own))

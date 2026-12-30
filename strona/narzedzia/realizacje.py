"""Generuje strony realizacji na wzór realizacje/tur-trans-gapsa.astro (te same moduły i style)."""
import re, json, sys, html
import os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'pages') + '/'
WZOR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wzor') + '/'  # wzory ze stylami inline
T = open(WZOR + 'tur-trans-gapsa.astro').read()
R = open(WZOR + 'realizacje.astro').read()

def esc(s):
    return s.replace('{', '&#123;').replace('}', '&#125;')

def svgs(chunk):
    return re.findall(r'<svg.*?</svg>', chunk, re.S)

def sect(name):
    return T.split('<!-- ' + name + ' -->')[1].split('<!-- ')[0]

FRONT_END = T.index('<!-- HERO PODSTRONY -->')
STYLE = T[T.index('<!-- STOPKA -->'):]
CTA = '<!-- MOCNE CTA -->' + sect('MOCNE CTA')
hero, facts, wyz, roz, kor, zob = [sect(n) for n in ['HERO PODSTRONY', 'FIRMA W LICZBACH', 'WYZWANIE', 'ROZWIAZANIE', 'KORZYSCI', 'ZOBACZ TEZ']]

STEP_SVG = svgs(wyz)            # 3 ikony wyzwania
BEN_SVG = svgs(kor)[:4]         # 4 ikony korzyści
ARROW = svgs(kor)[4]
CHECK = re.search(r'<li[^>]*>(<svg.*?</svg>)', roz, re.S).group(1)
CARD_SVG = [s for s in svgs(roz) if 'width="21"' in s][-2:]
CHIP_SVG = svgs(hero)[0]

LBL = 'display: inline-flex; align-items: center; gap: 10px; font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #4a4f6e'
DASH = '<span aria-hidden="true" style="width: 26px; height: 2px; background: #d02424"></span>'

def frame(url, img, alt):
    return ('<span class="w-cs-frame" style="position: relative; z-index: 1; display: flex; flex-direction: column; border-radius: 16px; overflow: hidden; border: 1px solid #e3e5ee; background: #ffffff; box-shadow: 0 30px 60px rgba(21,26,82,.16); "><span aria-hidden="true" style="display: flex; align-items: center; gap: 6px; padding: 10px 14px; background: #f1f2f7; border-bottom: 1px solid #e3e5ee"><span style="width: 9px; height: 9px; border-radius: 50%; background: #d02424"></span><span style="width: 9px; height: 9px; border-radius: 50%; background: #cfd3e2"></span><span style="width: 9px; height: 9px; border-radius: 50%; background: #cfd3e2"></span><span style="margin-left: 10px; padding: 3px 12px; border-radius: 12px; background: #ffffff; font-size: 11px; font-weight: 600; color: #4a4f6e">'
            + url + '</span></span><span style="display: block; aspect-ratio: 1280 / 800; overflow: hidden"><img class="w-img" src="' + img + '" alt="' + alt + '" loading="lazy" style="width: 100%; height: 100%; object-fit: cover; object-position: top; display: block"></span></span>')

def chip(text, red=False):
    bg = 'background: #d02424; color: #ffffff' if red else 'background: #f1f2f7; color: #151a52'
    return f'<span style="display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 20px; {bg}; font-size: 12px; font-weight: 700; white-space: nowrap">{text}</span>'

def build_hero(c):
    meta = ''.join(f'<div style="display: flex; flex-direction: column; gap: 4px; padding: 14px 0; border-top: 1px solid #dcdfec"><span style="font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #4a4f6e">{k}</span><span style="font-size: 15px; font-weight: 700; line-height: 1.45">{v}</span></div>' for k, v in c['meta'])
    meta += f'<div style="display: flex; flex-direction: column; gap: 4px; padding: 14px 0; border-top: 1px solid #dcdfec"><span style="font-size: 11px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #4a4f6e">Adres strony</span><span style="font-size: 15px; font-weight: 700; line-height: 1.45"><a href="{c["url"]}" style="color: #d02424; text-underline-offset: 4px">{c["domain"]}</a></span></div>'
    chips = ''.join(chip(t, i == 0) for i, t in enumerate(c['chips']))
    h = hero
    h = re.sub(r'<span aria-current="page"([^>]*)>[^<]*</span>', lambda m: f'<span aria-current="page"{m.group(1)}>{c["name"]}</span>', h)
    h = re.sub(r'(</span>)Realizacja · [^<]*(</span>\n<h1)', lambda m: m.group(1) + 'Realizacja · ' + c['eyebrow'] + m.group(2), h)
    h = re.sub(r'(<h1[^>]*>).*?(</h1>)', lambda m: m.group(1) + c['h1'][0] + ' <span style="color: #d02424">' + c['h1'][1] + '</span>' + m.group(2), h, flags=re.S)
    h = re.sub(r'(<p style="margin: 0; font-size: 17px; line-height: 1.6; color: #4a4f6e; max-width: 520px">).*?(</p>)', lambda m: m.group(1) + c['lead'] + m.group(2), h)
    h = re.sub(r'(<div class="re-two"[^>]*>).*?(</div>\n</div>\n<div class="w-rv")', lambda m: m.group(1) + meta + m.group(2), h, flags=re.S)
    h = re.sub(r'<span class="w-cs-frame".*?</span></span>\n', lambda m: frame(c['domain'], c['shots'][0][0], c['shots'][0][1]) + '\n', h, count=1, flags=re.S)
    h = re.sub(r'(<span class="re-bob re-chips"[^>]*>).*?(</span>\n<span class="re-bob b2)', lambda m: m.group(1) + chips + m.group(2), h, flags=re.S)
    h = re.sub(r'(<span style="font-size: 15px; font-weight: 800">)[^<]*(</span><span style="font-size: 12px; color: #c9cce0">)[^<]*', lambda m: m.group(1) + c['badge'][0] + m.group(2) + c['badge'][1], h)
    # ikona w plakietce: neutralny znacznik zamiast ciężarówki ze wzoru (pasuje do każdej branży)
    ok = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
    h = re.sub(r'(<span class="re-bob b2.*?)<svg.*?</svg>', lambda m: m.group(1) + ok, h, count=1, flags=re.S)
    return h

def build_facts(c):
    items = ''.join(f'<div style="display: flex; flex-direction: column; gap: 6px; padding: 26px 28px; border-left: 1px solid rgba(255,255,255,.14)"><span style="font-size: 44px; font-weight: 800; letter-spacing: -0.03em; line-height: 1">{n}</span><span style="font-size: 14px; color: #c9cce0">{t}</span></div>' for n, t in c['facts'])
    f = re.sub(r'(<div class="re-facts"[^>]*>).*?(</div>\n</div>\n</section>)', lambda m: m.group(1) + items + m.group(2), facts, flags=re.S)
    return f.replace('Firma klienta w liczbach', c.get('facts_label', 'Firma klienta w liczbach'))

def build_wyz(c):
    steps = ''.join(f'<div class="re-step w-rv" style="display: flex; gap: 18px; align-items: flex-start; padding: 24px; border-radius: 22px; background: #ffffff; border: 1px solid #e3e5ee"><span style="flex: 0 0 auto; font-size: 15px; font-weight: 800; color: #d02424; padding-top: 10px">0{i+1}</span><span style="flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 14px; background: #f1f2f7">{STEP_SVG[i % len(STEP_SVG)]}</span><span style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 18px; font-weight: 800">{a}</span><span style="font-size: 15px; line-height: 1.6; color: #4a4f6e">{b}</span></span></div>' for i, (a, b) in enumerate(c['wyz_steps']))
    w = re.sub(r'(<h2[^>]*>).*?(</h2>)', lambda m: m.group(1) + c['wyz_h2'][0] + ' <span style="color: #d02424">' + c['wyz_h2'][1] + '</span>' + m.group(2), wyz, flags=re.S)
    w = re.sub(r'(<p style="margin: 0; font-size: 17px; line-height: 1.65; color: #4a4f6e">).*?(</p>)', lambda m: m.group(1) + c['wyz_p'] + m.group(2), w)
    w = re.sub(r'(<div style="display: flex; flex-direction: column; gap: 14px">).*?(</div>\n</div>\n</section>)', lambda m: m.group(1) + steps + m.group(2), w, flags=re.S)
    return w

def zz(i, z, domain):
    left = i % 2 == 0
    cols = '0.85fr 1.15fr' if left else '1.15fr 0.85fr'
    lis = ''.join(f'<li style="display: flex; gap: 12px; align-items: flex-start; font-size: 15px; line-height: 1.55">{CHECK}<span>{l}</span></li>' for l in z['li'])
    return (f'<div class="re-zz" style="display: grid; grid-template-columns: {cols}; gap: 64px; align-items: center"><div class="re-zt w-rv" style="order: {1 if left else 2}; display: flex; flex-direction: column; gap: 16px"><span style="font-size: 64px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; color: #dcdfec">0{i+1}</span><h3 style="margin: 0; font-size: 28px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em">{z["h3"]}</h3><p style="margin: 0; font-size: 16px; line-height: 1.65; color: #4a4f6e">{z["p"]}</p><ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px">{lis}</ul></div>'
            f'<div class="re-zi w-rv" style="order: {2 if left else 1}">{frame(z.get("url", domain), z["img"], z["alt"])}</div></div>')

def card(i, cd):
    rows = ''.join(f'<span style="display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-radius: 12px; background: #f1f2f7; font-size: 14px; font-weight: 700">{a}<span style="font-size: 12px; color: #d02424">{b}</span></span>' for a, b in cd['rows'])
    return (f'<div class="re-step w-rv" style="display: flex; flex-direction: column; gap: 14px; padding: 30px; border-radius: 26px; background: #ffffff; border: 1px solid #e3e5ee"><span style="display: flex; align-items: center; justify-content: space-between"><span style="flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 46px; height: 46px; border-radius: 14px; background: #d02424">{CARD_SVG[i]}</span><span style="font-size: 40px; font-weight: 800; color: #dcdfec; line-height: 1">{cd["n"]}</span></span><h3 style="margin: 0; font-size: 22px; line-height: 1.25; font-weight: 800">{cd["h3"]}</h3><p style="margin: 0; font-size: 15px; line-height: 1.6; color: #4a4f6e">{cd["p"]}</p><span style="display: flex; flex-direction: column; gap: 8px; padding-top: 6px">{rows}</span></div>')

def build_roz(c):
    head_end = roz.index('<div class="re-zz"')
    head = roz[:head_end]
    head = re.sub(r'(Rozwiązanie</span><h2[^>]*>).*?(</h2>)', lambda m: m.group(1) + c['roz_h2'] + m.group(2), head)
    head = re.sub(r'(<p style="margin: 0; font-size: 15px; line-height: 1.65; color: #4a4f6e; max-width: 400px">).*?(</p>)', lambda m: m.group(1) + c['roz_p'] + m.group(2), head)
    body = '\n'.join(zz(i, z, c['domain']) for i, z in enumerate(c['zz']))
    cards = '<div class="re-two" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px">' + ''.join(card(i, cd) for i, cd in enumerate(c['cards'])) + '</div>'
    return head + body + '\n' + cards + '\n</div>\n</section>\n'

def build_kor(c):
    bens = ''.join(f'<div class="w-rv" style="display: flex; flex-direction: column; gap: 16px; padding: 28px; border-radius: 24px; background: #1f2566"><span style="display: flex; align-items: center; gap: 12px"><span style="flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 14px; background: #d02424">{BEN_SVG[i]}</span><span class="re-line" style="flex: 1; height: 2px; background: rgba(255,255,255,.18); animation-delay: {0.2*(i+1):.1f}s"></span></span><span style="font-size: 20px; font-weight: 800; line-height: 1.25">{a}</span><span style="font-size: 15px; line-height: 1.6; color: #c9cce0">{b}</span></div>' for i, (a, b) in enumerate(c['ben']))
    k = re.sub(r'(Korzyści dla klienta</span><h2[^>]*>).*?(</h2>)', lambda m: m.group(1) + c['kor_h2'] + m.group(2), kor)
    k = re.sub(r'(<p style="margin: 0; font-size: 15px; line-height: 1.65; color: #c9cce0; max-width: 400px">).*?(</p>)', lambda m: m.group(1) + c['kor_p'] + m.group(2), k)
    k = re.sub(r'(<div class="re-ben"[^>]*>).*?(</div>\n<div class="w-rv")', lambda m: m.group(1) + bens + m.group(2), k, flags=re.S)
    k = re.sub(r'(<span style="font-size: 18px; font-weight: 700; line-height: 1.5; max-width: 760px">).*?(</span><a class="w-btn" href=")[^"]*', lambda m: m.group(1) + c['kor_bar'] + m.group(2) + c['url'], k)
    return k

ALLPAK = re.sub(r'href="[^"]*"', 'href="#"', re.search(r'<a class="re-c k-sk k-b2b w-rv" href="[^"]*".*?</a>', R, re.S).group(0), count=1)
def mini(href, domain, img, alt, tags, name, desc, effect):
    a = ALLPAK.replace('class="re-c k-sk k-b2b w-rv" href="#"', f'class="re-c w-rv" href="{href}"')
    a = a.replace('>kartony-opakowania.pl<', f'>{domain}<').replace('/img/strona-all-pak.webp', img).replace('Zrzut ekranu: strona All-Pak', alt)
    a = a.replace('>Produkcja opakowań<', f'>{tags[0]}<').replace('>Sklep producenta<', f'>{tags[1]}<')
    a = a.replace('>All-Pak<', f'>{name}<').replace('>Sklep producenta opakowań z wyborem rozmiaru, automatyczną wyceną i zapytaniem na wymiar.<', f'>{desc}<')
    return a.replace('>Zamówienia hurtowe bez telefonów i zapytania gotowe do wyceny<', f'>{effect}<')

MINI = {
 'gabinet-brzecki': ('/realizacje/gabinet-brzecki', 'gabinet-brzecki.pl', '/img/case-brzecki-strona.webp', 'Zrzut ekranu: strona gabinetu lek. Krzysztofa Brzęckiego', ['Gabinet lekarski', 'Strona i wizytówki Google'], 'Gabinet lek. Brzęckiego', 'Nowa odsłona strony pulmonologa z dwoma gabinetami, cennikiem i porządkiem w Google.', 'Pacjent zna godziny, cenę i adres, zanim zadzwoni'),
 'wybuchy': ('/realizacje/wybuchy', 'wybuchy.pl', '/img/realizacja-wybuchy.webp', 'Zrzut ekranu: strona Wybuchy.pl', ['Pirotechnika', 'Sklep internetowy'], 'Wybuchy.pl', 'Sklep z pirotechniką: ponad tysiąc produktów, potwierdzenie pełnoletności i płatności online.', 'Opłacone zamówienia przez całą dobę i osobna ścieżka dla hurtu'),
 'all-pak': ('/realizacje/all-pak', 'kartony-opakowania.pl', '/img/strona-all-pak.webp', 'Zrzut ekranu: strona All-Pak', ['Produkcja opakowań', 'Sklep producenta'], 'All-Pak', 'Sklep producenta opakowań z wyborem rozmiaru, automatyczną wyceną i zapytaniem na wymiar.', 'Zamówienia hurtowe bez telefonów i zapytania gotowe do wyceny'),
 'powrocisz-tu': ('/realizacje/powrocisz-tu', 'powrocisztu.pl', '/img/strona-powrocisz-tu-2.webp', 'Zrzut ekranu: strona Powrócisz Tu', ['Gastronomia', 'Zamówienia online'], 'Spółdzielnia Powrócisz Tu', 'Strona spółdzielni z zamawianiem dań dnia i dostawą liczoną według odległości.', 'Menu, ceny i koszt dowozu widoczne od razu przy zamówieniu'),
 'andmore-travel': ('/realizacje/andmore-travel', 'andmore.pl', '/img/strona-andmore-travel-2.webp', 'Zrzut ekranu: strona Andmore Travel', ['Turystyka', 'Rezerwacje online'], 'Andmore Travel', 'Katalog wyjazdów i rezerwacje online z dodatkami, ubezpieczeniem i wpłatą zaliczki.', 'Rezerwacje z zaliczką przez całą dobę, bez papierowych umów'),
 'rzepecka-andrzejak': ('/realizacje/rzepecka-andrzejak', 'rzepecka-andrzejak.pl', '/img/strona-glowna-katarzyny-rzepeckiej-andrzejak.webp', 'Zrzut ekranu: strona Katarzyny Rzepeckiej-Andrzejak', ['Samorząd', 'Automatyzacja AI'], 'Katarzyna Rzepecka-Andrzejak', 'Strona radnej, na którą wpisy i zdjęcia z Facebooka trafiają automatycznie.', 'Aktualności na stronie bez ręcznego przepisywania wpisów'),
 'tur-trans-gapsa': ('/realizacje/tur-trans-gapsa', 'turtrans.eu', '/img/strona-tur-trans-gapsa-hero.webp', 'Zrzut ekranu: strona Tur-Trans-Gapsa', ['Transport', 'Strona w 3 językach'], 'Tur-Trans-Gapsa', 'Strona firmy transportowej w trzech językach z szybką wyceną ładunku i rekrutacją kierowców.', 'Kompletne zapytania o transport, także od firm z zagranicy'),
 'protex-poland': ('/realizacje/protex-poland', 'protex.net.pl', '/img/strona-protex-poland.webp', 'Zrzut ekranu: strona Protex Poland', ['Przemysł', 'Strona B2B'], 'Protex Poland', 'Trójjęzyczna strona producenta filtrów i tkanin filtracyjnych z formularzami doboru technicznego.', 'Parametry techniczne w pierwszym zapytaniu, także od firm z zagranicy'),
 'daw-med': ('/realizacje/daw-med', 'daw-med.pl', '/img/strona-daw-med-2.webp', 'Zrzut ekranu: strona Daw-Med', ['Protetyka słuchu', 'Strona WordPress'], 'Daw-Med', 'Strona gabinetu aparatów słuchowych z cennikiem, informacjami o refundacji i zapisem online.', 'Pacjenci z Google szukający informacji o refundacji'),
 'klinika-estetika': ('/realizacje/klinika-estetika', 'estetika.net.pl', '/img/strona-klinika-estetika.webp', 'Zrzut ekranu: strona Klinika Estetika', ['Stomatologia', 'Strona kliniki'], 'Klinika Estetika', 'Strona dwóch gabinetów dentystycznych z pełnym cennikiem, metamorfozami i zespołem lekarzy.', 'Pacjent poznaje ceny, lekarzy i efekty leczenia, zanim zadzwoni'),
 'medicus-turek': ('/realizacje/medicus-turek', 'medicus-turek.pl', '/img/case-medicus-turek-hero.webp', 'Zrzut ekranu: strona Przychodni Medicus', ['Przychodnia lekarska', 'Strona przychodni'], 'Przychodnia Medicus', 'Strona przychodni rodzinnej z kartami lekarzy, spisem bezpośrednich telefonów i opisem poradni.', 'Pacjent od razu trafia na właściwy numer do lekarza, rejestracji lub pracowni'),
 'trychologia-turek': ('/realizacje/trychologia-turek', 'trychologia-turek.pl', '/img/strona-trychologia-turek.webp', 'Zrzut ekranu: strona Trychologia Turek', ['Zdrowie i uroda', 'Strona gabinetu'], 'Trychologia Turek', 'Gabinet trychologii z opisami problemów skóry głowy, cennikiem i rezerwacją online.', '1. miejsce w Google i zapisy online przez całą dobę'),
 'm-way-transport': ('/realizacje/m-way-transport', 'm-way.pl', '/img/strona-m-way-transport.webp', 'Zrzut ekranu: strona M-way Transport', ['Transport', 'Asystent AI'], 'M-way Transport', 'Strona firmy transportowej z asystentem AI, dokumentami do pobrania i kontaktem prosto do spedytorów.', 'Asystent AI odpowiada o każdej porze, a licencje i polisy są do pobrania od ręki'),
 'dawicki-stomatologia': ('/realizacje/dawicki-stomatologia', 'dawicki-dentysta.pl', '/img/strona-dawicki-stomatologia.webp', 'Zrzut ekranu: strona Dawicki Stomatologia', ['Stomatologia', 'Strona i wizytówki Google'], 'Dawicki Stomatologia', 'Strona dwóch gabinetów dentystycznych spójna z ich wizytówkami Google.', 'Telefony z Google prosto do właściwego gabinetu'),
 'getriebe-expert-kfz': ('/realizacje/getriebe-expert-kfz', 'getriebeexpertkfz.de', '/img/strona-getriebe-expert-kfz.webp', 'Zrzut ekranu: strona Getriebe Expert KFZ', ['Motoryzacja', 'Wizytówka Google i opinie'], 'Getriebe Expert KFZ', 'Strona warsztatu skrzyń biegów w Niemczech, połączona z wizytówką Google i opiniami.', 'Większość nowych klientów przychodzi z Google'),
 'habe-logistics': ('/realizacje/habe-logistics', 'habe.com.pl', '/img/strona-habe-logistics.webp', 'Zrzut ekranu: strona HaBe Logistics', ['Logistyka', 'Wycena ładunków'], 'HaBe Logistics', 'Strona firmy spedycyjnej z szybką wyceną ładunków i strefą dla przewoźników.', 'Wyceny i zgłoszenia przewoźników prosto ze strony'),
 'muzeum-miasta-turku': ('/realizacje/muzeum-miasta-turku', 'muzeum.turek.pl', '/img/strona-muzeum-miasta-turku.webp', 'Zrzut ekranu: strona Muzeum Miasta Turku', ['Instytucja kultury', 'Dostępność WCAG'], 'Muzeum Miasta Turku', 'Serwis muzeum zgodny z WCAG, z przewodnikiem po wystawach i stałą opieką techniczną.', 'Strona dostępna dla każdego, a treści publikuje zespół muzeum'),
 'przedszkole-5-turek': ('/realizacje/przedszkole-5-turek', 'przedszkole5.turek.pl', '/img/strona-przedszkole5.webp', 'Zrzut ekranu: strona Przedszkola nr 5 w Turku', ['Edukacja', 'WCAG'], 'Przedszkole nr 5 w Turku', 'Strona przedszkola samorządowego z aktualnościami, rekrutacją i ułatwieniami dostępu.', 'Rodzice na bieżąco z życiem przedszkola'),
}

def build_zob(c):
    z = re.sub(r'(Zobacz też</span><h2[^>]*>).*?(</h2>)', lambda m: m.group(1) + c['zob_h2'] + m.group(2), zob)
    cards = ''.join(mini(*MINI[s]) for s in c['zob'])
    return re.sub(r'(<div class="re-grid"[^>]*>).*?(</div>\n</section>)', lambda m: m.group(1) + cards + m.group(2), z, flags=re.S)

def page(slug, c):
    front = T[:FRONT_END]
    front = front.replace('Strona wygenerowana z makiety RealizacjaWzor.dc.html. Treść i wygląd zgodne z makietą.', 'Strona realizacji zbudowana na module RealizacjaWzor (generator: narzedzia/realizacje.py).')
    front = re.sub(r'const title = ".*?";', 'const title = ' + json.dumps(c['title'], ensure_ascii=False) + ';', front)
    front = re.sub(r'const description = ".*?";', 'const description = ' + json.dumps(c['description'], ensure_ascii=False) + ';', front)
    out = (front + '<!-- HERO PODSTRONY -->' + esc(build_hero(c)) + (('<!-- FIRMA W LICZBACH -->' + esc(build_facts(c))) if c.get('facts') else '') + '<!-- WYZWANIE -->' + esc(build_wyz(c))
           + '<!-- ROZWIAZANIE -->' + esc(build_roz(c)) + '<!-- KORZYSCI -->' + esc(build_kor(c)) + '<!-- ZOBACZ TEZ -->' + esc(build_zob(c)) + esc(CTA) + STYLE)
    open(ROOT + f'realizacje/{slug}.astro', 'w').write(out)
    print('ok', slug, len(out))

if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from realizacje_dane import CASES
    for slug, c in CASES.items():
        page(slug, c)
    # style inline ze wzoru -> klasy w src/styles/elementy.css
    import subprocess
    subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'style-do-klas.mjs')], check=True)

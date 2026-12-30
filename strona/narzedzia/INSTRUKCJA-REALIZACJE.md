# Instrukcja: nowe strony realizacji (dla asystenta AI)

Zadanie: dodać brakujące podstrony realizacji w `strona/src/pages/realizacje/` dokładnie tak, jak zrobione są już istniejące (np. `wybuchy`, `all-pak`, `andmore-travel`). **Nie piszesz stron ręcznie.** Dopisujesz treść do pliku z danymi i uruchamiasz generator.

## Do zrobienia

Na liście `/realizacje` te karty nie mają jeszcze własnej podstrony (link `href="#"`):

| slug (adres) | Firma | Źródło treści |
|---|---|---|
| `m-way-transport` | M-way Transport (m-way.pl), asystent AI | `realizacje/m-way*/opis.md` |
| `muzeum-miasta-turku` | Muzeum Miasta Turku (muzeum.turek.pl), WCAG | `realizacje/muzeum*/opis.md` |
| `klinika-estetika` | Klinika Estetika | `realizacje/estetika*/opis.md` |
| `dawicki-stomatologia` | Dawicki Stomatologia | `realizacje/dawicki*/opis.md` |
| `daw-med` | Daw-Med (protetyka słuchu) | `realizacje/daw-med*/opis.md` |
| `trychologia-turek` | Trychologia Turek | `realizacje/trychologia*/opis.md` |
| `habe-logistics` | HaBe Logistics | `realizacje/habe*/opis.md` |
| `getriebe-expert-kfz` | Getriebe Expert KFZ | `realizacje/getriebe*/opis.md` |

Zrób **po jednej realizacji naraz**: dane, generator, build, sprawdzenie. Dopiero potem następna.

## Pliki

- `strona/narzedzia/realizacje_dane.py`: słownik `CASES`. Tu dopisujesz treść.
- `strona/narzedzia/realizacje.py`: generator. Bierze moduły z `realizacje/tur-trans-gapsa.astro` i tworzy z `CASES` pliki `.astro`. W nim jest też słownik `MINI` (małe karty w sekcji „Zobacz też”).
- `realizacje/<folder>/opis.md` i zrzuty ekranu w folderze głównym projektu: źródło faktów.

## Krok po kroku

1. **Przeczytaj** `opis.md` danej firmy i jeden gotowy wpis w `realizacje_dane.py` (np. `CASES['wybuchy']`). Skopiuj jego strukturę 1:1. Wszystkie pola są wymagane:
   - `title`, `description` (do 160 znaków), `name`, `eyebrow`, `url`, `domain`
   - `h1` = (część granatowa, część czerwona)
   - `lead`, `meta` (3 pary: Branża, Zakres, trzecia dowolna)
   - `shots` (1 zrzut hero), `chips` (4 krótkie etykiety), `badge` (tytuł, podpis)
   - `facts` **opcjonalne**: 4 liczby z podpisem, tylko gdy są naprawdę mocne (wynik, skala, ocena w Google, lata współpracy). Liczenie elementów strony („9 kart lekarzy”, „19 numerów”, „4 priorytety”) to słaby fakt: wtedy **usuń `facts` i `facts_label`**, a sekcja liczb zniknie. Lepiej mniej, a lepiej.
   - `wyz_h2` (2 części), `wyz_p`, `wyz_steps` (3 pary)
   - `roz_h2`, `roz_p`, `zz` (3 bloki: h3, p, li ×3, img, alt, opcjonalnie url), `cards` (2 karty: n '04'/'05', h3, p, rows ×2)
   - `kor_h2`, `kor_p`, `ben` (4 pary), `kor_bar`
   - `zob_h2`, `zob` (3 slugi z `MINI`)
2. **Zrzuty ekranu**: zapisz jako WebP (szer. max 1400 px, jakość ok. 78) w `strona/public/img/` z nazwą `case-<slug>-<co-widac>.webp`, np. `case-daw-med-hero.webp`. W Pythonie: `Image.open(src).convert('RGB').save(dst, 'WEBP', quality=78)`. Bez JPG i PNG.
3. **Dopisz firmę do `MINI`** w `realizacje.py` (ten sam format co inne wpisy), żeby mogła się pojawiać w „Zobacz też”.
4. **Uruchom** z folderu `strona`:
   ```
   python narzedzia/realizacje.py   # na końcu sam zamienia style inline na klasy (potrzebny node i npm install)
   npm run build
   ```
   Build musi skończyć się bez błędów.
5. **Podepnij link** na liście: w `src/pages/realizacje.astro` w karcie tej firmy zamień `href="#"` na `href="/realizacje/<slug>"`. Jeśli firma jest na stronie `src/pages/branze.astro` (tablica `branze`, pole `realizacje`), dopisz tam `href: '/realizacje/<slug>'`.
6. **Sprawdź** w `npm run dev`: http://localhost:4321/realizacje/<slug>, na komputerze i na wąskim oknie (telefon). Wszystkie obrazki się ładują, jest dokładnie jeden H1, nic nie wychodzi poza ekran.

## Zasady treści (obowiązkowe)

- **H1** mówi, co klient zyskał, a nie wylicza moduły strony. Wzór: „Nazwa: efekt dla klientów firmy”, np. „Przychodnia Medicus: pacjent od razu trafia do właściwego gabinetu”, „Klinika Estetika: pacjent zna ceny i lekarzy, zanim zadzwoni do gabinetu”. Źle: „karty lekarzy z bezpośrednim kontaktem i opisem poradni”.
- Nie wciskaj liczb do nagłówków i list („Karty 9 lekarzy”, „Spis 19 numerów”, „10 działów”). Liczba tylko wtedy, gdy coś znaczy dla klienta.
- Krócej: lead do 2 zdań, opisy kroków i korzyści po 1 zdaniu.

- Po polsku, spokojny, strategiczny ton. Sprzedajemy **efekty dla klienta** (zapytania, zapisy, zamówienia, klienci z Google, mniej telefonów), nie „ładną i szybką stronę”.
- Bez żargonu: zamiast „GA4”, „SEO”, „CMS” pisz Google, wyszukiwarka, „klient sam dodaje wpisy”. Wyjątek: WordPress wolno nazywać wprost.
- **Tylko fakty z opis.md.** Nie wymyślaj liczb, wyników ani funkcji. Jeśli brakuje liczby do `facts`, użyj faktu opisowego (np. rok startu, liczba działów oferty).
- Nie pisz: „oddzwaniam”, „odpowiadam w 1 dzień”, „pracuję wieczorami”, „wycena przed pracą”, „nie znikam”, liczby języków jako zalety („4 języki”).
- Bez list miast w tekście. Nie powtarzaj tego samego hasła w kilku miejscach strony.
- Nagłówki H2 mają mieć sens same, bez etykiety nad nimi, i brzmieć profesjonalnie. Nie infantylnie („Ceny zgadzają się same” odpada).
- Jedna realizacja to jeden z wielu przykładów, nie „moja jedyna praca”.
- Teksty równoległe (kroki, korzyści) podobnej długości.
- Nie podawaj prywatnego adresu domowego ani danych pacjentów.

## Zasady wyglądu

- Nie zmieniaj generatora, stylów ani modułów. Wygląd ma być identyczny jak w istniejących realizacjach.
- Kolory tylko granat `#151a52` i czerwień `#d02424`. Font Plus Jakarta Sans.

## Na koniec

- Zapisz commit na gałęzi `strona-astro`, np. `Realizacja: Daw-Med`, i wypchnij (`git push`). Cloudflare sam opublikuje stronę po kilku minutach.
- Nie scalaj do `main` i nie ruszaj DNS ani ustawień Cloudflare.

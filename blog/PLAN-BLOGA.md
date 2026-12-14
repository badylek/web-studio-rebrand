# Blog web-studio.pl: plan na start

14.12.2026 · na podstawie: fraz z DataForSEO (10–13.12), wyników Google i „Podobnych pytań” z 14.12 (ScraperAPI, Google.pl), oferty z maili.

## Werdykt

Blog z prawdziwymi przypadkami ma sens. Lokalne frazy („strony internetowe turek”) mają po 10–20 wyszukiwań miesięcznie, więc ruchu z nich nie będzie dużo. Ruch dadzą pytania z problemem („wirus na stronie wordpress”, „maile trafiają do spamu”, „ile kosztuje strona”), a lokalność wnosi sam przypadek: „gabinet z Turku”, „szkoła z powiatu”. Taki wpis buduje zaufanie, wzmacnia podstrony usług linkami i daje materiał do wizytówki Google i Facebooka.

Ważny sygnał z 14.12: konkurencja już tak pisze. Na „wirus na stronie wordpress” w top 10 jest wpis „Wirus na WordPress wraca po usunięciu? Case study” (kamikstudio.pl, wrzesień 2026), a na przejęcie strony „Jak zmienić wykonawcę strony i zachować firmową pocztę?” (sprzed 4 dni). Format działa, ale trzeba mieć konkret, którego oni nie mają: prawdziwy przypadek z okolicy.

Nazwa w menu: **Poradnik** albo **Z praktyki** (nie „blog”, nie „case study”: „case study” ma ~0 wyszukiwań). Adres: `/poradnik/<slug>`.

## Klastry fraz

Liczby: wyszukiwania miesięcznie w Polsce (DataForSEO, grudzień 2026). „PAA” = pytanie widoczne w Google w „Podobnych pytaniach” 14.12 (popyt jest, liczby brak).

| Klaster | Frazy i pytania z Google | Wpis linkuje do |
| --- | --- | --- |
| **Wirusy i bezpieczeństwo** | usuwanie wirusów ze strony (50); PAA: „Jak usunąć wirusa ze strony internetowej?”, „Jak zabezpieczyć stronę WordPress?” | /opieka-nad-strona |
| **Awarie WordPressa** | aktualizacja wordpress (140); „błąd krytyczny na stronie” (wyniki głównie po angielsku, czyli luka); PAA: „Jak zrobić kopię zapasową WordPress?” | /opieka-nad-strona |
| **Przeprowadzki i przejęcia** | migracja strony wordpress (30); PAA: „Jak przenieść stronę na inny hosting?”, „Jak sprawdzić, gdzie mam domenę?”, „Jak przetransferować domenę?” | /opieka-nad-strona |
| **Poczta firmowa** | PAA: „Czemu maile trafiają do spamu?”, „Dlaczego ktoś wysyła e-maile z mojego adresu?”, „Jak rozpoznać fałszywego maila?” | /opieka-nad-strona, /kontakt |
| **Koszty** | strona internetowa cena (880), ile kosztuje sklep internetowy (260); PAA: „Ile kosztuje miesięczne utrzymanie strony?”, „Ile kosztuje strona w 2026?”, „Ile kosztuje odnowienie domeny?” | /strony-internetowe, /sklepy-internetowe |
| **Widoczność w Google** | PAA: „Czemu moja strona nie wyświetla się w Google?”, „Dlaczego moja wizytówka Google się nie wyświetla?”, „Jak odzyskać dostęp do wizytówki Google?” | /wizytowka-google |
| **Sklepy i rezerwacje** | system rezerwacji online (260), sklep woocommerce (260) | /sklepy-internetowe |
| **WCAG** | deklaracja dostępności (590, szczyt w marcu), audyt wcag (260) | /strony-wcag |
| **Lokalne** | strony internetowe konin (210), koło (50), turek (10–20) | strony miast (tylko link z wpisu, bez list miast w treści) |

## Pierwsze 14 wpisów

Kolejność = najpierw to, co ma popyt i masz gotowy przypadek z maili. Długość 500–900 słów.

| # | Tytuł roboczy | Fraza / pytanie | Przypadek (z maili) | Podstrona |
| --- | --- | --- | --- | --- |
| 1 | Wirus na stronie szkoły: jak go znalazłem i co zrobić, żeby nie wrócił | usuwanie wirusów ze strony | odwirusowanie strony szkoły, raport dla dyrekcji | /opieka-nad-strona |
| 2 | „Na stronie wystąpił błąd krytyczny”. Co się stało i jak to naprawiłem w godzinę | wordpress błąd krytyczny | aktualizacja PHP/wtyczki po zgłoszeniu hostingu | /opieka-nad-strona |
| 3 | Maile z firmy lądują w spamie. Trzy wpisy w DNS, które to zmieniły | czemu maile trafiają do spamu | uwierzytelnienie domeny do MailerLite, poczta nie dochodzi | /opieka-nad-strona |
| 4 | Przeniesienie strony i poczty od innej firmy bez przerwy w działaniu | jak przenieść stronę na inny hosting | przenosiny z nazwa.pl / home.pl z pocztą i bazą | /opieka-nad-strona |
| 5 | Przejąłem stronę po poprzedniej firmie. Lista rzeczy, które trzeba odebrać | przejęcie strony, kod authinfo | strony „w spadku”, także na nietypowym systemie | /opieka-nad-strona |
| 6 | Ile kosztuje strona internetowa dla małej firmy w 2026 (z prawdziwymi kwotami) | strona internetowa cena (880) | przedziały z Twoich realizacji, bez nazw klientów | /strony-internetowe |
| 7 | Ile naprawdę kosztuje utrzymanie strony rocznie: domena, serwer, poczta, opieka | ile kosztuje utrzymanie strony | odnowienia, jedna faktura | /opieka-nad-strona |
| 8 | Lekarka straciła wizytówkę Google przez ZnanyLekarz. Jak ją odzyskaliśmy | jak odzyskać wizytówkę Google | przypadek lekarki (zanonimizowany) | /wizytowka-google |
| 9 | Strony nie ma w Google, choć działa od miesięcy. 5 przyczyn, które widzę najczęściej | czemu strona nie wyświetla się w Google | noindex po starcie, brak Search Console | /strony-internetowe |
| 10 | „Nic nie klikaj”: jak rozpoznaję fałszywe maile i faktury, które dostają klienci | jak rozpoznać fałszywego maila | prośby klientów o ocenę maili | /opieka-nad-strona |
| 11 | Rezerwacje bez drogiego systemu: formularz połączony z Kalendarzem Google | system rezerwacji online (260) | wynajem/eventy, zgłoszenie od razu w telefonie | /sklepy-internetowe |
| 12 | Klient zapłacił, a zamówienia nie ma. Diagnoza sklepu WooCommerce | sklep woocommerce (260) | płatność bez zamówienia, brak potwierdzeń | /sklepy-internetowe |
| 13 | Deklaracja dostępności i WCAG: co musi mieć strona instytucji | deklaracja dostępności (590) | muzeum, spółdzielnia | /strony-wcag (opublikować przed marcem) |
| 14 | Reklama na Facebooku za 900 zł: ile kosztowało jedno zapytanie | reklama na facebooku dla małej firmy | kampania z małym budżetem, uczciwe oczekiwania | /reklamy |

Kolejne tematy zbieraj na bieżąco: każde zgłoszenie klienta, które zajęło Ci ponad godzinę, to kandydat na wpis.

## Szablon wpisu

Ten sam układ za każdym razem, żeby pisanie zajmowało 1–1,5 h.

1. **Tytuł** = problem słowami klienta (tak, jak by to wpisał w Google).
2. **W skrócie** (3 zdania): co się stało, co zrobiłem, efekt. Google i AI chętnie to cytują.
3. **Sytuacja**: kto (branża, okolica, bez nazwy, jeśli brak zgody), jaki objaw, co klient widział.
4. **Diagnoza**: co sprawdziłem i co było przyczyną. 1–2 zrzuty ekranu (zamazane dane).
5. **Rozwiązanie**: kroki prostym językiem. Bez żargonu, a jeśli termin jest konieczny, wyjaśniony w nawiasie.
6. **Efekt**: liczba albo fakt (strona działa od X dni, maile dochodzą, 0 nowych infekcji).
7. **Co możesz zrobić sam**: 3–5 punktów dla czytelnika. To daje ruch z Google.
8. **Kiedy warto zlecić**: jedno zdanie + link do podstrony usługi. Bez nachalnego CTA.
9. **FAQ** (2–3 pytania z „Podobnych pytań” Google), z danymi FAQPage jak na podstronach.

Metadane w pliku wpisu: tytuł SEO (do 60 znaków), opis (do 155), data, kategoria (klaster), podstrona docelowa, „zanonimizowany: tak/nie”.

## Zasady anonimizacji

- Przy anonimizacji: tylko branża + okolica („gabinet stomatologiczny z powiatu tureckiego”), bez nazwy, adresu, domeny i nazwisk.
- Zrzuty: zamaż domenę, logo, maile, telefony, nazwy plików z nazwą firmy, adresy IP.
- Nie podawaj szczegółów, po których łatwo rozpoznać firmę w małym mieście (rzadka branża + konkretna ulica).
- Domyślnie z nazwą i linkiem do klienta (decyzja Marcina, 14.12): to naturalna referencja. Anonimizujemy tylko przypadki wrażliwe; o tym decyduje Marcin przy każdym wpisie.
- Nie publikuj kodu złośliwego skryptu w całości, haseł, kluczy, nazw baz danych ani luk, które jeszcze nie są załatane.
- Instytucje publiczne: lepiej z nazwą i zgodą (to dobra referencja), ale treść do akceptacji przed publikacją.
- Kwoty: przedziały albo „od…”, bez cen konkretnego klienta.
- Ze zgodą: wpis może linkować do realizacji na /realizacje. Zgodę wystarczy mailem („Czy mogę opisać, jak rozwiązaliśmy…?”).

## Rytm publikacji

- **2 wpisy miesięcznie** (np. 1. i 3. tydzień). Przy 8–12 h tygodniowo to ok. 3 h miesięcznie.
- Pierwsze 3 wpisy przed startem promocji bloga, żeby strona nie była pusta.
- Marzec: wpis o deklaracji dostępności opublikowany najpóźniej w lutym.
- Każdy wpis: skrót na wizytówce Google (aktualność) + Facebook, link z podstrony usługi do wpisu.
- Raz na kwartał: Search Console → które wpisy mają wyświetlenia, ale mało kliknięć, i poprawka tytułów.
- Workflow: notatka po zgłoszeniu (3 zdania w pliku) → szkic z AI wg szablonu → Twoja korekta 20 min → publikacja.

## Technicznie (Astro)

- Kolekcja treści `src/content/poradnik/*.md` (Markdown z metadanymi), strona listy `/poradnik` i szablon wpisu w obecnym stylu.
- Dane strukturalne: BlogPosting + FAQPage, autor Marcin Badyński.
- Link „Poradnik” w menu „Więcej” i w stopce; na podstronach usług blok „Z praktyki” z 2–3 wpisami z tego samego klastra.

## Uwaga o danych

Apify nie był dostępny w tym środowisku (sieć blokuje apify.com, brak tokena), więc zamiast podpowiedzi autouzupełniania użyłem wyników Google i „Podobnych pytań” przez ScraperAPI. Jeśli chcesz pełne podpowiedzi (a–z) z aktora `automation-lab/google-autocomplete-scraper`, trzeba dodać apify.com do ustawień sieci i token Apify.

# Mapa strony web-studio.pl (Astro): co gdzie jest

Stan: 13.12.2026. Strona działa na **https://www.web-studio.pl** (Cloudflare Pages).
Czytaj razem z `../CLAUDE.md` (zasady treści i wyglądu).

## Jak to działa

- Kod w repo `badylek/web-studio-rebrand`, folder `strona/`, gałąź **`strona-astro`**.
- Każdy `git push` na `strona-astro` = automatyczna publikacja na Cloudflare Pages (2–3 min). Nie ma panelu admina ani WordPressa: treść zmienia się w plikach.
- Lokalnie: `cd strona`, `npm install`, `npm run dev` → http://localhost:4321. Przed pushem zawsze `npm run build` (musi przejść bez błędów).
- Kopie: folder lokalny `C:\Users\Marcin\web-studio-rebrand\strona\` (główny) i `/mnt/project-files/strona/` (projekt Claude).

## Gdzie zmienić…

| Co | Plik |
|---|---|
| Telefon, e-mail, NIP, REGON, GTM, dane do Google (schema) | `src/data/firma.ts` |
| Menu górne (także „Więcej” i menu mobilne) | `src/components/Header.astro` |
| Stopka (usługi, miasta, linki dolne) | `src/components/Footer.astro` |
| Czerwony pas z telefonem (CTA) | `src/components/Cta.astro`, tytuł i tekst ustawia każda strona (`ctaTitle`, `ctaText`) |
| Pytania FAQ | na górze każdej strony tablica `faq`; wygląd w `src/components/Faq.astro` (ze zdjęciem `marcin-badynski-faq.webp`) |
| Baner cookies | `src/components/Cookies.astro` |
| Pływający przycisk kontaktu (prawy dolny róg: telefon, Messenger, WhatsApp, formularz) | `src/components/KontaktSzybki.astro`; numery i linki w `firma.ts` (`whatsapp`, `messenger`); zdarzenia `kontakt_otwarty` i `kontakt_klik` (parametr `kanal`) |
| `<head>`, tytuły, opisy, OG, schema, GTM i zgody | `src/layouts/Layout.astro` (tytuł i opis ustawia strona: `const title`, `const description`) |
| Style: spis wszystkich plików CSS (jeden wspólny arkusz po buildzie) | `src/styles/main.css` |
| Wspólne style, animacje, formularz | `src/styles/global.css` |
| Style nagłówka, FAQ, cookies i przycisku kontaktu | `src/styles/komponenty.css` |
| Style jednej podstrony (np. hero na głównej: `index.css`) | `src/styles/strony/<strona>.css`; wspólne dla wielu podstron: `podstrony.css`, `miasta.css`; Aplikacje i Automatyzacje: `uslugi.css`, zakładki: `src/scripts/zakladki.ts` |
| Styl pojedynczego elementu (klasy `s-*`) | `src/styles/elementy.css` |
| Działanie formularza w przeglądarce (komunikaty, panel „Dziękuję”) | `src/scripts/formularz.ts` |
| Wysyłka maila z formularza | `functions/api/kontakt.js` (Resend; zmienne w Cloudflare: `RESEND_API_KEY`, `KONTAKT_TO`, `KONTAKT_FROM`) |
| Przekierowania starych adresów (301) | `public/_redirects` |
| Nagłówki cache i bezpieczeństwa | `public/_headers` |
| Zdjęcia | `public/img/` (tylko **.webp**, max 1400 px; wyjątek: `marcin-badynski-web-studio-pl.jpg` do podglądu w Facebooku) |
| Fonty | `public/fonts/` (Plus Jakarta Sans, Caveat tylko do odręcznego dopisku w hero) |

## Strony (`src/pages/` → adres)

| Plik | Adres |
|---|---|
| `index.astro` | `/` strona główna |
| `strony-internetowe.astro` | `/strony-internetowe` |
| `sklepy-internetowe.astro` | `/sklepy-internetowe` |
| `automatyzacje-ai.astro` | `/automatyzacje-ai`; zastosowania AI (zakładki), programy i kroki w tablicach na górze pliku; zdjęcia `automatyzacja-*.webp` z Magnific; liczby na ekranach są przykładowe. Strona jest przebudowana ręcznie: nie generuj jej ponownie z makiety |
| `aplikacje-dla-firm.astro` | `/aplikacje-dla-firm` (menu Więcej, pierwsza pozycja; też stopka i karta 07 na głównej); branże, integracje i kroki w tablicach na górze pliku, kafle problemów w sekcji PROBLEMY; zdjęcia `aplikacja-*.webp` z Magnific; zrzuty CRM mają dane przykładowe |
| `opieka-nad-strona.astro` | `/opieka-nad-strona` (menu Więcej) |
| `reklamy.astro` | `/reklamy` (menu Więcej) |
| `wizytowka-google.astro` | `/wizytowka-google` (menu Więcej) |
| `strony-wcag.astro` | `/strony-wcag` (menu Więcej) |
| `szkolenia.astro` | `/szkolenia` (menu Więcej, ostatnia pozycja); tematy i formy w tablicach na górze pliku, zdjęcie w stałej `FOTO` |
| `realizacje.astro` | `/realizacje` lista realizacji |
| `realizacje/*.astro` | `/realizacje/<firma>`, generowane, patrz niżej |
| `branze.astro` | `/branze` (link w dolnym pasku stopki i z sekcji Branże na głównej); treść w tablicy `branze` na górze pliku |
| `strony-internetowe-turek/konin/kolo.astro` | strony miast, tylko w stopce |
| `kontakt.astro` | `/kontakt` |
| `umow-rozmowe.astro` | `/umow-rozmowe` (rezerwacja: osadzony harmonogram z Kalendarza Google; link z wizytówki Google z UTM; link z hero na /kontakt) |
| `polityka-prywatnosci.astro` | `/polityka-prywatnosci` (z sekcją `#cookies`) |
| `404.astro` | strona błędu |

Większość stron to HTML z makiet: zmieniasz tekst bezpośrednio w pliku. Szukaj po treści (Ctrl+F), nie przebudowuj układu.

**Bez stylów inline.** Nie dodawaj `style="..."` ani `<style>` w plikach stron. Nowe style pisz w `src/styles/`. Jeśli wklejasz kod z makiety ze stylami inline, uruchom `node narzedzia/style-do-klas.mjs`: zamieni je na klasy. Wyjątek: zmienne `style={`--i:${i}`}` w pętlach. Klasa `s-*` bywa użyta w wielu miejscach, więc przed zmianą sprawdź gdzie albo nadaj elementowi własną klasę.

## Realizacje (generator)

- Strony `realizacje/wybuchy, all-pak, powrocisz-tu, andmore-travel, rzepecka-andrzejak` są **generowane**: treść w `narzedzia/realizacje_dane.py`, generator `narzedzia/realizacje.py` (`python narzedzia/realizacje.py`). Zmieniaj dane, nie wygenerowane pliki, bo generator je nadpisze.
- `tur-trans-gapsa.astro` to wzór dla generatora, a `protex-poland.astro` i `gabinet-brzecki.astro` (własny układ: suwak przed/po, droga pacjenta, kółka) są zrobione ręcznie: te trzy edytuje się bezpośrednio.
- Nowe realizacje: **`narzedzia/INSTRUKCJA-REALIZACJE.md`**.

## Analityka i cookies

- Zdarzenia (formularz, telefon, e-mail, przycisk w rogu, profile) i ich podpięcie w GTM/GA4: **`POMIAR-GTM.md`**. Kod zdarzeń: `src/scripts/formularz.ts` i `src/components/KontaktSzybki.astro`.

- Google Tag Manager `GTM-K6TPS2GB` (w nim GA4 `G-J6EM4CB32G` i Microsoft Clarity). Ładuje się w `Layout.astro` z domyślnie odrzuconymi zgodami (Consent Mode v2).
- Baner zapisuje wybór w `localStorage` „ws-zgody” na 12 miesięcy i wysyła do dataLayer zdarzenie `zgody_zmienione`. Link „Ustawienia cookies” w stopce otwiera go ponownie.
- Nowe narzędzie (np. piksel Meta) dodajesz w GTM, nie w kodzie, i dopisujesz do polityki prywatności.

## Domena i serwery (nie ruszać bez Marcina)

- DNS jest w KEI (nie w Cloudflare). `www` = CNAME na `web-studio-rebrand.pages.dev`. Domena bez www stoi na serwerze Luna i przekierowuje na www przez `.htaccess`.
- Szczegóły: `WDROZENIE-CLOUDFLARE.md`.

## Zasady dla innego modelu

- Pracuj na gałęzi `strona-astro`, małymi commitami. Nie scalaj do `main`, nie zmieniaj DNS ani ustawień Cloudflare.
- Nie rób „przeglądu designu” całej strony. Zmieniaj tylko to, o co prosi Marcin.
- Zasady tekstów i wyglądu: `../CLAUDE.md`. Najważniejsze: bez żargonu, bez list miast, efekty dla klienta, granat + czerwień, telefon 603 579 545 jako główne CTA, bez prywatnego adresu.

## Otwarte

- Brakujące podstrony realizacji (lista w `narzedzia/INSTRUKCJA-REALIZACJE.md`).
- Search Console: weryfikacja domeny i mapa `https://www.web-studio.pl/sitemap-index.xml`.
- Scalenie `strona-astro` → `main` (kiedy Marcin zdecyduje).

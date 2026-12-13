# Wdrożenie web-studio.pl na Cloudflare Pages: instrukcja krok po kroku

> Wariant bez przenoszenia DNS (wybrany 13.12): strona na www.web-studio.pl (CNAME do Pages), web-studio.pl zostaje na Lunie z przekierowaniem 301 na www. Poczta bez zmian.

Kod: GitHub `badylek/web-studio-rebrand`, gałąź `strona-astro`, folder `strona/`.

## 1. Projekt w Cloudflare Pages (podgląd, nic nie zmienia na obecnej stronie)
1. dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git.
2. Połącz konto GitHub, wybierz repo `badylek/web-studio-rebrand`.
3. Ustawienia builda:
   - Production branch: `strona-astro` (po akceptacji możemy to scalić do `main` i przestawić)
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory (Advanced): `strona`
   - Environment variable: `NODE_VERSION` = `22`
4. Save and Deploy. Po ~1 min strona działa pod adresem `nazwa-projektu.pages.dev`. Ten adres podeślij mi do sprawdzenia.

## 2. Formularz (Resend, darmowe do 3000 maili/mies.)
1. Załóż konto na resend.com → Domains → Add domain → `web-studio.pl`.
2. Resend pokaże 3–4 rekordy DNS (DKIM, SPF dla subdomeny `send`, opcjonalnie DMARC). Dodaj je tam, gdzie dziś są DNS-y domeny (albo w Cloudflare po kroku 3). Nie ruszają one Twojej obecnej poczty.
3. API Keys → Create (uprawnienie: Sending access).
4. Cloudflare Pages → projekt → Settings → Variables and Secrets (Production):
   - `RESEND_API_KEY` = klucz (typ: Secret)
   - `KONTAKT_TO` = `mb@web-studio.pl`
   - `KONTAKT_FROM` = `Formularz web-studio.pl <formularz@web-studio.pl>`
5. Deployments → Retry deployment. Test: wyślij formularz z /kontakt na adresie pages.dev.

## 3. Przełączenie DNS (dopiero po akceptacji podglądu)
Zalecam przeniesienie DNS-ów domeny do Cloudflare (darmowe). Poczta zostaje tam, gdzie jest.

**Przed zmianą:** zrób zrzut ekranu wszystkich rekordów DNS u obecnego dostawcy (szczególnie MX, TXT/SPF, DKIM, rekordy `mail`, `autodiscover`, `webmail`). To zabezpieczenie dla poczty.

1. Cloudflare → Add a domain → `web-studio.pl` → plan Free.
2. Cloudflare sam zaimportuje rekordy. Porównaj z zrzutem: **MX, SPF (TXT), DKIM i rekordy poczty muszą być 1:1**. Rekordy poczty (`mail`, MX) ustaw na „DNS only” (szara chmurka), nie „Proxied”.
3. Cloudflare poda 2 serwery nazw (np. `xxx.ns.cloudflare.com`). U rejestratora domeny (panel, gdzie opłacasz web-studio.pl) zmień serwery DNS na te dwa. Propagacja: zwykle 1–4 h, max 24 h.
4. Gdy Cloudflare pokaże domenę jako „Active”: Workers & Pages → projekt → Custom domains → Set up a custom domain → `web-studio.pl`, potem drugi raz `www.web-studio.pl`. Cloudflare sam podmieni rekordy A/CNAME dla strony i wystawi certyfikat SSL.
5. Rules → Redirect Rules: `www.web-studio.pl/*` → `https://web-studio.pl/${1}` (301), żeby była jedna wersja adresu.
6. Sprawdź: strona, formularz, wysyłka i odbiór poczty na mb@web-studio.pl.

Stary hosting zostaw włączony przez kilka dni (nic nie kosztuje dodatkowo do końca okresu), na wypadek gdyby trzeba było wrócić.

## 4. Po przełączeniu
- Google Search Console: dodaj usługę „Domena” web-studio.pl, weryfikacja rekordem TXT w Cloudflare, prześlij `https://web-studio.pl/sitemap-index.xml`.
- Statystyki Google (GA4): podaj mi identyfikator `G-XXXXXXX`, dodam razem z banerem zgód.
- Wizytówka Google: link do strony bez zmian (web-studio.pl).

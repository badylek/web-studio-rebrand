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

## 3. Przełączenie strony BEZ przenoszenia DNS (DNS zostają w KEI/Cyberfolks)
Strona główna będzie pod **www.web-studio.pl** (Cloudflare Pages). Sama domena **web-studio.pl** zostaje na serwerze Luna (195.149.224.131) i tylko przekierowuje na www. Poczta i subdomeny bez zmian.
Dlaczego tak: Cloudflare Pages obsługuje domenę główną (bez www) tylko wtedy, gdy DNS-y są w Cloudflare. Rekordu A dla web-studio.pl też nie wolno ruszać, bo MX wskazuje na `web-studio.pl`, czyli na ten adres IP. Zmiana A = koniec poczty.

1. Cloudflare Pages → projekt `web-studio-rebrand` → Custom domains → Set up a custom domain → `www.web-studio.pl` → Cloudflare pokaże rekord CNAME do dodania.
2. Panel DNS w KEI: **dodaj** rekord `www` typu CNAME → `web-studio-rebrand.pages.dev` (TTL 1 godzina). Konkretny rekord `www` ma pierwszeństwo przed `*.web-studio.pl`, więc gwiazdki nie ruszasz.
3. Poczekaj, aż w Pages domena będzie „Active” (certyfikat SSL wystawia się sam, zwykle 5–30 min).
4. Na Lunie, w katalogu strony web-studio.pl (public_html), w pliku `.htaccess` na samej górze:
```
RewriteEngine On
RewriteCond %{HTTP_HOST} ^web-studio\.pl$ [NC]
RewriteRule ^(.*)$ https://www.web-studio.pl/$1 [R=301,L]
```
   Stare adresy (np. /uslugi.html) przejdą na www, a tam przekierowania 301 strony zrobią resztę.
5. Test: web-studio.pl → przenosi na www, www.web-studio.pl/kontakt działa, wyślij i odbierz maila na mb@web-studio.pl.

**Nie ruszaj:** NS, MX, rekordu A dla `web-studio.pl`, rekordów `*.web-studio.pl`, SPF/TXT, DKIM (`tlddkim._domainkey`), DMARC, delegacji subdomen (backup, cloud, img, mainwp, test*, wycena) ani `ssl`, `ssl2`, `uks`.

Później (kiedy posprzątasz DNS) można przenieść DNS-y do Cloudflare i zrobić stronę bez www; wtedy zmieni się tylko adres kanoniczny.

**Resend (formularz):** rekordy, które poda Resend (`send` MX/TXT, `resend._domainkey` TXT), dodajesz w KEI. Nie kolidują z pocztą, bo dotyczą osobnych nazw.

## 4. Po przełączeniu
- Google Search Console: dodaj usługę „Domena” web-studio.pl, weryfikacja rekordem TXT w Cloudflare, prześlij `https://www.web-studio.pl/sitemap-index.xml`.
- Statystyki Google (GA4): podaj mi identyfikator `G-XXXXXXX`, dodam razem z banerem zgód.
- Wizytówka Google: zmień link na https://www.web-studio.pl.

# Social · web-studio.pl (aplikacja PWA)

Panel, w którym firma dostaje pomysły i gotowe posty na Facebook i Instagram w swojej marce.
Plan i decyzje: `aplikacja-social/PLAN-APLIKACJI.md` w folderze projektu.

## Jak to działa
- **Jeden Cloudflare Worker** (`worker/`) = API + pliki panelu (`public/`). Bez frameworka i bez kroku budowania.
- **D1** (baza): firmy, użytkownicy, materiały, pomysły, posty, koszty. Schemat: `schema.sql`.
- **R2** (pliki): zdjęcia, głosówki, logo. Każdy plik w folderze swojej firmy.
- **Logowanie**: 6-cyfrowy kod z maila (Resend), sesja 90 dni w ciasteczku.
- **AI**: OpenRouter (tekst postów, pomysły, opis zdjęć + punkt kadrowania), Workers AI Whisper (głosówki → tekst).
- **Apify**: co poniedziałek 6:00 UTC pobiera posty z profili branżowych ustawionych w zakładce Marka i od razu tworzy 3 pomysły tygodnia.
- **Grafiki**: 4 szablony (`public/szablony.js`: foto, porada, opinia, przed-po) rysowane w przeglądarce w kolorach i foncie marki, 1080x1350 PNG. Zdjęcie kadruje się samo wg punktu od AI.
- **PWA**: instalacja na telefonie z przeglądarki, „Udostępnij” zdjęcie z galerii prosto do Bazy.

## Role
- **admin** (Ty): przełącza firmy, dodaje nowe, ustawia markę, filary, profile do obserwowania, daje dostęp klientom, widzi koszty.
- **klient**: Pomysły, Baza, Posty tylko swojej firmy.

## Wdrożenie (raz)
```bash
cd aplikacja
npm install
npx wrangler login
npx wrangler d1 create social          # wpisz database_id do wrangler.jsonc
npx wrangler r2 bucket create social-pliki
npm run db:produkcja                    # tworzy tabele
npx wrangler secret put OPENROUTER_API_KEY   # albo GEMINI_API_KEY z aistudio.google.com (wtedy bez OpenRouter)
npx wrangler secret put RESEND_API_KEY  # ten sam co na stronie
npx wrangler secret put APIFY_TOKEN
npm run deploy
```
Aplikacja działa od razu pod adresem `https://web-studio-social.<twoje-konto>.workers.dev` (pokaże go `npm run deploy`).
Uwaga na `app.web-studio.pl`: własna domena dla Workera wymaga, żeby DNS domeny był w Cloudflare, a Twój jest w KEI/Cyberfolks.
Na start wystarczy adres workers.dev. Gdy pójdą klienci: albo przeniesienie samej subdomeny (delegacja `app` na Cloudflare),
albo przerobienie na Cloudflare Pages (tam wystarczy CNAME, jak przy stronie) + osobny mały Worker do zadania tygodniowego.
Po zmianie adresu popraw `APP_URL` w wrangler.jsonc.

Pierwsze konto admina:
```bash
npx wrangler d1 execute social --remote --command "INSERT INTO uzytkownicy (id, email, rola) VALUES ('admin1', 'TWOJ@EMAIL', 'admin')"
```
Zaloguj się, w menu u góry „+ Nowa firma”, uzupełnij zakładkę Marka.

## Lokalnie
```bash
npm run db:lokalnie
npx wrangler d1 execute social --local --command "INSERT INTO uzytkownicy (id, email, rola) VALUES ('u1', 'test@example.com', 'admin')"
npm run dev        # http://localhost:8787, kod logowania pojawia się w konsoli, gdy nie ma RESEND_API_KEY
```
Klucze do testów lokalnych w pliku `.dev.vars` (nie commitować): `OPENROUTER_API_KEY=...`.
Opis zdjęć i głosówki działają lokalnie tylko z kluczem OpenRouter / kontem Cloudflare.

## Ustawienia (wrangler.jsonc → vars)
- `MODEL_TEKST`, `MODEL_WIZJA`: modele z openrouter.ai/models (domyślnie Gemini 2.5 Flash: tani, dobry polski, widzi zdjęcia). Do lepszych tekstów np. model Claude albo GPT.
- `LIMIT_POSTOW_MIESIECZNIE`: ile generowań (posty + pomysły) na firmę w miesiącu.
- `APIFY_AKTOR_FACEBOOK`, `APIFY_AKTOR_INSTAGRAM`, `APIFY_POSTOW_NA_PROFIL`.

## Co dalej (nie ma w tej wersji)
- Publikacja przez API Facebooka i Instagrama (wymaga weryfikacji aplikacji przez Facebooka).
- Kalendarz publikacji, przypomnienia mailem z gotowym postem.
- Statystyki postów.

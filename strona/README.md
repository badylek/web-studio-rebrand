# web-studio.pl: strona w Astro

Strona zbudowana 1:1 z makiet (`../makieta-strony/`, płótno Claude). Hosting: Cloudflare Pages.

## Uruchomienie lokalnie
```
cd strona
npm install
npm run dev      # podgląd: http://localhost:4321
npm run build    # gotowa strona w dist/
```

## Co gdzie jest
- `src/pages/` – podstrony (adres = nazwa pliku, np. `strony-internetowe.astro` → /strony-internetowe)
- `src/components/` – części wspólne: `Header` (menu), `Footer` (stopka), `Faq` (pytania), `Cta` (czerwony pas z telefonem)
- `src/layouts/Layout.astro` – `<head>`: tytuł, opis, canonical, Open Graph, dane firmy dla Google (schema), FAQ dla Google
- `src/data/firma.ts` – dane firmy w jednym miejscu
- `src/styles/global.css` – style wspólne z makiet + fonty (lokalnie, bez Google Fonts)
- `public/img/` – zdjęcia i zrzuty realizacji, `public/fonts/` – fonty
- `public/_redirects` – przekierowania 301 ze starych adresów, `public/_headers` – nagłówki
- `functions/api/kontakt.js` – obsługa formularza (Cloudflare Pages Function + Resend)
- `narzedzia/makiety-do-astro.py` – skrypt, którym strony zostały wygenerowane z makiet (jednorazowo; dalej edytujemy pliki .astro)

## Cloudflare Pages: ustawienia builda
- Framework preset: Astro
- Root directory: `strona`
- Build command: `npm run build`, output: `dist`
- Zmienne (Settings → Variables and Secrets): `RESEND_API_KEY` (sekret), `KONTAKT_TO`, `KONTAKT_FROM`, `NODE_VERSION=22`

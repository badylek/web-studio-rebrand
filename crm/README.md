# CRM web-studio.pl

Prosty CRM dla jednej osoby: pulpit, kontakty, oferty (tablica; w kodzie i bazie `szanse`), projekty, domeny (te same wpisy co odnowienia, tylko prosta lista), serwery (hostingi z domenami, łączone po polu `serwer`), odnowienia usług, wizytówki Google, zadania. Jeden Cloudflare Worker (API i panel) oraz baza D1, bez frameworka.

## Uruchomienie lokalnie

```
cd crm
npm install
cp .dev.vars.example .dev.vars    # tu ustaw hasło (Windows: copy)
npm run baza                      # tworzy lokalną bazę
npm run przyklad                  # opcjonalnie: zmyślone dane do obejrzenia
npm start                         # http://localhost:8788
```

`npm test` sprawdza główne ścieżki na osobnej, tymczasowej bazie. Uruchom przed każdym wdrożeniem.

## Wdrażanie zmian

Worker jest połączony z GitHubem (Cloudflare Workers Builds). Zmiana scalona do gałęzi `claude/project-thread-etr9hx` wdraża się sama: `npm run wdroz` najpierw wgrywa nowe migracje bazy, potem kod. Gdy migracja się nie uda, kod zostaje stary. `npm test` uruchom przed scaleniem.

Ustawienia w Cloudflare (`web-studio-crm`, Settings, Builds): katalog `crm`, polecenie wdrożenia `npm run wdroz`, bez budowania innych gałęzi, token z prawem D1 Edit.

## Pierwsze wdrożenie na Cloudflare

1. `npx wrangler login`
2. `npx wrangler d1 create crm` i wklej otrzymane `database_id` do `wrangler.jsonc`.
3. `npx wrangler secret put HASLO` (długie, unikalne) oraz `npx wrangler secret put WEBHOOK_KLUCZ` (losowy ciąg, min. 32 znaki).
4. `npm run wdroz`

Nie uruchamiaj `dane/przyklad.sql` na produkcji.

### Adres crm.web-studio.pl

DNS domeny jest w KEI, a Worker przyjmuje własną domenę tylko z DNS w Cloudflare. Dlatego osobny projekt Pages (folder `crm-adres/`) przekazuje wejścia do Workera. Adres workers.dev działa dalej i nadal używa go formularz strony (`CRM_URL`).

1. W `crm-adres/`: `npx wrangler pages project create web-studio-crm-adres --production-branch main`, potem `npx wrangler pages deploy --branch main`.
2. Cloudflare → Workers & Pages → web-studio-crm-adres → Custom domains → `crm.web-studio.pl`.
3. Dopiero potem w panelu KEI rekord CNAME: `crm` → `web-studio-crm-adres.pages.dev`.

## Zapytania z formularza strony

W projekcie Pages (web-studio.pl) dodaj zmienne `CRM_URL` (adres Workera) i `CRM_KLUCZ` (to samo co `WEBHOOK_KLUCZ`), a potem wdróż stronę ponownie. Wysyła je `strona/functions/api/kontakt.js`, dopiero po filtrze spamu. Mail działa niezależnie. Bez tych zmiennych formularz działa jak dotąd.

Inne źródła mogą wysyłać `POST /api/webhook/lead` z nagłówkiem `Authorization: Bearer <WEBHOOK_KLUCZ>` i JSON-em `{ name, email, phone, message, source_page }`. Znany e-mail lub telefon nie tworzy drugiego kontaktu, tylko nową ofertę.

## Klienci z iFirmy

Przycisk „Z iFirmy” w Kontaktach czyta listę faktur i dane kontrahentów. Niczego w iFirmie nie zmienia.

1. W iFirmie, w konfiguracji konta, otwórz zakładkę „API”, wybierz dostęp podstawowy i wygeneruj klucz „faktura”.
2. W Cloudflare: Workers i Pages, `web-studio-crm`, Settings, Variables and Secrets. Dodaj dwa sekrety: `IFIRMA_LOGIN` (login do iFirmy) i `IFIRMA_KLUCZ` (klucz „faktura”).

## Terminy z OVH i HRD

Przycisk „Odśwież terminy” w Odnowieniach czyta daty wygaśnięcia. Niczego nie zamawia ani nie odnawia. Nowe usługi z OVH trafiają pod kontakt „Do przypisania”. Konto HRD jest wspólne z drugą osobą, więc stamtąd aktualizują się tylko domeny, które już są w CRM. Hostido wpisuje się ręcznie.

Sekrety dodaj w tym samym miejscu co iFirmę:

- OVH: `OVH_APP_KEY`, `OVH_APP_SECRET`, `OVH_CONSUMER_KEY`. Nowy klucz: https://api.eu.ovhcloud.com/createToken/, tylko prawa GET dla `/domain` i `/domain/*`.
- HRD: `HRD_API_LOGIN`, `HRD_API_PASS`, `HRD_API_HASH` (hash). Ten klucz może też zamawiać usługi, więc trzymaj go tylko w sekretach.

## Poranny mail i mail o odnowieniu

Codziennie o 7:00 Worker wysyła jeden mail na adres `MAIL_DO`: usługi po terminie, opłacone i czekające na odnowienie, kończące się w 30 dni, zadania na dziś, nowe zapytania i wyceny bez odpowiedzi od tygodnia. Gdy nic nie ma, mail nie wychodzi. „Wyślij mi przegląd dnia” w menu wysyła go od razu.

Wymaga sekretu `RESEND_API_KEY` w Workerze (klucz z resend.com, wystarczy „Sending access”). Adresy, adres panelu i numer konta są w `vars` w `wrangler.jsonc`.

Przycisk „Mail” przy usłudze układa treść do klienta, kopiuje ją i otwiera nową wiadomość w Gmailu. Treść wkleja się ręcznie, bo gdy jest w adresie, Gmail nie dodaje stopki. Worker nigdy nie wysyła niczego do klientów.

## Wizytówki Google

Zakładka „Wizytówki” pokazuje wszystkie wizytówki razem: pozycje na wybrane frazy w Mapach Google, zmianę względem poprzedniego miesiąca, opinie i braki w danych. Cron sprawdza każdą raz w tygodniu, w nocy. „Sprawdź teraz” robi to od razu. Jedno zapytanie (fraza) kosztuje ok. 0,002 USD z konta DataForSEO.

„Z pliku Google” wczytuje plik „Eksportuj” z business.google.com i dopasowuje klientów. Można w nim dopisać kolumnę „Frazy” (po przecinku). Zawieszonych, nieopublikowanych i duplikatów pomiar nie sprawdza.

Sekrety: `DATAFORSEO_LOGIN` i `DATAFORSEO_HASLO` ze strony https://app.dataforseo.com/api-access (hasło do API jest inne niż do panelu).

Wyświetleń, połączeń i tras tu nie ma. Daje je tylko Google Business Profile API, po zatwierdzeniu wniosku o dostęp.

## Bezpieczeństwo i kopie

- Hasło jest w sekrecie Workera, po 5 błędnych próbach logowanie blokuje się na 15 minut, sesja trwa 60 dni.
- Przycisk „Kopia danych” pobiera całą bazę jako JSON. Cloudflare D1 ma też własne przywracanie do punktu w czasie (Time Travel).
- `wrangler dev` używa bazy lokalnej, produkcyjna zmienia się tylko przez skrypty z dopiskiem `:prod` i samą wdrożoną aplikację.

## Pliki

- `migrations/`: tabele i ich zmiany. Kwoty w groszach. Nowa kolumna = nowy plik z kolejnym numerem, wgranych plików nie zmieniaj.
- `worker/index.js`: API, logowanie, webhook. `worker/ifirma.js`: odczyt z iFirmy. `worker/mail.js`: treść maili. `worker/hrd.js` i `worker/ovh.js`: odczyt terminów od dostawców. `worker/mapy.js`: wizytówki z DataForSEO.
- `public/app.js`, `public/style.css`: panel.
- `DESIGN.md`, `public/tokeny.css`: zasady wyglądu (Basecoat, czyli shadcn/ui bez Reacta). Przeczytaj przed dodaniem ekranu.
- `testy/api.test.js`: testy.

## Na później

Import odnowień z pliku, logowanie przez Cloudflare Access.

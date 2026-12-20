# Aplikacja AI do social mediów – plan v2 (20.12.2026)

> **Decyzja Marcina (20.12, 22:21):** budujemy od razu PWA dla klientów (nie tylko narzędzie wewnętrzne). Apify wraca: co tydzień automatycznie pobiera posty z profili branżowych. Bez ręcznego przesuwania elementów grafik (zdjęcie kadruje się samo wg punktu od AI). Kod: repo, folder `aplikacja/`, opis w `aplikacja/README.md`.

Wersja 2 po krytycznej ocenie innym modelem (Gemini). Wersja 1 zastąpiona.

## Kierunek
**Najpierw usługa, potem aplikacja („Concierge MVP”).** Budujesz narzędzie tylko dla siebie, a klientom sprzedajesz efekt: wysyłają zdjęcia i głosówki, co tydzień dostają gotowe posty w swojej marce, które Ty planujesz w Meta Business Suite. Panel dla klientów dopiero, gdy pilotaż pokaże, że chcą klikać sami.

Powód: małe firmy nie mają nawyku regularnego publikowania. Aplikacja, do której klient sam musi wchodzić, odpadnie po 2–3 miesiącach. Usługa hybrydowa daje wyższą cenę i potrzebuje mniej klientów.

## Oferta i ceny (do sprawdzenia w pilotażu)
- Wdrożenie: 500–900 zł jednorazowo (konfiguracja marki i szablonów).
- Abonament hybrydowy: 490–790 zł/mies., 4–8 postów, Ty planujesz publikację.
- Pilotaż: 3–5 obecnych klientów, np. 299 zł/mies. przez 3 miesiące.
- Próg opłacalności: 8–10 klientów z obecnej bazy daje ok. 5 000 zł/mies.
- Koszt zmienny AI i serwera: ok. 10–25 zł/mies. na klienta.

## Etap 1 – narzędzie dla Ciebie (1–2 weekendy)
1. **Profil firmy** (w bazie, bez panelu admina): kolory, font, logo, ton, zakazy, 4–5 filarów treści z proporcjami.
2. **Wsad od klienta:** folder lub skrzynka mailowa na zdjęcia i głosówki; transkrypcja głosówek automatycznie.
3. **Generator posta:** wybierasz firmę, zdjęcie i filar → AI (OpenRouter) pisze tekst w tonie marki → podgląd na 4 uniwersalnych szablonach.
4. **4 szablony bazowe** sterowane zmiennymi marki: zdjęcie + pasek z tytułem, opinia klienta, porada/FAQ (bez zdjęcia), przed/po.
5. **Edycja przed pobraniem:** poprawka tekstu, przesunięcie i przybliżenie zdjęcia, rozmiar nagłówka. Render w przeglądarce (Canvas) → PNG.
6. **Inspiracje statycznie:** raz przygotowana baza ok. 30 sprawdzonych schematów postów na branżę.
7. **Licznik kosztów:** zapis kosztu AI na każdy post i klienta.
Publikacja ręcznie przez Meta Business Suite (darmowa, planowanie w kalendarzu).

## Etap 2 – pilotaż (60 dni)
Najpierw web-studio.pl, potem 3–5 klientów z regularnymi realizacjami. Mierzymy: czy przysyłają materiał, ile czasu zajmuje Ci jeden klient, ile poprawek wymaga AI, czy płacą dalej.

## Etap 3 – tylko jeśli pilotaż się obroni
- Panel dla klientów (PWA app.web-studio.pl): logowanie 6-cyfrowym kodem z maila (nie linkiem – link na iPhonie otwiera przeglądarkę zamiast apki), długa sesja, „Udostępnij” zdjęcie z galerii prosto do apki.
- Mail lub push 1–2 razy w tygodniu z gotową propozycją posta.
- Limity generowania w abonamencie (np. 30 postów/mies.).
- Publikacja przez API Facebooka i Instagrama (wymaga weryfikacji aplikacji przez Facebooka).
- Analiza konkurencji: ewentualnie jako Twoje wewnętrzne badanie, osobno od aplikacji publikującej.

## Odłożone lub wycięte i dlaczego
- **Apify (pobieranie postów konkurencji):** regulamin Facebooka zabrania automatycznego zbierania danych; może utrudnić weryfikację aplikacji w etapie 3, scrapery często się psują, a koszt rośnie z liczbą profili. Poza MVP.
- **Magnific:** tylko awaryjnie i ręcznie, gdy brak zdjęcia (stock z Freepika w Twoim planie). Zdjęcia generowane przez AI u lokalnych firm wyglądają sztucznie. Lepiej: szablon bez zdjęcia.
- **5–10 szablonów na firmę:** zamiast tego 4 wspólne, sterowane kolorami i fontem. Onboarding 15 minut zamiast kilku godzin.
- **Panel admina:** dopiero przy ok. 10 płacących klientach.

## Technologia
- Astro + Cloudflare (Workers, D1, R2), panel jako jedna aplikacja kliencka (Preact lub Svelte) w Astro.
- Zadania AI (tekst, transkrypcja) przez kolejkę Cloudflare (Queues/Workflows), żeby nie było przekroczeń czasu.
- Grafika renderowana w przeglądarce (Canvas), serwerowo dopiero przy automatycznej publikacji.

## Prawo i RODO (przed pilotażem)
- Umowa powierzenia danych z klientem, lista podwykonawców (Cloudflare, OpenRouter, dostawca transkrypcji).
- W OpenRouterze modele bez przechowywania danych (Zero Data Retention), retencja plików w R2 np. 12 miesięcy.
- W regulaminie: klient odpowiada za prawa do zdjęć i zgody na wizerunek.

## Decyzje dla Ciebie
1. Czy idziemy w usługę hybrydową z narzędziem dla siebie (rekomendacja).
2. Którzy 3–5 klienci na pilotaż.
3. Jak klient ma wysyłać materiał: mail, folder (Google Drive) czy WhatsApp.

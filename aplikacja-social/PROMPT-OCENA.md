Jesteś doświadczonym architektem produktów SaaS i strategiem marketingu dla małych firm. Oceń krytycznie poniższy plan, zanim zacznę budowę. Nie chwal na zapas: szukaj słabych punktów, ryzyk i rzeczy, o których zapomniałem.

KONTEKST
Prowadzę jednoosobowe studio stron www (web-studio.pl, od 2008, ok. 65 stałych klientów, głównie lokalne MŚP w Polsce). Pracuję na etacie jako specjalista performance marketingu, studio to drugi etat, więc czas na rozwój i utrzymanie mam ograniczony. Chcę dodać usługę social media dla klientów, bo widzę, że wrzucają treści bez sensu i graficznie słabe.

POMYSŁ
Aplikacja webowa (PWA) app.web-studio.pl, najpierw dla mojej firmy, potem dla klientów jako abonament „social media z aplikacją”.
- Ja konfiguruję każdą firmę: profil marki (logo, kolory, fonty, ton, zakazy), 4–5 filarów treści z proporcjami, 5–10 szablonów graficznych (HTML → PNG), lista 10–20 profili branżowych do obserwowania.
- Klient w panelu dodaje bazę wiedzy: zdjęcia prosto z telefonu, notatki, głosówki (automatyczna transkrypcja).
- Raz w tygodniu automatycznie: Apify pobiera publiczne posty z profili branżowych (Facebook, Instagram), dodatkowo Instagram Business Discovery API; AI wybiera typy treści z najlepszym zaangażowaniem i zamienia je na propozycje dla klienta (inspiracja, nie kopiowanie).
- Przyciski „Daj pomysł” i „Zrób post”: AI (OpenRouter) pisze tekst, grafika powstaje z szablonu marki ze zdjęciem klienta; gdy brak zdjęcia, Magnific (stock lub generowanie).
- Na start: pobierz PNG + skopiuj tekst. Później publikacja przez Facebook Graph API (strona FB, firmowe konto IG), kalendarz, statystyki.
- Technologia: Astro + Cloudflare (Workers, D1, R2), logowanie linkiem na maila, panel admina dla mnie.
- Etapy: 1) MVP dla web-studio.pl, 2) pilotaż 2–3 klientów, 3) publikacja automatyczna i kalendarz.
- Konkurencja, którą znam: Canva (Brand Kit + AI), Predis.ai, Ocoya, Simplified, Kontentino, Postr. Moja przewaga ma być w usłudze (konfiguracja marki i szablony robione przeze mnie, znajomość klienta), nie w samym narzędziu.

ODPOWIEDZ W PUNKTACH
1. Mocne strony planu (max 5).
2. Słabe strony i ryzyka (biznesowe, techniczne, prawne: regulamin Meta i scraping, RODO, prawa do zdjęć, koszty API) – od najpoważniejszego.
3. Czego brakuje w MVP, a czego w nim jest za dużo przy moim ograniczonym czasie.
4. Czy wybrana technologia ma sens dla jednej osoby; co byś zmienił.
5. Model cenowy: ile realnie może kosztować abonament w Polsce dla małej firmy i ile musiałbym mieć klientów, żeby się opłacało.
6. Jedna rzecz, którą zrobiłbyś inaczej od samego początku.
Pisz po polsku, konkretnie, bez ogólników.

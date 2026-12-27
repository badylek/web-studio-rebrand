# Wygląd CRM: Basecoat (shadcn/ui bez Reacta)

Wybór Marcina z 22.12.2026, zamiast Snow Dashboard, bo ekrany były niespójne. Dokumentacja: https://basecoatui.com

## Pliki

| Plik | Co robi |
|---|---|
| `public/basecoat/` | Biblioteka, wersja 1.5.0, styl Vega. Nie edytuj, podmieniaj w całości. |
| `public/tokeny.css` | Kolory i pismo (zmienne motywu shadcn). Jedyne miejsce na kolory. |
| `public/style.css` | Tylko układ ekranów. |

`basecoat.css` to `dist/basecoat-vega.cdn.min.css` z paczki npm `basecoat-css`, a `basecoat.js` to złączone `dist/js/`: `basecoat`, `sidebar`, `command`, `toast` (wersje `.min.js`).

## Kolor

Marcin nie chce czarno-białego panelu. Menu jest granatowe, tło strony lekko granatowe, karty białe, a „Nowe zapytanie” czerwone. Statusy, miejsca zakupu, kafle i awatary mają pary „jasne tło i ciemny tekst” (`.nieb`, `.ziel`, `.zolt`, `.roz`) z `tokeny.css`. Poza tym czerwień tylko dla terminów po czasie i usuwania.

## Zasady

- Nowy ekran składaj z gotowych elementów Basecoat. Nie rób własnych wersji przycisku, pola ani karty.
- **Przycisk** `.btn`: granatowy to główne działanie. Pozostałe `data-variant="outline"`, same ikony `ghost`, usuwanie `destructive`. W wierszach list `data-size="sm"`.
- **Karta** `.card`: nagłówek w `<header>`, wiersze jako `.poz`.
- **Status** `chip()`: plakietka z kolorową kropką. **Etykieta** `tag()`: szara plakietka.
- **Pole** `.field` z `.label` nad polem. **Okno** `pokazOkno()`. **Powiadomienie** `toast(tekst, 'error')`.
- **Wybór klienta lub projektu**: `wyborZListy()`, lista z wyszukiwaniem. Zwykły `.select` tylko dla krótkich, stałych list.
- **Szukanie wszędzie**: Ctrl+K, funkcja `szukajWszedzie()`.
- Domena, serwer i klient mają własne strony. Okna służą tylko do dodawania i edycji.
- Poniżej 768 px menu się wysuwa, a tabele zmieniają się w karty. Komórki od drugiej mają `data-n`.
- Bez trybu ciemnego, bez napisu „makieta” i bez grubych kolorowych pasków przy kartach.

# Wygląd CRM: Snow Dashboard

Wzór: [Snow Dashboard UI Kit](https://www.figma.com/design/pTTWqClVP5NPzmImOUiPn3/Snow-Dashboard-UI-Kit--Preview-) (ByeWind), tryb jasny. Opis systemu: https://snowui.byewind.com/docsnav. Wybór Marcina z 22.12.2026.

Wartości są w `public/tokeny.css`, komponenty w `public/style.css`. Nowy ekran składaj z tego, co tu opisano. Nie dodawaj nowych kolorów, promieni ani rozmiarów pisma.

## Charakter

Biel, dużo powietrza, czarny tekst i czarny przycisk główny. Karty odróżnia jasnoszare tło, a nie ramka ani cień. Kolor pojawia się tylko w kaflach, kropkach statusów, etykietach i awatarach.

## Podstawy

| Co | Wartość |
|---|---|
| Pismo | Inter (`ss01`, `cv01`), grubości 400 i 600 |
| Rozmiary | 12/16, 14/20 (domyślny), 18/28, 24/32 |
| Odstępy | wielokrotności 4: 4, 8, 12, 16, 20, 24, 28; między kartami 28 (telefon 16) |
| Promienie | 8 etykieta, 12 pozycja menu, 16 pole i pasek narzędzi, 20 karta, 32 okno, pełny przycisk |
| Kafle | naprzemiennie `--kafel-1` (niebieski) i `--kafel-2` (lawendowy) |
| Linie | czerń 10%, w listach 4% |

## Układ

- Menu po lewej 212 px, górny pasek 68 px z okruszkami i wyszukiwarką, treść z marginesem 28 px.
- Prawy panel 280 px tylko na pulpicie. Poniżej 1280 px schodzi pod treść.
- Poniżej 820 px menu jest na dole, tabele zmieniają się w karty, okna zajmują cały ekran.

## Z którego ekranu Snow korzystać

| Ekran CRM | Ekran w Figmie |
|---|---|
| Pulpit | Overview (kafle, karty, prawy panel) |
| Kontakty, Projekty, Odnowienia | Order List A i B |
| Szanse | My Projects - Targets |
| Karta klienta | Contacts, My Projects - Overview |
| Okna dodawania i edycji | Add data, My Projects - Settings |
| Logowanie | Authentication - Sign In A |
| Przyszłe raporty | Charts |
| Ustawienia | Account - Settings |

## Komponenty

- **Przycisk** `.btn`: szara pigułka. `.btn.czarny` to jedno główne działanie w danym miejscu. `.btn.ikona` jest okrągły i wymaga `aria-label`.
- **Karta** `.karta`: nagłówek 14/600, treść jako `.poz` z cienką linią. Przyciski w karcie są białe.
- **Status** `chip()`: kropka i tekst w tym samym odcieniu. **Etykieta** `tag()`: lawendowa pigułka na rodzaj lub kwotę.
- **Zakładki** `.tabs`: tekst, aktywna z czarnym podkreśleniem.
- **Tabela**: nagłówki szare 12 px, wiersz 48 px, bez pionowych linii. Komórki od drugiej mają `data-n` (nazwa kolumny na telefonie).
- **Pole**: etykieta 12 px w środku białej ramki, pod nią wartość 14 px.

## Świadome odstępstwa od zestawu

- Tekst drugorzędny i teksty statusów są ciemniejsze niż w Snow, żeby dało się je czytać.
- Kolumny szans mają kropkę zamiast grubego kolorowego paska. Marcin nie chce kolorowych pasków przy kartach.
- Nie ma trybu ciemnego.
- Awatary to inicjały na kolorach z zestawu, logo jest web-studio.pl.

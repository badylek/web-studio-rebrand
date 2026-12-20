---
tytul: "Integracja sklepu WooCommerce z hurtownią: plik XML, API czy BaseLinker?"
tytulSeo: "Integracja WooCommerce z hurtownią: XML, API, BaseLinker"
opis: "Jak połączyć sklep WooCommerce z hurtownią: import XML, API albo integrator BaseLinker. Porównanie, wdrożenie krok po kroku i błędy, które kosztują sprzedaż."
data: 2026-12-20
kategoria: "Sklepy i rezerwacje"
usluga:
  href: "/sklepy-internetowe"
  nazwa: "sklepy internetowe i integracje"
skrot:
  - "Sklep WooCommerce łączy się z hurtownią na trzy sposoby: <strong>importem pliku XML lub CSV, przez API hurtowni albo przez integrator</strong> taki jak BaseLinker (dziś Base)."
  - "Najważniejsze nie jest samo wgranie produktów, tylko <strong>regularna aktualizacja cen i stanów</strong>. Bez niej klient kupi coś, czego hurtownia już nie ma."
  - "Wybór zależy od liczby produktów, liczby hurtowni i tego, czy sprzedajesz też na Allegro. Poniżej porównanie i lista rzeczy do sprawdzenia przed startem."
faq:
  - q: "Jak zintegrować sklep WooCommerce z hurtownią?"
    a: "Najczęściej przez plik XML lub CSV, który hurtownia udostępnia pod stałym adresem. Wtyczka importująca pobiera go regularnie i aktualizuje produkty, ceny i stany. Jeśli hurtownia ma API, można połączyć się z nią bezpośrednio, a przy kilku hurtowniach i sprzedaży na Allegro wygodniejszy bywa integrator, np. BaseLinker."
  - q: "Czy WooCommerce ma API?"
    a: "Tak. WooCommerce ma wbudowane REST API, które pozwala dodawać i zmieniać produkty, ceny, stany magazynowe i zamówienia z zewnętrznych systemów. Klucze dostępu tworzy się w ustawieniach WooCommerce, w zakładce Zaawansowane."
  - q: "Jak często aktualizować stany magazynowe z hurtowni?"
    a: "Tak często, jak hurtownia odświeża swój plik lub API, zwykle co kilka godzin, a przy szybko schodzącym towarze nawet co godzinę. Pełny import opisów i zdjęć wystarczy raz na dobę lub rzadziej, bo obciąża serwer."
  - q: "Czy BaseLinker współpracuje z WooCommerce?"
    a: "Tak. BaseLinker, działający dziś pod nazwą Base, łączy się z WooCommerce przez wtyczkę i pozwala pobierać zamówienia, zarządzać magazynem oraz podpinać hurtownie i Allegro w jednym panelu. Płaci się abonament zależny od liczby zamówień."
---

## Po co w ogóle integracja z hurtownią

Sklep bez integracji to ręczna praca: przepisywanie produktów, poprawianie cen po każdej zmianie cennika i pilnowanie, czego hurtownia już nie ma. Przy 50 produktach da się to robić w arkuszu. Przy 2000 produktach z dwóch hurtowni już nie.

Integrowałem sklepy WooCommerce z hurtowniami przez pliki XML i widzę, że problemy prawie zawsze wychodzą w tych samych miejscach. W tym poradniku pokażę, jakie są sposoby połączenia, jak wybrać właściwy i na co uważać przy wdrożeniu.

Dobrze zrobiona integracja załatwia cztery rzeczy:

1. **Produkty**: nazwy, opisy, zdjęcia, parametry i kategorie trafiają do sklepu automatycznie.
2. **Ceny**: zmiana cennika hurtowni przelicza się na ceny w sklepie z Twoją marżą.
3. **Stany magazynowe**: produkt, którego hurtownia nie ma, przestaje być dostępny w sklepie.
4. **Zamówienia** (opcjonalnie): zamówienie klienta trafia do hurtowni, która wysyła paczkę. To model dropshipping.

Pierwsze trzy punkty to minimum. Czwarty zależy od tego, czy hurtownia wysyła towar bezpośrednio do Twoich klientów.

## Trzy sposoby połączenia

| | Plik XML / CSV | API hurtowni | Integrator (np. BaseLinker) |
| --- | --- | --- | --- |
| Jak działa | Sklep pobiera plik z adresu hurtowni i aktualizuje produkty | Sklep i hurtownia wymieniają dane bezpośrednio, na bieżąco | Zewnętrzny system pośredniczy między hurtownią, sklepem i Allegro |
| Kiedy pasuje | Jedna lub dwie hurtownie, sprzedaż tylko w sklepie | Duże katalogi, szybko zmieniające się stany | Kilka hurtowni, sklep i Allegro naraz |
| Aktualność stanów | Co kilka godzin | Prawie na bieżąco | Co kilka godzin lub częściej |
| Zamówienia do hurtowni | Zwykle ręcznie lub mailem | Automatycznie, jeśli API to obsługuje | Automatycznie, jeśli hurtownia jest podpięta |
| Koszty stałe | Licencja wtyczki importującej | Napisanie i utrzymanie połączenia | Miesięczny abonament |

### 1. Import pliku XML lub CSV

To najczęstszy sposób, bo prawie każda hurtownia udostępnia plik z ofertą pod stałym adresem, czasem z loginem i hasłem. Plik wygląda mniej więcej tak:

```xml
<produkt>
  <id>12345</id>
  <ean>5901234567890</ean>
  <nazwa>Pudełko kartonowe 30x20x10</nazwa>
  <cena_netto>2.15</cena_netto>
  <stan>340</stan>
  <kategoria>Opakowania / Kartony</kategoria>
  <zdjecie>https://hurtownia.pl/img/12345.jpg</zdjecie>
</produkt>
```

Do WooCommerce wgrywa się go wtyczką importującą, np. WP All Import z dodatkiem do WooCommerce albo Dropshipping XML for WooCommerce. W ustawieniach importu łączysz pola z pliku z polami produktu (to tzw. mapowanie), ustawiasz marżę i harmonogram. Od tej pory sklep sam pobiera plik i aktualizuje produkty.

**Plusy:** niski koszt, działa z prawie każdą hurtownią, wszystko zostaje w Twoim sklepie.
**Minusy:** stany są aktualne tylko tak, jak często pobierasz plik. Duże pliki (kilkadziesiąt tysięcy produktów) potrafią obciążyć słabszy serwer.

### 2. Bezpośrednie połączenie przez API

Część hurtowni ma API, czyli „drzwi” dla programów, przez które można pytać o ceny i stany konkretnych produktów, a czasem też składać zamówienia. WooCommerce ma własne REST API: klucze tworzy się w **WooCommerce → Ustawienia → Zaawansowane → REST API**, a produkty zmienia się przez adres `/wp-json/wc/v3/products`, także hurtowo, do 100 produktów w jednym zapytaniu.

Połączenie przez API to zwykle mały program, który co jakiś czas pyta hurtownię o zmiany i przekazuje je do sklepu. Można go uruchamiać na serwerze sklepu albo osobno.

**Plusy:** najbardziej aktualne stany, aktualizuje tylko to, co się zmieniło, więc nie obciąża serwera. Można automatycznie wysyłać zamówienia do hurtowni.
**Minusy:** trzeba to napisać i utrzymywać. Gdy hurtownia zmieni API, połączenie trzeba poprawić.

### 3. Integrator: BaseLinker i podobne

BaseLinker (dziś pod nazwą Base) i podobne systemy, np. Sellasist, mają gotowe połączenia z setkami hurtowni, z WooCommerce, z Allegro i z kurierami. Hurtownia staje się w nich osobnym magazynem, z którego wystawiasz produkty w sklepie i na Allegro jednocześnie.

**Plusy:** jeden panel do sklepu, Allegro, hurtowni i wysyłek. Gotowe integracje bez programowania.
**Minusy:** miesięczny abonament zależny od liczby zamówień. Dane o produktach żyją w zewnętrznym systemie, a nie tylko w sklepie. Przy imporcie z integratora do WooCommerce często trzeba poprawić dopasowanie kategorii.

## Wdrożenie krok po kroku

1. **Zdobądź dane od hurtowni.** Adres pliku lub dostęp do API, opis pól i informację, jak często dane się odświeżają. Zapytaj też, czy ceny są netto czy brutto.
2. **Sprawdź plik w przeglądarce.** Porównaj kilka produktów z panelem hurtowni: ceny, stany, zdjęcia. Błędy w pliku lepiej znaleźć przed importem niż po.
3. **Ustal unikalny identyfikator.** Najlepiej EAN albo kod produktu hurtowni zapisany jako SKU. Po nim import rozpoznaje, który produkt aktualizować, i nie tworzy duplikatów.
4. **Zaplanuj kategorie.** Kategorie hurtowni rzadko pasują do sklepu. Lepiej przypisać je do własnych kategorii niż wgrać 300 kategorii dostawcy.
5. **Ustaw marżę i zaokrąglenia.** Np. cena hurtowa + 35%, zaokrąglona do ,99 zł. Osobno sprawdź koszt wysyłki i minimalną marżę dla tanich produktów.
6. **Ustaw dwa harmonogramy.** Pełny import (opisy, zdjęcia) raz na dobę lub rzadziej. Ceny i stany co kilka godzin. To dwa różne zadania.
7. **Zdecyduj, co z produktami, które znikają z pliku.** Najbezpieczniej ustawić je jako niedostępne, a nie kasować. Skasowany produkt to zerwany link w Google.
8. **Przetestuj na kopii sklepu.** Najpierw 20 produktów, potem całość. Dopiero wtedy włącz harmonogram na prawdziwym sklepie.

## Najczęstsze problemy

- **Import przerywa się w połowie.** Duży plik i słaby serwer to częsty powód. Pomaga dzielenie importu na partie, uruchamianie go w nocy i wydajniejszy hosting.
- **Zdjęcia zapychają serwer.** Każdy import zdjęć od nowa to gigabajty. Zdjęcia pobiera się raz, a później aktualizuje tylko ceny i stany.
- **Klient kupuje produkt, którego nie ma.** Stany aktualizowane raz na dobę to za rzadko przy popularnym towarze. Warto też zostawić margines, np. pokazywać produkt jako niedostępny, gdy w hurtowni zostały 2 sztuki.
- **Duplikaty produktów.** Pojawiają się, gdy import nie ma stałego identyfikatora albo hurtownia zmieni kody produktów.
- **Ceny netto zamiast brutto.** Jeden błąd w ustawieniach i cały sklep sprzedaje o 23% taniej. Po każdej zmianie importu sprawdź kilka cen ręcznie.
- **Te same opisy co u konkurencji.** Opisy z hurtowni ma każdy sklep, który z nią współpracuje, więc Google nie ma powodu pokazywać akurat Ciebie. Najlepiej sprzedające się produkty warto opisać po swojemu.
- **Warianty rozbite na osobne produkty.** Rozmiary czy kolory w pliku bywają osobnymi pozycjami. Trzeba je złączyć w jeden produkt z wariantami.

## Zamówienia: jak trafiają do hurtowni

Jeśli hurtownia wysyła towar bezpośrednio do Twoich klientów, zamówienie trzeba jej przekazać. Do wyboru masz:

- **mail z zamówieniem**: najprostsze, wystarczy przy kilku zamówieniach dziennie,
- **przekazanie przez API hurtowni**: automatyczne, z numerem przesyłki wracającym do sklepu,
- **integrator**: zamówienie przechodzi przez BaseLinkera do hurtowni, a status i numer paczki wracają do sklepu i klienta.

Przy dropshippingu ważne jest też, żeby klient dostał numer przesyłki automatycznie. Inaczej pisze i dzwoni z pytaniem, gdzie jest paczka.

## Który sposób wybrać

- **Jedna hurtownia, sprzedaż tylko w sklepie, do kilku tysięcy produktów:** import XML wtyczką. Najprostszy i najtańszy w utrzymaniu.
- **Duży katalog albo towar, który szybko się wyprzedaje:** połączenie przez API, przynajmniej dla cen i stanów.
- **Kilka hurtowni i sprzedaż na Allegro:** integrator. Abonament zwraca się czasem, który oszczędzasz na ręcznej pracy.

Te sposoby można łączyć: produkty wgrywać raz z pliku XML, a stany aktualizować przez API.

## Co możesz sprawdzić sam

- **Czy hurtownia ma plik XML lub API** i jak często go odświeża. To pierwsze pytanie do opiekuna handlowego.
- **Czy produkty mają EAN.** Bez stałego identyfikatora każda integracja będzie kulała.
- **Ile produktów naprawdę chcesz sprzedawać.** Często lepiej wgrać 500 dobrze opisanych produktów niż 20 000 z gołymi opisami.
- **Czy Twój hosting udźwignie import.** Zapytaj o limity czasu działania skryptów i pamięci.
- **Kto pilnuje importu, gdy przestanie działać.** Hurtownia zmieni plik, import się zatrzyma, a ceny w sklepie zostaną sprzed miesiąca. Ktoś musi to zauważyć.

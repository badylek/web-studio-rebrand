---
tytul: "Błąd 500 na WordPressie dzień po „cichym” wirusie. Jak to naprawiłem"
tytulSeo: "Błąd 500 w WordPressie po wirusie: przypadek z praktyki"
opis: "Strona Jeżyk Studio z dnia na dzień pokazywała błąd 500. Winny był wirus, którego hosting usunął tylko w połowie. Co sprawdziłem i co zrobić po wszystkim."
data: 2026-12-14
kategoria: "Bezpieczeństwo"
usluga:
  href: "/opieka-nad-strona"
  nazwa: "opieka nad stroną internetową"
skrot:
  - "Strona studia fotograficznego Jeżyk Studio od rana pokazywała <strong>błąd 500</strong>, a kiedyś już miała wirusa."
  - "Log błędów wskazał plik, którego <strong>w WordPressie w ogóle nie ma</strong>. To był ślad po wirusie, który hosting usunął tylko w połowie."
  - "Podmiana plików WordPressa na czyste, skan Wordfence i monitoring 24h. Strona działa, a przyczyna, czyli stara wersja PHP, jest na liście do zamknięcia."
faq:
  - q: "Co oznacza błąd 500 na stronie WordPress?"
    a: "To ogólny komunikat serwera, że coś poszło nie tak przy ładowaniu strony. Najczęstsze przyczyny to uszkodzony plik .htaccess, błąd we wtyczce lub motywie, za mało pamięci dla PHP albo zmienione przez wirusa pliki WordPressa. Konkretną przyczynę pokazuje dopiero log błędów."
  - q: "Jak sprawdzić, czy strona WordPress ma wirusa?"
    a: "Sygnały ostrzegawcze to przekierowania na obce strony, nowe konta administratorów, pliki PHP w folderze uploads, dziwne pliki w katalogu głównym oraz zmienione pliki WordPressa. Pewność daje skan wtyczką bezpieczeństwa, który porównuje pliki z oryginałem."
  - q: "Czy wystarczy usunąć zainfekowany plik?"
    a: "Zwykle nie. Wirus prawie zawsze zostawia więcej niż jeden ślad, np. dopisek w pliku WordPressa, który ładuje ten zainfekowany plik. Po usunięciu samego pliku strona może przestać działać albo infekcja wróci. Bezpieczniej podmienić wszystkie pliki WordPressa na czyste i zmienić hasła."
---

## Sytuacja

Napisała do mnie stała klientka: [Jeżyk Studio](https://jezykstudio.com.pl), studio fotografii dziecięcej i rodzinnej z Turku, dla którego kilka lat temu zrobiłem stronę. Rano strona nie działała, w przeglądarce był tylko **błąd 500**. Dzień wcześniej wszystko było w porządku, nikt niczego nie zmieniał.

Pamiętałem, że ta strona miała już kiedyś wirusa. To był pierwszy trop.

## Diagnoza

Błąd 500 to ogólny komunikat, który niczego nie wyjaśnia. Dlatego zaczynam zawsze od tego samego: **włączam zapis błędów** w pliku konfiguracyjnym WordPressa i odświeżam stronę. Po chwili w logu pojawia się dokładna przyczyna.

Tu przyczyna powtarzała się przy każdym wejściu na stronę:

```
PHP Fatal error: require(): Failed opening required
'.../wp-includes/entity-utils.php' in .../wp-settings.php on line 209
```

W tłumaczeniu: jeden z głównych plików WordPressa próbuje załadować plik `entity-utils.php`, a tego pliku nie ma. Haczyk polega na tym, że **w WordPressie taki plik w ogóle nie istnieje**.

Co się stało:

1. Kiedyś wirus dopisał do pliku WordPressa jedną linijkę, która ładowała jego własny, ukryty plik (tzw. tylne drzwi do strony).
2. Skaner antywirusowy hostingu znalazł ten ukryty plik i go usunął.
3. Linijka w pliku WordPressa została. Szukała pliku, którego już nie było, więc strona przestała się ładować.

Hosting usunął więc wirusa tylko w połowie. Strona była „czystsza”, ale nie działała.

## Rozwiązanie

1. **Sprawdziłem .htaccess i plik konfiguracyjny.** Oba były czyste: bez obcych przekierowań i bez dopisanego kodu.
2. **Podmieniłem pliki WordPressa na czyste.** Pobrałem tę samą wersję WordPressa z oficjalnej strony. Foldery `wp-admin` i `wp-includes` najpierw usunąłem w całości, a dopiero potem wgrałem nowe. Przy samym nadpisaniu zostałyby w nich obce pliki. Potem nadpisałem pliki w katalogu głównym. Treści, zdjęć, motywu i ustawień nie ruszałem.
3. **Strona wstała.** Po chwili pokazała jeszcze komunikat „Witryna jest tymczasowo niedostępna z powodu zaplanowanych prac konserwacyjnych”. To ślad po przerwanej aktualizacji: wystarczyło usunąć ukryty plik `.maintenance`.
4. **Skan bezpieczeństwa.** Zainstalowałem Wordfence i uruchomiłem pełny skan plików WordPressa, wtyczek i motywu. Zgłosił jeszcze jedną rzecz: publicznie dostępny plik `.user.ini`. Tego pliku nie usuwa się, bo z niego Wordfence uruchamia swoją zaporę. Wystarczy go ukryć jednym przyciskiem w Wordfence.
5. **Porządki.** Wyłączyłem zapis błędów, usunąłem log i sprawdziłem listę administratorów pod kątem obcych kont.
6. **Monitoring 24h.** Dodałem stronę do swojego monitoringu, który sprawdza ją przez całą dobę. Jeśli znowu przestanie działać, powiadomienie przyjdzie najpierw do mnie, więc klientka nie musi sama sprawdzać, czy strona działa.

## Prawdziwa przyczyna

Najciekawsze wyszło na koniec. Na tym samym serwerze stoją dwie strony, a starsza z nich działa tylko na **przestarzałej wersji PHP 7.4**. Żeby jej nie zepsuć, całe konto latami zostawało na starym PHP. To otwarta furtka: stare oprogramowanie nie dostaje poprawek bezpieczeństwa.

Rozwiązanie jest proste: starszą stronę przenosi się na osobną subdomenę z własną wersją PHP, a główna strona przechodzi na aktualną. Wtedy jedna stara strona nie blokuje bezpieczeństwa drugiej.

## Efekt

Strona działa tego samego dnia. Pliki WordPressa są czyste, skan nie pokazuje infekcji, zapora Wordfence pilnuje strony, zanim WordPress w ogóle się uruchomi, a monitoring 24h od razu da mi znać, gdyby strona znowu padła.

## Co możesz sprawdzić sam

- **Masz błąd 500?** Zanim cokolwiek usuniesz, zrób kopię plików i bazy, a potem włącz log błędów. Zgadywanie bez logu zajmuje dużo więcej czasu.
- **Hosting napisał, że usunął wirusa?** Sprawdź, czy strona działa, i poproś o listę usuniętych plików. Często zostaje dopisek, który ten plik ładował.
- **Sprawdź wersję PHP** w panelu hostingu. Jeśli jest niższa niż 8.1, to sygnał, że strona od dawna nie była aktualizowana.
- **Zajrzyj do listy użytkowników** w kokpicie WordPressa. Nieznane konto administratora to prawie pewny znak włamania.
- **Po każdej infekcji zmień hasła:** do kokpitu, FTP, bazy danych i poczty. Wygeneruj też nowe klucze bezpieczeństwa WordPressa, żeby wylogować wszystkie stare sesje.

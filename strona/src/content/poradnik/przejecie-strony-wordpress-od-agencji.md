---
tytul: "Przejąłem dwie strony od poprzedniej agencji. Formularze wysyłały zapytania w próżnię"
tytulSeo: "Przejęcie strony WordPress od innej firmy: przypadek Ambro"
opis: "Ambro przekazało mi opiekę nad dwiema stronami. Jak przejąłem je bez przestoju i co znalazłem: formularze wysyłały zgłoszenia na losowy adres."
data: 2026-12-16
kategoria: "Przeprowadzki"
usluga:
  href: "/opieka-nad-strona"
  nazwa: "opieka nad stroną internetową"
skrot:
  - "Ambro, mój stały klient, przekazało mi opiekę nad dwiema stronami: <strong>autazbelgii.pl</strong> i <strong>auta-holandia.pl</strong>."
  - "Przy przeglądzie wyszło, że <strong>formularze kontaktowe wysyłały zapytania na adres testowy i losowy</strong>, a nie do zespołu."
  - "Kopia, aktualizacje, przekierowane formularze, uporządkowane dostępy i monitoring 24h. Strony działały cały czas, bez przerwy."
faq:
  - q: "Jak przejąć stronę internetową od poprzedniej firmy?"
    a: "Najpierw pełna kopia zapasowa i dostęp administratora, dopiero potem informacja dla poprzedniej firmy o końcu współpracy. Po przejęciu trzeba usunąć stare konta, zmienić e-mail administratora i hasła oraz sprawdzić, dokąd trafiają wiadomości z formularzy."
  - q: "Co trzeba odebrać od poprzedniej firmy przy zmianie wykonawcy strony?"
    a: "Dostęp do panelu strony, serwera (FTP lub panel hostingu), domeny i DNS, poczty oraz informację o licencjach płatnych wtyczek. Warto też ustalić, na kogo jest zarejestrowana domena."
  - q: "Czy strona przestanie działać po odejściu poprzedniej agencji?"
    a: "Nie musi. Jeśli przejęcie jest zaplanowane, a kopia i aktualizacje zrobione przed wypowiedzeniem umowy, strona działa bez żadnej przerwy. Ryzyko pojawia się wtedy, gdy agencja odchodzi, zanim ktoś przejmie dostęp."
---

## Sytuacja

[Ambro](https://ambro.eu), firma transportowa z Przykony, dla której od dawna prowadzę opiekę nad innymi stronami, napisało z prośbą o przejęcie dwóch kolejnych: [autazbelgii.pl](https://www.autazbelgii.pl) i [auta-holandia.pl](https://www.auta-holandia.pl). Obie strony zbudowała kilka lat temu inna agencja i do tej pory się nimi opiekowała.

Ważny szczegół: Ambro nie poinformowało jeszcze poprzedniej agencji o rezygnacji. Najpierw chcieli mieć pewność, że ktoś przejmie strony bez przerwy w działaniu. To dobra kolejność.

## Plan przejęcia

Zaproponowałem prosty plan w czterech krokach:

1. **Pełna kopia zapasowa obu stron** i sprawdzenie jej na moim serwerze testowym.
2. **Aktualizacja WordPressa, edytora i wtyczek**, najpierw na kopii, potem na stronach.
3. **Dopiero wtedy** klient informuje poprzednią agencję o końcu współpracy.
4. Po ich odejściu **porządkuję dostępy**, włączam monitoring i wysyłam podsumowanie.

Dzięki takiej kolejności w żadnym momencie strony nie zostały bez opieki.

## Licencja, której nie da się przepisać

Obie strony zbudowano na płatnym edytorze Oxygen. Licencja była agencyjna, czyli przypisana do konta poprzedniej firmy, i nie da się jej przenieść na klienta.

Wyjaśniłem Ambro, co to oznacza w praktyce: **strony i edytor działają bez licencji**, potrzebna jest tylko do aktualizacji samego edytora. Przed przejęciem zrobiłem ostatnią aktualizację, a własną licencję (jednorazowy koszt) kupimy dopiero wtedy, gdy będzie naprawdę potrzebna. Klient nie musiał niczego kupować na start.

## Co znalazłem przy przeglądzie

Najważniejsze odkrycie dotyczyło formularzy kontaktowych:

- na **autazbelgii.pl** zgłoszenia trafiały na **adres testowy**, który został po budowie strony,
- na **auta-holandia.pl** w ustawieniach był wpisany **losowy adres e-mail**, niezwiązany z firmą.

Czyli ludzie wypełniali formularz, dostawali komunikat „wiadomość wysłana”, a zapytanie nie docierało do nikogo w Ambro. Takiego problemu nie widać z zewnątrz, strona wygląda na sprawną.

Do tego przy formularzach adres nadawcy był w domenie poprzedniej agencji, co zwiększa ryzyko, że wiadomości trafią do spamu. Na jednej ze stron czekało też kilkadziesiąt komentarzy ze spamem, w tym próba automatycznego skanera szukającego luk.

## Co zrobiłem

1. **Kopia zapasowa i aktualizacje** obu stron: WordPress, edytor Oxygen, motyw i wszystkie wtyczki. Po aktualizacji testy formularzy i banera cookies.
2. **Formularze**: zgłoszenia trafiają teraz do osoby z zespołu Ambro (adres potwierdzony przez klienta), a wiadomości wychodzą z adresu w domenie strony.
3. **Komentarze**: wyłączone i usunięte. Na stronach firmowych nie były do niczego potrzebne, a ściągały spam.
4. **Dostępy**: po tym, jak Ambro poinformowało poprzednią agencję, usunąłem ich konta z obu stron i zmieniłem e-mail administratora, żeby powiadomienia z WordPressa trafiały do mnie.
5. **Monitoring 24h**: obie strony są w moim monitoringu. Jeśli któraś przestanie działać, powiadomienie przyjdzie do mnie, a nie do klienta.
6. **Raport** dla klienta: co było, co zrobiłem, co jeszcze zostało do ustalenia.

## Efekt

Przejęcie trwało kilka dni i odbyło się bez sekundy przerwy w działaniu stron. Zapytania z formularzy w końcu trafiają do zespołu, strony są aktualne, dostęp mają tylko właściwe osoby, a monitoring pilnuje ich przez całą dobę. Opieka działa dalej w stałym rytmie: aktualizacja i krótki raport raz na kwartał.

## Co możesz sprawdzić sam

- **Wyślij sobie zapytanie z własnego formularza.** Jeśli nie przyszło w ciągu kilku minut, coś jest nie tak. To najczęstszy ukryty problem, jaki widzę.
- **Zmieniasz firmę od strony?** Najpierw kopia i dostępy, potem wypowiedzenie umowy. Nigdy odwrotnie.
- **Sprawdź listę użytkowników** w kokpicie. Konta osób i firm, z którymi już nie współpracujesz, usuń.
- **Zobacz, jaki e-mail administratora** jest wpisany w ustawieniach WordPressa. Tam przychodzą ważne powiadomienia, w tym o problemach z bezpieczeństwem.
- **Zapytaj o licencje płatnych wtyczek**, na kogo są i co się stanie po zmianie wykonawcy.

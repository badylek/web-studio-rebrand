# Ambro Logistics: przejęcie administracji autazbelgii.pl i auta-holandia.pl (raport roboczy)

Stan na 27.11.2026. Dokument roboczy do raportu dla Ambro. Bez haseł i kluczy.

## Ustalenia
- Wycena: 230 zł za kwartał za stronę (460 zł za obie), jak przy Lush Life. Ambro zaakceptowało (mail Agaty z 17.11.2026).
- Faktura 7/11/2026 wystawiona i wysłana (KSeF): AMBRO Logistics sp. z o.o., ul. Przemysłowa 18, 62-731 Przykona, NIP PL6681941935. Zwolnienie VAT jak na poprzednich fakturach.
- Okres rozliczeniowy (ustalone 19.11.2026): start 1.12.2026. Pierwszy kwartał opieki: grudzień 2026 – luty 2027. Prace z listopada wliczone bez dopłaty. Kolejne kwartały: 1.03, 1.06, 1.09, 1.12. Następna faktura na początku marca 2027. W nazwach pozycji kolejnych faktur podawać kwartał.
- Hosting: ten sam serwer co Lush Life i Kangurek24 (Ogicom, ten sam adres IP). DNS i poczta autazbelgii.pl oraz auta-holandia.pl są w Ogicomie.
- Dotychczasowy opiekun: Proformat. Kończy współpracę z końcem grudnia 2026. Ambro poinformowało Proformat 26.11.2026 (mail Agaty).
- Licencja Oxygen: agencyjna, należy do Proformatu, nie da się przepisać na Ambro. Strony działają bez licencji, klucz służy tylko do aktualizacji samego Oxygena. W razie potrzeby własna licencja (jednorazowo ok. 200 USD, według strony Oxygena w dniu sprawdzenia). Na kopiach nie wpisywać klucza Proformatu.

## Wykonane (obie strony, 18.11.2026)
- Kopia zapasowa (Duplicator, u siebie), monitoring dostępności (Uptime Kuma).
- Aktualizacja motywu i wszystkich wtyczek, w tym Oxygen (autazbelgii.pl już 4.9.8, auta-holandia.pl 4.9.7 → 4.9.8).
- Komentarze wyłączone i usunięte na obu stronach. Test banera cookies OK (Consent Mode v2, domyślna odmowa, po odrzuceniu tylko ciasteczko CookieScriptConsent).
- Odbiorca formularzy zmieniony na tomasz.janczak@ambro.eu: na autazbelgii.pl był adres testowy (wordpress@ na testowej domenie firmy), na auta-holandia.pl adres losowy.

## Wykonane (27.11.2026)
- Konta Proformatu usunięte w WordPressie na obu stronach.
- E-mail administratora WordPressa zmieniony na własny (web-studio.pl) na obu stronach.
- Formularze CF7 wysyłają z adresu w domenie strony (wcześniej wordpress@proformat.pl). Test działa.

## autazbelgii.pl
- Stan po: WordPress 7.1.5, PHP 8.3.36 (wsparcie do 31.12.2027), Oxygen 4.9.8, Cookie-Script 1.4.4 (było 1.1.4), Yoast 28.9, UpdraftPlus 1.26.16, Contact Form 7 6.2.5, Converter for Media 6.7.2, WP Fastest Cache 1.5.5, Head & Footer Code 1.5.9, Better Search Replace 1.4.11.
- Usunięta nieaktywna wtyczka WP Mail SMTP.
- Komentarze: spam 66 oczekujących, m.in. wpis skanera "nuclei-xss-test", niezatwierdzony.

## auta-holandia.pl
- Oxygen 4.9.7 → 4.9.8, reszta zaktualizowana. Wtyczki: m.in. Code Snippets, Proformat Plugin (nieaktywny, do usunięcia), Cookie-Script 1.4.4.
- Code Snippets (2 fragmenty, własne, działają): (1) filtr wpseo_sitemap_exclude_post_type wyłącza ct_template (szablony Oxygena) z mapy Yoast; (2) hook wp_head z danymi strukturalnymi FAQPage na /faq/ (w odpowiedzi nr 3 prawdopodobna literówka "rukcugi"). Uwaga techniczna: funkcja (1) nie zwraca $value dla pozostałych typów, można dopisać `return $value;`.

## Znaleziska
- Kondycja witryny (autazbelgii.pl): testy zaliczone. Zalecenia: OPcache po stronie serwera (do IT Ambro), trwały cache obiektów niepotrzebny.
- Formularze wysyłały zgłoszenia na adresy niezwiązane z zespołem.

## Do potwierdzenia / zrobienia
- [ ] Potwierdzenie od Agaty: adres odbiorcy zgłoszeń z formularzy (tomasz.janczak@ambro.eu). Pytanie ponowione 27.11, brak odpowiedzi
- [ ] Poinformować Agatę, że dostęp Proformatu w WordPressie jest usunięty
- [ ] Autoresponder w CF7 (Mail 2) i treść Mail dla admina: przygotowane, dane do autorespondera (adres odpowiedzi, telefon, czas odpowiedzi, www) do uzupełnienia
- [ ] Zmienić hasła administratorów, wylogować wszystkich, sprawdzić Application Passwords
- [ ] Usunąć nieaktywną wtyczkę Proformat Plugin (auta-holandia.pl), przejrzeć Head & Footer Code i Code Snippets pod kątem kodu Proformatu
- [ ] Wyłączyć i usunąć wtyczkę Duplicator ze stron produkcyjnych, usunąć z serwera instalator i archiwa
- [ ] Rozważyć usunięcie Better Search Replace (nieużywana)
- [ ] Usunięcie domyślnego wpisu "Witaj, świecie!" (jeśli niewykorzystany w szablonie Oxygena), na obu stronach
- [ ] Sprawdzić ustawienia UpdraftPlus: gdzie trafiają kopie, podpiąć swoje B2; ustawić ten sam adres w raportach UpdraftPlus
- [ ] Zapytać IT Ambro o włączenie OPcache
- [ ] Po końcu grudnia (początek stycznia): poprosić IT Ambro o odebranie Proformatowi dostępów w Ogicomie (FTP, panel, DNS) i ustalić, na kogo są domeny
- [ ] Następna kwartalna aktualizacja: luty 2027; faktura na początku marca 2027

## Raport dla Ambro
Plik HTML w formie oferty (grafika web-studio.pl), numer WS-2026-11-AMBRO, data 18.11.2026.

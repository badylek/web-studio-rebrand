# Pomiar zdarzeń na web-studio.pl: Menedżer tagów Google + Google Analytics

Kontener: **GTM-K6TPS2GB**, usługa Analytics: **G-J6EM4CB32G**.
Strona sama wysyła zdarzenia do warstwy danych (`dataLayer`). W GTM trzeba je tylko odebrać i przekazać do Analytics. Bez zmian w kodzie.

## Co wysyła strona

| Zdarzenie | Kiedy | Parametry |
|---|---|---|
| `formularz_wyslany` | formularz kontaktowy wysłał się poprawnie (na Kontakcie i na głównej) | `miejsce`: adres strony, np. `/kontakt` |
| `telefon_klik` | kliknięcie w numer telefonu w dowolnym miejscu strony | `miejsce` |
| `email_klik` | kliknięcie w adres mb@web-studio.pl | `miejsce` |
| `kontakt_klik` | wybór opcji w przycisku w prawym dolnym rogu | `kanal`: `telefon`, `messenger`, `whatsapp`, `formularz` |
| `kontakt_otwarty` | otwarcie przycisku w rogu (bez wyboru) | brak |
| `profil_klik` | kliknięcie Facebook / Wizytówka Google w stopce | `profil`: `facebook` lub `google`, `miejsce` |
| `zgody_zmienione` | wybór w banerze cookies | `zgoda_statystyki`, `zgoda_marketing` (tylko informacyjnie, nie wysyłaj do Analytics) |

## Krok 1. Zmienne (5 minut)

GTM → **Zmienne**:

1. U góry, w „Zmienne wbudowane”, kliknij **Skonfiguruj** i zaznacz **Event** (sekcja Narzędzia), jeśli nie jest zaznaczona.
2. Niżej, w „Zmienne zdefiniowane przez użytkownika”, kliknij **Nowa** → **Zmienna warstwy danych**. Zrób trzy:
   - nazwa zmiennej w GTM: `DL - miejsce`, nazwa zmiennej warstwy danych: `miejsce`
   - `DL - kanal` → `kanal`
   - `DL - profil` → `profil`

## Krok 2. Jedna reguła na wszystkie zdarzenia

GTM → **Aktywatory** (dawniej „Reguły”) → **Nowy** → **Zdarzenie niestandardowe**:

- Nazwa aktywatora: `Kontakt - zdarzenia ze strony`
- Nazwa zdarzenia: `formularz_wyslany|telefon_klik|email_klik|kontakt_klik|profil_klik`
- zaznacz **Użyj dopasowania do wyrażenia regularnego**
- Ten aktywator uruchamia się przy: **Wszystkie zdarzenia niestandardowe**

## Krok 3. Tag zdarzenia GA4

GTM → **Tagi** → **Nowy** → **Google Analytics** → **Zdarzenie Google Analytics**:

- Identyfikator pomiaru: `G-J6EM4CB32G`
- Nazwa zdarzenia: `{{Event}}` (wybierz z ikonki klocka; dzięki temu jeden tag wysyła każde zdarzenie pod jego własną nazwą)
- **Parametry zdarzenia** → Dodaj wiersz:
  - `miejsce` = `{{DL - miejsce}}`
  - `kanal` = `{{DL - kanal}}`
  - `profil` = `{{DL - profil}}`
- **Ustawienia zaawansowane → Ustawienia zgody**: zostaw „Nie wymaga dodatkowej zgody”. Tag GA4 sam respektuje zgodę na statystyki z banera.
- **Aktywowanie** (aktywator): `Kontakt - zdarzenia ze strony`
- Nazwa tagu: `GA4 - zdarzenia kontaktu`, zapisz.

Jeśli masz już tag z kontaktem (np. stare „GA4 event”), sprawdź, czy nie dubluje tych zdarzeń. Jeśli dubluje, wstrzymaj go.

## Krok 4. Test i publikacja

1. W GTM kliknij **Podgląd**, wpisz `https://www.web-studio.pl`.
2. Na stronie w banerze kliknij **Akceptuję wszystkie**. Bez zgody tag działa w trybie ograniczonym i w raportach nic nie zobaczysz.
3. Kliknij numer telefonu, otwórz przycisk w rogu i wybierz WhatsApp, wyślij próbny formularz (np. „test pomiaru”).
4. W oknie Tag Assistant po lewej pojawią się `telefon_klik`, `kontakt_klik`, `formularz_wyslany`, a przy każdym **Tagi uruchomione: GA4 - zdarzenia kontaktu**.
5. W Analytics: **Raporty → Czas rzeczywisty** (albo Administracja → DebugView) zdarzenia widać po kilku sekundach.
6. W GTM kliknij **Prześlij** → **Opublikuj** (nazwa wersji np. „Zdarzenia kontaktu”).

## Krok 5. Ustawienia w Google Analytics

Administracja (koło zębate):

1. **Wyświetlanie danych → Kluczowe zdarzenia → Nowe kluczowe zdarzenie**. Dodaj, wpisując nazwy ręcznie:
   - `formularz_wyslany`
   - `telefon_klik`
   - `kontakt_klik`

   To są Twoje „leady”: będą widoczne w raportach pozyskania i można na nie optymalizować reklamy Google.
2. **Wyświetlanie danych → Definicje niestandardowe → Utwórz wymiar niestandardowy**, zakres **Zdarzenie**. Zrób trzy: `miejsce`, `kanal`, `profil` (nazwa wymiaru może być po polsku, parametr dokładnie jak tu). Dzięki temu zobaczysz np., z której podstrony dzwonią i czy wolą WhatsApp, czy telefon.
3. **Zbieranie i przechowywanie danych → Przechowywanie danych**: ustaw **14 miesięcy**, bo tak jest w polityce prywatności.
4. **Strumienie danych** → strumień strony: adres `https://www.web-studio.pl`.

Nowe zdarzenia w zwykłych raportach (Zaangażowanie → Zdarzenia) pojawiają się po 24–48 godzinach. W czasie rzeczywistym od razu.

## Krok 6. Clarity (przy okazji)

GTM → tag Microsoft Clarity → **Ustawienia zaawansowane → Ustawienia zgody → Wymagaj dodatkowej zgody** → dodaj `analytics_storage`. Bez tego Clarity nagrywa także osoby, które nie zgodziły się na statystyki.

## Później: piksel Meta i reklamy Google

Ta sama reguła z kroku 2 wystarczy do konwersji Meta (zdarzenie `Lead` lub `Contact`) i Google Ads. Tag piksela Meta ustaw z wymaganą zgodą `ad_storage`, a Metę dopisz w polityce prywatności (jest już wymieniona jako odbiorca).

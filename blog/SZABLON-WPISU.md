# Szablon wpisu „Poradnik”

Nowy wpis = nowy plik w `strona/src/content/poradnik/<adres-wpisu>.md`. Nazwa pliku to adres: `/poradnik/<adres-wpisu>`. Skopiuj poniższy blok, uzupełnij i zbuduj stronę. Wzór gotowego wpisu: `blad-500-wordpress-po-wirusie.md`.

Plik zaczynający się od `_` jest pomijany. `szkic: true` też ukrywa wpis.

```md
---
tytul: "Problem słowami klienta (H1)"
tytulSeo: "Do 65 znaków, z frazą z Google"
opis: "Do 160 znaków. Co się stało i co z tego wynika dla czytelnika."
data: 2026-12-14
kategoria: "Bezpieczeństwo"   # Bezpieczeństwo | Awarie WordPressa | Przeprowadzki | Poczta | Koszty | Google | Sklepy i rezerwacje | WCAG
usluga:
  href: "/opieka-nad-strona"
  nazwa: "opieka nad stroną internetową"
skrot:                         # 2–4 zdania, można <strong>
  - "Co się stało."
  - "Co było przyczyną."
  - "Jaki efekt."
faq:                           # 2–3 pytania z „Podobnych pytań” w Google
  - q: "Pytanie?"
    a: "Krótka odpowiedź."
szkic: false
---

## Sytuacja
Kto (z nazwą i linkiem albo branża + okolica), jaki objaw, co widział klient.

## Diagnoza
Co sprawdziłem i co było przyczyną. Krótki fragment logu albo zrzut ekranu (bez haseł i kluczy).

## Rozwiązanie
1. Kroki prostym językiem.

## Efekt
Fakt albo liczba.

## Co możesz sprawdzić sam
- 3–5 punktów dla czytelnika.
```

Pasek „Masz podobny problem?” z linkiem do usługi, sekcja FAQ (z danymi dla Google) i „Inne wpisy” dodają się same.

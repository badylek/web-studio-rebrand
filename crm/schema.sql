-- CRM web-studio.pl (Cloudflare D1 / SQLite)
-- Kwoty w groszach (INTEGER), daty jako RRRR-MM-DD, znaczniki czasu w UTC.

CREATE TABLE IF NOT EXISTS kontakty (
  id TEXT PRIMARY KEY,
  nazwa TEXT NOT NULL,                       -- imię i nazwisko (albo firma, gdy osoby nie znamy)
  firma TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  telefon TEXT NOT NULL DEFAULT '',
  nip TEXT NOT NULL DEFAULT '',
  zrodlo TEXT NOT NULL DEFAULT '',
  typ TEXT NOT NULL DEFAULT 'lead' CHECK (typ IN ('lead','klient','byly')),
  notatki TEXT NOT NULL DEFAULT '',
  ostatni_kontakt TEXT,                      -- kiedy ostatnio rozmawialiśmy
  kontakt_co_dni INTEGER NOT NULL DEFAULT 180, -- 0 = nie przypominaj
  odloz_do TEXT,                             -- „nie teraz”: ukryj na pulpicie do tej daty
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_kontakty_email ON kontakty (email);

CREATE TABLE IF NOT EXISTS szanse (
  id TEXT PRIMARY KEY,
  kontakt_id TEXT NOT NULL REFERENCES kontakty(id) ON DELETE CASCADE,
  tytul TEXT NOT NULL,
  wartosc INTEGER NOT NULL DEFAULT 0,
  etap TEXT NOT NULL DEFAULT 'nowe' CHECK (etap IN ('nowe','rozmowa','wycena','wygrane','przegrane')),
  notatka TEXT NOT NULL DEFAULT '',
  strona TEXT NOT NULL DEFAULT '',           -- podstrona, z której przyszło zapytanie
  zmieniono TEXT NOT NULL DEFAULT (datetime('now')),
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_szanse_kontakt ON szanse (kontakt_id);

CREATE TABLE IF NOT EXISTS projekty (
  id TEXT PRIMARY KEY,
  kontakt_id TEXT REFERENCES kontakty(id) ON DELETE RESTRICT,
  nazwa TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'w_trakcie' CHECK (status IN ('w_trakcie','materialy','zakonczony','wstrzymany')),
  budzet INTEGER NOT NULL DEFAULT 0,
  repo TEXT NOT NULL DEFAULT '',
  staging TEXT NOT NULL DEFAULT '',
  domena TEXT NOT NULL DEFAULT '',
  notatka TEXT NOT NULL DEFAULT '',
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_projekty_kontakt ON projekty (kontakt_id);

CREATE TABLE IF NOT EXISTS odnowienia (
  id TEXT PRIMARY KEY,
  kontakt_id TEXT NOT NULL REFERENCES kontakty(id) ON DELETE RESTRICT,
  rodzaj TEXT NOT NULL DEFAULT 'domena' CHECK (rodzaj IN ('domena','hosting','poczta','opieka','inne')),
  nazwa TEXT NOT NULL,                       -- np. firma.pl albo NVME 3
  dostawca TEXT NOT NULL DEFAULT '',         -- gdzie jest kupiona i odnawiana
  termin TEXT NOT NULL,
  co_miesiecy INTEGER NOT NULL DEFAULT 12,
  koszt INTEGER NOT NULL DEFAULT 0,          -- ile płacę ja (netto)
  cena INTEGER NOT NULL DEFAULT 0,           -- ile płaci klient (netto)
  oplacone INTEGER NOT NULL DEFAULT 0,       -- klient zapłacił za najbliższy okres
  notatka TEXT NOT NULL DEFAULT '',
  utworzono TEXT NOT NULL DEFAULT (datetime('now')),
  serwer TEXT NOT NULL DEFAULT '',           -- na którym serwerze stoi strona
  mail_dnia TEXT                             -- kiedy przygotowano mail o tym odnowieniu
);
CREATE INDEX IF NOT EXISTS idx_odnowienia_termin ON odnowienia (termin);
CREATE INDEX IF NOT EXISTS idx_odnowienia_kontakt ON odnowienia (kontakt_id);

CREATE TABLE IF NOT EXISTS zadania (
  id TEXT PRIMARY KEY,
  tresc TEXT NOT NULL,
  termin TEXT,
  zrobione INTEGER NOT NULL DEFAULT 0,
  kontakt_id TEXT REFERENCES kontakty(id) ON DELETE SET NULL,
  projekt_id TEXT REFERENCES projekty(id) ON DELETE SET NULL,
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_zadania_termin ON zadania (zrobione, termin);

CREATE TABLE IF NOT EXISTS aktywnosci (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kontakt_id TEXT REFERENCES kontakty(id) ON DELETE CASCADE,
  typ TEXT NOT NULL,                         -- lead, notatka, kontakt, etap, odnowienie, projekt
  tresc TEXT NOT NULL,
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_aktywnosci_kontakt ON aktywnosci (kontakt_id);

CREATE TABLE IF NOT EXISTS sesje (
  token_hash TEXT PRIMARY KEY,
  wygasa INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS logowania (       -- blokada zgadywania hasła
  ip TEXT PRIMARY KEY,
  proby INTEGER NOT NULL,
  do_kiedy INTEGER NOT NULL
);

-- Kopia faktur sprzedaży z iFirmy, tylko do odczytu. Kwoty w setnych częściach waluty.
CREATE TABLE IF NOT EXISTS faktury (
  id TEXT PRIMARY KEY,                       -- FakturaId z iFirmy
  numer TEXT NOT NULL DEFAULT '',
  nazwa TEXT NOT NULL DEFAULT '',            -- klient tak, jak na fakturze
  nip TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL,
  termin TEXT,
  brutto INTEGER NOT NULL DEFAULT 0,
  zaplacono INTEGER NOT NULL DEFAULT 0,
  waluta TEXT NOT NULL DEFAULT 'PLN',
  pobrano INTEGER NOT NULL,
  korekta TEXT                               -- numer korekty z iFirmy; taka faktura nie jest zaległością
);
CREATE INDEX IF NOT EXISTS idx_faktury_data ON faktury (data);

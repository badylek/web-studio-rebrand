-- Wizytówki wczytane z pliku Google nie mają jeszcze miejsca w Mapach (place_id, lat, lng): znajdzie je pierwszy pomiar.
-- SQLite nie zdejmie NOT NULL, więc tabele trzeba zbudować od nowa. Dzieci przed rodzicem, żeby kaskada niczego nie usunęła.
CREATE TABLE nowe_wizytowki (
  id TEXT PRIMARY KEY,
  place_id TEXT UNIQUE,                      -- identyfikator miejsca w Google
  kod TEXT NOT NULL DEFAULT '',              -- kod sklepu z pliku Google
  kontakt_id TEXT REFERENCES kontakty(id) ON DELETE SET NULL,
  nazwa TEXT NOT NULL,
  adres TEXT NOT NULL DEFAULT '',
  kraj TEXT NOT NULL DEFAULT 'PL',
  strona TEXT NOT NULL DEFAULT '',
  telefon TEXT NOT NULL DEFAULT '',
  kategoria TEXT NOT NULL DEFAULT '',
  lat REAL,
  lng REAL,
  ocena REAL,
  opinie INTEGER NOT NULL DEFAULT 0,
  godziny INTEGER NOT NULL DEFAULT 0,        -- czy podano godziny otwarcia
  potwierdzona INTEGER NOT NULL DEFAULT 0,   -- czy ma właściciela w Google
  zamknieta INTEGER NOT NULL DEFAULT 0,      -- Google pokazuje firmę jako zamkniętą (też tymczasowo)
  stan TEXT NOT NULL DEFAULT '',             -- kłopot ze stanem w pliku Google: Zawieszony, Nie opublikowano, Duplikat
  frazy TEXT NOT NULL DEFAULT '',            -- każda w osobnym wierszu
  zmierzono TEXT,                            -- dzień ostatniego udanego pomiaru
  proba TEXT,                                -- dzień ostatniej próby, także nieudanej
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO nowe_wizytowki (id, place_id, kontakt_id, nazwa, adres, strona, telefon, kategoria, lat, lng, ocena, opinie, godziny, potwierdzona, zamknieta, frazy, zmierzono, proba, utworzono)
  SELECT id, place_id, kontakt_id, nazwa, adres, strona, telefon, kategoria, lat, lng, ocena, opinie, godziny, potwierdzona, zamknieta, frazy, zmierzono, proba, utworzono FROM wizytowki;

CREATE TABLE nowe_pozycje AS SELECT * FROM pozycje;
CREATE TABLE nowe_opinie AS SELECT * FROM opinie;
DROP TABLE pozycje;
DROP TABLE opinie;
DROP TABLE wizytowki;
ALTER TABLE nowe_wizytowki RENAME TO wizytowki;

CREATE TABLE pozycje (
  wizytowka_id TEXT NOT NULL REFERENCES wizytowki(id) ON DELETE CASCADE,
  dzien TEXT NOT NULL,
  fraza TEXT NOT NULL,
  pozycja INTEGER,                           -- NULL = poza pierwszą dwudziestką
  wyzej TEXT NOT NULL DEFAULT '[]',          -- JSON: nazwy firm wyżej na liście
  PRIMARY KEY (wizytowka_id, dzien, fraza)
);
INSERT INTO pozycje SELECT * FROM nowe_pozycje;
DROP TABLE nowe_pozycje;

CREATE TABLE opinie (
  wizytowka_id TEXT NOT NULL REFERENCES wizytowki(id) ON DELETE CASCADE,
  dzien TEXT NOT NULL,
  ocena REAL,
  ile INTEGER NOT NULL,
  PRIMARY KEY (wizytowka_id, dzien)
);
INSERT INTO opinie SELECT * FROM nowe_opinie;
DROP TABLE nowe_opinie;

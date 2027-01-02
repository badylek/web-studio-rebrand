-- Wizytówki Google klientów i cotygodniowe pozycje w Mapach
CREATE TABLE wizytowki (
  id TEXT PRIMARY KEY,
  place_id TEXT NOT NULL UNIQUE,             -- identyfikator miejsca w Google
  kontakt_id TEXT REFERENCES kontakty(id) ON DELETE SET NULL,
  nazwa TEXT NOT NULL,
  adres TEXT NOT NULL DEFAULT '',
  strona TEXT NOT NULL DEFAULT '',
  telefon TEXT NOT NULL DEFAULT '',
  kategoria TEXT NOT NULL DEFAULT '',
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  ocena REAL,
  opinie INTEGER NOT NULL DEFAULT 0,
  godziny INTEGER NOT NULL DEFAULT 0,        -- czy podano godziny otwarcia
  potwierdzona INTEGER NOT NULL DEFAULT 0,   -- czy ma właściciela w Google
  zamknieta INTEGER NOT NULL DEFAULT 0,      -- Google pokazuje firmę jako zamkniętą (też tymczasowo)
  frazy TEXT NOT NULL DEFAULT '',            -- każda w osobnym wierszu
  zmierzono TEXT,                            -- dzień ostatniego udanego pomiaru
  proba TEXT,                                -- dzień ostatniej próby, także nieudanej
  utworzono TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE pozycje (
  wizytowka_id TEXT NOT NULL REFERENCES wizytowki(id) ON DELETE CASCADE,
  dzien TEXT NOT NULL,
  fraza TEXT NOT NULL,
  pozycja INTEGER,                           -- NULL = poza pierwszą dwudziestką
  wyzej TEXT NOT NULL DEFAULT '[]',          -- JSON: nazwy firm wyżej na liście
  PRIMARY KEY (wizytowka_id, dzien, fraza)
);

CREATE TABLE opinie (
  wizytowka_id TEXT NOT NULL REFERENCES wizytowki(id) ON DELETE CASCADE,
  dzien TEXT NOT NULL,
  ocena REAL,
  ile INTEGER NOT NULL,
  PRIMARY KEY (wizytowka_id, dzien)
);

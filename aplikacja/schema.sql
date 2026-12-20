-- Baza aplikacji social media (Cloudflare D1)
CREATE TABLE IF NOT EXISTS firmy (
  id TEXT PRIMARY KEY,
  nazwa TEXT NOT NULL,
  branza TEXT DEFAULT '',
  marka TEXT DEFAULT '{}',        -- JSON: kolory, font, logo, ton, opis, zakazy, cta...
  filary TEXT DEFAULT '[]',       -- JSON: [{nazwa, opis, udzial}]
  obserwowane TEXT DEFAULT '[]',  -- JSON: lista adresów profili FB/IG z branży
  utworzono TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS uzytkownicy (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  firma_id TEXT REFERENCES firmy(id),
  rola TEXT NOT NULL DEFAULT 'klient', -- 'admin' albo 'klient'
  utworzono TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS kody (
  email TEXT PRIMARY KEY,
  kod_hash TEXT NOT NULL,
  wygasa INTEGER NOT NULL,
  proby INTEGER NOT NULL DEFAULT 0,
  wyslano INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sesje (
  token_hash TEXT PRIMARY KEY,
  uzytkownik_id TEXT NOT NULL,
  firma_id TEXT,
  wygasa INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS materialy (
  id TEXT PRIMARY KEY,
  firma_id TEXT NOT NULL,
  typ TEXT NOT NULL,              -- 'zdjecie' | 'notatka' | 'glosowka'
  klucz TEXT,                     -- plik w R2
  tekst TEXT DEFAULT '',          -- notatka klienta albo transkrypcja głosówki
  opis_ai TEXT DEFAULT '',        -- opis zdjęcia przez AI
  fokus_x REAL DEFAULT 0.5,       -- gdzie jest najważniejszy obiekt (0–1), do kadrowania
  fokus_y REAL DEFAULT 0.5,
  status TEXT DEFAULT 'gotowy',   -- 'przetwarzanie' | 'gotowy' | 'blad'
  utworzono TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_materialy_firma ON materialy(firma_id, utworzono);
CREATE TABLE IF NOT EXISTS inspiracje (
  id TEXT PRIMARY KEY,
  firma_id TEXT NOT NULL,
  zrodlo TEXT,                    -- 'facebook' | 'instagram'
  profil TEXT,
  tekst TEXT,
  url TEXT,
  reakcje INTEGER DEFAULT 0,
  komentarze INTEGER DEFAULT 0,
  data_posta TEXT,
  obrazek TEXT DEFAULT '',        -- miniatura skopiowana do R2
  pobrano TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_inspiracje_firma ON inspiracje(firma_id, pobrano);
CREATE TABLE IF NOT EXISTS pomysly (
  id TEXT PRIMARY KEY,
  firma_id TEXT NOT NULL,
  tytul TEXT NOT NULL,
  opis TEXT DEFAULT '',
  filar TEXT DEFAULT '',
  szablon TEXT DEFAULT 'foto',
  material_ids TEXT DEFAULT '[]',
  zrodlo TEXT DEFAULT 'ai',       -- 'ai' | 'tygodniowe'
  status TEXT DEFAULT 'nowy',     -- 'nowy' | 'uzyty' | 'odrzucony'
  utworzono TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS posty (
  id TEXT PRIMARY KEY,
  firma_id TEXT NOT NULL,
  pomysl_id TEXT,
  szablon TEXT NOT NULL,
  naglowek TEXT DEFAULT '',
  podtytul TEXT DEFAULT '',
  tekst TEXT DEFAULT '',
  hashtagi TEXT DEFAULT '',
  filar TEXT DEFAULT '',
  material_ids TEXT DEFAULT '[]',
  status TEXT DEFAULT 'szkic',    -- 'szkic' | 'gotowy' | 'opublikowany'
  utworzono TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_posty_firma ON posty(firma_id, utworzono);
CREATE TABLE IF NOT EXISTS koszty (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  firma_id TEXT,
  rodzaj TEXT,                    -- 'post' | 'pomysly' | 'zdjecie' | 'glosowka' | 'apify'
  model TEXT,
  koszt_usd REAL DEFAULT 0,
  utworzono TEXT DEFAULT (datetime('now'))
);

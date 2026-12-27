-- Numer korekty z iFirmy albo „ręcznie”. Puste = faktura bez korekty.
ALTER TABLE faktury ADD COLUMN korekta TEXT NOT NULL DEFAULT '';

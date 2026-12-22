-- Zmyślone dane do obejrzenia panelu lokalnie. Nie wgrywaj na produkcję.
INSERT INTO kontakty (id, nazwa, firma, email, telefon, zrodlo, typ, ostatni_kontakt, notatki) VALUES
 ('k1','Anna Przykładowa','Gabinet Uśmiech','anna@example.com','600 100 200','polecenie','klient',date('now','-420 days'),'Woli kontakt telefoniczny.'),
 ('k2','Piotr Testowy','Transport Testowy','piotr@example.com','600 100 201','e-mail','klient',date('now','-260 days'),''),
 ('k3','Ewa Wzorcowa','Kwiaciarnia Wzór','ewa@example.com','600 100 202','telefon','klient',date('now','-20 days'),''),
 ('k4','Jan Próbny','Stolarnia Próba','','600 100 203','telefon','lead',NULL,''),
 ('k5','Maria Demo','Biuro Demo','maria@example.com','','strona WWW','lead',NULL,''),
 ('k6','Tomasz Dawny','Serwis Dawny','tomasz@example.com','600 100 204','polecenie','byly',date('now','-700 days'),'');
INSERT INTO szanse (id, kontakt_id, tytul, wartosc, etap, notatka) VALUES
 ('s1','k5','Zapytanie: Maria Demo',0,'nowe','Potrzebuję nowej strony dla biura, obecna nie działa na telefonie.'),
 ('s2','k4','Strona z galerią realizacji',350000,'rozmowa','Chce pokazać meble na wymiar.'),
 ('s3','k2','Odświeżenie strony firmowej',420000,'wycena','Wycena wysłana mailem.'),
 ('s4','k3','Sklep z bukietami',600000,'wygrane','');
INSERT INTO projekty (id, kontakt_id, nazwa, status, budzet, domena, staging) VALUES
 ('p1','k3','Sklep z bukietami','materialy',600000,'example.com','test.example.com'),
 ('p2','k1','Strona gabinetu','zakonczony',320000,'example.org','');
INSERT INTO odnowienia (id, kontakt_id, rodzaj, nazwa, dostawca, termin, koszt, cena, oplacone) VALUES
 ('o1','k1','domena','example.org','Rejestrator',date('now','+6 days'),5100,10000,0),
 ('o2','k1','hosting','Hosting gabinetu','Hostingodawca',date('now','-3 days'),14900,35000,1),
 ('o3','k2','poczta','Poczta transport','Hostingodawca',date('now','+24 days'),9900,20000,0),
 ('o4','k3','domena','example.com','Rejestrator',date('now','+190 days'),5100,10000,0);
INSERT INTO zadania (id, tresc, termin, kontakt_id, projekt_id) VALUES
 ('z1','Poprosić o zdjęcia bukietów',date('now'),'k3','p1'),
 ('z2','Zapytać o decyzję w sprawie wyceny',date('now','-2 days'),'k2',NULL),
 ('z3','Zaktualizować wtyczki',date('now','+5 days'),'k1',NULL);
INSERT INTO aktywnosci (kontakt_id, typ, tresc, utworzono) VALUES
 ('k2','etap','Odświeżenie strony firmowej: Wycena wysłana',datetime('now','-3 days')),
 ('k3','etap','Sklep z bukietami: Wygrane',datetime('now','-1 day')),
 ('k5','lead','Nowe zapytanie (strona WWW): Potrzebuję nowej strony dla biura, obecna nie działa na telefonie.',datetime('now','-2 hours'));

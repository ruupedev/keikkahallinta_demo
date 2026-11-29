// Kuvitteelliset esimerkkitiedot. Kaikki nimet ja osoitteet ovat keksittyjä.
//
// Data ei ole migraatio, koska kohteiden pitää olla aina "tälle päivälle".
// Backend ajaa tämän, kun päivälle ei ole kohteita, tai kun demo nollataan.
// Päivä lasketaan Suomen ajassa.
//
// Työajat (joka päivä, myös viikonloppuna, jotta demo toimii minä päivänä tahansa):
//   Elli 07-16, Matti 07-14, Sanna 07-17, Pekka 07-18, Olli 07-17, Kalle 07-15.
//   Liisa 07-17 kaikkina muina päivinä paitsi tänään -> tänään Vapaa.
//   Kalle on sairaana eilisestä ylihuomiseen -> tänään Sairas.
//   Lisätekijät (8-15), jotta lista näyttää oikean kokoiselta porukalta:
//     Aki 06-12, Iida 12-20, Venla 07-15, Jussi 08-16, Tiina 09-13, Mikko 07-17,
//     Nelli 10-18, Riikka 07-16 (sairaana vain tänään).
//   Lisätekijät on valittu niin, ettei kukaan heistä sovi alla kuvattuihin kohteisiin
//   (omat keikat päällekkäin, työaika muualla tai allergia). Testiskenaario pysyy
//   siis samana. src/sijaiset.test.ts varmistaa tämän.
//
// Testiskenaario: merkitse Elli Esimerkki sairaaksi tälle päivälle.
//   Ellin Valmis-kohde (07:00) pysyy hänellä, kolme Odottaa-kohdetta jää ilman tekijää.
//
// Siirtymäaika: eri osoitteiden keikkojen väliin tarvitaan 30 min (src/sijaiset.ts).
//
//   Hämeenkatu 08:30-10:00, koira
//     Matti: koira-allergia ja päällekkäinen vuoro   -> ei ehdolla
//     Sanna: päällekkäinen vuoro (08:00-10:30)        -> ei ehdolla
//     Olli:  päällekkäinen vuoro (09:00-10:30)        -> ei ehdolla
//     Pekka: seuraava keikka 10:30, väli tasan 30 min -> EHDOLLA
//   Testitie 11:00-13:00, kissa
//     Pekka: kissa-allergia                           -> ei ehdolla
//     Matti: päällekkäinen vuoro (12:00-13:30)        -> ei ehdolla
//     Olli:  edellinen päättyy 10:30, väli 30 min     -> EHDOLLA (reunatapaus)
//     Sanna: edellinen päättyy 10:30, seuraava alkaa 13:30 -> EHDOLLA (reunatapaus)
//   Mallikuja 14:30-15:30, ei lemmikkejä
//     Olli:  päällekkäinen vuoro (14:00-16:00)        -> ei ehdolla
//     Matti: työaika päättyy 14:00                    -> ei ehdolla
//     Sanna: edellinen päättyy 14:30, ei siirtymäaikaa -> ei ehdolla
//     Pekka: seuraava keikka 16:00, väli 30 min       -> EHDOLLA
//   Kaikissa: Liisa (Vapaa) omana ryhmänään, Kalle (Sairas) ei koskaan ehdolla.
//
// Viimeistelykatu 16:30-18:00, koira: kukaan töissä oleva ei sovi -> uudelleenajoitus.
//   Elli, Sanna, Olli: työaika loppuu ennen 18:00. Matti: allergia ja työaika.
//   Pekka: päällekkäin Prototyypintie 16:00-17:30. Liisa: vapaalla.

export const DEMODATA_SQL = `
SELECT pg_advisory_xact_lock(4242);

DELETE FROM kohteet;
DELETE FROM tyontekijat;  -- poistaa myös työajat ja poissaolot (ON DELETE CASCADE)

-- Puhelinnumerot ovat keksittyjä.
INSERT INTO tyontekijat (id, nimi, allergiat, puhelin) VALUES
    (1, 'Elli Esimerkki',   '{}',            '+358 50 000 0101'),
    (2, 'Matti Malli',      '{Koira}',       '+358 50 000 0102'),
    (3, 'Sanna Sijainen',   '{}',            '+358 50 000 0103'),
    (4, 'Pekka Testinen',   '{Kissa}',       '+358 50 000 0104'),
    (5, 'Olli Oivallinen',  '{}',            '+358 50 000 0105'),
    (6, 'Liisa Lomalainen', '{}',            '+358 50 000 0106'),
    (7, 'Kalle Kuumeinen',  '{Koira,Kissa}', '+358 50 000 0107'),
    (8, 'Aki Aamuvirkku',   '{}',            '+358 50 000 0108'),
    (9, 'Iida Iltavuoro',   '{}',            '+358 50 000 0109'),
    (10, 'Venla Vuorolainen', '{Kissa}',     '+358 50 000 0110'),
    (11, 'Jussi Jatkuva',   '{Koira}',       '+358 50 000 0111'),
    (12, 'Tiina Tuntinen',  '{}',            '+358 50 000 0112'),
    (13, 'Mikko Moppinen',  '{}',            '+358 50 000 0113'),
    (14, 'Riikka Rättinen', '{}',            '+358 50 000 0114'),
    (15, 'Nelli Nopea',     '{Koira,Kissa}', '+358 50 000 0115');

SELECT setval('tyontekijat_id_seq', (SELECT MAX(id) FROM tyontekijat));

INSERT INTO tyoajat (tyontekija_id, viikonpaiva, alku, loppu)
SELECT t.id, pv, t.alku::time, t.loppu::time
FROM (VALUES
    (1, '07:00', '16:00'),
    (2, '07:00', '14:00'),
    (3, '07:00', '17:00'),
    (4, '07:00', '18:00'),
    (5, '07:00', '17:00'),
    (6, '07:00', '17:00'),
    (7, '07:00', '15:00'),
    (8, '06:00', '12:00'),
    (9, '12:00', '20:00'),
    (10, '07:00', '15:00'),
    (11, '08:00', '16:00'),
    (12, '09:00', '13:00'),
    (13, '07:00', '17:00'),
    (14, '07:00', '16:00'),
    (15, '10:00', '18:00')
) AS t(id, alku, loppu)
CROSS JOIN generate_series(1, 7) AS pv
WHERE NOT (t.id = 6 AND pv = EXTRACT(ISODOW FROM (now() AT TIME ZONE 'Europe/Helsinki'))::int);

INSERT INTO poissaolot (tyontekija_id, alku, loppu)
SELECT v.id, p.tanaan + v.alku, p.tanaan + v.loppu
FROM (VALUES (7, -1, 2), (14, 0, 0)) AS v(id, alku, loppu)
CROSS JOIN (SELECT (now() AT TIME ZONE 'Europe/Helsinki')::date AS tanaan) AS p;

-- Asiakkaat ja puhelinnumerot ovat keksittyjä. Demo ei lähetä viestejä oikeasti.
INSERT INTO kohteet (osoite, postinumero, kaupunki, status, pvm, kello, kesto, tekija_id, lemmikit, asiakas_nimi, asiakas_puhelin)
SELECT v.osoite, v.postinumero, v.kaupunki, v.status, p.tanaan, v.kello::time, v.kesto, v.tekija_id, v.lemmikit::text[],
       v.asiakas_nimi, v.asiakas_puhelin
FROM (VALUES
    -- Elli Esimerkki
    ('Demokatu 1 A 3',       '33100', 'Tampere',  'Valmis',    '07:00',  60, 1, '{}',      'Aino Asiakas',      '+358 40 000 0001'),
    ('Hämeenkatu 12 B 7',    '33100', 'Tampere',  'Odottaa',   '08:30',  90, 1, '{Koira}', 'Ville Varaaja',     '+358 40 000 0002'),
    ('Testitie 4',           '33200', 'Tampere',  'Odottaa',   '11:00', 120, 1, '{Kissa}', 'Kaisa Kokeilu',     '+358 40 000 0003'),
    ('Mallikuja 9 C 21',     '33500', 'Tampere',  'Odottaa',   '14:30',  60, 1, '{}',      'Timo Tilaaja',      '+358 40 000 0004'),
    -- Matti Malli
    ('Harjoituspolku 2',     '33180', 'Tampere',  'Käynnissä', '08:00', 120, 2, '{}',      'Hanna Harjoitus',   '+358 40 000 0005'),
    ('Kokeilukatu 15 A 2',   '33210', 'Tampere',  'Odottaa',   '12:00',  90, 2, '{}',      'Jari Järjestäjä',   '+358 40 000 0006'),
    -- Sanna Sijainen
    ('Esimerkkiraitti 6',    '33100', 'Tampere',  'Käynnissä', '08:00', 150, 3, '{}',      'Mirja Malliasiakas','+358 40 000 0007'),
    ('Kuvitelmankatu 3 B',   '33230', 'Tampere',  'Odottaa',   '13:30',  60, 3, '{Koira}', 'Pertti Puhdas',     '+358 40 000 0008'),
    -- Pekka Testinen
    ('Luonnoskuja 8',        '33400', 'Tampere',  'Odottaa',   '10:30',  60, 4, '{Koira}', 'Sari Siisti',       '+358 40 000 0009'),
    ('Prototyypintie 11',    '33470', 'Ylöjärvi', 'Odottaa',   '16:00',  90, 4, '{}',      'Olavi Ovikello',    '+358 40 000 0010'),
    -- Olli Oivallinen
    ('Simulaatiokatu 5 A 1', '33100', 'Tampere',  'Odottaa',   '09:00',  90, 5, '{}',      'Leena Lattia',      '+358 40 000 0011'),
    ('Demotie 20',           '33720', 'Tampere',  'Odottaa',   '14:00', 120, 5, '{Kissa}', 'Kalevi Kotiasiakas','+358 40 000 0012'),
    -- Aki Aamuvirkku (06-12)
    ('Aamuraitti 2',         '33100', 'Tampere',  'Valmis',    '06:30',  90, 8, '{}',      'Elina Esitäyttö',   '+358 40 000 0015'),
    ('Kokouskuja 4 B 9',     '33200', 'Tampere',  'Käynnissä', '08:00', 210, 8, '{Koira}', 'Pasi Palaveri',     '+358 40 000 0016'),
    -- Iida Iltavuoro (12-20)
    ('Iltatie 14',           '33300', 'Tampere',  'Odottaa',   '13:00',  60, 9, '{}',      'Anja Arvio',        '+358 40 000 0017'),
    ('Vaihtoehtokuja 5',     '33310', 'Tampere',  'Odottaa',   '14:00', 120, 9, '{Kissa}', 'Hannu Hahmotelma',  '+358 40 000 0018'),
    ('Päätepiste 1 A 4',     '33560', 'Tampere',  'Odottaa',   '16:00', 150, 9, '{}',      'Kirsi Kaavio',      '+358 40 000 0019'),
    -- Venla Vuorolainen (07-15, kissa-allergia)
    ('Ohjelmakatu 22',       '33100', 'Tampere',  'Käynnissä', '08:00', 120, 10, '{Koira}', 'Raimo Rakenne',    '+358 40 000 0020'),
    ('Kaaviotie 6 C 12',     '33210', 'Tampere',  'Odottaa',   '10:30',  90, 10, '{}',      'Maija Mittari',    '+358 40 000 0021'),
    ('Piirustuskatu 17',     '33230', 'Tampere',  'Odottaa',   '12:30', 120, 10, '{}',      'Tapio Tuloste',    '+358 40 000 0022'),
    -- Jussi Jatkuva (08-16, koira-allergia)
    ('Rajapinta 9',          '33400', 'Tampere',  'Käynnissä', '08:00', 120, 11, '{}',      'Outi Otanta',      '+358 40 000 0023'),
    ('Vertailukuja 3',       '33410', 'Tampere',  'Odottaa',   '10:30', 150, 11, '{Kissa}', 'Kari Koeajo',      '+358 40 000 0024'),
    ('Tulostie 11 B 2',      '33500', 'Tampere',  'Odottaa',   '14:00',  90, 11, '{}',      'Sirpa Sivu',       '+358 40 000 0025'),
    -- Tiina Tuntinen (09-13)
    ('Puolipäiväntie 7',     '33580', 'Tampere',  'Odottaa',   '09:00',  90, 12, '{}',      'Lauri Lomake',     '+358 40 000 0026'),
    ('Välikatu 18',          '33100', 'Tampere',  'Odottaa',   '11:00',  90, 12, '{Koira}', 'Helena Hakemisto', '+358 40 000 0027'),
    -- Mikko Moppinen (07-17)
    ('Siivouskuja 1 A 1',    '33180', 'Tampere',  'Käynnissä', '08:00', 150, 13, '{}',      'Jorma Jäsennys',   '+358 40 000 0028'),
    ('Kiiltokatu 8',         '33200', 'Tampere',  'Odottaa',   '11:00', 120, 13, '{Kissa}', 'Ritva Raportti',   '+358 40 000 0029'),
    ('Pölytie 25',           '33470', 'Ylöjärvi', 'Odottaa',   '14:00', 120, 13, '{}',      'Seppo Selite',     '+358 40 000 0030'),
    -- Nelli Nopea (10-18, koira- ja kissa-allergia)
    ('Pikatie 3',            '33720', 'Tampere',  'Odottaa',   '10:30',  90, 15, '{}',      'Tuula Tiivistelmä','+358 40 000 0031'),
    ('Nopeakuja 12',         '33300', 'Tampere',  'Odottaa',   '12:30',  60, 15, '{}',      'Erkki Esikatselu', '+358 40 000 0032'),
    ('Ripeäraitti 4 B 6',    '33540', 'Tampere',  'Odottaa',   '14:00', 120, 15, '{}',      'Marja Muistio',    '+358 40 000 0033'),
    -- Valmiiksi ilman tekijää
    ('Pilottipolku 1',       '33580', 'Tampere',  'Odottaa',   '15:00',  60, NULL::int, '{Koira,Kissa}', 'Raija Rappunen', '+358 40 000 0013'),
    -- Ilman tekijää, eikä kukaan sovi -> uudelleenajoitus
    ('Viimeistelykatu 7',    '33540', 'Tampere',  'Odottaa',   '16:30',  90, NULL::int, '{Koira}',       'Eero Esimerkki', '+358 40 000 0014')
) AS v(osoite, postinumero, kaupunki, status, kello, kesto, tekija_id, lemmikit, asiakas_nimi, asiakas_puhelin)
CROSS JOIN (SELECT (now() AT TIME ZONE 'Europe/Helsinki')::date AS tanaan) AS p;
`;

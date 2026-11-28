// Kuvitteelliset esimerkkitiedot. Kaikki nimet ja osoitteet ovat keksittyjä.
//
// Data ei ole migraatio, koska kohteiden pitää olla aina "tälle päivälle".
// Backend ajaa tämän, kun päivälle ei ole kohteita, tai kun demo nollataan.
// Päivä lasketaan Suomen ajassa.
//
// Testiskenaario: merkitse Elli Esimerkki sairaaksi.
//   Ellin Valmis-kohde (07:00) pysyy hänellä, kolme Odottaa-kohdetta jää ilman tekijää.
//
//   Hämeenkatu 08:30-10:00, koira
//     Matti: koira-allergia ja päällekkäinen vuoro   -> ei ehdolla
//     Sanna: päällekkäinen vuoro (08:00-10:30)        -> ei ehdolla
//     Olli:  päällekkäinen vuoro (09:30-11:00)        -> ei ehdolla
//     Pekka: vapaa 10:30 asti                         -> EHDOLLA
//   Testitie 11:00-13:00, kissa
//     Pekka: kissa-allergia                           -> ei ehdolla
//     Matti: päällekkäinen vuoro (12:00-13:30)        -> ei ehdolla
//     Olli:  edellinen vuoro päättyy 11:00            -> EHDOLLA (reunatapaus)
//     Sanna: seuraava vuoro alkaa 13:00               -> EHDOLLA (reunatapaus)
//   Mallikuja 14:30-15:30, ei lemmikkejä
//     Olli:  päällekkäinen vuoro (14:00-16:00)        -> ei ehdolla
//     Matti, Sanna, Pekka                             -> EHDOLLA
//   Kaikissa: Liisa (Vapaa) omana ryhmänään, Kalle (Sairas) ei koskaan ehdolla.

export const DEMODATA_SQL = `
SELECT pg_advisory_xact_lock(4242);

DELETE FROM kohteet;
DELETE FROM tyontekijat;

INSERT INTO tyontekijat (id, nimi, status, allergiat) VALUES
    (1, 'Elli Esimerkki',   'Töissä', '{}'),
    (2, 'Matti Malli',      'Töissä', '{Koira}'),
    (3, 'Sanna Sijainen',   'Töissä', '{}'),
    (4, 'Pekka Testinen',   'Töissä', '{Kissa}'),
    (5, 'Olli Oivallinen',  'Töissä', '{}'),
    (6, 'Liisa Lomalainen', 'Vapaa',  '{}'),
    (7, 'Kalle Kuumeinen',  'Sairas', '{Koira,Kissa}');

SELECT setval('tyontekijat_id_seq', (SELECT MAX(id) FROM tyontekijat));

INSERT INTO kohteet (osoite, postinumero, kaupunki, status, pvm, kello, kesto, tekija_id, lemmikit)
SELECT v.osoite, v.postinumero, v.kaupunki, v.status, p.tanaan, v.kello::time, v.kesto, v.tekija_id, v.lemmikit::text[]
FROM (VALUES
    -- Elli Esimerkki
    ('Demokatu 1 A 3',       '33100', 'Tampere',  'Valmis',    '07:00',  60, 1, '{}'),
    ('Hämeenkatu 12 B 7',    '33100', 'Tampere',  'Odottaa',   '08:30',  90, 1, '{Koira}'),
    ('Testitie 4',           '33200', 'Tampere',  'Odottaa',   '11:00', 120, 1, '{Kissa}'),
    ('Mallikuja 9 C 21',     '33500', 'Tampere',  'Odottaa',   '14:30',  60, 1, '{}'),
    -- Matti Malli
    ('Harjoituspolku 2',     '33180', 'Tampere',  'Käynnissä', '08:00', 120, 2, '{}'),
    ('Kokeilukatu 15 A 2',   '33210', 'Tampere',  'Odottaa',   '12:00',  90, 2, '{}'),
    -- Sanna Sijainen
    ('Esimerkkiraitti 6',    '33100', 'Tampere',  'Käynnissä', '08:00', 150, 3, '{}'),
    ('Kuvitelmankatu 3 B',   '33230', 'Tampere',  'Odottaa',   '13:00',  90, 3, '{Koira}'),
    -- Pekka Testinen
    ('Luonnoskuja 8',        '33400', 'Tampere',  'Odottaa',   '10:30',  60, 4, '{Koira}'),
    ('Prototyypintie 11',    '33470', 'Ylöjärvi', 'Odottaa',   '16:00',  90, 4, '{}'),
    -- Olli Oivallinen
    ('Simulaatiokatu 5 A 1', '33100', 'Tampere',  'Odottaa',   '09:30',  90, 5, '{}'),
    ('Demotie 20',           '33720', 'Tampere',  'Odottaa',   '14:00', 120, 5, '{Kissa}'),
    -- Valmiiksi ilman tekijää
    ('Pilottipolku 1',       '33580', 'Tampere',  'Odottaa',   '15:00',  60, NULL::int, '{Koira,Kissa}')
) AS v(osoite, postinumero, kaupunki, status, kello, kesto, tekija_id, lemmikit)
CROSS JOIN (SELECT (now() AT TIME ZONE 'Europe/Helsinki')::date AS tanaan) AS p;
`;

-- Kotova Demo: tietokannan rakenne (Postgres).
-- Netlify ajaa tämän automaattisesti deployssa. Älä muokkaa ajettua migraatiota,
-- vaan tee muutokset uutena migraatiotiedostona.

CREATE TABLE tyontekijat (
    id         SERIAL PRIMARY KEY,
    nimi       TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'Töissä'
               CHECK (status IN ('Töissä', 'Vapaa', 'Sairas')),
    allergiat  TEXT[] NOT NULL DEFAULT '{}'
               CHECK (allergiat <@ ARRAY['Koira', 'Kissa'])
);

CREATE TABLE kohteet (
    id          SERIAL PRIMARY KEY,
    osoite      TEXT NOT NULL,
    postinumero TEXT NOT NULL,
    kaupunki    TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'Odottaa'
                CHECK (status IN ('Odottaa', 'Käynnissä', 'Valmis')),
    pvm         DATE NOT NULL,
    kello       TIME NOT NULL,
    kesto       INTEGER NOT NULL CHECK (kesto > 0),   -- minuutteina
    tekija_id   INTEGER REFERENCES tyontekijat(id) ON DELETE SET NULL,  -- NULL = ilman tekijää
    lemmikit    TEXT[] NOT NULL DEFAULT '{}'
                CHECK (lemmikit <@ ARRAY['Koira', 'Kissa'])
);

CREATE INDEX kohteet_pvm_idx ON kohteet (pvm);

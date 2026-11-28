-- Työajat (viikkorytmi) ja poissaolot. Työntekijän status lasketaan näistä:
--   Sairas = poissaolo osuu päivälle, Töissä = päivälle on työaika, muuten Vapaa.

CREATE TABLE tyoajat (
    tyontekija_id INTEGER  NOT NULL REFERENCES tyontekijat(id) ON DELETE CASCADE,
    viikonpaiva   SMALLINT NOT NULL CHECK (viikonpaiva BETWEEN 1 AND 7),  -- 1 = ma ... 7 = su (ISO)
    alku          TIME     NOT NULL,
    loppu         TIME     NOT NULL,
    CHECK (alku < loppu),
    PRIMARY KEY (tyontekija_id, viikonpaiva)
);

CREATE TABLE poissaolot (
    id            SERIAL PRIMARY KEY,
    tyontekija_id INTEGER NOT NULL REFERENCES tyontekijat(id) ON DELETE CASCADE,
    alku          DATE    NOT NULL,
    loppu         DATE    NOT NULL,
    syy           TEXT    NOT NULL DEFAULT 'Sairas' CHECK (syy IN ('Sairas')),
    CHECK (alku <= loppu)
);

CREATE INDEX poissaolot_tyontekija_idx ON poissaolot (tyontekija_id, loppu);

-- Status ei ole enää tallennettu kenttä.
ALTER TABLE tyontekijat DROP COLUMN status;

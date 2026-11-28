-- Kohteen asiakas (keksitty) ja asiakkaille lähetetyt viestit (demo: ei oikeaa lähetystä).

ALTER TABLE kohteet
    ADD COLUMN asiakas_nimi    TEXT,
    ADD COLUMN asiakas_puhelin TEXT;

CREATE TABLE viestit (
    id         SERIAL PRIMARY KEY,
    kohde_id   INTEGER NOT NULL REFERENCES kohteet(id) ON DELETE CASCADE,
    puhelin    TEXT NOT NULL,
    teksti     TEXT NOT NULL,
    ehdotukset JSONB NOT NULL,  -- [{ pvm, kello }]
    lahetetty  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX viestit_kohde_idx ON viestit (kohde_id);

// Backend: Express-sovellus, jota Netlify ajaa palvelimettomana funktiona.
// Tietokanta on Netlify Database (Postgres). serverless-http tekee tästä Lambda-tyylisen
// funktion, jolle Netlify ei konfiguroi yhteyttä automaattisesti. Osoite luetaan siksi
// ympäristömuuttujasta: NETLIFY_DB_URL, tai käsin asetettu DATABASE_URL.

import express, { Router, type Response } from "express";
import serverless from "serverless-http";
import { getDatabase, type DatabaseConnection } from "@netlify/database";
import { DEMODATA_SQL } from "../lib/demodata";
import { arvioiTyontekija } from "../../src/sijaiset";
import { uudelleenajoitusViesti } from "../../src/tekstiviesti";
import { nytMinuutteina } from "../../src/aika";
import { osuuHakuun } from "../../src/haku";
import { ehdotaAjat, vapaatAjat, type PaivanTilanne } from "../../src/aikaehdotukset";
import type { AikaEhdotus, Kohde, Tyoaika, Tyontekija } from "../../src/types";

const TANAAN = "(now() AT TIME ZONE 'Europe/Helsinki')::date";

// Yhteys avataan vasta ensimmäisessä pyynnössä, jotta puuttuva osoite ei kaada funktiota.
let yhteys: DatabaseConnection | null = null;
function tietokanta(): DatabaseConnection {
  if (!yhteys) {
    const connectionString = process.env.NETLIFY_DB_URL ?? process.env.DATABASE_URL;
    if (!connectionString) throw new Error("Tietokannan osoite puuttuu (NETLIFY_DB_URL / DATABASE_URL)");
    yhteys = getDatabase({ connectionString });
  }
  return yhteys;
}

// Pool tai transaktion client: molemmilla on query().
interface Kysely {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: (text: string, params?: unknown[]) => Promise<{ rows: any[]; rowCount: number | null }>;
}
const pool = (): Kysely => tietokanta().pool as unknown as Kysely;

// Ajaa esimerkkidatan uudelleen (useita lauseita, yksi transaktio).
async function lataaDemodata() {
  await pool().query(`BEGIN; ${DEMODATA_SQL} COMMIT;`);
}

// Demo on aina "tälle päivälle": jos päivälle ei ole kohteita, data luodaan uudelleen.
// Myös vanhan muotoinen data (ei työaikoja, asiakkaita tai puhelinnumeroita) luodaan uudelleen.
async function varmistaPaivanData() {
  const { rows } = await pool().query(
    `SELECT EXISTS (SELECT 1 FROM kohteet WHERE pvm = ${TANAAN} AND asiakas_nimi IS NOT NULL)
        AND EXISTS (SELECT 1 FROM tyoajat)
        AND EXISTS (SELECT 1 FROM tyontekijat WHERE puhelin IS NOT NULL) AS on_dataa`,
  );
  if (!rows[0].on_dataa) await lataaDemodata();
}

async function tanaan(q: Kysely): Promise<string> {
  return (await q.query(`SELECT to_char(${TANAAN}, 'YYYY-MM-DD') AS pvm`)).rows[0].pvm;
}

// Kohteen kentät samassa muodossa kuin Kohde-tyyppi.
const KOHDE_KENTAT = `
  id, osoite, postinumero, kaupunki, status,
  to_char(pvm, 'YYYY-MM-DD') AS pvm,
  to_char(kello, 'HH24:MI')  AS kello,
  kesto, tekija_id, lemmikit, asiakas_nimi, asiakas_puhelin,
  (SELECT to_char(max(v.lahetetty) AT TIME ZONE 'Europe/Helsinki', 'YYYY-MM-DD"T"HH24:MI')
     FROM viestit v WHERE v.kohde_id = kohteet.id) AS uusi_aika_ehdotettu`;

// Työntekijät Tyontekija-muodossa päivälle $1. Status lasketaan poissaoloista ja viikkorytmistä.
function tyontekijaSql(ehto = "") {
  return `
    SELECT t.id, t.nimi, t.allergiat, t.puhelin,
      CASE
        WHEN EXISTS (SELECT 1 FROM poissaolot p
                     WHERE p.tyontekija_id = t.id AND $1::date BETWEEN p.alku AND p.loppu) THEN 'Sairas'
        WHEN ta.alku IS NOT NULL THEN 'Töissä'
        ELSE 'Vapaa'
      END AS status,
      CASE WHEN ta.alku IS NULL THEN NULL
           ELSE json_build_object('alku', to_char(ta.alku, 'HH24:MI'), 'loppu', to_char(ta.loppu, 'HH24:MI'))
      END AS tyoaika,
      COALESCE((SELECT json_agg(json_build_object('viikonpaiva', v.viikonpaiva,
                                                  'alku', to_char(v.alku, 'HH24:MI'),
                                                  'loppu', to_char(v.loppu, 'HH24:MI'))
                                ORDER BY v.viikonpaiva)
                FROM tyoajat v WHERE v.tyontekija_id = t.id), '[]'::json) AS viikko,
      COALESCE((SELECT json_agg(json_build_object('id', p.id,
                                                  'alku', to_char(p.alku, 'YYYY-MM-DD'),
                                                  'loppu', to_char(p.loppu, 'YYYY-MM-DD'))
                                ORDER BY p.alku)
                FROM poissaolot p WHERE p.tyontekija_id = t.id AND p.loppu >= $1::date), '[]'::json) AS poissaolot
    FROM tyontekijat t
    LEFT JOIN tyoajat ta ON ta.tyontekija_id = t.id AND ta.viikonpaiva = EXTRACT(ISODOW FROM $1::date)
    ${ehto}
    ORDER BY t.nimi`;
}

async function haeTyontekija(q: Kysely, pvm: string, id: number): Promise<Tyontekija | undefined> {
  return (await q.query(tyontekijaSql("WHERE t.id = $2"), [pvm, id])).rows[0];
}

// --- Syötteen tarkistus ---

const onPvm = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const onKello = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const onId = (s: unknown) => Number.isInteger(Number(s)) && Number(s) > 0;

class Keskeytys {
  constructor(
    public status: number,
    public body: object,
  ) {}
}
const keskeyta = (status: number, body: object): never => {
  throw new Keskeytys(status, body);
};

// Ajaa fn:n transaktiossa. keskeyta() perii muutokset ja vastaa annetulla statuksella.
async function transaktio<T>(res: Response, fn: (q: Kysely) => Promise<T>) {
  const client = await tietokanta().pool.connect();
  const q = client as unknown as Kysely;
  try {
    await q.query("BEGIN");
    const tulos = await fn(q);
    await q.query("COMMIT");
    res.json(tulos);
  } catch (err) {
    await q.query("ROLLBACK").catch(() => {});
    if (err instanceof Keskeytys) res.status(err.status).json(err.body);
    else throw err;
  } finally {
    client.release();
  }
}

// Lukitsee työntekijän rivin transaktion ajaksi, jotta samanaikaiset muutokset eivät mene ristiin.
async function lukitseTyontekija(q: Kysely, id: number) {
  const { rowCount } = await q.query("SELECT 1 FROM tyontekijat WHERE id = $1 FOR UPDATE", [id]);
  if (!rowCount) keskeyta(404, { virhe: "Työntekijää ei löydy" });
}

// --- Reitit ---

export const app = express();
app.use(express.json());

const api = Router();

api.get("/health", (_req, res) => {
  res.json({ ok: true });
});

api.get("/tyontekijat", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await pool().query(tyontekijaSql(), [await tanaan(pool())]);
  res.json(rows);
});

// Päivän kohteet (Suomen aikaa).
api.get("/kohteet", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await pool().query(
    `SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm = ${TANAAN} ORDER BY kello, id`,
  );
  res.json(rows);
});

// Varaushaku, kun asiakas soittaa: tämän päivän ja tulevat kohteet asiakkaan nimellä,
// osoitteella, postinumerolla tai puhelinnumerolla (missä tahansa kirjoitusasussa).
// Sama hakusääntö kuin käyttöliittymässä (src/haku.ts). ?q=...
const HAKUTULOKSIA = 20;
api.get("/haku", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (q.length < 2 || q.length > 100) {
    res.json([]);
    return;
  }
  await varmistaPaivanData();
  const { rows } = await pool().query(
    `SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm >= ${TANAAN} ORDER BY pvm, kello, id`,
  );
  res.json((rows as Kohde[]).filter((k) => osuuHakuun(k, q)).slice(0, HAKUTULOKSIA));
});

// Peruu (poistaa) kohteen, kun asiakas peruu ajan. Tekijä vapautuu, ja kohteen
// viestit poistuvat mukana (ON DELETE CASCADE). Vain odottavan, ei menneen kohteen.
api.delete("/kohteet/:id", async (req, res) => {
  const kohdeId = Number(req.params.id);
  if (!onId(kohdeId)) {
    res.status(400).json({ virhe: "Virheellinen kohde" });
    return;
  }
  await transaktio(res, async (q) => {
    const kohde: (Kohde & { mennyt: boolean }) | undefined = (
      await q.query(`SELECT ${KOHDE_KENTAT}, pvm < ${TANAAN} AS mennyt FROM kohteet WHERE id = $1 FOR UPDATE`, [
        kohdeId,
      ])
    ).rows[0];
    if (!kohde) return keskeyta(404, { virhe: "Kohdetta ei löydy. Se on ehkä jo peruttu." });
    if (kohde.mennyt) return keskeyta(409, { virhe: "Mennyttä kohdetta ei voi perua" });
    if (kohde.status !== "Odottaa") {
      return keskeyta(409, { virhe: `Kohde on jo ${kohde.status === "Valmis" ? "valmis" : "käynnissä"}, sitä ei voi perua` });
    }
    await q.query(`DELETE FROM kohteet WHERE id = $1`, [kohdeId]);
    const { mennyt: _, ...peruttu } = kohde;
    return peruttu as Kohde;
  });
});

// Asettaa tekijän kohteelle, jolla ei ole tekijää. Body: { tekija_id }.
// Säännöt tarkistetaan uudelleen tuoreesta datasta, koska selaimen tieto voi olla vanha.
// Kohde ja työntekijä lukitaan, jotta kaksi samanaikaista asetusta ei anna samalle
// tekijälle päällekkäisiä vuoroja.
api.patch("/kohteet/:id/tekija", async (req, res) => {
  const kohdeId = Number(req.params.id);
  const tekijaId = Number(req.body?.tekija_id);
  if (!onId(kohdeId) || !onId(tekijaId)) {
    res.status(400).json({ virhe: "Virheellinen kohde tai tekijä" });
    return;
  }

  await transaktio(res, async (q) => {
    const kohde: Kohde | undefined = (
      await q.query(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE id = $1 FOR UPDATE`, [kohdeId])
    ).rows[0];
    if (!kohde) return keskeyta(404, { virhe: "Kohdetta ei löydy" });
    if (kohde.tekija_id !== null) return keskeyta(409, { virhe: "Kohteella on jo tekijä" });

    await lukitseTyontekija(q, tekijaId);
    const tyontekija = (await haeTyontekija(q, kohde.pvm, tekijaId))!;
    const paivanKohteet: Kohde[] = (
      await q.query(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm = $1::date`, [kohde.pvm])
    ).rows;

    const arvio = arvioiTyontekija(kohde, tyontekija, paivanKohteet);
    if (arvio.ryhma !== "sopii") {
      return keskeyta(409, { virhe: `${tyontekija.nimi} ei voi tehdä kohdetta`, syyt: arvio.syyt });
    }

    return (
      await q.query(`UPDATE kohteet SET tekija_id = $1 WHERE id = $2 RETURNING ${KOHDE_KENTAT}`, [
        tekijaId,
        kohdeId,
      ])
    ).rows[0] as Kohde;
  });
});

// Korvaa työntekijän viikkorytmin. Body: { viikko: [{ viikonpaiva, alku, loppu }] }.
// Puuttuva viikonpäivä = vapaa.
api.put("/tyontekijat/:id/tyoajat", async (req, res) => {
  const id = Number(req.params.id);
  const viikko: unknown = req.body?.viikko;
  const kunnossa =
    onId(id) &&
    Array.isArray(viikko) &&
    viikko.every(
      (p) =>
        Number.isInteger(p?.viikonpaiva) &&
        p.viikonpaiva >= 1 &&
        p.viikonpaiva <= 7 &&
        onKello(p.alku) &&
        onKello(p.loppu) &&
        p.alku < p.loppu,
    ) &&
    new Set(viikko.map((p) => p.viikonpaiva)).size === viikko.length;
  if (!kunnossa) {
    res.status(400).json({ virhe: "Virheellinen työaika: alun pitää olla ennen loppua" });
    return;
  }

  await transaktio(res, async (q) => {
    await lukitseTyontekija(q, id);
    await q.query("DELETE FROM tyoajat WHERE tyontekija_id = $1", [id]);
    for (const p of viikko as Tyoaika[]) {
      await q.query("INSERT INTO tyoajat (tyontekija_id, viikonpaiva, alku, loppu) VALUES ($1, $2, $3, $4)", [
        id,
        p.viikonpaiva,
        p.alku,
        p.loppu,
      ]);
    }
    return haeTyontekija(q, await tanaan(q), id);
  });
});

// Sairastumisen esikatselu: mitkä Odottaa-kohteet vapautuisivat. ?alku=YYYY-MM-DD&loppu=YYYY-MM-DD
api.get("/tyontekijat/:id/sairastuminen", async (req, res) => {
  const id = Number(req.params.id);
  const { alku, loppu } = req.query;
  if (!onId(id) || !onPvm(alku) || !onPvm(loppu) || alku > loppu) {
    res.status(400).json({ virhe: "Virheellinen ajanjakso" });
    return;
  }
  const { rows } = await pool().query(
    `SELECT ${KOHDE_KENTAT} FROM kohteet
     WHERE tekija_id = $1 AND status = 'Odottaa' AND pvm BETWEEN $2::date AND $3::date
     ORDER BY pvm, kello`,
    [id, alku, loppu],
  );
  res.json(rows);
});

// Merkitsee työntekijän sairaaksi. Body: { alku, loppu }.
// Ajanjakson Odottaa-kohteet jäävät ilman tekijää; Käynnissä- ja Valmis-kohteet pysyvät.
api.post("/tyontekijat/:id/poissaolot", async (req, res) => {
  const id = Number(req.params.id);
  const { alku, loppu } = req.body ?? {};
  if (!onId(id) || !onPvm(alku) || !onPvm(loppu) || alku > loppu) {
    res.status(400).json({ virhe: "Virheellinen ajanjakso: alun pitää olla ennen loppua" });
    return;
  }

  await transaktio(res, async (q) => {
    await lukitseTyontekija(q, id);
    await q.query("INSERT INTO poissaolot (tyontekija_id, alku, loppu) VALUES ($1, $2, $3)", [id, alku, loppu]);
    const vapautetut: Kohde[] = (
      await q.query(
        `UPDATE kohteet SET tekija_id = NULL
         WHERE tekija_id = $1 AND status = 'Odottaa' AND pvm BETWEEN $2::date AND $3::date
         RETURNING ${KOHDE_KENTAT}`,
        [id, alku, loppu],
      )
    ).rows;
    return { vapautetut };
  });
});

// Poistaa poissaolon. Vapautuneita kohteita ei palauteta automaattisesti.
api.delete("/poissaolot/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!onId(id)) {
    res.status(400).json({ virhe: "Virheellinen poissaolo" });
    return;
  }
  const { rowCount } = await pool().query("DELETE FROM poissaolot WHERE id = $1", [id]);
  if (!rowCount) {
    res.status(404).json({ virhe: "Poissaoloa ei löydy" });
    return;
  }
  res.json({ ok: true });
});

// --- Uudelleenajoitus ---

const EHDOTUSPAIVIA = 14;

async function haeVapaaKohde(q: Kysely, id: number): Promise<Kohde> {
  const kohde: Kohde | undefined = (await q.query(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE id = $1`, [id])).rows[0];
  if (!kohde) return keskeyta(404, { virhe: "Kohdetta ei löydy" });
  if (kohde.tekija_id !== null) return keskeyta(409, { virhe: "Kohteella on jo tekijä" });
  if (!kohde.asiakas_puhelin) return keskeyta(409, { virhe: "Asiakkaan puhelinnumero puuttuu" });
  return kohde;
}

// Nykyhetki: tämä päivä Suomen ajassa ja demon kello (src/aika.ts, DEMO_KELLO)
// minuutteina keskiyöstä.
async function nykyhetki(q: Kysely): Promise<{ pvm: string; minuutit: number }> {
  const r = (await q.query(`SELECT to_char(${TANAAN}, 'YYYY-MM-DD') AS pvm`)).rows[0];
  return { pvm: r.pvm, minuutit: nytMinuutteina() };
}

async function paivanTilanne(q: Kysely, pvm: string): Promise<PaivanTilanne> {
  return {
    pvm,
    tyontekijat: (await q.query(tyontekijaSql(), [pvm])).rows,
    kohteet: (await q.query(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm = $1::date`, [pvm])).rows,
  };
}

// Kolme uutta aikaa seuraavilta päiviltä. Tälle päivälle vain aikoja, jotka alkavat
// aikaisintaan tunnin päästä (Suomen aikaa).
async function laskeEhdotukset(q: Kysely, kohde: Kohde): Promise<AikaEhdotus[]> {
  const nyt = await nykyhetki(q);

  const pvmt: string[] = (
    await q.query(
      `SELECT to_char(d, 'YYYY-MM-DD') AS pvm
       FROM generate_series($1::date, $1::date + ($2::int - 1), interval '1 day') AS d`,
      [nyt.pvm, EHDOTUSPAIVIA],
    )
  ).rows.map((r) => r.pvm);

  const kohteet: Kohde[] = (
    await q.query(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm BETWEEN $1::date AND $2::date`, [
      pvmt[0],
      pvmt[pvmt.length - 1],
    ])
  ).rows;

  const paivat: PaivanTilanne[] = [];
  for (const pvm of pvmt) {
    paivat.push({
      pvm,
      tyontekijat: (await q.query(tyontekijaSql(), [pvm])).rows,
      kohteet: kohteet.filter((k) => k.pvm === pvm),
    });
  }
  return ehdotaAjat(kohde, paivat, { pvm: nyt.pvm, minuutit: Number(nyt.minuutit) + 60 });
}

// Aikaehdotukset ja viestin esikatselu.
api.get("/kohteet/:id/uudet-ajat", async (req, res) => {
  const id = Number(req.params.id);
  if (!onId(id)) {
    res.status(400).json({ virhe: "Virheellinen kohde" });
    return;
  }
  await transaktio(res, async (q) => {
    const kohde = await haeVapaaKohde(q, id);
    const ehdotukset = await laskeEhdotukset(q, kohde);
    return { ehdotukset, viesti: uudelleenajoitusViesti(kohde, ehdotukset) };
  });
});

// "Lähettää" uudelleenajoitusviestin asiakkaalle. Demo: viesti tallennetaan vain viestilokiin.
// Body: { ehdotukset: [{ pvm, kello }] } (1-3 kpl, työnjohtajan valitsemat).
// Viestin teksti muodostetaan palvelimella, jotta tallennettu viesti on varmasti oikean muotoinen.
api.post("/kohteet/:id/uudelleenajoitus", async (req, res) => {
  const id = Number(req.params.id);
  const ehdotukset: unknown = req.body?.ehdotukset;
  const kunnossa =
    onId(id) &&
    Array.isArray(ehdotukset) &&
    ehdotukset.length >= 1 &&
    ehdotukset.length <= 3 &&
    ehdotukset.every((e) => onPvm(e?.pvm) && onKello(e?.kello));
  if (!kunnossa) {
    res.status(400).json({ virhe: "Valitse 1-3 aikaa" });
    return;
  }

  await transaktio(res, async (q) => {
    const kohde = await haeVapaaKohde(q, id);
    const valitut = (ehdotukset as { pvm: string; kello: string }[]).map(({ pvm, kello }) => ({ pvm, kello }));

    // Ajat on voitu ehdottaa vanhentuneesta tilanteesta: niiden pitää olla yhä tuoreissa ehdotuksissa.
    const tuoreet = await laskeEhdotukset(q, kohde);
    const vanhentuneet = valitut.filter((v) => !tuoreet.some((t) => t.pvm === v.pvm && t.kello === v.kello));
    if (vanhentuneet.length > 0) {
      return keskeyta(409, { virhe: "Tilanne on muuttunut: kaikki valitut ajat eivät ole enää vapaina. Päivitä ehdotukset." });
    }

    const teksti = uudelleenajoitusViesti(kohde, valitut);
    const viesti = (
      await q.query(
        `INSERT INTO viestit (kohde_id, puhelin, teksti, ehdotukset) VALUES ($1, $2, $3, $4)
         RETURNING id, puhelin, teksti, to_char(lahetetty AT TIME ZONE 'Europe/Helsinki', 'YYYY-MM-DD"T"HH24:MI') AS lahetetty`,
        [id, kohde.asiakas_puhelin, teksti, JSON.stringify(valitut)],
      )
    ).rows[0];
    const paivitetty: Kohde = (await q.query(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE id = $1`, [id])).rows[0];
    return { viesti, kohde: paivitetty };
  });
});

// --- Uusi kohde ---

const ELAIMET = ["Koira", "Kissa"];

// Aiemmat osoitteet (kaikista kohteista) uuden kohteen pohjaksi: asiakas ja lemmikit täyttyvät.
api.get("/osoitteet", async (_req, res) => {
  const { rows } = await pool().query(`
    SELECT DISTINCT ON (osoite, postinumero, kaupunki)
           osoite, postinumero, kaupunki, asiakas_nimi, asiakas_puhelin, lemmikit
    FROM kohteet
    ORDER BY osoite, postinumero, kaupunki, pvm DESC, id DESC`);
  res.json(rows);
});

// Luonnos uudesta kohteesta vapaiden aikojen laskentaa varten (id 0 = ei tallennettu).
// Osoite on tyhjä, joten vapaissa ajoissa siirtymäaika vaaditaan aina (varovainen arvio).
function luonnos(pvm: string, kesto: number, lemmikit: string[]): Kohde {
  return {
    id: 0,
    osoite: "",
    postinumero: "",
    kaupunki: "",
    status: "Odottaa",
    pvm,
    kello: "00:00",
    kesto,
    tekija_id: null,
    lemmikit: lemmikit as Kohde["lemmikit"],
    asiakas_nimi: null,
    asiakas_puhelin: null,
    uusi_aika_ehdotettu: null,
  };
}

const onKesto = (k: unknown) => Number.isInteger(k) && (k as number) >= 30 && (k as number) <= 480;
const onLemmikit = (l: unknown): l is string[] =>
  Array.isArray(l) && l.every((x) => ELAIMET.includes(x)) && new Set(l).size === l.length;

// Päivän vapaat ajat uudelle kohteelle. ?pvm=YYYY-MM-DD&kesto=90&lemmikit=Koira,Kissa
// Tälle päivälle vain ajat, jotka eivät ole vielä alkaneet.
api.get("/vapaat-ajat", async (req, res) => {
  const pvm = req.query.pvm;
  const kesto = Number(req.query.kesto);
  const lemmikit = typeof req.query.lemmikit === "string" && req.query.lemmikit ? req.query.lemmikit.split(",") : [];
  if (!onPvm(pvm) || !onKesto(kesto) || !onLemmikit(lemmikit)) {
    res.status(400).json({ virhe: "Virheellinen päivä, kesto tai lemmikit" });
    return;
  }
  const hetki = await nykyhetki(pool());
  if (pvm < hetki.pvm) {
    res.status(400).json({ virhe: "Päivä on jo mennyt" });
    return;
  }
  const paiva = await paivanTilanne(pool(), pvm);
  const ajat = vapaatAjat(luonnos(pvm, kesto, lemmikit), paiva, pvm === hetki.pvm ? hetki.minuutit : 0);
  res.json(ajat.map((a) => ({ kello: a.kello, sopivat: a.sopivat.map((t) => t.id) })));
});

// Lisää kohteen ja asettaa sille tekijän. Säännöt tarkistetaan palvelimella uudelleen.
// Body: { osoite, postinumero, kaupunki, asiakas_nimi, asiakas_puhelin, lemmikit, pvm, kello, kesto, tekija_id }
api.post("/kohteet", async (req, res) => {
  const b = req.body ?? {};
  const teksti = (s: unknown, max: number) => typeof s === "string" && s.trim().length > 0 && s.trim().length <= max;
  const virheet: string[] = [];
  if (!teksti(b.osoite, 100)) virheet.push("osoite");
  if (typeof b.postinumero !== "string" || !/^\d{5}$/.test(b.postinumero.trim())) virheet.push("postinumero (5 numeroa)");
  if (!teksti(b.kaupunki, 60)) virheet.push("kaupunki");
  if (!teksti(b.asiakas_nimi, 100)) virheet.push("asiakkaan nimi");
  if (typeof b.asiakas_puhelin !== "string" || !/^\+?[\d\s-]{6,20}$/.test(b.asiakas_puhelin.trim()))
    virheet.push("asiakkaan puhelin");
  if (!onLemmikit(b.lemmikit)) virheet.push("lemmikit");
  if (!onPvm(b.pvm)) virheet.push("päivä");
  if (!onKello(b.kello)) virheet.push("kellonaika");
  if (!onKesto(b.kesto)) virheet.push("kesto (30-480 min)");
  if (!onId(b.tekija_id)) virheet.push("tekijä");
  if (virheet.length > 0) {
    res.status(400).json({ virhe: `Tarkista: ${virheet.join(", ")}` });
    return;
  }

  await transaktio(res, async (q) => {
    const hetki = await nykyhetki(q);
    const [h, m] = (b.kello as string).split(":").map(Number);
    if (b.pvm < hetki.pvm || (b.pvm === hetki.pvm && h * 60 + m < hetki.minuutit)) {
      return keskeyta(400, { virhe: "Aika on jo mennyt" });
    }

    const tekijaId = Number(b.tekija_id);
    await lukitseTyontekija(q, tekijaId);
    const paiva = await paivanTilanne(q, b.pvm);
    const tyontekija = paiva.tyontekijat.find((t) => t.id === tekijaId)!;
    const uusi = { ...luonnos(b.pvm, b.kesto, b.lemmikit), kello: b.kello, osoite: b.osoite, postinumero: b.postinumero };
    const arvio = arvioiTyontekija(uusi, tyontekija, paiva.kohteet);
    if (arvio.ryhma !== "sopii") {
      return keskeyta(409, { virhe: `${tyontekija.nimi} ei voi tehdä kohdetta`, syyt: arvio.syyt });
    }

    return (
      await q.query(
        `INSERT INTO kohteet (osoite, postinumero, kaupunki, status, pvm, kello, kesto, tekija_id, lemmikit,
                              asiakas_nimi, asiakas_puhelin)
         VALUES ($1, $2, $3, 'Odottaa', $4, $5, $6, $7, $8, $9, $10)
         RETURNING ${KOHDE_KENTAT}`,
        [
          b.osoite.trim(),
          b.postinumero.trim(),
          b.kaupunki.trim(),
          b.pvm,
          b.kello,
          b.kesto,
          tekijaId,
          b.lemmikit,
          b.asiakas_nimi.trim(),
          b.asiakas_puhelin.trim(),
        ],
      )
    ).rows[0] as Kohde;
  });
});

// Palauttaa demon alkutilaan.
api.post("/nollaa", async (_req, res) => {
  await lataaDemodata();
  res.json({ ok: true });
});

// Redirect säilyttää alkuperäisen polun (/api/...), suora kutsu tulee funktion polulla.
app.use(["/api", "/.netlify/functions/api"], api);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ virhe: "Palvelinvirhe" });
});

export const handler = serverless(app);

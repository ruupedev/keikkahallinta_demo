// Backend: Express-sovellus, jota Netlify ajaa palvelimettomana funktiona.
// Tietokanta on Netlify Database (Postgres). serverless-http tekee tästä Lambda-tyylisen
// funktion, jolle Netlify ei konfiguroi yhteyttä automaattisesti. Osoite luetaan siksi
// ympäristömuuttujasta: NETLIFY_DB_URL, tai käsin asetettu DATABASE_URL.

import express, { Router } from "express";
import serverless from "serverless-http";
import { getDatabase, type DatabaseConnection } from "@netlify/database";
import { DEMODATA_SQL } from "../lib/demodata";
import { arvioiTyontekija } from "../../src/sijaiset";
import type { Kohde, Tyontekija } from "../../src/types";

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

// Ajaa esimerkkidatan uudelleen (useita lauseita, yksi transaktio).
async function lataaDemodata() {
  await tietokanta().pool.query(`BEGIN; ${DEMODATA_SQL} COMMIT;`);
}

// Demo on aina "tälle päivälle": jos päivälle ei ole kohteita, data luodaan uudelleen.
async function varmistaPaivanData() {
  const { rows } = await tietokanta().pool.query(
    `SELECT EXISTS (SELECT 1 FROM kohteet WHERE pvm = ${TANAAN}) AS on_dataa`,
  );
  if (!rows[0].on_dataa) await lataaDemodata();
}

export const app = express();
app.use(express.json());

const api = Router();

api.get("/health", (_req, res) => {
  res.json({ ok: true });
});

api.get("/tyontekijat", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await tietokanta().pool.query(
    "SELECT id, nimi, status, allergiat FROM tyontekijat ORDER BY nimi",
  );
  res.json(rows);
});

// Kohteen kentät samassa muodossa kuin frontendin Kohde-tyyppi.
const KOHDE_KENTAT = `
  id, osoite, postinumero, kaupunki, status,
  to_char(pvm, 'YYYY-MM-DD') AS pvm,
  to_char(kello, 'HH24:MI')  AS kello,
  kesto, tekija_id, lemmikit`;

// Päivän kohteet (Suomen aikaa).
api.get("/kohteet", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await tietokanta().pool.query(
    `SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm = ${TANAAN} ORDER BY kello, id`,
  );
  res.json(rows);
});

// Asettaa tekijän kohteelle, jolla ei ole tekijää. Body: { tekija_id }.
// Säännöt tarkistetaan uudelleen tuoreesta datasta, koska selaimen tieto voi olla vanha.
// Kohde ja työntekijä lukitaan transaktion ajaksi, jotta kaksi samanaikaista
// asetusta ei anna samalle tekijälle päällekkäisiä vuoroja.
api.patch("/kohteet/:id/tekija", async (req, res) => {
  const kohdeId = Number(req.params.id);
  const tekijaId = Number(req.body?.tekija_id);
  if (!Number.isInteger(kohdeId) || !Number.isInteger(tekijaId)) {
    res.status(400).json({ virhe: "Virheellinen kohde tai tekijä" });
    return;
  }

  const client = await tietokanta().pool.connect();
  const keskeyta = async (status: number, body: object) => {
    await client.query("ROLLBACK");
    res.status(status).json(body);
  };

  try {
    await client.query("BEGIN");

    const kohde = (
      await client.query<Kohde>(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE id = $1 FOR UPDATE`, [kohdeId])
    ).rows[0];
    if (!kohde) return await keskeyta(404, { virhe: "Kohdetta ei löydy" });
    if (kohde.tekija_id !== null) return await keskeyta(409, { virhe: "Kohteella on jo tekijä" });

    const tyontekija = (
      await client.query<Tyontekija>(
        "SELECT id, nimi, status, allergiat FROM tyontekijat WHERE id = $1 FOR UPDATE",
        [tekijaId],
      )
    ).rows[0];
    if (!tyontekija) return await keskeyta(404, { virhe: "Työntekijää ei löydy" });

    const paivanKohteet = (
      await client.query<Kohde>(`SELECT ${KOHDE_KENTAT} FROM kohteet WHERE pvm = $1::date`, [kohde.pvm])
    ).rows;
    const arvio = arvioiTyontekija(kohde, tyontekija, paivanKohteet);
    if (arvio.ryhma !== "sopii") {
      return await keskeyta(409, { virhe: `${tyontekija.nimi} ei voi tehdä kohdetta`, syyt: arvio.syyt });
    }

    const paivitetty = (
      await client.query<Kohde>(
        `UPDATE kohteet SET tekija_id = $1 WHERE id = $2 RETURNING ${KOHDE_KENTAT}`,
        [tekijaId, kohdeId],
      )
    ).rows[0];
    await client.query("COMMIT");
    res.json(paivitetty);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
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

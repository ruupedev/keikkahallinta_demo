// Backend: Express-sovellus, jota Netlify ajaa palvelimettomana funktiona.
// Tietokanta on Netlify Database (Postgres). serverless-http tekee tästä Lambda-tyylisen
// funktion, jolle Netlify ei konfiguroi yhteyttä automaattisesti. Osoite luetaan siksi
// ympäristömuuttujasta: NETLIFY_DB_URL, tai käsin asetettu DATABASE_URL.

import express, { Router } from "express";
import serverless from "serverless-http";
import { getDatabase, type DatabaseConnection } from "@netlify/database";
import { DEMODATA_SQL } from "../lib/demodata";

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

// Päivän kohteet (Suomen aikaa).
api.get("/kohteet", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await tietokanta().pool.query(`
    SELECT id, osoite, postinumero, kaupunki, status,
           to_char(pvm, 'YYYY-MM-DD') AS pvm,
           to_char(kello, 'HH24:MI')  AS kello,
           kesto, tekija_id, lemmikit
    FROM kohteet
    WHERE pvm = ${TANAAN}
    ORDER BY kello, id`);
  res.json(rows);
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

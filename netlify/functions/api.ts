// Backend: Express-sovellus, jota Netlify ajaa palvelimettomana funktiona.
// Tietokanta on Netlify Database (Postgres). Yhteysosoite tulee ympäristömuuttujasta
// NETLIFY_DB_URL. serverless-http tekee tästä Lambda-tyylisen funktion, jolle Netlify
// ei konfiguroi yhteyttä automaattisesti, joten osoite annetaan getDatabase:lle itse.

import express, { Router } from "express";
import serverless from "serverless-http";
import { getDatabase } from "@netlify/database";
import { DEMODATA_SQL } from "../lib/demodata";

const db = getDatabase({ connectionString: process.env.NETLIFY_DB_URL });
const TANAAN = "(now() AT TIME ZONE 'Europe/Helsinki')::date";

// Ajaa esimerkkidatan uudelleen (useita lauseita, yksi transaktio).
async function lataaDemodata() {
  await db.pool.query(`BEGIN; ${DEMODATA_SQL} COMMIT;`);
}

// Demo on aina "tälle päivälle": jos päivälle ei ole kohteita, data luodaan uudelleen.
async function varmistaPaivanData() {
  const { rows } = await db.pool.query(
    `SELECT EXISTS (SELECT 1 FROM kohteet WHERE pvm = ${TANAAN}) AS on_dataa`,
  );
  if (!rows[0].on_dataa) await lataaDemodata();
}

const app = express();
app.use(express.json());

const api = Router();

api.get("/health", (_req, res) => {
  res.json({ ok: true });
});

api.get("/tyontekijat", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await db.pool.query(
    "SELECT id, nimi, status, allergiat FROM tyontekijat ORDER BY nimi",
  );
  res.json(rows);
});

// Päivän kohteet (Suomen aikaa).
api.get("/kohteet", async (_req, res) => {
  await varmistaPaivanData();
  const { rows } = await db.pool.query(`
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

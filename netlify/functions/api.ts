// Backend: Express-sovellus, jota Netlify ajaa palvelimettomana funktiona.
// Netlify DB:n yhteysosoite tulee ympäristömuuttujasta NETLIFY_DATABASE_URL.

import express, { Router } from "express";
import serverless from "serverless-http";
import { neon } from "@netlify/neon";

const sql = neon();
const app = express();
app.use(express.json());

const api = Router();

api.get("/health", (_req, res) => {
  res.json({ ok: true });
});

api.get("/tyontekijat", async (_req, res) => {
  const rows = await sql`SELECT id, nimi, status, allergiat FROM tyontekijat ORDER BY nimi`;
  res.json(rows);
});

// ?pvm=YYYY-MM-DD, oletuksena tämä päivä
api.get("/kohteet", async (req, res) => {
  const pvm = typeof req.query.pvm === "string" ? req.query.pvm : null;
  const rows = await sql`
    SELECT id, osoite, postinumero, kaupunki, status,
           to_char(pvm, 'YYYY-MM-DD') AS pvm,
           to_char(kello, 'HH24:MI')  AS kello,
           kesto, tekija_id, lemmikit
    FROM kohteet
    WHERE pvm = COALESCE(${pvm}::date, CURRENT_DATE)
    ORDER BY kello`;
  res.json(rows);
});

// Redirect säilyttää alkuperäisen polun (/api/...), suora kutsu tulee funktion polulla.
app.use(["/api", "/.netlify/functions/api"], api);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ virhe: "Palvelinvirhe" });
});

export const handler = serverless(app);

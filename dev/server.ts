// Paikallinen kehitysympäristö: `npm run dev`.
// Käynnistää paikallisen Postgresin, ajaa migraatiot, Express-backendin ja Viten.
// Ei tarvitse Netlify-kirjautumista eikä koske tuotannon tietokantaan.
// Data säilyy kansiossa .netlify/db-dev (poista kansio, niin saat tyhjän kannan).

import { NetlifyDB } from "@netlify/database-dev";
import { createServer } from "vite";

const API_PORTTI = 8787;

const db = new NetlifyDB({ directory: ".netlify/db-dev", logger: () => {} });
const url = await db.start();
const ajetut = await db.applyMigrations("netlify/database/migrations");
if (ajetut.length) console.log("Migraatiot ajettu:", ajetut.join(", "));

// Backend lukee osoitteen tästä. Asetetaan ennen kuin api.ts ladataan.
process.env.NETLIFY_DB_URL = url;
const { app } = await import("../netlify/functions/api");
const api = app.listen(API_PORTTI);

const vite = await createServer({
  server: { proxy: { "/api": `http://localhost:${API_PORTTI}` } },
});
await vite.listen();
vite.printUrls();

async function sammuta() {
  await vite.close();
  api.close();
  await db.stop();
  process.exit(0);
}
process.on("SIGINT", sammuta);
process.on("SIGTERM", sammuta);

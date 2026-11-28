// Hakee päivän kohteet ja työntekijät ja näyttää kohteet kortteina.
// Varsinainen työnkulku (tekijän vaihto, status, sairastuminen) rakennetaan tämän päälle.

import { useEffect, useState } from "react";
import { haeKohteet, haeTyontekijat } from "./api";
import KohdeKortti from "./KohdeKortti";
import type { Kohde, Tyontekija } from "./types";

export default function App() {
  const [kohteet, setKohteet] = useState<Kohde[]>([]);
  const [tyontekijat, setTyontekijat] = useState<Tyontekija[]>([]);
  const [lataa, setLataa] = useState(true);
  const [virhe, setVirhe] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([haeKohteet(), haeTyontekijat()])
      .then(([k, t]) => {
        setKohteet(k);
        setTyontekijat(t);
      })
      .catch((e: Error) => setVirhe(e.message))
      .finally(() => setLataa(false));
  }, []);

  const tekija = (id: number | null) =>
    id === null ? undefined : tyontekijat.find((t) => t.id === id);

  return (
    <main>
      <h1>Päivän kohteet</h1>
      {lataa && <p>Ladataan…</p>}
      {virhe && <p className="virhe">Tietojen haku epäonnistui: {virhe}</p>}
      <section className="kortit">
        {kohteet.map((k) => (
          <KohdeKortti key={k.id} kohde={k} tekija={tekija(k.tekija_id)} />
        ))}
      </section>
    </main>
  );
}

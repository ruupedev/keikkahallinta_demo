// Runko: hakee päivän kohteet ja työntekijät ja näyttää ne listana.
// Varsinainen työnkulku (tekijän vaihto, status, sairastuminen) rakennetaan tämän päälle.

import { useEffect, useState } from "react";
import { haeKohteet, haeTyontekijat } from "./api";
import type { Kohde, Tyontekija } from "./types";

export default function App() {
  const [kohteet, setKohteet] = useState<Kohde[]>([]);
  const [tyontekijat, setTyontekijat] = useState<Tyontekija[]>([]);
  const [virhe, setVirhe] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([haeKohteet(), haeTyontekijat()])
      .then(([k, t]) => {
        setKohteet(k);
        setTyontekijat(t);
      })
      .catch((e: Error) => setVirhe(e.message));
  }, []);

  const nimi = (id: number | null) =>
    id === null ? "Ilman tekijää" : tyontekijat.find((t) => t.id === id)?.nimi ?? "?";

  return (
    <main>
      <h1>Päivän kohteet</h1>
      {virhe && <p className="virhe">Tietojen haku epäonnistui: {virhe}</p>}
      <ul className="kohteet">
        {kohteet.map((k) => (
          <li key={k.id}>
            <strong>{k.kello}</strong> ({k.kesto} min) {k.osoite}, {k.kaupunki}
            {" · "}
            {nimi(k.tekija_id)} · {k.status}
            {k.lemmikit.length > 0 && ` · ${k.lemmikit.join(", ")}`}
          </li>
        ))}
      </ul>
    </main>
  );
}

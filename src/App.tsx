// Hakee päivän kohteet ja työntekijät ja näyttää kohteet kortteina.
// Kohteen ilman tekijää voi valita: työntekijälista näyttää silloin, kuka sen voisi tehdä.

import { useEffect, useState } from "react";
import { haeKohteet, haeTyontekijat } from "./api";
import KohdeKortti from "./KohdeKortti";
import TyontekijaLista from "./TyontekijaLista";
import type { Kohde, KohdeStatus, Tyontekija } from "./types";

// Ryhmien järjestys näkymässä ylhäältä alas.
const STATUKSET: KohdeStatus[] = ["Odottaa", "Käynnissä", "Valmis"];

export default function App() {
  const [kohteet, setKohteet] = useState<Kohde[]>([]);
  const [tyontekijat, setTyontekijat] = useState<Tyontekija[]>([]);
  const [lataa, setLataa] = useState(true);
  const [virhe, setVirhe] = useState<string | null>(null);
  const [valittuId, setValittuId] = useState<number | null>(null);

  const valittuKohde = kohteet.find((k) => k.id === valittuId) ?? null;
  const vaihdaValinta = (id: number) => setValittuId((nyt) => (nyt === id ? null : id));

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
      {!lataa && !virhe && (
        <div className="asettelu">
          <div className="asettelu__kohteet">
            {STATUKSET.map((status) => {
              const ryhma = kohteet.filter((k) => k.status === status);
              return (
                <section key={status} className="ryhma">
                  <h2>
                    {status} <span className="ryhma__maara">{ryhma.length}</span>
                  </h2>
                  {ryhma.length === 0 ? (
                    <p className="ryhma__tyhja">Ei kohteita.</p>
                  ) : (
                    <div className="kortit">
                      {ryhma.map((k) => (
                        <KohdeKortti
                          key={k.id}
                          kohde={k}
                          tekija={tekija(k.tekija_id)}
                          valittu={k.id === valittuId}
                          onValitse={k.tekija_id === null ? () => vaihdaValinta(k.id) : undefined}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <TyontekijaLista
            tyontekijat={tyontekijat}
            kohteet={kohteet}
            valittuKohde={valittuKohde}
            onTyhjenna={() => setValittuId(null)}
          />
        </div>
      )}
    </main>
  );
}

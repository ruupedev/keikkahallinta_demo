// Hakee päivän kohteet ja työntekijät ja näyttää kohteet kortteina.
// Kohteen ilman tekijää voi valita: työntekijälista näyttää silloin, kuka sen voisi tehdä,
// ja sopivaa työntekijää klikkaamalla hänet asetetaan tekijäksi.

import { useCallback, useEffect, useState } from "react";
import { ApiVirhe, asetaTekija, haeKohteet, haeTyontekijat, nollaaDemo } from "./api";
import KohdeKortti from "./KohdeKortti";
import TyontekijaKortti from "./TyontekijaKortti";
import TyontekijaLista from "./TyontekijaLista";
import Uudelleenajoitus from "./Uudelleenajoitus";
import type { Kohde, KohdeStatus, Tyontekija } from "./types";

// "Sunnuntai 29.11.2026" Suomen ajassa (sama päivä kuin backendin kohteilla).
function paivaTanaan(): string {
  const nyt = new Date();
  const viikonpaiva = new Intl.DateTimeFormat("fi-FI", { weekday: "long", timeZone: "Europe/Helsinki" }).format(nyt);
  const pvm = new Intl.DateTimeFormat("fi-FI", { timeZone: "Europe/Helsinki" }).format(nyt);
  return `${viikonpaiva.charAt(0).toUpperCase()}${viikonpaiva.slice(1)} ${pvm}`;
}

// Ryhmien järjestys näkymässä ylhäältä alas.
const STATUKSET: KohdeStatus[] = ["Odottaa", "Käynnissä", "Valmis"];

export default function App() {
  const [kohteet, setKohteet] = useState<Kohde[]>([]);
  const [tyontekijat, setTyontekijat] = useState<Tyontekija[]>([]);
  const [lataa, setLataa] = useState(true);
  const [virhe, setVirhe] = useState<string | null>(null);
  const [valittuId, setValittuId] = useState<number | null>(null);
  const [tallentaa, setTallentaa] = useState(false);
  const [asetusVirhe, setAsetusVirhe] = useState<{ viesti: string; syyt: string[] } | null>(null);
  const [ilmoitus, setIlmoitus] = useState<string | null>(null);
  const [avoinTyontekijaId, setAvoinTyontekijaId] = useState<number | null>(null);
  const avoinTyontekija = tyontekijat.find((t) => t.id === avoinTyontekijaId) ?? null;
  const [uudelleenajoitusId, setUudelleenajoitusId] = useState<number | null>(null);
  const [nollaaKaynnissa, setNollaaKaynnissa] = useState(false);
  const uudelleenajoitettava = kohteet.find((k) => k.id === uudelleenajoitusId) ?? null;

  // Valinta koskee vain kohteita ilman tekijää (jos kohde sai tekijän, valinta raukeaa).
  const valittuKohde = kohteet.find((k) => k.id === valittuId && k.tekija_id === null) ?? null;
  const vaihdaValinta = (id: number) => {
    setAsetusVirhe(null);
    setValittuId((nyt) => (nyt === id ? null : id));
  };

  const lataaData = useCallback(
    () =>
      Promise.all([haeKohteet(), haeTyontekijat()]).then(([k, t]) => {
        setKohteet(k);
        setTyontekijat(t);
      }),
    [],
  );

  useEffect(() => {
    lataaData()
      .catch((e: Error) => setVirhe(e.message))
      .finally(() => setLataa(false));
  }, [lataaData]);

  // Ilmoitus häviää itsestään muutaman sekunnin päästä.
  useEffect(() => {
    if (!ilmoitus) return;
    const ajastin = setTimeout(() => setIlmoitus(null), 4000);
    return () => clearTimeout(ajastin);
  }, [ilmoitus]);

  // Palauttaa esimerkkidatan alkutilaan: kaikki muutokset (tekijät, työajat,
  // poissaolot, viestit) häviävät. Kysytään varmistus ennen nollausta.
  async function nollaa() {
    if (!window.confirm("Palautetaanko demo alkutilaan? Kaikki tehdyt muutokset häviävät.")) return;
    setNollaaKaynnissa(true);
    setAsetusVirhe(null);
    try {
      await nollaaDemo();
      setValittuId(null);
      setAvoinTyontekijaId(null);
      setUudelleenajoitusId(null);
      await lataaData();
      setVirhe(null);
      setIlmoitus("Demo palautettu alkutilaan");
    } catch (e) {
      setAsetusVirhe({ viesti: e instanceof ApiVirhe ? e.message : "Nollaus epäonnistui", syyt: [] });
    } finally {
      setNollaaKaynnissa(false);
    }
  }

  async function asetaTekijaksi(tekijaId: number) {
    if (!valittuKohde || tallentaa) return;
    setTallentaa(true);
    setAsetusVirhe(null);
    try {
      const paivitetty = await asetaTekija(valittuKohde.id, tekijaId);
      setKohteet((nyt) => nyt.map((k) => (k.id === paivitetty.id ? paivitetty : k)));
      setValittuId(null);
      const nimi = tyontekijat.find((t) => t.id === tekijaId)?.nimi ?? "Tekijä";
      setIlmoitus(`${nimi} asetettiin tekijäksi: ${paivitetty.kello} ${paivitetty.osoite}`);
    } catch (e) {
      // Tieto oli vanhentunut tai yhteys katkesi: näytetään syy ja haetaan tuore data.
      const v = e instanceof ApiVirhe ? e : null;
      setAsetusVirhe({ viesti: v?.message ?? "Tallennus epäonnistui", syyt: v?.syyt ?? [] });
      await lataaData().catch(() => {});
    } finally {
      setTallentaa(false);
    }
  }

  const tekija = (id: number | null) =>
    id === null ? undefined : tyontekijat.find((t) => t.id === id);

  return (
    <main>
      <header className="otsikko">
        <div>
          <h1>Päivän kohteet</h1>
          <p className="otsikko__pvm">{paivaTanaan()}</p>
        </div>
        <button type="button" className="nappi nappi--toissijainen" onClick={nollaa} disabled={nollaaKaynnissa}>
          {nollaaKaynnissa ? "Nollataan…" : "Nollaa demo"}
        </button>
      </header>
      {ilmoitus && (
        <p className="ilmoitus" role="status">
          {ilmoitus}
        </p>
      )}
      {asetusVirhe && (
        <div className="ilmoitus ilmoitus--virhe" role="alert">
          <strong>{asetusVirhe.viesti}</strong>
          {asetusVirhe.syyt.length > 0 && <span> ({asetusVirhe.syyt.join("; ")})</span>}
          <span> Tiedot päivitettiin.</span>
        </div>
      )}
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
            onTyhjenna={() => {
              setValittuId(null);
              setAsetusVirhe(null);
            }}
            onAseta={asetaTekijaksi}
            onAvaa={setAvoinTyontekijaId}
            onUudelleenajoita={() => setUudelleenajoitusId(valittuKohde?.id ?? null)}
            tallentaa={tallentaa}
          />
        </div>
      )}
      {uudelleenajoitettava && (
        <Uudelleenajoitus
          key={uudelleenajoitettava.id}
          kohde={uudelleenajoitettava}
          onSulje={() => setUudelleenajoitusId(null)}
          onLahetetty={(paivitetty, viesti) => {
            setKohteet((nyt) => nyt.map((k) => (k.id === paivitetty.id ? paivitetty : k)));
            setIlmoitus(viesti);
          }}
        />
      )}
      {avoinTyontekija && (
        <TyontekijaKortti
          key={avoinTyontekija.id}
          tyontekija={avoinTyontekija}
          kohteet={kohteet}
          onSulje={() => setAvoinTyontekijaId(null)}
          onMuutos={async (viesti) => {
            await lataaData();
            setAsetusVirhe(null);
            setIlmoitus(viesti);
          }}
        />
      )}
    </main>
  );
}

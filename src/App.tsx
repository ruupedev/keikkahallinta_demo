// Hakee päivän kohteet ja työntekijät ja näyttää kohteet kortteina.
// Kohdekortin klikkaus avaa kohdepaneelin (sopivat tekijät, tiedot, uudelleenajoitus).
// Työntekijän klikkaus avaa työntekijäkortin (työajat, poissaolot).

import { useCallback, useEffect, useState } from "react";
import { DEMO_KELLO, nytMinuutteina, tanaanPvm, vaatiiHuomiota } from "./aika";
import { ApiVirhe, asetaTekija, haeKohteet, haeTyontekijat, nollaaDemo } from "./api";
import KohdeKortti from "./KohdeKortti";
import KohdeRivi from "./KohdeRivi";
import KohdePaneeli from "./KohdePaneeli";
import KokeileOhje, { muistaOhjeSuljettu, ohjeSuljettu } from "./KokeileOhje";
import { arvioiSijaiset } from "./sijaiset";
import { lyhytPvm } from "./tekstiviesti";
import VarausHaku from "./VarausHaku";
import VarausIkkuna from "./VarausIkkuna";
import LisaaKohde from "./LisaaKohde";
import TyontekijaKortti from "./TyontekijaKortti";
import TyontekijaLista from "./TyontekijaLista";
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
  const [tallentaa, setTallentaa] = useState(false);
  const [yleisVirhe, setYleisVirhe] = useState<string | null>(null); // esim. nollaus epäonnistui
  const [asetusVirhe, setAsetusVirhe] = useState<{ viesti: string; syyt: string[] } | null>(null);
  const [ilmoitus, setIlmoitus] = useState<string | null>(null);
  const [nollaaKaynnissa, setNollaaKaynnissa] = useState(false);
  const [lisaaAuki, setLisaaAuki] = useState(false);
  const [ohjeAuki, setOhjeAuki] = useState(() => !ohjeSuljettu());
  const naytaOhje = (auki: boolean) => {
    setOhjeAuki(auki);
    muistaOhjeSuljettu(!auki);
  };
  // Kortit näyttävät aikasuhteen nykyhetkeen ("alkaa 20 min päästä"). Demossa kello on kiinteä.
  const nytMin = nytMinuutteina();

  const [avoinKohdeId, setAvoinKohdeId] = useState<number | null>(null);
  const avoinKohde = kohteet.find((k) => k.id === avoinKohdeId) ?? null;
  const [avoinTyontekijaId, setAvoinTyontekijaId] = useState<number | null>(null);
  const [avoinVaraus, setAvoinVaraus] = useState<Kohde | null>(null); // tulevan päivän varaus haulla
  const avoinTyontekija = tyontekijat.find((t) => t.id === avoinTyontekijaId) ?? null;

  const avaaKohde = (id: number) => {
    setAsetusVirhe(null);
    setAvoinKohdeId(id);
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
    setYleisVirhe(null);
    try {
      await nollaaDemo();
      setAvoinKohdeId(null);
      setAvoinTyontekijaId(null);
      await lataaData();
      setVirhe(null);
      setIlmoitus("Demo palautettu alkutilaan");
    } catch (e) {
      setYleisVirhe(e instanceof ApiVirhe ? e.message : "Nollaus epäonnistui");
    } finally {
      setNollaaKaynnissa(false);
    }
  }

  async function asetaTekijaksi(tekijaId: number) {
    if (!avoinKohde || tallentaa) return;
    setTallentaa(true);
    setAsetusVirhe(null);
    try {
      const paivitetty = await asetaTekija(avoinKohde.id, tekijaId);
      setKohteet((nyt) => nyt.map((k) => (k.id === paivitetty.id ? paivitetty : k)));
      setAvoinKohdeId(null);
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

  // Hakutulos: tämän päivän kohde kohdepaneeliin, tulevan päivän varaus omaan ikkunaansa.
  const valitseHaulla = (k: Kohde) => {
    if (k.pvm === tanaanPvm()) avaaKohde(k.id);
    else setAvoinVaraus(k);
  };

  async function kohdePeruttu(k: Kohde) {
    setAvoinKohdeId(null);
    setAvoinVaraus(null);
    await lataaData().catch(() => {});
    const paiva = k.pvm === tanaanPvm() ? "tänään" : lyhytPvm(k.pvm);
    setIlmoitus(`Kohde peruttu: ${paiva} klo ${k.kello} ${k.osoite}${k.asiakas_nimi ? ` (${k.asiakas_nimi})` : ""}`);
  }

  const tekija = (id: number | null) =>
    id === null ? undefined : tyontekijat.find((t) => t.id === id);

  return (
    <main>
      <header className="otsikko">
        <div>
          <h1>Päivän kohteet</h1>
          <p className="otsikko__pvm">
            {paivaTanaan()} · klo {DEMO_KELLO.replace(/^0/, "")} <span className="otsikko__demokello">(demon kello)</span>
            {!ohjeAuki && (
              <>
                {" · "}
                <button type="button" className="linkkinappi" onClick={() => naytaOhje(true)}>
                  Näytä ohje
                </button>
              </>
            )}
          </p>
        </div>
        {!lataa && !virhe && <VarausHaku tyontekijat={tyontekijat} onValitse={valitseHaulla} />}
        <div className="otsikko__napit">
          <button type="button" className="nappi" onClick={() => setLisaaAuki(true)} disabled={lataa || !!virhe}>
            + Lisää kohde
          </button>
          <button type="button" className="nappi nappi--toissijainen" onClick={nollaa} disabled={nollaaKaynnissa}>
            {nollaaKaynnissa ? "Nollataan…" : "Nollaa demo"}
          </button>
        </div>
      </header>
      {ohjeAuki && <KokeileOhje onSulje={() => naytaOhje(false)} />}
      {ilmoitus && (
        <p className="ilmoitus" role="status">
          {ilmoitus}
        </p>
      )}
      {yleisVirhe && (
        <p className="ilmoitus ilmoitus--virhe" role="alert">
          {yleisVirhe}
        </p>
      )}
      {lataa && <p>Ladataan…</p>}
      {virhe && <p className="virhe">Tietojen haku epäonnistui: {virhe}</p>}
      {!lataa && !virhe && (
        <div className="asettelu">
          <div className="asettelu__kohteet">
            {(() => {
              // Poikkeukset ylimmäksi: odottavat kohteet ilman tekijää tai myöhässä.
              // Ne näytetään vain tässä ryhmässä, ei uudestaan Odottaa-ryhmässä.
              const huomio = kohteet.filter((k) => vaatiiHuomiota(k, nytMin));
              const kortti = (k: Kohde) => (
                <KohdeKortti
                  key={k.id}
                  kohde={k}
                  tekija={tekija(k.tekija_id)}
                  nytMin={nytMin}
                  sopivia={
                    k.tekija_id === null
                      ? arvioiSijaiset(k, tyontekijat, kohteet).filter((a) => a.ryhma === "sopii").length
                      : undefined
                  }
                  onAvaa={() => avaaKohde(k.id)}
                />
              );
              return (
                <>
                  <section className="ryhma ryhma--huomio">
                    <h2>
                      Vaatii huomiota <span className="ryhma__maara">{huomio.length}</span>
                    </h2>
                    {huomio.length === 0 ? (
                      <p className="ryhma__tyhja">Kaikilla tämän päivän kohteilla on tekijä.</p>
                    ) : (
                      <div className="kortit">{huomio.map(kortti)}</div>
                    )}
                  </section>
                  {STATUKSET.map((status) => {
                    const ryhma = kohteet
                      .filter((k) => k.status === status && !vaatiiHuomiota(k, nytMin))
                      .sort((a, b) => a.kello.localeCompare(b.kello));
                    const rivit = (
                      <ul className="rivit">
                        {ryhma.map((k) => (
                          <KohdeRivi
                            key={k.id}
                            kohde={k}
                            tekija={tekija(k.tekija_id)}
                            nytMin={nytMin}
                            onAvaa={() => avaaKohde(k.id)}
                          />
                        ))}
                      </ul>
                    );
                    const otsikko = (
                      <>
                        {status} <span className="ryhma__maara">{ryhma.length}</span>
                      </>
                    );
                    // Valmiit ovat oletuksena kiinni: niihin ei enää tarvitse tarttua.
                    if (status === "Valmis") {
                      return (
                        <details key={status} className="ryhma ryhma--valmis">
                          <summary>
                            <h2>{otsikko}</h2>
                          </summary>
                          {ryhma.length === 0 ? <p className="ryhma__tyhja">Ei kohteita.</p> : rivit}
                        </details>
                      );
                    }
                    return (
                      <section key={status} className="ryhma">
                        <h2>{otsikko}</h2>
                        {ryhma.length === 0 ? <p className="ryhma__tyhja">Ei kohteita.</p> : rivit}
                      </section>
                    );
                  })}
                </>
              );
            })()}
          </div>
          <TyontekijaLista
            tyontekijat={tyontekijat}
            kohteet={kohteet}
            nytMin={nytMin}
            onAvaa={setAvoinTyontekijaId}
            onAvaaKohde={avaaKohde}
          />
        </div>
      )}
      {lisaaAuki && (
        <LisaaKohde
          tyontekijat={tyontekijat}
          onSulje={() => setLisaaAuki(false)}
          onLisatty={async (_kohde, viesti) => {
            await lataaData().catch(() => {});
            setIlmoitus(viesti);
          }}
        />
      )}
      {avoinKohde && (
        <KohdePaneeli
          key={avoinKohde.id}
          kohde={avoinKohde}
          tyontekijat={tyontekijat}
          kohteet={kohteet}
          tallentaa={tallentaa}
          virhe={asetusVirhe}
          onAseta={asetaTekijaksi}
          onAvaaTyontekija={setAvoinTyontekijaId}
          onPeruttu={kohdePeruttu}
          onLahetetty={(paivitetty, viesti) => {
            setKohteet((nyt) => nyt.map((k) => (k.id === paivitetty.id ? paivitetty : k)));
            setIlmoitus(viesti);
          }}
          onSulje={() => {
            setAvoinKohdeId(null);
            setAsetusVirhe(null);
          }}
        />
      )}
      {avoinVaraus && (
        <VarausIkkuna
          key={avoinVaraus.id}
          kohde={avoinVaraus}
          tyontekijat={tyontekijat}
          onPeruttu={kohdePeruttu}
          onSulje={() => setAvoinVaraus(null)}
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

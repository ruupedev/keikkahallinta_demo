// Uudelleenajoitus (modaali-ikkuna): kun kohteelle ei löydy tekijää, asiakkaalle
// ehdotetaan tekstiviestillä kolmea uutta aikaa. Demo: viesti tallennetaan vain lokiin.

import { useEffect, useRef, useState } from "react";
import { ApiVirhe, haeUudetAjat, lahetaUudelleenajoitus, type LahetettyViesti } from "./api";
import { loppuaika, pvmFi } from "./aika";
import { LAHETTAJA, lyhytPvm, peitaPuhelin, uudelleenajoitusViesti, viestienMaara } from "./tekstiviesti";
import type { AikaEhdotus, Kohde } from "./types";

interface Props {
  kohde: Kohde;
  onSulje: () => void;
  onLahetetty: (kohde: Kohde, ilmoitus: string) => void;
}

export default function Uudelleenajoitus({ kohde, onSulje, onLahetetty }: Props) {
  const dialogi = useRef<HTMLDialogElement>(null);
  const [ehdotukset, setEhdotukset] = useState<AikaEhdotus[] | null>(null);
  const [valitut, setValitut] = useState<Set<number>>(new Set());
  const [lataa, setLataa] = useState(true);
  const [lahettaa, setLahettaa] = useState(false);
  const [virhe, setVirhe] = useState<string | null>(null);
  const [lahetetty, setLahetetty] = useState<LahetettyViesti | null>(null);

  useEffect(() => {
    dialogi.current?.showModal();
  }, []);

  async function haeEhdotukset() {
    setLataa(true);
    setVirhe(null);
    try {
      const { ehdotukset } = await haeUudetAjat(kohde.id);
      setEhdotukset(ehdotukset);
      setValitut(new Set(ehdotukset.map((_, i) => i)));
    } catch (e) {
      setVirhe(e instanceof ApiVirhe ? e.message : "Aikojen haku epäonnistui");
    } finally {
      setLataa(false);
    }
  }

  useEffect(() => {
    haeEhdotukset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kohde.id]);

  const valitutAjat = (ehdotukset ?? []).filter((_, i) => valitut.has(i));
  const esikatselu = valitutAjat.length > 0 ? uudelleenajoitusViesti(kohde, valitutAjat) : "";

  const vaihda = (i: number) =>
    setValitut((nyt) => {
      const uusi = new Set(nyt);
      if (uusi.has(i)) uusi.delete(i);
      else uusi.add(i);
      return uusi;
    });

  async function laheta() {
    setLahettaa(true);
    setVirhe(null);
    try {
      const tulos = await lahetaUudelleenajoitus(
        kohde.id,
        valitutAjat.map(({ pvm, kello }) => ({ pvm, kello })),
      );
      setLahetetty(tulos.viesti);
      onLahetetty(tulos.kohde, `Uudelleenajoitusviesti tallennettu (demo): ${kohde.kello} ${kohde.osoite}`);
    } catch (e) {
      setVirhe(e instanceof ApiVirhe ? e.message : "Lähetys epäonnistui. Yritä uudelleen.");
    } finally {
      setLahettaa(false);
    }
  }

  return (
    <dialog
      ref={dialogi}
      className="tkortti"
      onClose={onSulje}
      onClick={(e) => e.target === dialogi.current && dialogi.current?.close()}
      aria-labelledby="ua-otsikko"
    >
      <div className="tkortti__sisalto">
        <header className="tkortti__otsikko">
          <div>
            <h2 id="ua-otsikko">Uudelleenajoitus</h2>
            <div className="tkortti__tiedot">
              <span>
                <strong>
                  {kohde.kello}–{loppuaika(kohde.kello, kohde.kesto)}
                </strong>{" "}
                {kohde.osoite}, {kohde.kaupunki}
              </span>
            </div>
          </div>
          <button type="button" className="tkortti__sulje" onClick={() => dialogi.current?.close()} aria-label="Sulje">
            ✕
          </button>
        </header>

        <p className="demo-huomio">
          Demo: viestiä ei lähetetä oikeasti, vaan se tallennetaan viestilokiin. Asiakas ja puhelinnumero ovat keksittyjä.
        </p>

        {virhe && (
          <div className="ilmoitus ilmoitus--virhe" role="alert">
            {virhe}{" "}
            <button type="button" className="linkkinappi" onClick={haeEhdotukset}>
              Päivitä ehdotukset
            </button>
          </div>
        )}

        <section className="tkortti__osio">
          <h3>Asiakas</h3>
          <p>
            {kohde.asiakas_nimi ?? "Tuntematon"}
            {kohde.asiakas_puhelin && <span className="heikko"> · {peitaPuhelin(kohde.asiakas_puhelin)}</span>}
          </p>
        </section>

        {lahetetty ? (
          <section className="tkortti__osio">
            <h3>Viesti tallennettu</h3>
            <p className="heikko">
              {pvmFi(lahetetty.lahetetty.slice(0, 10))} klo {lahetetty.lahetetty.slice(11)} →{" "}
              {peitaPuhelin(lahetetty.puhelin)}
            </p>
            <pre className="sms">{lahetetty.teksti}</pre>
            <p className="heikko">Kohde odottaa asiakkaan vastausta. Kortissa näkyy merkintä "Uusi aika ehdotettu".</p>
            <button type="button" className="nappi" onClick={() => dialogi.current?.close()}>
              Sulje
            </button>
          </section>
        ) : (
          <>
            <section className="tkortti__osio">
              <h3>Ehdotettavat ajat</h3>
              {lataa && <p className="heikko">Etsitään vapaita aikoja…</p>}
              {!lataa && ehdotukset?.length === 0 && (
                <p>Seuraavalle kahdelle viikolle ei löytynyt aikaa, jolle joku sopisi. Ota yhteyttä asiakkaaseen puhelimitse.</p>
              )}
              {!lataa && ehdotukset && ehdotukset.length > 0 && (
                <>
                  <p className="heikko">Ajat, joille löytyy sopiva tekijä. Lähimpänä alkuperäistä kellonaikaa.</p>
                  <ul className="ehdotukset">
                    {ehdotukset.map((e, i) => (
                      <li key={`${e.pvm}-${e.kello}`}>
                        <label>
                          <input type="checkbox" checked={valitut.has(i)} onChange={() => vaihda(i)} />
                          <strong>
                            {lyhytPvm(e.pvm)} klo {e.kello}–{loppuaika(e.kello, kohde.kesto)}
                          </strong>
                          <span className="heikko">tekijä: {e.tekija_nimi}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            {esikatselu && (
              <section className="tkortti__osio">
                <h3>Tekstiviesti</h3>
                <p className="heikko">
                  Lähettäjä: {LAHETTAJA} · {esikatselu.length} merkkiä, {viestienMaara(esikatselu)} tekstiviestiä
                </p>
                <pre className="sms">{esikatselu}</pre>
                <p className="heikko">
                  Tietosuoja: viestissä ei kerrota syyn yksityiskohtia (työntekijän terveystieto), työntekijän nimeä eikä
                  osoitetta. Mukana vain etunimi ja aika.
                </p>
                <button type="button" className="nappi" onClick={laheta} disabled={lahettaa}>
                  {lahettaa ? "Lähetetään…" : "Lähetä tekstiviesti (demo)"}
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}

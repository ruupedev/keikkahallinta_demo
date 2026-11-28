// Uudelleenajoitus kohdepaneelissa: kun kohteelle ei löydy tekijää, asiakkaalle
// ehdotetaan tekstiviestillä kolmea uutta aikaa. Demo: viesti tallennetaan vain lokiin.

import { useEffect, useState } from "react";
import { ApiVirhe, haeUudetAjat, lahetaUudelleenajoitus, type LahetettyViesti } from "./api";
import { loppuaika, pvmFi } from "./aika";
import { LAHETTAJA, lyhytPvm, peitaPuhelin, uudelleenajoitusViesti, viestienMaara } from "./tekstiviesti";
import type { AikaEhdotus, Kohde } from "./types";

interface Props {
  kohde: Kohde;
  onLahetetty: (kohde: Kohde, ilmoitus: string) => void;
}

export default function UudelleenajoitusOsio({ kohde, onLahetetty }: Props) {
  const [ehdotukset, setEhdotukset] = useState<AikaEhdotus[] | null>(null);
  const [valitut, setValitut] = useState<Set<number>>(new Set());
  const [lataa, setLataa] = useState(true);
  const [lahettaa, setLahettaa] = useState(false);
  const [virhe, setVirhe] = useState<string | null>(null);
  const [lahetetty, setLahetetty] = useState<LahetettyViesti | null>(null);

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

  if (lahetetty) {
    return (
      <div className="uudelleen">
        <h4>Viesti tallennettu</h4>
        <p className="heikko">
          {pvmFi(lahetetty.lahetetty.slice(0, 10))} klo {lahetetty.lahetetty.slice(11)} →{" "}
          {peitaPuhelin(lahetetty.puhelin)}
        </p>
        <pre className="sms">{lahetetty.teksti}</pre>
        <p className="heikko">Kohde odottaa asiakkaan vastausta.</p>
      </div>
    );
  }

  return (
    <div className="uudelleen">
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

      <h4>Ehdotettavat ajat</h4>
      {lataa && <p className="heikko">Etsitään vapaita aikoja…</p>}
      {!lataa && ehdotukset?.length === 0 && (
        <p>Seuraavalle kahdelle viikolle ei löytynyt aikaa, jolle joku sopisi. Ota yhteyttä asiakkaaseen puhelimitse.</p>
      )}
      {!lataa && ehdotukset && ehdotukset.length > 0 && (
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
      )}

      {esikatselu && (
        <>
          <h4>Tekstiviesti</h4>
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
        </>
      )}
    </div>
  );
}

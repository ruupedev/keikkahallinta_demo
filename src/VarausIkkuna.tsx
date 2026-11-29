// Tulevan päivän varaus hakutuloksesta: tiedot ja peruutus. (Tämän päivän kohde
// aukeaa kohdepaneeliin, jossa on myös sijaiset ja uudelleenajoitus.)

import { useEffect, useRef, useState } from "react";
import { ApiVirhe, peruKohde } from "./api";
import KohdeOtsake from "./KohdeOtsake";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  kohde: Kohde;
  tyontekijat: Tyontekija[];
  onPeruttu: (kohde: Kohde) => void;
  onSulje: () => void;
}

export default function VarausIkkuna({ kohde, tyontekijat, onPeruttu, onSulje }: Props) {
  const dialogi = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialogi.current?.showModal();
  }, []);
  const sulje = () => dialogi.current?.close();
  const tekija = tyontekijat.find((t) => t.id === kohde.tekija_id);

  return (
    <dialog
      ref={dialogi}
      className="tkortti varaus"
      onClose={onSulje}
      onClick={(e) => e.target === dialogi.current && sulje()}
      aria-labelledby="varaus-otsikko"
    >
      <div className="tkortti__sisalto">
        <header className="tkortti__otsikko">
          <KohdeOtsake kohde={kohde} tekijaNimi={tekija ? tekija.nimi : null} otsikkoId="varaus-otsikko" />
          <button type="button" className="tkortti__sulje" onClick={sulje} aria-label="Sulje">
            ✕
          </button>
        </header>

        {/* Tuleva päivä: sijaiset ja uudelleenajoitus koskevat vain tätä päivää. */}
        <p className="heikko varaus__huom">
          Tuleva varaus. Sijaisen valinta ja uudelleenajoitus tehdään varauksen päivänä.
        </p>

        <PeruKohde
          kohde={kohde}
          onPeruttu={(k) => {
            sulje();
            onPeruttu(k);
          }}
        />
      </div>
    </dialog>
  );
}

// Peruutus kahdessa vaiheessa: nappi, sitten varmistus samassa kohdassa (ei selaimen
// confirm-ikkunaa). Käytetään myös kohdepaneelissa.
export function PeruKohde({ kohde, onPeruttu }: { kohde: Kohde; onPeruttu: (kohde: Kohde) => void }) {
  const [varmista, setVarmista] = useState(false);
  const [peruu, setPeruu] = useState(false);
  const [virhe, setVirhe] = useState<string | null>(null);

  if (kohde.status !== "Odottaa") return null;

  async function peru() {
    setPeruu(true);
    setVirhe(null);
    try {
      onPeruttu(await peruKohde(kohde.id));
    } catch (e) {
      setVirhe(e instanceof ApiVirhe ? e.message : "Peruutus epäonnistui. Yritä uudelleen.");
      setPeruu(false);
    }
  }

  return (
    <div className="peru">
      {virhe && (
        <p className="ilmoitus ilmoitus--virhe" role="alert">
          {virhe}
        </p>
      )}
      {!varmista ? (
        <button type="button" className="linkkinappi peru__avaa" onClick={() => setVarmista(true)}>
          Asiakas peruu ajan…
        </button>
      ) : (
        <div className="peru__varmistus">
          <p>
            <strong>Perutaanko kohde?</strong> Se poistuu listoilta, ja tekijä vapautuu.
          </p>
          <div className="sairastuminen__napit">
            <button type="button" className="nappi nappi--vaara" onClick={peru} disabled={peruu}>
              {peruu ? "Perutaan…" : "Peru kohde"}
            </button>
            <button type="button" className="linkkinappi" onClick={() => setVarmista(false)} disabled={peruu}>
              Ei sittenkään
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

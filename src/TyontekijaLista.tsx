// Työntekijälista. Kun kohde on valittu, lista näyttää kuka sen voisi tehdä:
// sopivat ensin (vihreä), vapaat omana ryhmänään, muut himmennettyinä syineen.

import { Fragment } from "react";
import { loppuaika } from "./aika";
import { arvioiSijaiset, type SijaisArvio } from "./sijaiset";
import type { Kohde, Tyontekija, TyontekijaStatus } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  kohteet: Kohde[];
  valittuKohde: Kohde | null;
  onTyhjenna: () => void;
  onAseta: (tekijaId: number) => void;
  tallentaa: boolean;
}

// Järjestys ilman valintaa: ensin töissä olevat, sitten vapaat, lopuksi sairaat.
const JARJESTYS: TyontekijaStatus[] = ["Töissä", "Vapaa", "Sairas"];

const statusLuokka = {
  Töissä: "toissa",
  Vapaa: "vapaa",
  Sairas: "sairas",
} as const;

const ryhmaOtsikko = {
  sopii: "Voisi tehdä",
  vapaa: "Vapaalla, voisi kysyä",
  ei: "Ei voi tehdä",
} as const;

export default function TyontekijaLista({
  tyontekijat,
  kohteet,
  valittuKohde,
  onTyhjenna,
  onAseta,
  tallentaa,
}: Props) {
  const kohteita = (id: number) => kohteet.filter((k) => k.tekija_id === id).length;

  const arviot: SijaisArvio[] | null = valittuKohde
    ? arvioiSijaiset(valittuKohde, tyontekijat, kohteet)
    : null;

  const jarjestetty = arviot
    ? arviot.map((a) => a.tyontekija)
    : [...tyontekijat].sort(
        (a, b) =>
          JARJESTYS.indexOf(a.status) - JARJESTYS.indexOf(b.status) || a.nimi.localeCompare(b.nimi, "fi"),
      );
  const arvio = (id: number) => arviot?.find((a) => a.tyontekija.id === id);
  const sopivia = arviot?.filter((a) => a.ryhma === "sopii").length ?? 0;

  return (
    <aside className="tyontekijat">
      <h2>
        Työntekijät <span className="ryhma__maara">{tyontekijat.length}</span>
      </h2>

      {valittuKohde && (
        <div className="valinta">
          <div>
            <strong>
              {valittuKohde.kello}–{loppuaika(valittuKohde.kello, valittuKohde.kesto)}
            </strong>{" "}
            {valittuKohde.osoite}
            {valittuKohde.lemmikit.length > 0 && <> · {valittuKohde.lemmikit.join(", ")}</>}
          </div>
          <div className="valinta__tulos">
            {sopivia === 0
              ? "Kukaan töissä oleva ei sovi."
              : `${sopivia} sopivaa tekijää. Klikkaa vihreää asettaaksesi tekijäksi.`}
          </div>
          <button type="button" className="linkkinappi" onClick={onTyhjenna}>
            Poista valinta
          </button>
        </div>
      )}

      <ul>
        {jarjestetty.map((t, i) => {
          const a = arvio(t.id);
          const edellinen = i > 0 ? arvio(jarjestetty[i - 1].id) : undefined;
          const uusiRyhma = a && a.ryhma !== edellinen?.ryhma;
          return (
            <Fragment key={t.id}>
              {uusiRyhma && <li className="tyontekija__ryhma">{ryhmaOtsikko[a.ryhma]}</li>}
              <li
                className={`tyontekija ${a ? `tyontekija--${a.ryhma}` : ""} ${tallentaa ? "tyontekija--odottaa" : ""}`}
                {...(a?.ryhma === "sopii" && {
                  role: "button",
                  tabIndex: 0,
                  "aria-disabled": tallentaa,
                  title: `Aseta ${t.nimi} tekijäksi`,
                  onClick: () => onAseta(t.id),
                  onKeyDown: (e: React.KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onAseta(t.id);
                    }
                  },
                })}
              >
                <div className="tyontekija__rivi">
                  <strong>{t.nimi}</strong>
                  <span className={`status status--${statusLuokka[t.status]}`}>{t.status}</span>
                </div>
                <div className="tyontekija__tiedot">
                  <span>{kohteita(t.id) === 1 ? "1 kohde" : `${kohteita(t.id)} kohdetta`} tänään</span>
                  {!a && t.allergiat.length > 0 && (
                    <span className="allergia">Allergia: {t.allergiat.join(", ")}</span>
                  )}
                </div>
                {a && a.syyt.length > 0 && (
                  <ul className="syyt">
                    {a.syyt.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                )}
              </li>
            </Fragment>
          );
        })}
      </ul>
    </aside>
  );
}

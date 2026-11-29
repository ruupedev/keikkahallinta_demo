// Kohdekortti "Vaatii huomiota" -ryhmään: yläosa kertoo kohteesta, alaosa tekijästä.
// Klikkaus avaa kohdepaneelin. Muut kohteet näytetään riveinä (KohdeRivi).

import { aikaTila, loppuaika, tanaanPvm } from "./aika";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  kohde: Kohde;
  tekija: Tyontekija | undefined;
  nytMin: number; // kellonaika nyt minuutteina (demon kello)
  sopivia?: number; // kohde ilman tekijää: montako tekijää sopisi
  onAvaa: () => void;
}

export default function KohdeKortti({ kohde, tekija, nytMin, sopivia, onAvaa }: Props) {
  const ilmanTekijaa = kohde.tekija_id === null;
  const aika = `${kohde.kello}–${loppuaika(kohde.kello, kohde.kesto)}`;
  const tekijaNimi = ilmanTekijaa ? "Ilman tekijää" : (tekija?.nimi ?? "Tuntematon");
  // Aikasuhde vain tämän päivän kohteille.
  const tila = kohde.pvm === tanaanPvm() ? aikaTila(kohde, nytMin) : null;

  const yhteiset = {
    role: "button",
    tabIndex: 0,
    "aria-label": `${kohde.kello} ${kohde.osoite}: avaa kohde`,
    onClick: onAvaa,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onAvaa();
      }
    },
  };

  return (
    <article className={`kortti kortti--valittava ${ilmanTekijaa ? "kortti--ilman" : ""}`} {...yhteiset}>
      <div className="kortti__kohde">
        {/* Statusta ei näytetä kortilla: ryhmän otsikko kertoo sen jo. */}
        <span className="kortti__aika">{aika}</span>
        {tila && <span className={`aikatila aikatila--${tila.savy}`}>{tila.teksti}</span>}

        <strong className="kortti__osoite">{kohde.osoite}</strong>

        {/* Sama tietorivi kuin kohdepaneelin otsakkeessa */}
        <div className="kortti__tiedot">
          <span>
            {kohde.kesto} min · {kohde.kaupunki}
          </span>
          {kohde.lemmikit.length > 0 && (
            <ul className="lemmikit">
              {kohde.lemmikit.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
        </div>
        {kohde.asiakas_nimi && <span className="kortti__asiakas">Asiakas: {kohde.asiakas_nimi}</span>}
      </div>

      <div className="kortti__tekija">
        {ilmanTekijaa ? (
          <>
            <strong className="tekija--puuttuu">{tekijaNimi}</strong>
            {kohde.uusi_aika_ehdotettu && (
              <span className="tagi tagi--uusi-aika">
                Uutta aikaa ehdotettu klo {kohde.uusi_aika_ehdotettu.slice(11)}
              </span>
            )}
            {sopivia === undefined ? (
              <span className="kortti__vihje">Avaa nähdäksesi sopivat tekijät</span>
            ) : sopivia > 0 ? (
              <span className="kortti__vihje">
                <strong className="sopivia">{sopivia === 1 ? "1 sopiva tekijä" : `${sopivia} sopivaa tekijää`}</strong>
                {" · avaa ja valitse"}
              </span>
            ) : (
              <span className="kortti__vihje">
                <strong className="sopivia sopivia--ei">Ei sopivaa tekijää</strong>
                {" · avaa ja ehdota uutta aikaa"}
              </span>
            )}
          </>
        ) : (
          <strong>{tekijaNimi}</strong>
        )}
      </div>
    </article>
  );
}

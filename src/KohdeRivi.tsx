// Kohde tiiviinä rivinä (Odottaa, Käynnissä, Valmis). Kortit on varattu poikkeuksille
// ("Vaatii huomiota"); tavalliset kohteet luetaan aikajärjestyksessä ylhäältä alas.
// Klikkaus avaa kohdepaneelin.

import { aikaTila, loppuaika, tanaanPvm } from "./aika";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  kohde: Kohde;
  tekija: Tyontekija | undefined;
  nytMin: number; // demon kello minuutteina
  onAvaa: () => void;
}

export default function KohdeRivi({ kohde, tekija, nytMin, onAvaa }: Props) {
  const aika = `${kohde.kello}–${loppuaika(kohde.kello, kohde.kesto)}`;
  const tekijaNimi = kohde.tekija_id === null ? "Ilman tekijää" : (tekija?.nimi ?? "Tuntematon");
  const tila = kohde.pvm === tanaanPvm() ? aikaTila(kohde, nytMin) : null;

  return (
    <li
      className={`rivi ${kohde.status === "Valmis" ? "rivi--valmis" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={`${aika} ${kohde.osoite}, ${tekijaNimi}: avaa kohde`}
      onClick={onAvaa}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAvaa();
        }
      }}
    >
      <span className="rivi__aika">{aika}</span>
      <span className="rivi__osoite">
        <strong>{kohde.osoite}</strong> <span className="heikko">{kohde.kaupunki}</span>
      </span>
      <span className="rivi__lemmikit">
        {kohde.lemmikit.length > 0 && (
          <ul className="lemmikit">
            {kohde.lemmikit.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        )}
      </span>
      <span className={`rivi__tekija ${kohde.tekija_id === null ? "tekija--puuttuu" : ""}`}>{tekijaNimi}</span>
      <span className={`rivi__tila ${tila ? `aikatila aikatila--${tila.savy}` : ""}`}>{tila?.teksti}</span>
    </li>
  );
}

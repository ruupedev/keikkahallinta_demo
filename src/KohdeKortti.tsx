// Kohdekortti: yläosa kertoo kohteesta, alaosa tekijästä.

import { loppuaika } from "./aika";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  kohde: Kohde;
  tekija: Tyontekija | undefined;
}

const statusLuokka = {
  Odottaa: "odottaa",
  Käynnissä: "kaynnissa",
  Valmis: "valmis",
} as const;

export default function KohdeKortti({ kohde, tekija }: Props) {
  const ilmanTekijaa = kohde.tekija_id === null;

  return (
    <article className={`kortti ${ilmanTekijaa ? "kortti--ilman" : ""}`}>
      <div className="kortti__kohde">
        <div className="kortti__rivi">
          <span className="kortti__aika">
            {kohde.kello}–{loppuaika(kohde.kello, kohde.kesto)}
          </span>
          <span className={`status status--${statusLuokka[kohde.status]}`}>{kohde.status}</span>
        </div>

        <div className="kortti__osoite">
          <strong>{kohde.osoite}</strong>
          <span>
            {kohde.postinumero} {kohde.kaupunki}
          </span>
        </div>

        <div className="kortti__rivi kortti__lisat">
          <span className="kesto">{kohde.kesto} min</span>
          {kohde.lemmikit.length > 0 && (
            <ul className="lemmikit">
              {kohde.lemmikit.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="kortti__tekija">
        <span className="kortti__otsake">Tekijä</span>
        {ilmanTekijaa ? (
          <strong className="tekija--puuttuu">Ilman tekijää</strong>
        ) : (
          <strong>{tekija?.nimi ?? "Tuntematon"}</strong>
        )}
      </div>
    </article>
  );
}

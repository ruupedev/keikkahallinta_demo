// Kohdekortti: yläosa kertoo kohteesta, alaosa tekijästä.

import { loppuaika } from "./aika";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  kohde: Kohde;
  tekija: Tyontekija | undefined;
  valittu?: boolean;
  onValitse?: () => void; // annetaan vain kohteille, joilla ei ole tekijää
}

const statusLuokka = {
  Odottaa: "odottaa",
  Käynnissä: "kaynnissa",
  Valmis: "valmis",
} as const;

export default function KohdeKortti({ kohde, tekija, valittu = false, onValitse }: Props) {
  const ilmanTekijaa = kohde.tekija_id === null;
  const luokat = ["kortti", ilmanTekijaa && "kortti--ilman", onValitse && "kortti--valittava", valittu && "kortti--valittu"]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={luokat}
      {...(onValitse && {
        role: "button",
        tabIndex: 0,
        "aria-pressed": valittu,
        onClick: onValitse,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onValitse();
          }
        },
      })}
    >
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
          <>
            <strong className="tekija--puuttuu">Ilman tekijää</strong>
            {kohde.uusi_aika_ehdotettu && (
              <span className="tagi tagi--uusi-aika">
                Uusi aika ehdotettu {kohde.uusi_aika_ehdotettu.slice(11)}
              </span>
            )}
            <span className="kortti__vihje">
              {valittu ? "Sopivat tekijät näkyvät listassa" : "Klikkaa nähdäksesi sopivat tekijät"}
            </span>
          </>
        ) : (
          <strong>{tekija?.nimi ?? "Tuntematon"}</strong>
        )}
      </div>
    </article>
  );
}

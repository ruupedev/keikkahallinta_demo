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
      <header className="kortti__yla">
        <span className="kortti__aika">
          {kohde.kello}–{loppuaika(kohde.kello, kohde.kesto)}
        </span>
        <span className={`status status--${statusLuokka[kohde.status]}`}>{kohde.status}</span>
      </header>

      <div className="kortti__osoite">
        <strong>{kohde.osoite}</strong>
        <span>
          {kohde.postinumero} {kohde.kaupunki}
        </span>
      </div>

      <footer className="kortti__ala">
        <span className={ilmanTekijaa ? "tekija tekija--puuttuu" : "tekija"}>
          {ilmanTekijaa ? "Ilman tekijää" : (tekija?.nimi ?? "Tuntematon")}
        </span>
        <span className="kesto">{kohde.kesto} min</span>
      </footer>

      {kohde.lemmikit.length > 0 && (
        <ul className="lemmikit">
          {kohde.lemmikit.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

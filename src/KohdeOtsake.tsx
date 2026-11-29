// Kohteen yhteinen otsake kohdepaneeliin ja tulevan varauksen ikkunaan, jotta kohde
// näyttää kaikkialla samalta:
//   ylärivi:   päivä · tila · tekijä (tai "Ilman tekijää")
//   otsikko:   aika + osoite
//   tietorivi: kesto, paikkakunta, lemmikit, asiakas ja peitetty numero

import { loppuaika, tanaanPvm } from "./aika";
import { lyhytPvm, peitaPuhelin } from "./tekstiviesti";
import type { Kohde } from "./types";

const statusLuokka = { Odottaa: "odottaa", Käynnissä: "kaynnissa", Valmis: "valmis" } as const;

interface Props {
  kohde: Kohde;
  tekijaNimi: string | null; // null = ilman tekijää
  otsikkoId: string; // dialogin aria-labelledby
  lisa?: React.ReactNode; // esim. "Uusi aika ehdotettu" -merkki
}

export default function KohdeOtsake({ kohde, tekijaNimi, otsikkoId, lisa }: Props) {
  const paiva = kohde.pvm === tanaanPvm() ? "Tänään" : lyhytPvm(kohde.pvm);
  return (
    <div className="kotsake">
      <div className="kotsake__yla">
        <span className="kotsake__paiva">{paiva}</span>
        <span className={`status status--${statusLuokka[kohde.status]}`}>{kohde.status}</span>
        {tekijaNimi === null ? (
          <span className="merkki merkki--puuttuu">Ilman tekijää</span>
        ) : (
          <span className="merkki">Tekijä: {tekijaNimi}</span>
        )}
        {lisa}
      </div>
      <h2 id={otsikkoId} className="kotsake__otsikko">
        <span className="kotsake__aika">
          {kohde.kello}–{loppuaika(kohde.kello, kohde.kesto)}
        </span>{" "}
        {kohde.osoite}
      </h2>
      <div className="kotsake__tiedot">
        <span>
          {kohde.kesto} min · {kohde.postinumero} {kohde.kaupunki}
        </span>
        {kohde.lemmikit.length > 0 ? (
          <ul className="lemmikit">
            {kohde.lemmikit.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        ) : (
          <span className="heikko">Ei lemmikkejä</span>
        )}
        <span>
          Asiakas: <strong>{kohde.asiakas_nimi ?? "Tuntematon"}</strong>
          {kohde.asiakas_puhelin && <span className="heikko"> · {peitaPuhelin(kohde.asiakas_puhelin)}</span>}
        </span>
      </div>
    </div>
  );
}

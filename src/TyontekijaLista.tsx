import type { Kohde, Tyontekija, TyontekijaStatus } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  kohteet: Kohde[];
}

// Järjestys listassa: ensin töissä olevat, sitten vapaat, lopuksi sairaat.
const JARJESTYS: TyontekijaStatus[] = ["Töissä", "Vapaa", "Sairas"];

const statusLuokka = {
  Töissä: "toissa",
  Vapaa: "vapaa",
  Sairas: "sairas",
} as const;

export default function TyontekijaLista({ tyontekijat, kohteet }: Props) {
  const jarjestetty = [...tyontekijat].sort(
    (a, b) =>
      JARJESTYS.indexOf(a.status) - JARJESTYS.indexOf(b.status) || a.nimi.localeCompare(b.nimi, "fi"),
  );
  const kohteita = (id: number) => kohteet.filter((k) => k.tekija_id === id).length;

  return (
    <aside className="tyontekijat">
      <h2>
        Työntekijät <span className="ryhma__maara">{tyontekijat.length}</span>
      </h2>
      <ul>
        {jarjestetty.map((t) => (
          <li key={t.id} className="tyontekija">
            <div className="tyontekija__rivi">
              <strong>{t.nimi}</strong>
              <span className={`status status--${statusLuokka[t.status]}`}>{t.status}</span>
            </div>
            <div className="tyontekija__tiedot">
              <span>
                {kohteita(t.id) === 1 ? "1 kohde" : `${kohteita(t.id)} kohdetta`} tänään
              </span>
              {t.allergiat.length > 0 && (
                <span className="allergia">Allergia: {t.allergiat.join(", ")}</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}

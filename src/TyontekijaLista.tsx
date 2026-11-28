// Työntekijälista. Kun kohde on valittu, lista näyttää kuka sen voisi tehdä:
// sopivat ensin (vihreä), vapaat omana ryhmänään, muut himmennettyinä syineen.
// Työntekijän klikkaus avaa työntekijäkortin (paitsi sopivan, joka asetetaan tekijäksi).

import { Fragment } from "react";
import { loppuaika, pvmFi, tanaanPvm } from "./aika";
import { arvioiSijaiset, type SijaisArvio } from "./sijaiset";
import type { Kohde, Tyontekija, TyontekijaStatus } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  kohteet: Kohde[];
  valittuKohde: Kohde | null;
  onTyhjenna: () => void;
  onAseta: (tekijaId: number) => void;
  onAvaa: (tekijaId: number) => void;
  onUudelleenajoita: () => void;
  tallentaa: boolean;
}

// Järjestys ilman valintaa: ensin töissä olevat, sitten vapaat, lopuksi sairaat.
const JARJESTYS: TyontekijaStatus[] = ["Töissä", "Vapaa", "Sairas"];

const statusLuokka = {
  Töissä: "toissa",
  Vapaa: "vapaa",
  Sairas: "sairas",
} as const;

const keikkaLuokka = { Odottaa: "odottaa", Käynnissä: "kaynnissa", Valmis: "valmis" } as const;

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
  onAvaa,
  onUudelleenajoita,
  tallentaa,
}: Props) {
  // Työntekijän päivän keikat aikajärjestyksessä.
  const omatKeikat = (id: number) =>
    kohteet.filter((k) => k.tekija_id === id).sort((a, b) => a.kello.localeCompare(b.kello));
  const kohteita = (id: number) => omatKeikat(id).length;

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

  // Sopivan klikkaus valinnan aikana asettaa tekijäksi, muuten avataan työntekijäkortti.
  const klikkaa = (id: number, a: SijaisArvio | undefined) => {
    if (tallentaa) return;
    if (a?.ryhma === "sopii") onAseta(id);
    else onAvaa(id);
  };

  // "Sairas 27.11.–30.11." tälle päivälle osuvasta poissaolosta.
  const sairasTanaan = (t: Tyontekija) => {
    const nyt = tanaanPvm();
    const p = t.poissaolot.find((x) => x.alku <= nyt && nyt <= x.loppu);
    if (!p) return null;
    const lyhyt = (pvm: string) => pvmFi(pvm).replace(/\d{4}$/, "");
    return p.alku === p.loppu ? `vain tänään` : `${lyhyt(p.alku)}–${lyhyt(p.loppu)}`;
  };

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
          {sopivia === 0 && (
            <div className="valinta__uudelleen">
              {valittuKohde.uusi_aika_ehdotettu ? (
                <span className="heikko">Asiakkaalle on jo ehdotettu uutta aikaa.</span>
              ) : (
                <span className="heikko">Ehdota asiakkaalle uutta aikaa tekstiviestillä.</span>
              )}
              <button type="button" className="nappi" onClick={onUudelleenajoita}>
                Uudelleenajoita…
              </button>
            </div>
          )}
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
                className={`tyontekija tyontekija--klikattava ${a ? `tyontekija--${a.ryhma}` : ""} ${tallentaa ? "tyontekija--odottaa" : ""}`}
                role="button"
                tabIndex={0}
                aria-disabled={tallentaa}
                title={a?.ryhma === "sopii" ? `Aseta ${t.nimi} tekijäksi` : `Avaa ${t.nimi}`}
                onClick={() => klikkaa(t.id, a)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    klikkaa(t.id, a);
                  }
                }}
              >
                <div className="tyontekija__rivi">
                  <strong>{t.nimi}</strong>
                  <span className={`status status--${statusLuokka[t.status]}`}>{t.status}</span>
                </div>
                <div className="tyontekija__tiedot">
                  {t.status === "Töissä" && t.tyoaika && (
                    <span>
                      {t.tyoaika.alku}–{t.tyoaika.loppu}
                    </span>
                  )}
                  {t.status === "Sairas" && sairasTanaan(t) && <span>{sairasTanaan(t)}</span>}
                  <span>{kohteita(t.id) === 1 ? "1 keikka" : `${kohteita(t.id)} keikkaa`} tänään</span>
                  {!a && t.allergiat.length > 0 && (
                    <span className="allergia">Allergia: {t.allergiat.join(", ")}</span>
                  )}
                </div>
                {omatKeikat(t.id).length > 0 && (
                  <ul className="keikat" aria-label={`${t.nimi}: keikat tänään`}>
                    {omatKeikat(t.id).map((k) => (
                      <li key={k.id} className={`keikka keikka--${keikkaLuokka[k.status]}`}>
                        <span className="keikka__aika">
                          {k.kello}–{loppuaika(k.kello, k.kesto)}
                        </span>
                        <span className="keikka__paikka">{k.osoite}</span>
                      </li>
                    ))}
                  </ul>
                )}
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

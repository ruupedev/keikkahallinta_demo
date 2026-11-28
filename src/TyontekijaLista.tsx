// Työntekijälista sivun oikeassa reunassa: status, työaika ja päivän keikat.
// Työntekijän klikkaus avaa työntekijäkortin.

import { loppuaika, pvmFi, tanaanPvm } from "./aika";
import type { Kohde, Tyontekija, TyontekijaStatus } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  kohteet: Kohde[];
  onAvaa: (tekijaId: number) => void;
}

// Järjestys: ensin töissä olevat, sitten vapaat, lopuksi sairaat.
const JARJESTYS: TyontekijaStatus[] = ["Töissä", "Vapaa", "Sairas"];

const statusLuokka = { Töissä: "toissa", Vapaa: "vapaa", Sairas: "sairas" } as const;
const keikkaLuokka = { Odottaa: "odottaa", Käynnissä: "kaynnissa", Valmis: "valmis" } as const;

// "28.11.–30.11." tälle päivälle osuvasta poissaolosta.
function sairasTanaan(t: Tyontekija) {
  const nyt = tanaanPvm();
  const p = t.poissaolot.find((x) => x.alku <= nyt && nyt <= x.loppu);
  if (!p) return null;
  const lyhyt = (pvm: string) => pvmFi(pvm).replace(/\d{4}$/, "");
  return p.alku === p.loppu ? "vain tänään" : `${lyhyt(p.alku)}–${lyhyt(p.loppu)}`;
}

export default function TyontekijaLista({ tyontekijat, kohteet, onAvaa }: Props) {
  // Työntekijän päivän keikat aikajärjestyksessä.
  const omatKeikat = (id: number) =>
    kohteet.filter((k) => k.tekija_id === id).sort((a, b) => a.kello.localeCompare(b.kello));

  const jarjestetty = [...tyontekijat].sort(
    (a, b) => JARJESTYS.indexOf(a.status) - JARJESTYS.indexOf(b.status) || a.nimi.localeCompare(b.nimi, "fi"),
  );

  return (
    <aside className="tyontekijat">
      <h2>
        Työntekijät <span className="ryhma__maara">{tyontekijat.length}</span>
      </h2>

      <ul>
        {jarjestetty.map((t) => {
          const keikat = omatKeikat(t.id);
          const sairas = t.status === "Sairas" ? sairasTanaan(t) : null;
          return (
            <li
              key={t.id}
              className="tyontekija tyontekija--klikattava"
              role="button"
              tabIndex={0}
              title={`Avaa ${t.nimi}`}
              onClick={() => onAvaa(t.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onAvaa(t.id);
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
                {sairas && <span>{sairas}</span>}
                <span>{keikat.length === 1 ? "1 keikka" : `${keikat.length} keikkaa`} tänään</span>
                {t.allergiat.length > 0 && <span className="allergia">Allergia: {t.allergiat.join(", ")}</span>}
              </div>
              {keikat.length > 0 && (
                <ul className="keikat" aria-label={`${t.nimi}: keikat tänään`}>
                  {keikat.map((k) => (
                    <li key={k.id} className={`keikka keikka--${keikkaLuokka[k.status]}`}>
                      <span className="keikka__aika">
                        {k.kello}–{loppuaika(k.kello, k.kesto)}
                      </span>
                      <span className="keikka__paikka">{k.osoite}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

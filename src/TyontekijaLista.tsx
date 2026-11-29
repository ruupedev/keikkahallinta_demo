// Työntekijälista sivun oikeassa reunassa. Tehty kestämään kymmeniä tekijöitä:
//   - haku nimellä (Enter avaa ensimmäisen osuman)
//   - suodatus statuksen mukaan, määrät näkyvissä
//   - tiivis rivi: nimi, status ja päivän aikajana (työaika + keikat), ei keikkalistaa
//   - lista vierittyy omassa laatikossaan, ei koko sivun mukana. Laatikon korkeus
//     lasketaan sen yläreunasta ruudun alareunaan, jotta viimeinenkin nimi näkyy
//     jo sivun ylälaidassa (palkki alkaa silloin otsikon ja ohjeen alta).
// Aikajanalla hiiren kohdalle tulee heti vihje (keikka, vapaa aukko tai työaika), ja
// pystyviiva näyttää saman kellonajan kaikilla riveillä: "kuka on vapaana klo 14?".
// Keikkapalkin klikkaus avaa sen kohteen; rivin muu osa avaa työntekijäkortin.

import { useEffect, useRef, useState } from "react";
import { aikajanaRajat, kelloksi, kestoTekstiksi, loppuaika, minuuteiksi, pvmFi, tanaanPvm } from "./aika";
import { aikajanaKohta } from "./aikajana";
import type { Kohde, Tyontekija, TyontekijaStatus } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  kohteet: Kohde[];
  nytMin: number; // demon kello minuutteina: pystyviiva aikajanalla
  onAvaa: (tekijaId: number) => void;
  onAvaaKohde: (kohdeId: number) => void;
}

// Hiiren kohta aikajanalla: kellonaika (pystyviiva kaikille riveille) ja vihjeen sisältö.
interface Osoitus {
  min: number;
  x: number; // vihjeen paikka ruudulla
  y: number;
  otsikko: string;
  teksti: string;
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

export default function TyontekijaLista({ tyontekijat, kohteet, nytMin, onAvaa, onAvaaKohde }: Props) {
  const palkki = useRef<HTMLElement>(null);
  useKorkeusRuudunAlareunaan(palkki);
  const [haku, setHaku] = useState("");
  const [suodatin, setSuodatin] = useState<TyontekijaStatus | null>(null);
  const [osoitus, setOsoitus] = useState<Osoitus | null>(null);

  const omatKeikat = (id: number) =>
    kohteet.filter((k) => k.tekija_id === id).sort((a, b) => a.kello.localeCompare(b.kello));

  // Aikajanan mittakaava on kaikille sama, jotta rivejä voi verrata keskenään.
  const rajat = aikajanaRajat([
    ...tyontekijat.flatMap((t) => (t.tyoaika ? [t.tyoaika] : [])),
    ...kohteet.filter((k) => k.tekija_id !== null).map((k) => ({ alku: k.kello, loppu: loppuaika(k.kello, k.kesto) })),
  ]);
  const pituus = rajat.loppu - rajat.alku;
  const kohta = (kello: string) => ((minuuteiksi(kello) - rajat.alku) / pituus) * 100;
  const tunnit = Array.from({ length: pituus / 60 - 1 }, (_, i) => rajat.alku + (i + 1) * 60);
  const askel = pituus > 8 * 60 ? 120 : 60;
  const asteikko = Array.from({ length: Math.floor(pituus / askel) + 1 }, (_, i) => rajat.alku + i * askel);

  const prosentti = (min: number) => ((min - rajat.alku) / pituus) * 100;

  // Hiiren x-kohta aikajanalla -> minuutit vuorokauden alusta.
  const minuutitKohdassa = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const osuus = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 0.9999);
    return rajat.alku + osuus * pituus;
  };

  const osoita = (e: React.MouseEvent<HTMLElement>, t: Tyontekija, keikat: Kohde[]) => {
    const min = minuutitKohdassa(e);
    const k = aikajanaKohta(min, t.tyoaika, keikat);
    const kello = kelloksi(Math.round(min / 5) * 5);
    let teksti: string;
    if (k.tyyppi === "keikka") {
      const kk = k.kohde;
      const lemmikit = kk.lemmikit.length > 0 ? ` · ${kk.lemmikit.join(", ")}` : "";
      teksti = `${kk.kello}–${loppuaika(kk.kello, kk.kesto)} ${kk.osoite}${lemmikit} · ${kk.status}`;
    } else if (k.tyyppi === "vapaa") {
      teksti = `Vapaa ${kelloksi(k.alku)}–${kelloksi(k.loppu)} (${kestoTekstiksi(k.loppu - k.alku)})`;
    } else {
      teksti = `Työajan ulkopuolella · työaika ${t.tyoaika!.alku}–${t.tyoaika!.loppu}`;
    }
    // Vihje palkin vasemmalle puolelle hiiren korkeudelle, jottei se peitä muiden rivien aikajanoja.
    const palkinVasen = palkki.current?.getBoundingClientRect().left ?? e.clientX;
    setOsoitus({ min, x: palkinVasen, y: e.clientY, otsikko: `${t.nimi.split(" ")[0]} klo ${kello}`, teksti });
  };

  const maarat = Object.fromEntries(
    JARJESTYS.map((s) => [s, tyontekijat.filter((t) => t.status === s).length]),
  ) as Record<TyontekijaStatus, number>;

  const hakusana = haku.trim().toLocaleLowerCase("fi");
  const naytettavat = [...tyontekijat]
    .filter((t) => (suodatin === null || t.status === suodatin) && t.nimi.toLocaleLowerCase("fi").includes(hakusana))
    .sort((a, b) => JARJESTYS.indexOf(a.status) - JARJESTYS.indexOf(b.status) || a.nimi.localeCompare(b.nimi, "fi"));

  return (
    <aside className="tyontekijat" ref={palkki}>
      <h2>
        Työntekijät <span className="ryhma__maara">{tyontekijat.length}</span>
      </h2>

      <input
        type="search"
        className="tyontekijat__haku"
        placeholder="Hae nimellä…"
        aria-label="Hae työntekijää nimellä"
        value={haku}
        onChange={(e) => setHaku(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && naytettavat.length > 0) onAvaa(naytettavat[0].id);
        }}
      />

      <div className="suodattimet" role="group" aria-label="Näytä statuksen mukaan">
        {([null, ...JARJESTYS] as const).map((s) => (
          <button
            key={s ?? "kaikki"}
            type="button"
            className="suodatin"
            aria-pressed={suodatin === s}
            onClick={() => setSuodatin(s)}
          >
            {s ?? "Kaikki"} <span>{s === null ? tyontekijat.length : maarat[s]}</span>
          </button>
        ))}
      </div>

      {/* Tuntiasteikko: joka toinen tunti, lyhyellä päivällä joka tunti. */}
      <div className="aikajana__asteikko" aria-hidden="true">
        {asteikko.map((m, i) => (
          <span
            key={m}
            style={{
              left: `${prosentti(m)}%`,
              // Reunimmaiset luvut tasataan reunaan, muut keskitetään viivansa kohdalle.
              transform: i === 0 ? "none" : i === asteikko.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
            }}
          >
            {kelloksi(m).slice(0, 2)}
          </span>
        ))}
        {osoitus && (
          <span className="aikajana__osoitus-kello" style={{ left: `${prosentti(osoitus.min)}%` }}>
            {kelloksi(Math.round(osoitus.min / 5) * 5)}
          </span>
        )}
      </div>

      <ul className="tyontekijat__rivit">
        {naytettavat.length === 0 && <li className="ryhma__tyhja">Ei osumia.</li>}
        {naytettavat.map((t) => {
          const keikat = omatKeikat(t.id);
          const sairas = t.status === "Sairas" ? sairasTanaan(t) : null;
          const toissa = t.status === "Töissä" && t.tyoaika;
          return (
            <li
              key={t.id}
              className="tyontekija tyontekija--klikattava tyontekija--tiivis"
              role="button"
              tabIndex={0}
              aria-label={`Avaa ${t.nimi}`}
              onClick={() => onAvaa(t.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onAvaa(t.id);
                }
              }}
            >
              <div className="tyontekija__rivi">
                <span className="tyontekija__nimi">
                  <strong>{t.nimi}</strong>
                  {t.allergiat.length > 0 && <span className="allergia">{t.allergiat.join(", ")}</span>}
                </span>
                <span className={`status status--${statusLuokka[t.status]}`}>{t.status}</span>
              </div>

              {toissa ? (
                <div
                  className="aikajana"
                  onMouseMove={(e) => osoita(e, t, keikat)}
                  onMouseLeave={() => setOsoitus(null)}
                  onClick={(e) => {
                    // Keikkapalkin kohdalla avataan kohde, muuten rivi avaa työntekijäkortin.
                    const k = aikajanaKohta(minuutitKohdassa(e), t.tyoaika, keikat);
                    if (k.tyyppi === "keikka") {
                      e.stopPropagation();
                      setOsoitus(null);
                      onAvaaKohde(k.kohde.id);
                    }
                  }}
                  aria-label={`Työaika ${t.tyoaika!.alku}–${t.tyoaika!.loppu}, ${keikat.length} keikkaa: ${keikat
                    .map((k) => `${k.kello}–${loppuaika(k.kello, k.kesto)} ${k.osoite}`)
                    .join(", ")}`}
                >
                  {tunnit.map((m) => (
                    <span key={m} className="aikajana__tunti" style={{ left: `${((m - rajat.alku) / pituus) * 100}%` }} />
                  ))}
                  <span
                    className="aikajana__tyoaika"
                    style={{
                      left: `${kohta(t.tyoaika!.alku)}%`,
                      width: `${kohta(t.tyoaika!.loppu) - kohta(t.tyoaika!.alku)}%`,
                    }}
                  />
                  {keikat.map((k) => (
                    <span
                      key={k.id}
                      className={`aikajana__keikka aikajana__keikka--${keikkaLuokka[k.status]}`}
                      style={{
                        left: `${kohta(k.kello)}%`,
                        width: `${kohta(loppuaika(k.kello, k.kesto)) - kohta(k.kello)}%`,
                      }}
                    />
                  ))}
                  {nytMin > rajat.alku && nytMin < rajat.loppu && (
                    <span className="aikajana__nyt" style={{ left: `${((nytMin - rajat.alku) / pituus) * 100}%` }} />
                  )}
                  {osoitus && <span className="aikajana__osoitus" style={{ left: `${prosentti(osoitus.min)}%` }} />}
                </div>
              ) : (
                <div className="tyontekija__tiedot">
                  {sairas ? <span>Sairaana {sairas}</span> : <span>Ei työaikaa tänään</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* Vihje palkin vasemmalle puolelle: palkki on sivun oikeassa reunassa. */}
      {osoitus && (
        <div
          className="aikajana__vihje"
          role="tooltip"
          style={{ right: window.innerWidth - osoitus.x + 10, top: osoitus.y }}
        >
          <strong>{osoitus.otsikko}</strong>
          <span>{osoitus.teksti}</span>
        </div>
      )}
    </aside>
  );
}

// Rajaa palkin korkeuden sen yläreunasta ruudun alareunaan (16 px marginaali).
// Pelkkä CSS (100vh - 32px) jättää alaosan ruudun alle, kunnes sticky tarttuu.
// Kapealla näytöllä palkki on kohteiden alla ilman omaa vieritystä.
const MARGINAALI = 16;
function useKorkeusRuudunAlareunaan(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const levea = window.matchMedia("(min-width: 861px)");
    let ajastettu = 0;
    const paivita = () => {
      ajastettu = 0;
      if (!levea.matches) {
        el.style.maxHeight = "";
        return;
      }
      const yla = Math.max(el.getBoundingClientRect().top, MARGINAALI);
      el.style.maxHeight = `${window.innerHeight - yla - MARGINAALI}px`;
    };
    const pyyda = () => {
      if (!ajastettu) ajastettu = requestAnimationFrame(paivita);
    };
    paivita();
    window.addEventListener("scroll", pyyda, { passive: true });
    window.addEventListener("resize", pyyda);
    levea.addEventListener("change", pyyda);
    const havainnoija = new ResizeObserver(pyyda); // esim. ohjeen sulkeminen siirtää palkkia
    havainnoija.observe(document.body);
    return () => {
      window.removeEventListener("scroll", pyyda);
      window.removeEventListener("resize", pyyda);
      levea.removeEventListener("change", pyyda);
      havainnoija.disconnect();
      if (ajastettu) cancelAnimationFrame(ajastettu);
    };
  }, [ref]);
}

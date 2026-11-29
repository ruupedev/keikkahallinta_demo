// Varaushaku sivun otsikossa: kun asiakas soittaa (kysyy, peruu tai siirtää aikaa),
// työnjohtaja löytää varauksen nimellä, osoitteella tai puhelinnumerolla. Haku kattaa
// tämän päivän ja tulevat kohteet (backend /api/haku, sääntö src/haku.ts).
//
// Näppäimistö: nuolet liikkuvat tuloksissa, Enter avaa, Esc tyhjentää.
// Pikanäppäin "/" vie hakuun mistä tahansa (kun ei kirjoiteta muualle).

import { useEffect, useRef, useState } from "react";
import { haeVarauksia } from "./api";
import { loppuaika, tanaanPvm } from "./aika";
import { lyhytPvm, peitaPuhelin } from "./tekstiviesti";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  onValitse: (kohde: Kohde) => void;
}

// "tänään" tai "ma 30.11."
const paivaTekstina = (pvm: string) => (pvm === tanaanPvm() ? "tänään" : lyhytPvm(pvm));

export default function VarausHaku({ tyontekijat, onValitse }: Props) {
  const [haku, setHaku] = useState("");
  const [tulokset, setTulokset] = useState<Kohde[] | null>(null);
  const [haetaan, setHaetaan] = useState(false);
  const [aktiivinen, setAktiivinen] = useState(0);
  const [auki, setAuki] = useState(false);
  const kentta = useRef<HTMLInputElement>(null);
  const pyynto = useRef(0); // vanhentuneiden hakujen vastaukset ohitetaan

  // Haku 200 ms kirjoittamisen jälkeen, jottei jokainen näppäily lähetä pyyntöä.
  useEffect(() => {
    const q = haku.trim();
    if (q.length < 2) {
      setTulokset(null);
      return;
    }
    const tama = ++pyynto.current;
    setHaetaan(true);
    const ajastin = setTimeout(async () => {
      try {
        const t = await haeVarauksia(q);
        if (tama === pyynto.current) {
          setTulokset(t);
          setAktiivinen(0);
        }
      } catch {
        if (tama === pyynto.current) setTulokset([]);
      } finally {
        if (tama === pyynto.current) setHaetaan(false);
      }
    }, 200);
    return () => clearTimeout(ajastin);
  }, [haku]);

  // "/" vie hakukenttään, kun käyttäjä ei ole kirjoittamassa muualle.
  useEffect(() => {
    const kasittele = (e: KeyboardEvent) => {
      const kohde = e.target as HTMLElement;
      const kirjoittaa = kohde.closest("input, textarea, select, [contenteditable], dialog[open]");
      if (e.key === "/" && !kirjoittaa) {
        e.preventDefault();
        kentta.current?.focus();
      }
    };
    document.addEventListener("keydown", kasittele);
    return () => document.removeEventListener("keydown", kasittele);
  }, []);

  const valitse = (k: Kohde) => {
    onValitse(k);
    setHaku("");
    setTulokset(null);
    setAuki(false);
    kentta.current?.blur();
  };

  const tekijanNimi = (id: number | null) =>
    id === null ? "Ilman tekijää" : (tyontekijat.find((t) => t.id === id)?.nimi ?? "Tuntematon");

  const nayta = auki && haku.trim().length >= 2;

  return (
    <div className="varaushaku">
      <input
        ref={kentta}
        type="search"
        className="varaushaku__kentta"
        placeholder="Hae asiakas, osoite tai puhelinnumero…  ( / )"
        aria-label="Hae varausta asiakkaan nimellä, osoitteella tai puhelinnumerolla"
        role="combobox"
        aria-expanded={nayta}
        aria-controls="varaushaku-tulokset"
        aria-activedescendant={nayta && tulokset?.length ? `varaushaku-${tulokset[aktiivinen]?.id}` : undefined}
        value={haku}
        onChange={(e) => {
          setHaku(e.target.value);
          setAuki(true);
        }}
        onFocus={() => setAuki(true)}
        onBlur={() => setTimeout(() => setAuki(false), 150)} // klikkaus tulokseen ehtii ensin
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setHaku("");
            setTulokset(null);
          } else if (tulokset && tulokset.length > 0) {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAktiivinen((i) => Math.min(i + 1, tulokset.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAktiivinen((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              valitse(tulokset[aktiivinen]);
            }
          }
        }}
      />
      {nayta && (
        <ul id="varaushaku-tulokset" className="varaushaku__tulokset" role="listbox">
          {haetaan && !tulokset && <li className="varaushaku__tila">Haetaan…</li>}
          {tulokset?.length === 0 && (
            <li className="varaushaku__tila">Ei varauksia tältä päivältä tai tulevilta. Uusi asiakas? Lisää kohde.</li>
          )}
          {tulokset?.map((k, i) => (
            <li
              key={k.id}
              id={`varaushaku-${k.id}`}
              role="option"
              aria-selected={i === aktiivinen}
              className={`varaushaku__tulos ${i === aktiivinen ? "varaushaku__tulos--aktiivinen" : ""}`}
              onMouseEnter={() => setAktiivinen(i)}
              onMouseDown={(e) => e.preventDefault()} // ei blur ennen klikkausta
              onClick={() => valitse(k)}
            >
              <span className="varaushaku__aika">
                <strong>{paivaTekstina(k.pvm)}</strong> {k.kello}–{loppuaika(k.kello, k.kesto)}
              </span>
              <span className="varaushaku__kohde">
                <strong>{k.asiakas_nimi ?? "Tuntematon asiakas"}</strong> · {k.osoite}, {k.kaupunki}
                {k.asiakas_puhelin && <span className="heikko"> · {peitaPuhelin(k.asiakas_puhelin)}</span>}
              </span>
              <span className="varaushaku__tekija heikko">
                {tekijanNimi(k.tekija_id)} · {k.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

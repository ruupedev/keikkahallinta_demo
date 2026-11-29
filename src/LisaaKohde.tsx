// "Lisää kohde" (modaali-ikkuna):
//   1. Osoite: aiemmista osoitteista (asiakas ja lemmikit täyttyvät) tai kokonaan uusi.
//   2. Aika: päivä ja kesto -> päivän vapaat ajat, joille löytyy sopiva tekijä.
//   3. Tekijä: valitun ajan sopivista tekijöistä.
// Backend tarkistaa kentät ja säännöt uudelleen tallennettaessa.

import { useEffect, useRef, useState } from "react";
import { ApiVirhe, haeOsoitteet, haeVapaatAjat, lisaaKohde, type Osoite } from "./api";
import { loppuaika, pvmFi, tanaanPvm } from "./aika";
import { lyhytPvm, peitaPuhelin } from "./tekstiviesti";
import { osuuHakuun } from "./haku";
import type { Elain, Kohde, Tyontekija } from "./types";

interface Props {
  tyontekijat: Tyontekija[];
  onSulje: () => void;
  onLisatty: (kohde: Kohde, ilmoitus: string) => void;
}

const ELAIMET: Elain[] = ["Koira", "Kissa"];
const KESTOT = [60, 90, 120, 150, 180, 240];

const tyhjaOsoite = { osoite: "", postinumero: "", kaupunki: "", asiakas_nimi: "", asiakas_puhelin: "" };

export default function LisaaKohde({ tyontekijat, onSulje, onLisatty }: Props) {
  const dialogi = useRef<HTMLDialogElement>(null);

  // 1. Osoite
  const [osoitteet, setOsoitteet] = useState<Osoite[]>([]);
  const [tapa, setTapa] = useState<"vanha" | "uusi">("vanha");
  const [valittuOsoite, setValittuOsoite] = useState("");
  const [osoiteHaku, setOsoiteHaku] = useState(""); // aiemman asiakkaan haku
  const [kentat, setKentat] = useState(tyhjaOsoite);
  const [lemmikit, setLemmikit] = useState<Elain[]>([]);

  // 2. Aika
  const [pvm, setPvm] = useState(tanaanPvm());
  const [kesto, setKesto] = useState(90);
  const [ajat, setAjat] = useState<{ kello: string; sopivat: number[] }[] | null>(null);
  const [haetaanAjat, setHaetaanAjat] = useState(false);
  const [kello, setKello] = useState<string | null>(null);

  // 3. Tekijä
  const [tekijaId, setTekijaId] = useState<number | null>(null);

  const [tallentaa, setTallentaa] = useState(false);
  const [virhe, setVirhe] = useState<string | null>(null);
  const haku = useRef(0); // vanhentuneiden aikahakujen vastaukset ohitetaan

  useEffect(() => {
    dialogi.current?.showModal();
    haeOsoitteet()
      .then(setOsoitteet)
      .catch(() => setTapa("uusi"));
  }, []);

  // Vapaat ajat haetaan aina, kun päivä, kesto tai lemmikit muuttuvat.
  async function paivitaAjat() {
    const tama = ++haku.current;
    setHaetaanAjat(true);
    try {
      const tulos = await haeVapaatAjat(pvm, kesto, lemmikit);
      if (tama !== haku.current) return;
      setAjat(tulos);
      // Valinta säilyy vain, jos aika ja tekijä ovat yhä vapaina.
      const valittu = tulos.find((a) => a.kello === kello);
      if (!valittu) {
        setKello(null);
        setTekijaId(null);
      } else if (tekijaId !== null && !valittu.sopivat.includes(tekijaId)) {
        setTekijaId(null);
      }
    } catch (e) {
      if (tama === haku.current) {
        setAjat(null);
        setVirhe(e instanceof ApiVirhe ? e.message : "Vapaiden aikojen haku epäonnistui");
      }
    } finally {
      if (tama === haku.current) setHaetaanAjat(false);
    }
  }

  useEffect(() => {
    if (pvm) paivitaAjat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pvm, kesto, lemmikit.join()]);

  function valitseOsoite(avain: string) {
    setValittuOsoite(avain);
    const o = osoitteet.find((x) => avainOsoitteelle(x) === avain);
    if (!o) {
      setKentat(tyhjaOsoite);
      setLemmikit([]);
      return;
    }
    setKentat({
      osoite: o.osoite,
      postinumero: o.postinumero,
      kaupunki: o.kaupunki,
      asiakas_nimi: o.asiakas_nimi ?? "",
      asiakas_puhelin: o.asiakas_puhelin ?? "",
    });
    setLemmikit(o.lemmikit);
  }

  // Aiemmat asiakkaat hakusanalla (sama sääntö kuin varaushaussa, src/haku.ts).
  const OSUMIA_NAKYY = 4;
  const osumat = osoiteHaku.trim().length >= 2 ? osoitteet.filter((o) => osuuHakuun(o, osoiteHaku)) : [];

  function vaihdaTapa(uusi: "vanha" | "uusi") {
    setTapa(uusi);
    setOsoiteHaku("");
    setValittuOsoite("");
    setKentat(tyhjaOsoite);
    setLemmikit([]);
  }

  const vaihdaLemmikki = (l: Elain) =>
    setLemmikit((nyt) => (nyt.includes(l) ? nyt.filter((x) => x !== l) : ELAIMET.filter((x) => x === l || nyt.includes(x))));

  // Kenttien tarkistus (samat säännöt kuin palvelimella).
  const kenttaVirheet = {
    osoite: !kentat.osoite.trim(),
    postinumero: !/^\d{5}$/.test(kentat.postinumero.trim()),
    kaupunki: !kentat.kaupunki.trim(),
    asiakas_nimi: !kentat.asiakas_nimi.trim(),
    asiakas_puhelin: !/^\+?[\d\s-]{6,20}$/.test(kentat.asiakas_puhelin.trim()),
  };
  const osoiteKunnossa = !Object.values(kenttaVirheet).some(Boolean);
  const valmis = osoiteKunnossa && kello !== null && tekijaId !== null && !tallentaa;

  const valitunAjanSopivat = (ajat?.find((a) => a.kello === kello)?.sopivat ?? [])
    .map((id) => tyontekijat.find((t) => t.id === id))
    .filter((t): t is Tyontekija => !!t);

  async function tallenna() {
    if (!valmis || kello === null || tekijaId === null) return;
    setTallentaa(true);
    setVirhe(null);
    try {
      const kohde = await lisaaKohde({
        ...kentat,
        lemmikit,
        pvm,
        kello,
        kesto,
        tekija_id: tekijaId,
      });
      const nimi = tyontekijat.find((t) => t.id === tekijaId)?.nimi ?? "tekijä";
      const paiva = pvm === tanaanPvm() ? "tänään" : lyhytPvm(pvm);
      onLisatty(kohde, `Kohde lisätty: ${paiva} klo ${kello} ${kohde.osoite}, tekijä ${nimi}`);
      dialogi.current?.close();
    } catch (e) {
      // Esim. tekijä ehti varautua: kerrotaan syy ja päivitetään vapaat ajat.
      setVirhe(e instanceof ApiVirhe ? [e.message, ...e.syyt].join(". ") : "Tallennus epäonnistui. Yritä uudelleen.");
      await paivitaAjat();
    } finally {
      setTallentaa(false);
    }
  }

  const kentta = (nimi: keyof typeof tyhjaOsoite, otsikko: string, lisa: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={`lomake__kentta ${kentat[nimi] && kenttaVirheet[nimi] ? "lomake__kentta--virhe" : ""}`}>
      {otsikko}
      <input
        value={kentat[nimi]}
        onChange={(e) => setKentat((nyt) => ({ ...nyt, [nimi]: e.target.value }))}
        {...lisa}
      />
    </label>
  );

  return (
    <dialog
      ref={dialogi}
      className="tkortti lisaa"
      onClose={onSulje}
      onClick={(e) => e.target === dialogi.current && dialogi.current?.close()}
      aria-labelledby="lisaa-otsikko"
    >
      <div className="tkortti__sisalto">
        <header className="tkortti__otsikko">
          <h2 id="lisaa-otsikko">Lisää kohde</h2>
          <button type="button" className="tkortti__sulje" onClick={() => dialogi.current?.close()} aria-label="Sulje">
            ✕
          </button>
        </header>

        {virhe && (
          <p className="ilmoitus ilmoitus--virhe" role="alert">
            {virhe}
          </p>
        )}

        {/* 1. Osoite */}
        <section className="tkortti__osio">
          <h3>1. Osoite</h3>
          <div className="valitsin" role="radiogroup" aria-label="Osoitteen valinta">
            <label>
              <input type="radio" checked={tapa === "vanha"} onChange={() => vaihdaTapa("vanha")} disabled={osoitteet.length === 0} />
              Aiempi osoite
            </label>
            <label>
              <input type="radio" checked={tapa === "uusi"} onChange={() => vaihdaTapa("uusi")} />
              Uusi osoite
            </label>
          </div>

          {tapa === "vanha" ? (
            valittuOsoite ? (
              <p className="valittu-osoite">
                <span>
                  <strong>{kentat.asiakas_nimi}</strong> · {kentat.osoite}, {kentat.postinumero} {kentat.kaupunki}
                  {kentat.asiakas_puhelin && <span className="heikko"> · {peitaPuhelin(kentat.asiakas_puhelin)}</span>}
                </span>
                <button
                  type="button"
                  className="linkkinappi"
                  onClick={() => {
                    valitseOsoite("");
                    setOsoiteHaku("");
                  }}
                >
                  Vaihda
                </button>
              </p>
            ) : (
              <>
                <label className="lomake__kentta">
                  Hae aiempi asiakas
                  <input
                    type="search"
                    autoFocus
                    placeholder="Nimi, osoite tai puhelinnumero"
                    value={osoiteHaku}
                    onChange={(e) => setOsoiteHaku(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && osumat.length > 0) {
                        e.preventDefault();
                        valitseOsoite(avainOsoitteelle(osumat[0]));
                      }
                    }}
                  />
                </label>
                {osoiteHaku.trim().length >= 2 && (
                  <ul className="osoitehaku">
                    {osumat.slice(0, OSUMIA_NAKYY).map((o) => (
                      <li key={avainOsoitteelle(o)}>
                        <button
                          type="button"
                          className="osoitehaku__tulos"
                          onClick={() => valitseOsoite(avainOsoitteelle(o))}
                        >
                          <strong>{o.asiakas_nimi ?? "Ei asiakasta"}</strong> · {o.osoite}, {o.kaupunki}
                          {o.asiakas_puhelin && <span className="heikko"> · {peitaPuhelin(o.asiakas_puhelin)}</span>}
                        </button>
                      </li>
                    ))}
                    {osumat.length > OSUMIA_NAKYY && (
                      <li className="heikko">+{osumat.length - OSUMIA_NAKYY} muuta, tarkenna hakua</li>
                    )}
                    {osumat.length === 0 && (
                      <li className="heikko">
                        Ei osumia.{" "}
                        <button type="button" className="linkkinappi" onClick={() => vaihdaTapa("uusi")}>
                          Lisää uutena asiakkaana
                        </button>
                      </li>
                    )}
                  </ul>
                )}
              </>
            )
          ) : (
            <div className="lomake">
              {kentta("osoite", "Katuosoite", { placeholder: "esim. Esimerkkikatu 1 A 2", maxLength: 100 })}
              <div className="lomake__rivi">
                {kentta("postinumero", "Postinumero", { inputMode: "numeric", maxLength: 5, placeholder: "33100" })}
                {kentta("kaupunki", "Kaupunki", { maxLength: 60, placeholder: "Tampere" })}
              </div>
              <div className="lomake__rivi">
                {kentta("asiakas_nimi", "Asiakkaan nimi", { maxLength: 100 })}
                {kentta("asiakas_puhelin", "Asiakkaan puhelin", { type: "tel", placeholder: "+358 40 000 0000" })}
              </div>
            </div>
          )}

          <div className="valitsin" aria-label="Lemmikit">
            <span className="heikko">Lemmikit:</span>
            {ELAIMET.map((l) => (
              <label key={l}>
                <input type="checkbox" checked={lemmikit.includes(l)} onChange={() => vaihdaLemmikki(l)} />
                {l}
              </label>
            ))}
          </div>
        </section>

        {/* 2. Aika */}
        <section className="tkortti__osio">
          <h3>2. Aika</h3>
          <div className="lomake__rivi">
            <label className="lomake__kentta">
              Päivä
              <input type="date" value={pvm} min={tanaanPvm()} onChange={(e) => setPvm(e.target.value)} />
            </label>
            <label className="lomake__kentta">
              Kesto
              <select value={kesto} onChange={(e) => setKesto(Number(e.target.value))}>
                {KESTOT.map((k) => (
                  <option key={k} value={k}>
                    {k} min
                  </option>
                ))}
              </select>
            </label>
          </div>

          {haetaanAjat && !ajat && <p className="heikko">Haetaan vapaita aikoja…</p>}
          {ajat && ajat.length === 0 && (
            <p>
              {pvm ? `${pvmFi(pvm)}: ` : ""}ei vapaita aikoja, joille joku sopisi. Kokeile toista päivää tai lyhyempää
              kestoa.
            </p>
          )}
          {ajat && ajat.length > 0 && (
            <>
              <p className="heikko">Vapaat ajat (suluissa sopivien tekijöiden määrä):</p>
              <div className={`ajat ${haetaanAjat ? "ajat--paivittyy" : ""}`} role="radiogroup" aria-label="Aloitusaika">
                {ajat.map((a) => (
                  <button
                    type="button"
                    key={a.kello}
                    role="radio"
                    aria-checked={kello === a.kello}
                    className={`aika ${kello === a.kello ? "aika--valittu" : ""}`}
                    onClick={() => {
                      setKello(a.kello);
                      if (tekijaId !== null && !a.sopivat.includes(tekijaId)) setTekijaId(null);
                    }}
                  >
                    {a.kello} <span>({a.sopivat.length})</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        {/* 3. Tekijä */}
        <section className="tkortti__osio">
          <h3>3. Tekijä</h3>
          {kello === null ? (
            <p className="heikko">Valitse ensin aika.</p>
          ) : (
            <>
              <p className="heikko">
                Sopivat tekijät ajalle {kello}–{loppuaika(kello, kesto)}:
              </p>
              <ul className="ehdotukset" role="radiogroup" aria-label="Tekijä">
                {valitunAjanSopivat.map((t) => (
                  <li key={t.id}>
                    <label>
                      <input type="radio" name="tekija" checked={tekijaId === t.id} onChange={() => setTekijaId(t.id)} />
                      <strong>{t.nimi}</strong>
                      {t.allergiat.length > 0 && <span className="heikko">allergia: {t.allergiat.join(", ")}</span>}
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <div className="lisaa__napit">
          <button type="button" className="nappi" onClick={tallenna} disabled={!valmis}>
            {tallentaa ? "Tallennetaan…" : "Lisää kohde"}
          </button>
          {!osoiteKunnossa && <span className="heikko">Täytä osoite ja asiakkaan tiedot.</span>}
        </div>
      </div>
    </dialog>
  );
}

function avainOsoitteelle(o: Osoite) {
  return `${o.osoite}|${o.postinumero}|${o.kaupunki}`;
}

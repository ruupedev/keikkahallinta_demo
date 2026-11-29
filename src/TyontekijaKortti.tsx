// Työntekijäkortti (modaali-ikkuna): päivän kohteet, viikkorytmi ja sairauspoissaolot.
//
// Sairastuminen kysytään ensin: valitaan ajanjakso, kortti näyttää mitkä Odottaa-kohteet
// vapautuisivat, ja vasta vahvistus tallentaa poissaolon ja vapauttaa kohteet.

import { useEffect, useRef, useState } from "react";
import { ApiVirhe, esikatseleSairastuminen, merkitseSairaaksi, poistaPoissaolo, tallennaTyoajat } from "./api";
import { loppuaika, pvmFi, tanaanPvm, VIIKONPAIVAT } from "./aika";
import type { Kohde, Tyoaika, Tyontekija } from "./types";

interface Props {
  tyontekija: Tyontekija;
  kohteet: Kohde[]; // päivän kohteet
  onSulje: () => void;
  onMuutos: (ilmoitus: string) => Promise<void>; // hakee datan uudelleen ja näyttää ilmoituksen
}

interface PaivaLomake {
  tyossa: boolean;
  alku: string;
  loppu: string;
}

const statusLuokka = { Töissä: "toissa", Vapaa: "vapaa", Sairas: "sairas" } as const;

function viikkoLomakkeeksi(viikko: Tyoaika[]): PaivaLomake[] {
  return VIIKONPAIVAT.map((_, i) => {
    const p = viikko.find((v) => v.viikonpaiva === i + 1);
    return p ? { tyossa: true, alku: p.alku, loppu: p.loppu } : { tyossa: false, alku: "07:00", loppu: "15:00" };
  });
}

const virheTeksti = (e: unknown) =>
  e instanceof ApiVirhe ? [e.message, ...e.syyt].join(" ") : "Tallennus epäonnistui. Yritä uudelleen.";

export default function TyontekijaKortti({ tyontekija: t, kohteet, onSulje, onMuutos }: Props) {
  const dialogi = useRef<HTMLDialogElement>(null);
  const [viikko, setViikko] = useState(() => viikkoLomakkeeksi(t.viikko));
  const [tallentaa, setTallentaa] = useState(false);
  const [virhe, setVirhe] = useState<string | null>(null);

  // Sairastuminen: kiinni -> valitse ajanjakso -> esikatselu -> vahvista
  const [sairasVaihe, setSairasVaihe] = useState<"kiinni" | "valitse" | "esikatselu">("kiinni");
  const [sairasAlku, setSairasAlku] = useState(tanaanPvm());
  const [sairasLoppu, setSairasLoppu] = useState(tanaanPvm());
  const [vapautuvat, setVapautuvat] = useState<Kohde[]>([]);

  useEffect(() => {
    dialogi.current?.showModal();
  }, []);

  // Kun data päivittyy (esim. tallennuksen jälkeen), lomake seuraa tallennettua tilaa.
  useEffect(() => {
    setViikko(viikkoLomakkeeksi(t.viikko));
  }, [t.viikko]);

  const omatKohteet = kohteet.filter((k) => k.tekija_id === t.id);
  const viikkoVirheellinen = viikko.some((p) => p.tyossa && p.alku >= p.loppu);
  const viikkoMuuttunut =
    JSON.stringify(viikko) !== JSON.stringify(viikkoLomakkeeksi(t.viikko));

  const paivita = (i: number, muutos: Partial<PaivaLomake>) =>
    setViikko((nyt) => nyt.map((p, j) => (j === i ? { ...p, ...muutos } : p)));

  async function suorita(tehtava: () => Promise<void>) {
    setTallentaa(true);
    setVirhe(null);
    try {
      await tehtava();
    } catch (e) {
      setVirhe(virheTeksti(e));
    } finally {
      setTallentaa(false);
    }
  }

  const tallennaViikko = () =>
    suorita(async () => {
      const tyopaivat = viikko
        .map((p, i) => ({ ...p, viikonpaiva: i + 1 }))
        .filter((p) => p.tyossa)
        .map(({ viikonpaiva, alku, loppu }) => ({ viikonpaiva, alku, loppu }));
      await tallennaTyoajat(t.id, tyopaivat);
      await onMuutos(`${t.nimi}: työajat tallennettu`);
    });

  const esikatsele = () =>
    suorita(async () => {
      setVapautuvat(await esikatseleSairastuminen(t.id, sairasAlku, sairasLoppu));
      setSairasVaihe("esikatselu");
    });

  const vahvistaSairastuminen = () =>
    suorita(async () => {
      const { vapautetut } = await merkitseSairaaksi(t.id, sairasAlku, sairasLoppu);
      setSairasVaihe("kiinni");
      const jakso = sairasAlku === sairasLoppu ? pvmFi(sairasAlku) : `${pvmFi(sairasAlku)}–${pvmFi(sairasLoppu)}`;
      await onMuutos(
        `${t.nimi} merkitty sairaaksi ${jakso}. ` +
          (vapautetut.length === 0
            ? "Kohteita ei vapautunut."
            : `${vapautetut.length} kohdetta jäi ilman tekijää.`),
      );
    });

  const poista = (id: number) =>
    suorita(async () => {
      await poistaPoissaolo(id);
      await onMuutos(`${t.nimi}: poissaolo poistettu`);
    });

  return (
    <dialog
      ref={dialogi}
      className="tkortti"
      onClose={onSulje}
      onClick={(e) => e.target === dialogi.current && dialogi.current?.close()}
      aria-labelledby="tkortti-otsikko"
    >
      <div className="tkortti__sisalto">
        <header className="tkortti__otsikko">
          <div>
            <h2 id="tkortti-otsikko">{t.nimi}</h2>
            <div className="tkortti__tiedot">
              <span className={`status status--${statusLuokka[t.status]}`}>{t.status}</span>
              {t.tyoaika && t.status === "Töissä" && (
                <span>
                  Tänään {t.tyoaika.alku}–{t.tyoaika.loppu}
                </span>
              )}
              {t.allergiat.length > 0 && <span className="allergia">Allergia: {t.allergiat.join(", ")}</span>}
            </div>
            {t.puhelin && (
              <a className="tkortti__puhelin" href={`tel:${t.puhelin.replace(/\s/g, "")}`}>
                📞 {t.puhelin}
              </a>
            )}
          </div>
          <button type="button" className="tkortti__sulje" onClick={() => dialogi.current?.close()} aria-label="Sulje">
            ✕
          </button>
        </header>

        {virhe && (
          <p className="ilmoitus ilmoitus--virhe" role="alert">
            {virhe}
          </p>
        )}

        {/* Kaksi saraketta, jottei korttia tarvitse vierittää: vasemmalla päivä ja
            sairastuminen, oikealla viikkorytmi. Kapealla näytöllä allekkain. */}
        <div className="tkortti__sarakkeet">
          <div>
            <section className="tkortti__osio">
              <h3>Kohteet tänään</h3>
              {omatKohteet.length === 0 ? (
                <p className="heikko">Ei kohteita.</p>
              ) : (
                <ul className="tkortti__kohteet">
                  {omatKohteet.map((k) => (
                    <li key={k.id}>
                      <strong>
                        {k.kello}–{loppuaika(k.kello, k.kesto)}
                      </strong>{" "}
                      {k.osoite} <span className="heikko">· {k.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="tkortti__osio">
              <h3>Sairauspoissaolot</h3>
              {t.poissaolot.length === 0 ? (
                <p className="heikko">Ei poissaoloja.</p>
              ) : (
                <ul className="tkortti__poissaolot">
                  {t.poissaolot.map((p) => (
                    <li key={p.id}>
                      Sairas {p.alku === p.loppu ? pvmFi(p.alku) : `${pvmFi(p.alku)}–${pvmFi(p.loppu)}`}
                      <button type="button" className="linkkinappi" onClick={() => poista(p.id)} disabled={tallentaa}>
                        Poista
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {sairasVaihe === "kiinni" && (
                <button type="button" className="nappi nappi--vaara" onClick={() => setSairasVaihe("valitse")}>
                  Merkitse sairaaksi
                </button>
              )}

              {sairasVaihe !== "kiinni" && (
                <div className="sairastuminen">
                  <div className="sairastuminen__jakso">
                    <label>
                      Alkaen
                      <input
                        type="date"
                        value={sairasAlku}
                        onChange={(e) => {
                          setSairasAlku(e.target.value);
                          if (e.target.value > sairasLoppu) setSairasLoppu(e.target.value);
                          setSairasVaihe("valitse");
                        }}
                      />
                    </label>
                    <label>
                      Päättyen
                      <input
                        type="date"
                        value={sairasLoppu}
                        min={sairasAlku}
                        onChange={(e) => {
                          setSairasLoppu(e.target.value);
                          setSairasVaihe("valitse");
                        }}
                      />
                    </label>
                  </div>

                  {sairasVaihe === "valitse" && (
                    <div className="sairastuminen__napit">
                      <button
                        type="button"
                        className="nappi"
                        onClick={esikatsele}
                        disabled={tallentaa || !sairasAlku || !sairasLoppu || sairasAlku > sairasLoppu}
                      >
                        Jatka
                      </button>
                      <button type="button" className="linkkinappi" onClick={() => setSairasVaihe("kiinni")}>
                        Peruuta
                      </button>
                    </div>
                  )}

                  {sairasVaihe === "esikatselu" && (
                    <>
                      {vapautuvat.length === 0 ? (
                        <p>Ajanjaksolla ei ole odottavia kohteita. Mitään ei vapaudu.</p>
                      ) : (
                        <>
                          <p>
                            <strong>Nämä kohteet jäävät ilman tekijää:</strong>
                          </p>
                          <ul className="tkortti__kohteet">
                            {vapautuvat.map((k) => (
                              <li key={k.id}>
                                {k.pvm !== tanaanPvm() && <>{pvmFi(k.pvm)} </>}
                                <strong>
                                  {k.kello}–{loppuaika(k.kello, k.kesto)}
                                </strong>{" "}
                                {k.osoite}
                              </li>
                            ))}
                          </ul>
                          <p className="heikko">Käynnissä- ja Valmis-kohteet pysyvät hänellä.</p>
                        </>
                      )}
                      <div className="sairastuminen__napit">
                        <button
                          type="button"
                          className="nappi nappi--vaara"
                          onClick={vahvistaSairastuminen}
                          disabled={tallentaa}
                        >
                          Vahvista sairastuminen
                        </button>
                        <button type="button" className="linkkinappi" onClick={() => setSairasVaihe("kiinni")}>
                          Peruuta
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          </div>
          <div>
            <section className="tkortti__osio">
              <h3>Työaika</h3>
              <p className="heikko">Viikkorytmi toistuu joka viikko. Päivä ilman työaikaa on vapaa.</p>
              <div className="viikko">
                {viikko.map((p, i) => (
                  <div key={i} className={`viikko__paiva ${p.tyossa ? "" : "viikko__paiva--vapaa"}`}>
                    <label className="viikko__nimi">
                      <input type="checkbox" checked={p.tyossa} onChange={(e) => paivita(i, { tyossa: e.target.checked })} />
                      {VIIKONPAIVAT[i]}
                    </label>
                    {p.tyossa ? (
                      <span className="viikko__ajat">
                        <input
                          type="time"
                          value={p.alku}
                          onChange={(e) => paivita(i, { alku: e.target.value })}
                          aria-label={`${VIIKONPAIVAT[i]} alku`}
                        />
                        –
                        <input
                          type="time"
                          value={p.loppu}
                          onChange={(e) => paivita(i, { loppu: e.target.value })}
                          aria-label={`${VIIKONPAIVAT[i]} loppu`}
                        />
                        {p.alku >= p.loppu && <span className="virhe">Alun pitää olla ennen loppua</span>}
                      </span>
                    ) : (
                      <span className="heikko">Vapaa</span>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="nappi"
                onClick={tallennaViikko}
                disabled={tallentaa || viikkoVirheellinen || !viikkoMuuttunut}
              >
                Tallenna työajat
              </button>
            </section>
          </div>
        </div>
      </div>
    </dialog>
  );
}

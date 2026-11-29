// Kohdepaneeli (modaali-ikkuna), aukeaa kohdekortista.
//   Vasemmalla: sopivat tekijät (kohde ilman tekijää) tai nykyinen tekijä.
//   Oikealla:   kohteen tiedot ja uudelleenajoitus.
// Sopivaa (vihreää) tekijää klikkaamalla hänet asetetaan kohteelle.

import { Fragment, useEffect, useRef, useState } from "react";
import { loppuaika } from "./aika";
import { arvioiSijaiset } from "./sijaiset";
import KohdeOtsake from "./KohdeOtsake";
import UudelleenajoitusOsio from "./UudelleenajoitusOsio";
import { PeruKohde } from "./VarausIkkuna";
import type { Kohde, Tyontekija } from "./types";

interface Props {
  kohde: Kohde;
  tyontekijat: Tyontekija[];
  kohteet: Kohde[]; // päivän kohteet
  tallentaa: boolean;
  virhe: { viesti: string; syyt: string[] } | null;
  onAseta: (tekijaId: number) => void;
  onAvaaTyontekija: (tekijaId: number) => void;
  onLahetetty: (kohde: Kohde, ilmoitus: string) => void;
  onPeruttu: (kohde: Kohde) => void;
  onSulje: () => void;
}

const kohdeStatus = { Odottaa: "odottaa", Käynnissä: "kaynnissa", Valmis: "valmis" } as const;
const tyontekijaStatus = { Töissä: "toissa", Vapaa: "vapaa", Sairas: "sairas" } as const;
const ryhmaOtsikko = { sopii: "Voisi tehdä", vapaa: "Vapaalla, voisi kysyä", ei: "Ei voi tehdä" } as const;

export default function KohdePaneeli({
  kohde,
  tyontekijat,
  kohteet,
  tallentaa,
  virhe,
  onAseta,
  onAvaaTyontekija,
  onLahetetty,
  onPeruttu,
  onSulje,
}: Props) {
  const dialogi = useRef<HTMLDialogElement>(null);
  const ilmanTekijaa = kohde.tekija_id === null;
  const tekija = tyontekijat.find((t) => t.id === kohde.tekija_id);

  const arviot = ilmanTekijaa ? arvioiSijaiset(kohde, tyontekijat, kohteet) : [];
  const sopivia = arviot.filter((a) => a.ryhma === "sopii").length;
  const ehdolla = arviot.filter((a) => a.ryhma !== "ei"); // sopii + vapaa
  const eiVoi = arviot.filter((a) => a.ryhma === "ei");

  // Uudelleenajoitus on auki heti, jos kukaan ei sovi. Muuten sen saa auki napista.
  const [uudelleenAuki, setUudelleenAuki] = useState(ilmanTekijaa && sopivia === 0);

  useEffect(() => {
    dialogi.current?.showModal();
  }, []);

  const sulje = () => dialogi.current?.close();
  const tekijanKeikat = (id: number) =>
    kohteet.filter((k) => k.tekija_id === id).sort((a, b) => a.kello.localeCompare(b.kello));

  return (
    <dialog
      ref={dialogi}
      className={`tkortti kpaneeli ${ilmanTekijaa ? "" : "kpaneeli--kapea"}`}
      onClose={onSulje}
      onClick={(e) => e.target === dialogi.current && sulje()}
      aria-labelledby="kpaneeli-otsikko"
    >
      <div className="tkortti__sisalto">
        <header className="tkortti__otsikko">
          <KohdeOtsake
            kohde={kohde}
            tekijaNimi={ilmanTekijaa ? null : (tekija?.nimi ?? "Tuntematon")}
            otsikkoId="kpaneeli-otsikko"
            lisa={
              kohde.uusi_aika_ehdotettu && (
                <span className="tagi tagi--uusi-aika">
                  Uutta aikaa ehdotettu klo {kohde.uusi_aika_ehdotettu.slice(11)}, odottaa vastausta
                </span>
              )
            }
          />
          <button type="button" className="tkortti__sulje" onClick={sulje} aria-label="Sulje">
            ✕
          </button>
        </header>

        {virhe && (
          <div className="ilmoitus ilmoitus--virhe" role="alert">
            <strong>{virhe.viesti}</strong>
            {virhe.syyt.length > 0 && <span> ({virhe.syyt.join("; ")})</span>}
            <span> Tiedot päivitettiin.</span>
          </div>
        )}

        <div className={`kpaneeli__sarakkeet ${ilmanTekijaa ? "" : "kpaneeli__sarakkeet--yksi"}`}>
          {/* Vasen: sopivat tekijät tai nykyinen tekijä */}
          <section className="kpaneeli__vasen">
            {ilmanTekijaa ? (
              <>
                <h3>Sopivat tekijät</h3>
                <p className="heikko">
                  {sopivia === 0
                    ? "Kukaan töissä oleva ei sovi."
                    : `${sopivia} sopivaa. Klikkaa vihreää asettaaksesi tekijäksi.`}
                </p>
                <ul className="tyontekijat__lista">
                  {ehdolla.map((a, i) => {
                    const uusiRyhma = i === 0 || a.ryhma !== ehdolla[i - 1].ryhma;
                    const t = a.tyontekija;
                    const sopii = a.ryhma === "sopii";
                    return (
                      <Fragment key={t.id}>
                        {uusiRyhma && <li className="tyontekija__ryhma">{ryhmaOtsikko[a.ryhma]}</li>}
                        <li
                          className={`tyontekija tyontekija--${a.ryhma} ${tallentaa ? "tyontekija--odottaa" : ""}`}
                          {...(sopii && {
                            role: "button",
                            tabIndex: 0,
                            "aria-disabled": tallentaa,
                            title: `Aseta ${t.nimi} tekijäksi`,
                            onClick: () => !tallentaa && onAseta(t.id),
                            onKeyDown: (e: React.KeyboardEvent) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                if (!tallentaa) onAseta(t.id);
                              }
                            },
                          })}
                        >
                          <div className="tyontekija__rivi">
                            <span className="tyontekija__nimi">
                              <strong>{t.nimi}</strong>
                              {/* Sijaiselle soitetaan: numero suoraan rivillä. Klikkaus ja Enter
                                  eivät saa valua rivin "aseta tekijäksi" -toimintoon. */}
                              {t.puhelin && (
                                <a
                                  className="sijainen__puhelin"
                                  href={`tel:${t.puhelin.replace(/\s/g, "")}`}
                                  title={`Soita: ${t.nimi}`}
                                  onClick={(e) => e.stopPropagation()}
                                  onKeyDown={(e) => e.stopPropagation()}
                                >
                                  📞 {t.puhelin}
                                </a>
                              )}
                            </span>
                            <span className={`status status--${tyontekijaStatus[t.status]}`}>{t.status}</span>
                          </div>
                          <div className="tyontekija__tiedot">
                            {t.status === "Töissä" && t.tyoaika && (
                              <span>
                                {t.tyoaika.alku}–{t.tyoaika.loppu}
                              </span>
                            )}
                            <span>{tekijanKeikat(t.id).length} keikkaa tänään</span>
                            {/* Sijaiselle yleensä soitetaan ensin. Kortti aukeaa paneelin päälle,
                                ja sen sulkeminen palaa tähän kohteeseen. Klikkaus ja Enter eivät
                                saa valua rivin "aseta tekijäksi" -toimintoon. */}
                            <button
                              type="button"
                              className="linkkinappi tyontekija__avaa"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAvaaTyontekija(t.id);
                              }}
                              onKeyDown={(e) => e.stopPropagation()}
                            >
                              Avaa tiedot
                            </button>
                          </div>
                          {a.syyt.length > 0 && (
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
                {/* Ei voi tehdä: oletuksena kiinni, jottei iso porukka venytä paneelia.
                    Syyt näkyvät avaamalla, yksi rivi per tekijä. */}
                {eiVoi.length > 0 && (
                  <details className="eivoi">
                    <summary>
                      {ryhmaOtsikko.ei} ({eiVoi.length}) <span className="heikko">· näytä syyt</span>
                    </summary>
                    <ul className="tyontekijat__lista eivoi__lista">
                      {eiVoi.map((a) => (
                        <li key={a.tyontekija.id} className="tyontekija tyontekija--ei">
                          <strong>{a.tyontekija.nimi}</strong>
                          <ul className="syyt">
                            {a.syyt.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <>
                <h3>Tekijän päivä</h3>
                {tekija ? (
                  <div className="kpaneeli__tekija">
                    <div className="tyontekija__rivi">
                      <strong>{tekija.nimi}</strong>
                      <span className={`status status--${tyontekijaStatus[tekija.status]}`}>{tekija.status}</span>
                    </div>
                    {tekija.puhelin && (
                      <a className="tkortti__puhelin" href={`tel:${tekija.puhelin.replace(/\s/g, "")}`}>
                        📞 {tekija.puhelin}
                      </a>
                    )}
                    {tekija.tyoaika && tekija.status === "Töissä" && (
                      <p className="heikko">
                        Työaika tänään {tekija.tyoaika.alku}–{tekija.tyoaika.loppu}
                      </p>
                    )}
                    <ul className="keikat">
                      {tekijanKeikat(tekija.id).map((k) => (
                        <li
                          key={k.id}
                          className={`keikka keikka--${kohdeStatus[k.status]} ${k.id === kohde.id ? "keikka--tama" : ""}`}
                        >
                          <span className="keikka__aika">
                            {k.kello}–{loppuaika(k.kello, k.kesto)}
                          </span>
                          <span className="keikka__paikka">{k.osoite}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="linkkinappi"
                      onClick={() => {
                        sulje();
                        onAvaaTyontekija(tekija.id);
                      }}
                    >
                      Avaa työntekijäkortti
                    </button>
                  </div>
                ) : (
                  <p className="heikko">Tekijän tietoja ei löydy.</p>
                )}
              </>
            )}
          </section>

          {/* Oikea: uudelleenajoitus (vain kohteelle ilman tekijää). Kohteen tiedot ovat otsakkeessa. */}
          {ilmanTekijaa && (
            <section className="kpaneeli__oikea">
              <h3>Uudelleenajoitus</h3>
              {uudelleenAuki ? (
                <UudelleenajoitusOsio kohde={kohde} onLahetetty={onLahetetty} />
              ) : (
                <>
                  <p className="heikko">Jos sopivaa tekijää ei saada, ehdota asiakkaalle uutta aikaa tekstiviestillä.</p>
                  <button type="button" className="nappi nappi--toissijainen" onClick={() => setUudelleenAuki(true)}>
                    Uudelleenajoita…
                  </button>
                </>
              )}
            </section>
          )}
        </div>

        {/* Alapalkki: peruutus aina samassa paikassa (myös tulevan varauksen ikkunassa). */}
        <PeruKohde
          kohde={kohde}
          onPeruttu={(k) => {
            sulje();
            onPeruttu(k);
          }}
        />
      </div>
    </dialog>
  );
}

// Kuka voisi tehdä kohteen? Arvioi jokaisen työntekijän yhtä kohdetta vasten.
//
// Sopii:  status Töissä, kohde mahtuu työaikaan, ei päällekkäistä vuoroa,
//         siirtymäaika riittää, ei allergiaa kohteen lemmikeille.
// Vapaa:  muuten sopisi, mutta on vapaapäivällä. Näytetään omana ryhmänään.
// Ei:     sairas, työajan ulkopuolella, allerginen, päällekkäinen vuoro tai liian
//         lyhyt siirtymä. Syyt kerrotaan.
//
// Vuorot ovat päällekkäin, jos ne menevät oikeasti limittäin. Kun toinen päättyy
// samaan aikaan kuin toinen alkaa (esim. 11:00 ja 11:00), se ei ole päällekkäisyys.
// Siirtymäaika: jos edellinen tai seuraava keikka on eri osoitteessa, väliin tarvitaan
// vähintään SIIRTYMAAIKA minuuttia (siivooja siirtyy kohteesta toiseen). Samassa
// osoitteessa siirtymää ei tarvita.

import { loppuaika, minuuteiksi } from "./aika";
import type { Kohde, Tyontekija } from "./types";

export type SijaisRyhma = "sopii" | "vapaa" | "ei";

export interface SijaisArvio {
  tyontekija: Tyontekija;
  ryhma: SijaisRyhma;
  syyt: string[]; // miksi ei sovi; tyhjä, jos sopii
}

export const SIIRTYMAAIKA = 30; // minuuttia keikkojen välissä, kun osoite vaihtuu

const samaOsoite = (a: Kohde, b: Kohde) =>
  a.osoite.trim().toLocaleLowerCase("fi") === b.osoite.trim().toLocaleLowerCase("fi") &&
  a.postinumero.trim() === b.postinumero.trim();

// Kahden saman päivän keikan väli minuutteina (null = päällekkäin tai eri päivinä).
function vali(a: Kohde, b: Kohde): number | null {
  if (a.pvm !== b.pvm || paallekkain(a, b)) return null;
  const aAlku = minuuteiksi(a.kello);
  const bAlku = minuuteiksi(b.kello);
  return aAlku < bAlku ? bAlku - (aAlku + a.kesto) : aAlku - (bAlku + b.kesto);
}

// Liian lyhyt siirtymä: eri osoite ja väli alle SIIRTYMAAIKA.
export function siirtymaLiianLyhyt(a: Kohde, b: Kohde): boolean {
  const v = vali(a, b);
  return v !== null && v < SIIRTYMAAIKA && !samaOsoite(a, b);
}

export function paallekkain(a: Kohde, b: Kohde): boolean {
  if (a.pvm !== b.pvm) return false;
  const aAlku = minuuteiksi(a.kello);
  const bAlku = minuuteiksi(b.kello);
  return aAlku < bAlku + b.kesto && bAlku < aAlku + a.kesto;
}

export function arvioiTyontekija(kohde: Kohde, tyontekija: Tyontekija, kohteet: Kohde[]): SijaisArvio {
  const syyt: string[] = [];

  if (tyontekija.status === "Sairas") syyt.push("Sairas");

  const ta = tyontekija.tyoaika;
  if (tyontekija.status === "Töissä" && ta) {
    const alku = minuuteiksi(kohde.kello);
    if (alku < minuuteiksi(ta.alku) || alku + kohde.kesto > minuuteiksi(ta.loppu)) {
      syyt.push(`Työaika ${ta.alku}–${ta.loppu}`);
    }
  }

  const allergiat = tyontekija.allergiat.filter((a) => kohde.lemmikit.includes(a));
  if (allergiat.length > 0) syyt.push(`Allergia: ${allergiat.join(", ")}`);

  for (const k of kohteet) {
    if (k.id === kohde.id || k.tekija_id !== tyontekija.id) continue;
    const keikka = `${k.kello}–${loppuaika(k.kello, k.kesto)} ${k.osoite}`;
    if (paallekkain(k, kohde)) syyt.push(`Päällekkäin: ${keikka}`);
    else if (siirtymaLiianLyhyt(k, kohde)) syyt.push(`Siirtymä alle ${SIIRTYMAAIKA} min: ${keikka}`);
  }

  let ryhma: SijaisRyhma = "ei";
  if (syyt.length === 0) ryhma = tyontekija.status === "Vapaa" ? "vapaa" : "sopii";

  return { tyontekija, ryhma, syyt };
}

const RYHMAJARJESTYS: SijaisRyhma[] = ["sopii", "vapaa", "ei"];

// Kaikki työntekijät arvioituna: ensin sopivat, sitten vapaat, lopuksi muut.
export function arvioiSijaiset(kohde: Kohde, tyontekijat: Tyontekija[], kohteet: Kohde[]): SijaisArvio[] {
  return tyontekijat
    .filter((t) => t.id !== kohde.tekija_id)
    .map((t) => arvioiTyontekija(kohde, t, kohteet))
    .sort(
      (a, b) =>
        RYHMAJARJESTYS.indexOf(a.ryhma) - RYHMAJARJESTYS.indexOf(b.ryhma) ||
        a.tyontekija.nimi.localeCompare(b.tyontekija.nimi, "fi"),
    );
}

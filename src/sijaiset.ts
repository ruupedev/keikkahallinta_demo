// Kuka voisi tehdä kohteen? Arvioi jokaisen työntekijän yhtä kohdetta vasten.
//
// Sopii:  status Töissä, kohde mahtuu työaikaan, ei päällekkäistä vuoroa,
//         ei allergiaa kohteen lemmikeille.
// Vapaa:  muuten sopisi, mutta on vapaapäivällä. Näytetään omana ryhmänään.
// Ei:     sairas, työajan ulkopuolella, allerginen tai päällekkäinen vuoro. Syyt kerrotaan.
//
// Vuorot ovat päällekkäin, jos ne menevät oikeasti limittäin. Kun toinen päättyy
// samaan aikaan kuin toinen alkaa (esim. 11:00 ja 11:00), se ei ole päällekkäisyys.

import { loppuaika, minuuteiksi } from "./aika";
import type { Kohde, Tyontekija } from "./types";

export type SijaisRyhma = "sopii" | "vapaa" | "ei";

export interface SijaisArvio {
  tyontekija: Tyontekija;
  ryhma: SijaisRyhma;
  syyt: string[]; // miksi ei sovi; tyhjä, jos sopii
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
    if (k.id !== kohde.id && k.tekija_id === tyontekija.id && paallekkain(k, kohde)) {
      syyt.push(`Päällekkäin: ${k.kello}–${loppuaika(k.kello, k.kesto)} ${k.osoite}`);
    }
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

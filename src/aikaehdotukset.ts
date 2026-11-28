// Uudelleenajoitus: kun kohteelle ei löydy tekijää, etsitään asiakkaalle uusia aikoja.
//
// Jokaiselta päivältä (järjestyksessä) etsitään aika, jolle joku sopii samoilla säännöillä
// kuin sijaisehdotuksissa (työaika, ei päällekkäisyyttä, ei allergiaa, ei poissaoloa).
// Päivän ajoista valitaan lähin alkuperäistä kellonaikaa, jotta ehdotus olisi asiakkaalle
// mahdollisimman lähellä varattua. Yksi ehdotus per päivä, enintään `maara` ehdotusta.

import { kelloksi, minuuteiksi } from "./aika";
import { arvioiSijaiset } from "./sijaiset";
import type { AikaEhdotus, Kohde, Tyontekija } from "./types";

export interface PaivanTilanne {
  pvm: string;               // YYYY-MM-DD
  tyontekijat: Tyontekija[]; // status ja työaika tälle päivälle
  kohteet: Kohde[];          // päivän kohteet
}

const ASKEL = 30;           // minuuttia
const AIKAISIN = 6 * 60;    // 06:00
const MYOHAISIN = 22 * 60;  // viimeisen kohteen pitää päättyä viimeistään 22:00

export interface VapaaAika {
  kello: string; // HH:MM
  sopivat: Tyontekija[];
}

// Uuden kohteen vapaat ajat yhdelle päivälle: jokainen 30 min aloitusaika, jolle löytyy
// vähintään yksi sopiva tekijä. `alkaenMinuutit` rajaa pois jo menneet ajat (tänään).
export function vapaatAjat(luonnos: Kohde, paiva: PaivanTilanne, alkaenMinuutit = 0): VapaaAika[] {
  const muut = paiva.kohteet.filter((k) => k.id !== luonnos.id);
  const ajat: VapaaAika[] = [];
  for (let m = AIKAISIN; m + luonnos.kesto <= MYOHAISIN; m += ASKEL) {
    if (m < alkaenMinuutit) continue;
    const ehdokas: Kohde = { ...luonnos, pvm: paiva.pvm, kello: kelloksi(m), tekija_id: null };
    const sopivat = arvioiSijaiset(ehdokas, paiva.tyontekijat, muut)
      .filter((a) => a.ryhma === "sopii")
      .map((a) => a.tyontekija);
    if (sopivat.length > 0) ajat.push({ kello: ehdokas.kello, sopivat });
  }
  return ajat;
}

export function ehdotaAjat(
  kohde: Kohde,
  paivat: PaivanTilanne[],
  alkaen: { pvm: string; minuutit: number }, // ei ehdoteta aikoja ennen tätä
  maara = 3,
): AikaEhdotus[] {
  const alkuperainen = minuuteiksi(kohde.kello);
  const ehdotukset: AikaEhdotus[] = [];

  for (const paiva of paivat) {
    if (ehdotukset.length >= maara) break;
    if (paiva.pvm < alkaen.pvm) continue;

    const muut = paiva.kohteet.filter((k) => k.id !== kohde.id);
    let paras: { erotus: number; minuutit: number; tekija: Tyontekija } | null = null;

    for (let m = AIKAISIN; m + kohde.kesto <= MYOHAISIN; m += ASKEL) {
      if (paiva.pvm === alkaen.pvm && m < alkaen.minuutit) continue;
      if (paiva.pvm === kohde.pvm && m === alkuperainen) continue;

      const ehdokas: Kohde = { ...kohde, pvm: paiva.pvm, kello: kelloksi(m), tekija_id: null };
      const sopiva = arvioiSijaiset(ehdokas, paiva.tyontekijat, muut).find((a) => a.ryhma === "sopii");
      if (!sopiva) continue;

      const erotus = Math.abs(m - alkuperainen);
      if (!paras || erotus < paras.erotus) paras = { erotus, minuutit: m, tekija: sopiva.tyontekija };
    }

    if (paras) {
      ehdotukset.push({
        pvm: paiva.pvm,
        kello: kelloksi(paras.minuutit),
        tekija_id: paras.tekija.id,
        tekija_nimi: paras.tekija.nimi,
      });
    }
  }

  return ehdotukset;
}

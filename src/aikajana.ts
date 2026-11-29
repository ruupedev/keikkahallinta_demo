// Mitä työntekijän päivän aikajanan kohdassa on: keikka, vapaa aukko vai työajan
// ulkopuolella. Käytetään työntekijälistan hover-vihjeessä ja palkin klikkauksessa.

import { minuuteiksi } from "./aika";
import type { Aikavali, Kohde } from "./types";

export type AikajanaKohta =
  | { tyyppi: "keikka"; kohde: Kohde }
  | { tyyppi: "vapaa"; alku: number; loppu: number } // minuutteina; koko aukko, ei vain hetki
  | { tyyppi: "ulkona" };

export function aikajanaKohta(min: number, tyoaika: Aikavali | null, keikat: Kohde[]): AikajanaKohta {
  const osuma = keikat.find((k) => minuuteiksi(k.kello) <= min && min < minuuteiksi(k.kello) + k.kesto);
  if (osuma) return { tyyppi: "keikka", kohde: osuma };
  if (!tyoaika) return { tyyppi: "ulkona" };

  const tyoAlku = minuuteiksi(tyoaika.alku);
  const tyoLoppu = minuuteiksi(tyoaika.loppu);
  if (min < tyoAlku || min >= tyoLoppu) return { tyyppi: "ulkona" };

  // Aukko: edellisen keikan lopusta (tai työajan alusta) seuraavan alkuun (tai työajan loppuun).
  let alku = tyoAlku;
  let loppu = tyoLoppu;
  for (const k of keikat) {
    const kAlku = minuuteiksi(k.kello);
    const kLoppu = kAlku + k.kesto;
    if (kLoppu <= min) alku = Math.max(alku, kLoppu);
    if (kAlku > min) loppu = Math.min(loppu, kAlku);
  }
  return { tyyppi: "vapaa", alku, loppu };
}

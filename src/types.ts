// Yhteiset tyypit frontendille ja backendille. Vastaavat tietokannan tauluja
// (netlify/database/migrations/) siinä muodossa kuin API ne palauttaa.

export type Elain = "Koira" | "Kissa";
export type TyontekijaStatus = "Töissä" | "Vapaa" | "Sairas";
export type KohdeStatus = "Odottaa" | "Käynnissä" | "Valmis";

export interface Aikavali {
  alku: string;  // HH:MM
  loppu: string; // HH:MM
}

// Viikkorytmin yksi päivä. 1 = maanantai ... 7 = sunnuntai (ISO).
export interface Tyoaika extends Aikavali {
  viikonpaiva: number;
}

export interface Poissaolo {
  id: number;
  alku: string;  // YYYY-MM-DD
  loppu: string; // YYYY-MM-DD
}

export interface Tyontekija {
  id: number;
  nimi: string;
  allergiat: Elain[];
  puhelin: string | null;
  // Lasketaan päivälle: Sairas, jos poissaolo osuu päivälle; Töissä, jos päivälle on työaika; muuten Vapaa.
  status: TyontekijaStatus;
  tyoaika: Aikavali | null;  // päivän työaika viikkorytmistä
  viikko: Tyoaika[];         // koko viikkorytmi, vain työpäivät
  poissaolot: Poissaolo[];   // nykyiset ja tulevat
}

export interface Kohde {
  id: number;
  osoite: string;
  postinumero: string;
  kaupunki: string;
  status: KohdeStatus;
  pvm: string;   // YYYY-MM-DD
  kello: string; // HH:MM
  kesto: number; // minuutteina
  tekija_id: number | null; // null = ilman tekijää
  lemmikit: Elain[];
  asiakas_nimi: string | null;
  asiakas_puhelin: string | null;
  uusi_aika_ehdotettu: string | null; // viimeisimmän uudelleenajoitusviestin aika (YYYY-MM-DDTHH:MM)
}

// Uudelleenajoituksen aikaehdotus. tekija_* kertoo työnjohtajalle, kuka ajan tekisi
// (ei mene asiakkaan viestiin).
export interface AikaEhdotus {
  pvm: string;   // YYYY-MM-DD
  kello: string; // HH:MM
  tekija_id: number;
  tekija_nimi: string;
}

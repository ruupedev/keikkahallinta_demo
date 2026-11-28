// Yhteiset tyypit: vastaavat db/schema.sql:n tauluja.

export type Elain = "Koira" | "Kissa";
export type TyontekijaStatus = "Töissä" | "Vapaa" | "Sairas";
export type KohdeStatus = "Odottaa" | "Käynnissä" | "Valmis";

export interface Tyontekija {
  id: number;
  nimi: string;
  status: TyontekijaStatus;
  allergiat: Elain[];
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
}

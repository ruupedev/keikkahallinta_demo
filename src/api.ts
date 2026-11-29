import type { AikaEhdotus, Elain, Kohde, Tyoaika, Tyontekija } from "./types";

// Virhe, jonka backend palauttaa: viesti ja mahdolliset syyt (esim. miksi tekijä ei sovi).
export class ApiVirhe extends Error {
  constructor(
    message: string,
    public status: number,
    public syyt: string[] = [],
  ) {
    super(message);
  }
}

async function kutsu<T>(polku: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${polku}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiVirhe(body.virhe ?? `${polku}: ${res.status}`, res.status, body.syyt ?? []);
  }
  return res.json() as Promise<T>;
}

export const haeTyontekijat = () => kutsu<Tyontekija[]>("/tyontekijat");
export const haeKohteet = () => kutsu<Kohde[]>("/kohteet");
// Varaushaku: tämän päivän ja tulevat kohteet nimellä, osoitteella tai puhelinnumerolla.
export const haeVarauksia = (q: string) => kutsu<Kohde[]>(`/haku?q=${encodeURIComponent(q)}`);
// Peruu (poistaa) odottavan kohteen.
export const peruKohde = (kohdeId: number) => kutsu<Kohde>(`/kohteet/${kohdeId}`, { method: "DELETE" });

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const asetaTekija = (kohdeId: number, tekijaId: number) =>
  kutsu<Kohde>(`/kohteet/${kohdeId}/tekija`, json("PATCH", { tekija_id: tekijaId }));

export const tallennaTyoajat = (tyontekijaId: number, viikko: Tyoaika[]) =>
  kutsu<Tyontekija>(`/tyontekijat/${tyontekijaId}/tyoajat`, json("PUT", { viikko }));

// Mitkä Odottaa-kohteet vapautuisivat, jos työntekijä merkitään sairaaksi ajalle alku-loppu.
export const esikatseleSairastuminen = (tyontekijaId: number, alku: string, loppu: string) =>
  kutsu<Kohde[]>(`/tyontekijat/${tyontekijaId}/sairastuminen?alku=${alku}&loppu=${loppu}`);

export const merkitseSairaaksi = (tyontekijaId: number, alku: string, loppu: string) =>
  kutsu<{ vapautetut: Kohde[] }>(`/tyontekijat/${tyontekijaId}/poissaolot`, json("POST", { alku, loppu }));

export const haeUudetAjat = (kohdeId: number) =>
  kutsu<{ ehdotukset: AikaEhdotus[]; viesti: string }>(`/kohteet/${kohdeId}/uudet-ajat`);

export interface LahetettyViesti {
  id: number;
  puhelin: string;
  teksti: string;
  lahetetty: string; // YYYY-MM-DDTHH:MM
}

export const lahetaUudelleenajoitus = (kohdeId: number, ehdotukset: { pvm: string; kello: string }[]) =>
  kutsu<{ viesti: LahetettyViesti; kohde: Kohde }>(
    `/kohteet/${kohdeId}/uudelleenajoitus`,
    json("POST", { ehdotukset }),
  );

// --- Uusi kohde ---

export interface Osoite {
  osoite: string;
  postinumero: string;
  kaupunki: string;
  asiakas_nimi: string | null;
  asiakas_puhelin: string | null;
  lemmikit: Elain[];
}

export interface UusiKohde {
  osoite: string;
  postinumero: string;
  kaupunki: string;
  asiakas_nimi: string;
  asiakas_puhelin: string;
  lemmikit: Elain[];
  pvm: string;
  kello: string;
  kesto: number;
  tekija_id: number;
}

export const haeOsoitteet = () => kutsu<Osoite[]>("/osoitteet");

// Päivän vapaat aloitusajat ja niille sopivien tekijöiden id:t.
export const haeVapaatAjat = (pvm: string, kesto: number, lemmikit: Elain[]) =>
  kutsu<{ kello: string; sopivat: number[] }[]>(
    `/vapaat-ajat?pvm=${pvm}&kesto=${kesto}&lemmikit=${encodeURIComponent(lemmikit.join(","))}`,
  );

export const lisaaKohde = (kohde: UusiKohde) => kutsu<Kohde>("/kohteet", json("POST", kohde));

// Palauttaa demon alkutilaan (esimerkkidata luodaan uudelleen).
export const nollaaDemo = () => kutsu<{ ok: true }>("/nollaa", { method: "POST" });

export const poistaPoissaolo = (poissaoloId: number) =>
  kutsu<{ ok: true }>(`/poissaolot/${poissaoloId}`, { method: "DELETE" });

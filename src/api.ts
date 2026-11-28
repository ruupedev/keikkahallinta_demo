import type { Kohde, Tyontekija } from "./types";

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

export const asetaTekija = (kohdeId: number, tekijaId: number) =>
  kutsu<Kohde>(`/kohteet/${kohdeId}/tekija`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tekija_id: tekijaId }),
  });

import type { Kohde, Tyontekija } from "./types";

async function hae<T>(polku: string): Promise<T> {
  const res = await fetch(`/api${polku}`);
  if (!res.ok) throw new Error(`${polku}: ${res.status}`);
  return res.json() as Promise<T>;
}

export const haeTyontekijat = () => hae<Tyontekija[]>("/tyontekijat");
export const haeKohteet = (pvm?: string) => hae<Kohde[]>(`/kohteet${pvm ? `?pvm=${pvm}` : ""}`);

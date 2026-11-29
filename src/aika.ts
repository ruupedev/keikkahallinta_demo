// Kellonaika-apurit. Ajat ovat muodossa "HH:MM".

export function minuuteiksi(kello: string): number {
  const [h, m] = kello.split(":").map(Number);
  return h * 60 + m;
}

export function kelloksi(minuutit: number): string {
  const vrk = ((minuutit % 1440) + 1440) % 1440;
  const h = Math.floor(vrk / 60);
  const m = vrk % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Tämä päivä Suomen ajassa muodossa YYYY-MM-DD (sama kuin backendin "tänään").
export function tanaanPvm(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" }).format(new Date());
}

// "2026-11-28" -> "28.11.2026"
export function pvmFi(pvm: string): string {
  const [v, k, p] = pvm.split("-");
  return `${Number(p)}.${Number(k)}.${v}`;
}

export const VIIKONPAIVAT = ["Ma", "Ti", "Ke", "To", "Pe", "La", "Su"]; // indeksi + 1 = ISO-viikonpäivä

// Loppuaika = alku + kesto (minuutteina).
export function loppuaika(kello: string, kesto: number): string {
  return kelloksi(minuuteiksi(kello) + kesto);
}

// Demon kello. Esimerkkidatan statukset (Valmis / Käynnissä / Odottaa) on kirjoitettu
// kiinteästi aamuun, eivätkä ne etene itsestään. Siksi demossa kello on aina 08:15,
// jotta näkymä on johdonmukainen kellonajasta riippumatta. Käyttävät sekä kortit
// että backend (uudelleenajoitus, vapaat ajat, menneen ajan tarkistus).
export const DEMO_KELLO = "08:15";

// Kellonaika "nyt" minuutteina vuorokauden alusta (demon kello).
export function nytMinuutteina(): number {
  return minuuteiksi(DEMO_KELLO);
}

// 20 -> "20 min", 60 -> "1 h", 135 -> "2 h 15 min"
export function kestoTekstiksi(minuutit: number): string {
  if (minuutit < 60) return `${minuutit} min`;
  const h = Math.floor(minuutit / 60);
  const m = minuutit % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export type AikaSavy = "tavallinen" | "pian" | "myohassa";

// Kohteen suhde nykyhetkeen kortilla: alkaa pian, on myöhässä tai paljonko on jäljellä.
// Palauttaa null, kun sanottavaa ei ole: valmis kohde tai yli tunnin päästä alkava,
// jottei jokaisella kortilla toistu "alkaa 5 h päästä".
export function aikaTila(
  kohde: { status: string; kello: string; kesto: number },
  nytMin: number,
): { teksti: string; savy: AikaSavy } | null {
  const alku = minuuteiksi(kohde.kello);
  const loppu = alku + kohde.kesto;

  if (kohde.status === "Odottaa") {
    const ero = alku - nytMin;
    if (ero < 0) return { teksti: `Myöhässä ${kestoTekstiksi(-ero)}`, savy: "myohassa" };
    if (ero === 0) return { teksti: "Alkaa nyt", savy: "pian" };
    if (ero > 60) return null;
    return { teksti: `Alkaa ${kestoTekstiksi(ero)} päästä`, savy: "pian" };
  }
  if (kohde.status === "Käynnissä") {
    const jaljella = loppu - nytMin;
    if (jaljella < 0) return { teksti: `Venynyt ${kestoTekstiksi(-jaljella)}`, savy: "myohassa" };
    return { teksti: `${kestoTekstiksi(jaljella)} jäljellä`, savy: "tavallinen" };
  }
  return null;
}

// Nostetaanko kohde "Vaatii huomiota" -ryhmään: odottava kohde, jolta puuttuu tekijä
// tai jonka alkuaika on jo mennyt.
export function vaatiiHuomiota(
  kohde: { status: string; kello: string; tekija_id: number | null },
  nytMin: number,
): boolean {
  if (kohde.status !== "Odottaa") return false;
  return kohde.tekija_id === null || minuuteiksi(kohde.kello) < nytMin;
}

// Työntekijälistan aikajanan rajat minuutteina: aikaisimmasta alusta myöhäisimpään
// loppuun tasatunneiksi pyöristettynä. Tyhjällä listalla 07:00–18:00.
export function aikajanaRajat(valit: { alku: string; loppu: string }[]): { alku: number; loppu: number } {
  if (valit.length === 0) return { alku: 7 * 60, loppu: 18 * 60 };
  const alku = Math.min(...valit.map((v) => minuuteiksi(v.alku)));
  const loppu = Math.max(...valit.map((v) => minuuteiksi(v.loppu)));
  return { alku: Math.floor(alku / 60) * 60, loppu: Math.ceil(loppu / 60) * 60 };
}

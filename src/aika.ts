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

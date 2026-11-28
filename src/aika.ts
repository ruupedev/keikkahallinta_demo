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

// Loppuaika = alku + kesto (minuutteina).
export function loppuaika(kello: string, kesto: number): string {
  return kelloksi(minuuteiksi(kello) + kesto);
}

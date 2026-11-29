import { describe, expect, it } from "vitest";
import { aikaTila, kestoTekstiksi, vaatiiHuomiota } from "./aika";

const kohde = (status: string, kello = "10:00", kesto = 90) => ({ status, kello, kesto });
const klo = (h: number, m = 0) => h * 60 + m;

describe("kestoTekstiksi", () => {
  it("muotoilee minuutit ja tunnit", () => {
    expect(kestoTekstiksi(20)).toBe("20 min");
    expect(kestoTekstiksi(60)).toBe("1 h");
    expect(kestoTekstiksi(135)).toBe("2 h 15 min");
  });
});

describe("aikaTila", () => {
  it("odottava kohde: alkaa pian, alkaa nyt, myöhässä; yli tunnin päästä ei tekstiä", () => {
    expect(aikaTila(kohde("Odottaa"), klo(9, 40))).toEqual({ teksti: "Alkaa 20 min päästä", savy: "pian" });
    expect(aikaTila(kohde("Odottaa"), klo(9))).toEqual({ teksti: "Alkaa 1 h päästä", savy: "pian" });
    expect(aikaTila(kohde("Odottaa"), klo(8, 59))).toBeNull();
    expect(aikaTila(kohde("Odottaa"), klo(10))).toEqual({ teksti: "Alkaa nyt", savy: "pian" });
    expect(aikaTila(kohde("Odottaa"), klo(10, 15))).toEqual({ teksti: "Myöhässä 15 min", savy: "myohassa" });
  });

  it("käynnissä oleva kohde: jäljellä tai venynyt", () => {
    expect(aikaTila(kohde("Käynnissä"), klo(10, 50))).toEqual({ teksti: "40 min jäljellä", savy: "tavallinen" });
    expect(aikaTila(kohde("Käynnissä"), klo(11, 40))).toEqual({ teksti: "Venynyt 10 min", savy: "myohassa" });
  });

  it("valmis kohde: ei tekstiä", () => {
    expect(aikaTila(kohde("Valmis"), klo(12))).toBeNull();
  });
});

describe("vaatiiHuomiota", () => {
  const k = (status: string, tekija_id: number | null, kello = "10:00") => ({ status, kello, tekija_id });
  it("odottava kohde ilman tekijää tai myöhässä", () => {
    expect(vaatiiHuomiota(k("Odottaa", null), klo(8))).toBe(true);
    expect(vaatiiHuomiota(k("Odottaa", 1), klo(10, 5))).toBe(true);
  });
  it("ei: odottava ajallaan tekijän kanssa, käynnissä tai valmis", () => {
    expect(vaatiiHuomiota(k("Odottaa", 1), klo(10))).toBe(false);
    expect(vaatiiHuomiota(k("Käynnissä", null), klo(11))).toBe(false);
    expect(vaatiiHuomiota(k("Valmis", null), klo(11))).toBe(false);
  });
});

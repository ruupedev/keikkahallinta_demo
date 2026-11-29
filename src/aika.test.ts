import { describe, expect, it } from "vitest";
import { aikaTila, kestoTekstiksi } from "./aika";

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
  it("odottava kohde: alkaa pian, alkaa myöhemmin, alkaa nyt, myöhässä", () => {
    expect(aikaTila(kohde("Odottaa"), klo(9, 40))).toEqual({ teksti: "Alkaa 20 min päästä", savy: "pian" });
    expect(aikaTila(kohde("Odottaa"), klo(7, 45))).toEqual({ teksti: "Alkaa 2 h 15 min päästä", savy: "tavallinen" });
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

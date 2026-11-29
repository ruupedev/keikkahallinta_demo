import { describe, expect, it } from "vitest";
import { aikajanaKohta } from "./aikajana";
import type { Kohde } from "./types";

const klo = (h: number, m = 0) => h * 60 + m;
const keikka = (id: number, kello: string, kesto: number) =>
  ({ id, kello, kesto, osoite: `Kohde ${id}` }) as Kohde;

// Työaika 07–16, keikat 08:30–10:00 ja 11:00–13:00.
const tyoaika = { alku: "07:00", loppu: "16:00" };
const keikat = [keikka(1, "08:30", 90), keikka(2, "11:00", 120)];

describe("aikajanaKohta", () => {
  it("keikan päällä palauttaa keikan", () => {
    expect(aikajanaKohta(klo(9), tyoaika, keikat)).toEqual({ tyyppi: "keikka", kohde: keikat[0] });
    expect(aikajanaKohta(klo(11), tyoaika, keikat)).toEqual({ tyyppi: "keikka", kohde: keikat[1] });
  });

  it("keikkojen välissä palauttaa koko vapaan aukon", () => {
    expect(aikajanaKohta(klo(10, 30), tyoaika, keikat)).toEqual({ tyyppi: "vapaa", alku: klo(10), loppu: klo(11) });
  });

  it("keikan loppuhetki kuuluu jo aukkoon (peräkkäisyys kuten sijaissäännöissä)", () => {
    expect(aikajanaKohta(klo(10), tyoaika, keikat)).toEqual({ tyyppi: "vapaa", alku: klo(10), loppu: klo(11) });
  });

  it("aukko työajan alusta ensimmäiseen keikkaan ja viimeisestä työajan loppuun", () => {
    expect(aikajanaKohta(klo(7, 15), tyoaika, keikat)).toEqual({ tyyppi: "vapaa", alku: klo(7), loppu: klo(8, 30) });
    expect(aikajanaKohta(klo(15), tyoaika, keikat)).toEqual({ tyyppi: "vapaa", alku: klo(13), loppu: klo(16) });
  });

  it("työajan ulkopuolella tai ilman työaikaa: ulkona", () => {
    expect(aikajanaKohta(klo(6, 30), tyoaika, keikat)).toEqual({ tyyppi: "ulkona" });
    expect(aikajanaKohta(klo(16), tyoaika, keikat)).toEqual({ tyyppi: "ulkona" });
    expect(aikajanaKohta(klo(12), null, [])).toEqual({ tyyppi: "ulkona" });
  });
});

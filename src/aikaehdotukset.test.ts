import { describe, expect, it } from "vitest";
import { peitaPuhelin, lyhytPvm, uudelleenajoitusViesti, viestienMaara } from "./tekstiviesti";
import { ehdotaAjat, vapaatAjat, type PaivanTilanne } from "./aikaehdotukset";
import type { Kohde, Tyontekija } from "./types";

const tyontekija = (id: number, nimi: string, tyoaika: [string, string] | null, allergiat: Tyontekija["allergiat"] = []): Tyontekija => ({
  id,
  nimi,
  allergiat,
  puhelin: null,
  status: tyoaika ? "Töissä" : "Vapaa",
  tyoaika: tyoaika && { alku: tyoaika[0], loppu: tyoaika[1] },
  viikko: [],
  poissaolot: [],
});

const kohde = (id: number, pvm: string, kello: string, kesto: number, tekija_id: number | null, lemmikit: Kohde["lemmikit"] = []): Kohde => ({
  id,
  osoite: `Testikatu ${id}`,
  postinumero: "33100",
  kaupunki: "Tampere",
  status: "Odottaa",
  pvm,
  kello,
  kesto,
  tekija_id,
  lemmikit,
  asiakas_nimi: "Eero Esimerkki",
  asiakas_puhelin: "+358 40 000 0014",
  uusi_aika_ehdotettu: null,
});

// Viimeistelykatu 16:30-18:00, koira (kuten esimerkkidatassa).
const vapaa = kohde(100, "2026-11-28", "16:30", 90, null, ["Koira"]);

describe("ehdotaAjat", () => {
  it("ehdottaa kolmelle eri päivälle alkuperäistä kellonaikaa lähimmän ajan", () => {
    const paivat: PaivanTilanne[] = ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"].map((pvm) => ({
      pvm,
      tyontekijat: [tyontekija(4, "Pekka", ["07:00", "18:00"])],
      kohteet: [],
    }));
    const e = ehdotaAjat(vapaa, paivat, { pvm: "2026-11-28", minuutit: 20 * 60 });
    expect(e.map((x) => `${x.pvm} ${x.kello} ${x.tekija_nimi}`)).toEqual([
      "2026-11-29 16:30 Pekka",
      "2026-11-30 16:30 Pekka",
      "2026-12-01 16:30 Pekka",
    ]);
  });

  it("siirtää aikaa, jos alkuperäinen ei mahdu työaikaan", () => {
    // Työaika loppuu 17:00 -> 90 min kohde voi alkaa viimeistään 15:30.
    const paivat = [{ pvm: "2026-11-29", tyontekijat: [tyontekija(3, "Sanna", ["07:00", "17:00"])], kohteet: [] }];
    expect(ehdotaAjat(vapaa, paivat, { pvm: "2026-11-28", minuutit: 0 })[0].kello).toBe("15:30");
  });

  it("ohittaa päivät, joille ei löydy ketään (vapaa, allergia, päällekkäinen)", () => {
    const paivat: PaivanTilanne[] = [
      { pvm: "2026-11-29", tyontekijat: [tyontekija(6, "Liisa", null)], kohteet: [] },
      { pvm: "2026-11-30", tyontekijat: [tyontekija(2, "Matti", ["07:00", "18:00"], ["Koira"])], kohteet: [] },
      {
        pvm: "2026-12-01",
        tyontekijat: [tyontekija(4, "Pekka", ["07:00", "18:00"])],
        kohteet: [kohde(1, "2026-12-01", "07:00", 660, 4)], // varattu 07:00-18:00
      },
      { pvm: "2026-12-02", tyontekijat: [tyontekija(4, "Pekka", ["07:00", "18:00"])], kohteet: [] },
    ];
    const e = ehdotaAjat(vapaa, paivat, { pvm: "2026-11-28", minuutit: 0 });
    expect(e.map((x) => x.pvm)).toEqual(["2026-12-02"]);
  });

  it("ei ehdota tälle päivälle aikoja, jotka ovat jo menneet", () => {
    const paivat = [{ pvm: "2026-11-28", tyontekijat: [tyontekija(4, "Pekka", ["07:00", "18:00"])], kohteet: [] }];
    expect(ehdotaAjat(vapaa, paivat, { pvm: "2026-11-28", minuutit: 17 * 60 })).toEqual([]);
    // Klo 12 jälkeen: lähin alkuperäistä (16:30) on 16:00, koska 16:30 on alkuperäinen aika.
    expect(ehdotaAjat(vapaa, paivat, { pvm: "2026-11-28", minuutit: 12 * 60 })[0].kello).toBe("16:00");
  });
});

describe("vapaatAjat (uusi kohde)", () => {
  // Luonnos: 60 min, kissa. id 0 = ei vielä tallennettu.
  const luonnos = kohde(0, "2026-11-29", "00:00", 60, null, ["Kissa"]);
  const paiva: PaivanTilanne = {
    pvm: "2026-11-29",
    tyontekijat: [
      tyontekija(3, "Sanna", ["08:00", "12:00"]),
      tyontekija(4, "Pekka", ["08:00", "12:00"], ["Kissa"]), // allerginen -> ei koskaan
      tyontekija(6, "Liisa", null), // vapaalla -> ei koskaan
    ],
    kohteet: [kohde(1, "2026-11-29", "09:00", 60, 3)], // Sanna varattu 09-10
  };

  it("listaa ajat, joille joku sopii, ja kertoo ketkä", () => {
    const ajat = vapaatAjat(luonnos, paiva);
    // 08:00 ja 10:00 eivät käy: Sannan keikka 09-10 on eri osoitteessa, väliin tarvitaan 30 min.
    expect(ajat.map((a) => a.kello)).toEqual(["10:30", "11:00"]);
    expect(ajat.every((a) => a.sopivat.map((t) => t.nimi).join() === "Sanna")).toBe(true);
  });

  it("jättää pois jo menneet ajat", () => {
    expect(vapaatAjat(luonnos, paiva, 10 * 60 + 45).map((a) => a.kello)).toEqual(["11:00"]);
  });

  it("palauttaa tyhjän, jos kukaan ei sovi", () => {
    expect(vapaatAjat({ ...luonnos, kesto: 300 }, paiva)).toEqual([]);
  });
});

describe("tekstiviesti", () => {
  const ehdotukset = [
    { pvm: "2026-11-29", kello: "16:30" },
    { pvm: "2026-11-30", kello: "16:30" },
    { pvm: "2026-12-01", kello: "15:00" },
  ];
  const viesti = uudelleenajoitusViesti(vapaa, ehdotukset);

  it("kertoo tilanteen ja ehdottaa kolme aikaa", () => {
    expect(viesti).toContain("Hei Eero!");
    expect(viesti).toContain("la 28.11. klo 16:30");
    expect(viesti).toContain("1) su 29.11. klo 16:30");
    expect(viesti).toContain("3) ti 1.12. klo 15:00");
    expect(viesti).toContain("Vastaa numerolla 1-3");
  });

  it("ei paljasta työntekijää, terveystietoa eikä osoitetta", () => {
    expect(viesti).not.toMatch(/sairas|sairastu|Pekka|Testikatu/i);
    expect(viesti).toContain("henkilöstön äkillisen esteen");
  });

  it("laskee tekstiviestien määrän", () => {
    expect(viestienMaara("a".repeat(160))).toBe(1);
    expect(viestienMaara("a".repeat(161))).toBe(2);
    expect(viestienMaara("ääkköset ovat GSM-merkkejä")).toBe(1);
    expect(viestienMaara("€".repeat(71))).toBe(2); // ei GSM-perusmerkistössä -> 70 merkkiä/viesti
  });

  it("muotoilee päivän ja peittää puhelinnumeron", () => {
    expect(lyhytPvm("2026-12-01")).toBe("ti 1.12.");
    expect(peitaPuhelin("+358 40 000 0014")).toBe("+358 40 *** **14");
  });
});

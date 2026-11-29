// Testit sijaislogiikalle. Data vastaa netlify/lib/demodata.ts:n esimerkkidataa.

import { describe, expect, it } from "vitest";
import { arvioiSijaiset, paallekkain, siirtymaLiianLyhyt } from "./sijaiset";
import type { Elain, Kohde, KohdeStatus, Tyontekija } from "./types";

const PVM = "2026-11-28";

function tt(
  id: number,
  nimi: string,
  status: Tyontekija["status"],
  allergiat: Elain[],
  tyoaika: [string, string] | null,
): Tyontekija {
  return {
    id,
    nimi,
    status,
    allergiat,
    puhelin: null,
    tyoaika: tyoaika && status === "Töissä" ? { alku: tyoaika[0], loppu: tyoaika[1] } : null,
    viikko: [],
    poissaolot: [],
  };
}

const tyontekijat: Tyontekija[] = [
  tt(1, "Elli Esimerkki", "Töissä", [], ["07:00", "16:00"]),
  tt(2, "Matti Malli", "Töissä", ["Koira"], ["07:00", "14:00"]),
  tt(3, "Sanna Sijainen", "Töissä", [], ["07:00", "17:00"]),
  tt(4, "Pekka Testinen", "Töissä", ["Kissa"], ["07:00", "18:00"]),
  tt(5, "Olli Oivallinen", "Töissä", [], ["07:00", "17:00"]),
  tt(6, "Liisa Lomalainen", "Vapaa", [], null),
  tt(7, "Kalle Kuumeinen", "Sairas", ["Koira", "Kissa"], ["07:00", "15:00"]),
  // Lisätekijät: valittu niin, ettei kukaan heistä sovi skenaarion kohteisiin.
  tt(8, "Aki Aamuvirkku", "Töissä", [], ["06:00", "12:00"]),
  tt(9, "Iida Iltavuoro", "Töissä", [], ["12:00", "20:00"]),
  tt(10, "Venla Vuorolainen", "Töissä", ["Kissa"], ["07:00", "15:00"]),
  tt(11, "Jussi Jatkuva", "Töissä", ["Koira"], ["08:00", "16:00"]),
  tt(12, "Tiina Tuntinen", "Töissä", [], ["09:00", "13:00"]),
  tt(13, "Mikko Moppinen", "Töissä", [], ["07:00", "17:00"]),
  tt(14, "Riikka Rättinen", "Sairas", [], ["07:00", "16:00"]),
  tt(15, "Nelli Nopea", "Töissä", ["Koira", "Kissa"], ["10:00", "18:00"]),
];

const LISATEKIJAT = ["Aki", "Iida", "Venla", "Jussi", "Tiina", "Mikko", "Riikka", "Nelli"];

let seuraavaId = 1;
function kohde(
  osoite: string,
  status: KohdeStatus,
  kello: string,
  kesto: number,
  tekija_id: number | null,
  lemmikit: Elain[],
): Kohde {
  return {
    id: seuraavaId++,
    osoite,
    postinumero: "33100",
    kaupunki: "Tampere",
    status,
    pvm: PVM,
    kello,
    kesto,
    tekija_id,
    lemmikit,
    asiakas_nimi: null,
    asiakas_puhelin: null,
    uusi_aika_ehdotettu: null,
  };
}

const kohteet: Kohde[] = [
  kohde("Demokatu 1 A 3", "Valmis", "07:00", 60, 1, []),
  kohde("Hämeenkatu 12 B 7", "Odottaa", "08:30", 90, 1, ["Koira"]),
  kohde("Testitie 4", "Odottaa", "11:00", 120, 1, ["Kissa"]),
  kohde("Mallikuja 9 C 21", "Odottaa", "14:30", 60, 1, []),
  kohde("Harjoituspolku 2", "Käynnissä", "08:00", 120, 2, []),
  kohde("Kokeilukatu 15 A 2", "Odottaa", "12:00", 90, 2, []),
  kohde("Esimerkkiraitti 6", "Käynnissä", "08:00", 150, 3, []),
  kohde("Kuvitelmankatu 3 B", "Odottaa", "13:30", 60, 3, ["Koira"]),
  kohde("Luonnoskuja 8", "Odottaa", "10:30", 60, 4, ["Koira"]),
  kohde("Prototyypintie 11", "Odottaa", "16:00", 90, 4, []),
  kohde("Simulaatiokatu 5 A 1", "Odottaa", "09:00", 90, 5, []),
  kohde("Demotie 20", "Odottaa", "14:00", 120, 5, ["Kissa"]),
  kohde("Aamuraitti 2", "Valmis", "06:30", 90, 8, []),
  kohde("Kokouskuja 4 B 9", "Käynnissä", "08:00", 210, 8, ["Koira"]),
  kohde("Iltatie 14", "Odottaa", "13:00", 60, 9, []),
  kohde("Vaihtoehtokuja 5", "Odottaa", "14:00", 120, 9, ["Kissa"]),
  kohde("Päätepiste 1 A 4", "Odottaa", "16:00", 150, 9, []),
  kohde("Ohjelmakatu 22", "Käynnissä", "08:00", 120, 10, ["Koira"]),
  kohde("Kaaviotie 6 C 12", "Odottaa", "10:30", 90, 10, []),
  kohde("Piirustuskatu 17", "Odottaa", "12:30", 120, 10, []),
  kohde("Rajapinta 9", "Käynnissä", "08:00", 120, 11, []),
  kohde("Vertailukuja 3", "Odottaa", "10:30", 150, 11, ["Kissa"]),
  kohde("Tulostie 11 B 2", "Odottaa", "14:00", 90, 11, []),
  kohde("Puolipäiväntie 7", "Odottaa", "09:00", 90, 12, []),
  kohde("Välikatu 18", "Odottaa", "11:00", 90, 12, ["Koira"]),
  kohde("Siivouskuja 1 A 1", "Käynnissä", "08:00", 150, 13, []),
  kohde("Kiiltokatu 8", "Odottaa", "11:00", 120, 13, ["Kissa"]),
  kohde("Pölytie 25", "Odottaa", "14:00", 120, 13, []),
  kohde("Pikatie 3", "Odottaa", "10:30", 90, 15, []),
  kohde("Nopeakuja 12", "Odottaa", "12:30", 60, 15, []),
  kohde("Ripeäraitti 4 B 6", "Odottaa", "14:00", 120, 15, []),
  kohde("Pilottipolku 1", "Odottaa", "15:00", 60, null, ["Koira", "Kissa"]),
  kohde("Viimeistelykatu 7", "Odottaa", "16:30", 90, null, ["Koira"]),
];

const hae = (osoite: string) => kohteet.find((k) => k.osoite === osoite)!;

// Elli sairastuu: hänen Odottaa-kohteensa jäävät ilman tekijää.
function elliSairas() {
  const t = tyontekijat.map((x) => (x.id === 1 ? { ...x, status: "Sairas" as const, tyoaika: null } : x));
  const k = kohteet.map((x) => (x.tekija_id === 1 && x.status === "Odottaa" ? { ...x, tekija_id: null } : x));
  return { t, k, hae: (osoite: string) => k.find((x) => x.osoite === osoite)! };
}

function ryhmat(arviot: ReturnType<typeof arvioiSijaiset>) {
  const nimet = (r: string) => arviot.filter((a) => a.ryhma === r).map((a) => a.tyontekija.nimi.split(" ")[0]);
  return { sopii: nimet("sopii"), vapaa: nimet("vapaa"), ei: nimet("ei") };
}

describe("paallekkain", () => {
  it("limittäiset vuorot ovat päällekkäin", () => {
    expect(paallekkain(hae("Hämeenkatu 12 B 7"), hae("Esimerkkiraitti 6"))).toBe(true);
  });
  it("peräkkäiset vuorot (loppu = alku) eivät ole päällekkäin", () => {
    // Kokeilukatu 12:00-13:30 ja Kuvitelmankatu 13:30-14:30
    expect(paallekkain(hae("Kokeilukatu 15 A 2"), hae("Kuvitelmankatu 3 B"))).toBe(false);
    expect(paallekkain(hae("Kuvitelmankatu 3 B"), hae("Kokeilukatu 15 A 2"))).toBe(false);
  });
  it("eri päivien vuorot eivät ole päällekkäin", () => {
    expect(paallekkain(hae("Testitie 4"), { ...hae("Kokeilukatu 15 A 2"), pvm: "2026-11-29" })).toBe(false);
  });
});

describe("siirtymäaika", () => {
  const k = (osoite: string, kello: string, kesto: number) => ({ ...hae("Testitie 4"), id: 900, osoite, kello, kesto });
  it("eri osoitteessa alle 30 min väli on liian lyhyt, tasan 30 min riittää", () => {
    expect(siirtymaLiianLyhyt(k("A-katu 1", "09:00", 60), k("B-katu 2", "10:00", 60))).toBe(true);
    expect(siirtymaLiianLyhyt(k("A-katu 1", "09:00", 60), k("B-katu 2", "10:29", 60))).toBe(true);
    expect(siirtymaLiianLyhyt(k("A-katu 1", "09:00", 60), k("B-katu 2", "10:30", 60))).toBe(false);
  });
  it("samassa osoitteessa siirtymää ei tarvita, eikä se riipu järjestyksestä", () => {
    expect(siirtymaLiianLyhyt(k("A-katu 1", "09:00", 60), k("a-katu 1 ", "10:00", 60))).toBe(false);
    expect(siirtymaLiianLyhyt(k("B-katu 2", "10:00", 60), k("A-katu 1", "09:00", 60))).toBe(true);
  });
  it("päällekkäiset vuorot eivät ole siirtymäongelma vaan päällekkäisyys", () => {
    expect(siirtymaLiianLyhyt(k("A-katu 1", "09:00", 60), k("B-katu 2", "09:30", 60))).toBe(false);
  });
});

describe("työaika", () => {
  const matti = tyontekijat[1]; // 07:00-14:00
  const vapaaKohde = (kello: string, kesto: number) => ({ ...hae("Pilottipolku 1"), kello, kesto, lemmikit: [] });

  it("kohde, joka päättyy täsmälleen työajan loppuun, mahtuu", () => {
    expect(arvioiSijaiset(vapaaKohde("13:30", 30), [matti], []).at(0)!.ryhma).toBe("sopii");
  });
  it("kohde, joka jatkuu yli työajan, ei mahdu", () => {
    expect(arvioiSijaiset(vapaaKohde("13:30", 60), [matti], []).at(0)!.syyt).toEqual(["Työaika 07:00–14:00"]);
  });
  it("kohde ennen työajan alkua ei mahdu", () => {
    expect(arvioiSijaiset(vapaaKohde("06:00", 60), [matti], []).at(0)!.ryhma).toBe("ei");
  });
});

describe("arvioiSijaiset: valmiiksi ilman tekijää", () => {
  it("Pilottipolku 15:00-16:00, koira ja kissa: vain Sanna sopii", () => {
    const r = ryhmat(arvioiSijaiset(hae("Pilottipolku 1"), tyontekijat, kohteet));
    expect(r.sopii).toEqual(["Sanna"]);
    expect(r.vapaa).toEqual(["Liisa"]);
    expect(r.ei.sort()).toEqual(["Elli", "Kalle", "Matti", "Olli", "Pekka", ...LISATEKIJAT].sort());
  });

  it("Viimeistelykatu 16:30-18:00, koira: kukaan töissä oleva ei sovi -> uudelleenajoitus", () => {
    const r = ryhmat(arvioiSijaiset(hae("Viimeistelykatu 7"), tyontekijat, kohteet));
    expect(r.sopii).toEqual([]);
    expect(r.vapaa).toEqual(["Liisa"]);
  });
});

describe("arvioiSijaiset: Elli sairastuu", () => {
  const { t, k, hae: haeE } = elliSairas();

  it("Hämeenkatu 08:30-10:00, koira: vain Pekka", () => {
    const r = ryhmat(arvioiSijaiset(haeE("Hämeenkatu 12 B 7"), t, k));
    expect(r.sopii).toEqual(["Pekka"]);
    expect(r.vapaa).toEqual(["Liisa"]);
  });

  it("Testitie 11:00-13:00, kissa: Olli ja Sanna (siirtymä tasan 30 min riittää)", () => {
    const r = ryhmat(arvioiSijaiset(haeE("Testitie 4"), t, k));
    expect(r.sopii).toEqual(["Olli", "Sanna"]);
  });

  it("Mallikuja 14:30-15:30: vain Pekka (Matin työaika, Sannalta puuttuu siirtymäaika)", () => {
    const arviot = arvioiSijaiset(haeE("Mallikuja 9 C 21"), t, k);
    expect(ryhmat(arviot).sopii).toEqual(["Pekka"]);
    expect(arviot.find((a) => a.tyontekija.id === 2)!.syyt).toEqual(["Työaika 07:00–14:00"]);
    expect(arviot.find((a) => a.tyontekija.id === 3)!.syyt).toEqual([
      "Siirtymä alle 30 min: 13:30–14:30 Kuvitelmankatu 3 B",
    ]);
  });

  it("sairas ei ole koskaan ehdolla, ja syy kerrotaan", () => {
    const arviot = arvioiSijaiset(haeE("Mallikuja 9 C 21"), t, k);
    const elli = arviot.find((a) => a.tyontekija.id === 1)!;
    expect(elli.ryhma).toBe("ei");
    expect(elli.syyt).toContain("Sairas");
  });

  it("syyt kertovat allergian ja päällekkäisen vuoron", () => {
    const arviot = arvioiSijaiset(haeE("Hämeenkatu 12 B 7"), t, k);
    const matti = arviot.find((a) => a.tyontekija.id === 2)!;
    expect(matti.syyt).toContain("Allergia: Koira");
    expect(matti.syyt).toContain("Päällekkäin: 08:00–10:00 Harjoituspolku 2");
  });
});

import { describe, expect, it } from "vitest";
import { normalisoiPuhelin, osuuHakuun } from "./haku";

const raija = {
  osoite: "Pilottipolku 1",
  postinumero: "33580",
  kaupunki: "Tampere",
  asiakas_nimi: "Raija Rappunen",
  asiakas_puhelin: "+358 40 000 0013",
};

describe("normalisoiPuhelin", () => {
  it("muuttaa kotimaisen ja 00-alkuisen muodon kansainväliseksi", () => {
    expect(normalisoiPuhelin("040 000 0013")).toBe("358400000013");
    expect(normalisoiPuhelin("+358 40 000 0013")).toBe("358400000013");
    expect(normalisoiPuhelin("00358 40 000 0013")).toBe("358400000013");
  });
});

describe("osuuHakuun", () => {
  it("löytää nimen, osoitteen, postinumeron ja kaupungin osalla, kirjainkoosta riippumatta", () => {
    expect(osuuHakuun(raija, "rappu")).toBe(true);
    expect(osuuHakuun(raija, "PILOTTI")).toBe(true);
    expect(osuuHakuun(raija, "33580")).toBe(true);
    expect(osuuHakuun(raija, "tampere")).toBe(true);
  });

  it("usean sanan haussa jokaisen sanan pitää osua johonkin kenttään", () => {
    expect(osuuHakuun(raija, "raija pilotti")).toBe(true);
    expect(osuuHakuun(raija, "raija hämeenkatu")).toBe(false);
  });

  it("löytää puhelinnumeron missä tahansa kirjoitusasussa", () => {
    expect(osuuHakuun(raija, "040 000 0013")).toBe(true);
    expect(osuuHakuun(raija, "0400000013")).toBe(true);
    expect(osuuHakuun(raija, "+358400000013")).toBe(true);
    expect(osuuHakuun(raija, "0013")).toBe(true);
  });

  it("lyhyt numero ei osu puhelinnumeroon, eikä väärä numero osu", () => {
    expect(osuuHakuun(raija, "00")).toBe(false);
    expect(osuuHakuun(raija, "040 000 0014")).toBe(false);
  });

  it("tyhjä haku ei osu mihinkään", () => {
    expect(osuuHakuun(raija, "  ")).toBe(false);
  });
});

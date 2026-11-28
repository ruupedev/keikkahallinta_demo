// Asiakkaalle lähtevä uudelleenajoitusviesti (demo: ei oikeaa lähetystä).
//
// GDPR / tietosuoja:
// - Syy kerrotaan yleisesti ("henkilöstön äkillinen este"). Työntekijän sairaus on
//   terveystieto, eikä sitä tai työntekijän nimeä kerrota asiakkaalle.
// - Vain tarpeellinen: asiakkaan etunimi, päivä ja kellonaika. Osoite jätetään pois,
//   koska tekstiviestin voi nähdä muukin kuin vastaanottaja.
// - Lähettäjä kerrotaan. Se on keksitty, jotta demo ei esiinny minkään oikean yrityksen nimissä.

import type { Kohde } from "./types";

export const LAHETTAJA = "Demo Siivous";

const PAIVAT = ["su", "ma", "ti", "ke", "to", "pe", "la"];

// "2026-12-01" -> "ti 1.12."
export function lyhytPvm(pvm: string): string {
  const [v, k, p] = pvm.split("-").map(Number);
  const viikonpaiva = PAIVAT[new Date(Date.UTC(v, k - 1, p)).getUTCDay()];
  return `${viikonpaiva} ${p}.${k}.`;
}

export function uudelleenajoitusViesti(kohde: Kohde, ehdotukset: { pvm: string; kello: string }[]): string {
  const etunimi = kohde.asiakas_nimi?.trim().split(/\s+/)[0];
  const rivit = [
    `${etunimi ? `Hei ${etunimi}!` : "Hei!"} Siivouksenne ${lyhytPvm(kohde.pvm)} klo ${kohde.kello} ei valitettavasti toteudu sovitusti henkilöstön äkillisen esteen vuoksi. Pahoittelemme!`,
    "",
    "Ehdotamme uutta aikaa:",
    ...ehdotukset.map((e, i) => `${i + 1}) ${lyhytPvm(e.pvm)} klo ${e.kello}`),
    "",
    `Vastaa numerolla 1-${ehdotukset.length}, niin vahvistamme ajan.`,
    `- ${LAHETTAJA}`,
  ];
  return rivit.join("\n");
}

// GSM 03.38 -perusmerkistö (sisältää ä, ö, å). Muut merkit pakottavat UCS-2:n (70 merkkiä/viesti).
const GSM = /^[@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&'()*+,\-./0-9:;<=>?¡A-ZÄÖÑÜ§¿a-zäöñüà]*$/;

// Montako tekstiviestiä viesti vie (pitkä viesti jaetaan osiin).
export function viestienMaara(teksti: string): number {
  const gsm = GSM.test(teksti);
  const yksi = gsm ? 160 : 70;
  const osa = gsm ? 153 : 67;
  return teksti.length <= yksi ? 1 : Math.ceil(teksti.length / osa);
}

// "+358 40 000 0014" -> "+358 40 *** **14"
export function peitaPuhelin(puhelin: string): string {
  let naytettavia = 2;
  const merkit = [...puhelin];
  const alku = puhelin.indexOf(" ", puhelin.indexOf(" ") + 1); // maakoodi ja suuntanumero näkyviin
  for (let i = merkit.length - 1; i > alku; i--) {
    if (/\d/.test(merkit[i])) {
      if (naytettavia > 0) naytettavia--;
      else merkit[i] = "*";
    }
  }
  return merkit.join("");
}

// Yhteinen hakusääntö: varaushaku (backend, /api/haku) ja Lisää kohde -näkymän
// osoitehaku käyttävät samaa, jotta haku käyttäytyy kaikkialla samoin.
//
// - Teksti: jokaisen sanan pitää löytyä jostain kentästä (nimi, osoite, postinumero,
//   kaupunki). Kirjainkoolla ei ole väliä. "rappunen pilotti" löytää Raija Rappusen.
// - Puhelin: kirjoitusasulla ei ole väliä. "040 000 0013", "+358400000013" ja
//   loppunumerot "0013" osuvat numeroon +358 40 000 0013.

export interface Haettava {
  osoite: string;
  postinumero: string;
  kaupunki: string;
  asiakas_nimi: string | null;
  asiakas_puhelin: string | null;
}

const numerot = (s: string) => s.replace(/\D/g, "");

// Puhelinnumero kansainväliseen muotoon ilman merkkejä: "040 123" -> "35840123".
export function normalisoiPuhelin(s: string): string {
  const n = numerot(s);
  if (n.startsWith("00")) return n.slice(2);
  if (n.startsWith("0")) return "358" + n.slice(1);
  return n;
}

const PUHELINMAINEN = /^[\d\s+()-]+$/;

export function osuuHakuun(kohde: Haettava, haku: string): boolean {
  const q = haku.trim().toLocaleLowerCase("fi");
  if (!q) return false;

  const teksti = [kohde.asiakas_nimi ?? "", kohde.osoite, kohde.postinumero, kohde.kaupunki]
    .join(" ")
    .toLocaleLowerCase("fi");
  if (q.split(/\s+/).every((sana) => teksti.includes(sana))) return true;

  // Puhelinnumero: vähintään 4 numeroa, jottei esim. talon numero "12" osu kaikkiin.
  if (PUHELINMAINEN.test(q) && numerot(q).length >= 4 && kohde.asiakas_puhelin) {
    const tallennettu = normalisoiPuhelin(kohde.asiakas_puhelin);
    return tallennettu.includes(normalisoiPuhelin(q)) || tallennettu.includes(numerot(q));
  }
  return false;
}

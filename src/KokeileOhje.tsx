// "Kokeile näin" -ohje päivänäkymän yläosassa: demon pääpolku kolmessa vaiheessa
// arvioijalle, joka avaa pelkän demolinkin. Sulkeminen muistetaan selaimeen;
// otsikon "Näytä ohje" tuo sen takaisin.

const AVAIN = "kotova-ohje-suljettu";

export function ohjeSuljettu(): boolean {
  try {
    return localStorage.getItem(AVAIN) === "1";
  } catch {
    return false; // esim. yksityinen ikkuna: näytetään ohje
  }
}

export function muistaOhjeSuljettu(suljettu: boolean): void {
  try {
    if (suljettu) localStorage.setItem(AVAIN, "1");
    else localStorage.removeItem(AVAIN);
  } catch {
    // ei haittaa: ohje vain näkyy taas seuraavalla latauksella
  }
}

export default function KokeileOhje({ onSulje }: { onSulje: () => void }) {
  return (
    <section className="ohje" aria-labelledby="ohje-otsikko">
      <div className="ohje__ylä">
        <h2 id="ohje-otsikko">Kokeile näin</h2>
        <button type="button" className="ohje__sulje" aria-label="Sulje ohje" onClick={onSulje}>
          ×
        </button>
      </div>
      <ol>
        <li>
          Klikkaa työntekijälistasta <strong>Elli Esimerkkiä</strong> ja merkitse hänet sairaaksi tälle päivälle. Hänen
          kolme kohdettaan vapautuvat.
        </li>
        <li>
          Vapautuneet kohteet nousevat ryhmään <strong>Vaatii huomiota</strong>. Avaa kohde ja valitse vihreä
          sijainen.
        </li>
        <li>
          Avaa <strong>Viimeistelykatu 7</strong>. Kukaan ei sovi, joten ehdota asiakkaalle uutta aikaa
          tekstiviestillä.
        </li>
      </ol>
      <p className="ohje__nollaa">Nollaa demo palauttaa kaiken alkutilaan.</p>
    </section>
  );
}

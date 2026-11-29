# Kotova Demo

Selaimessa toimiva minidemo kotisiivousyrityksen työnjohtajalle: päivän kohteet, tekijät ja poikkeustilanteet yhdessä näkymässä. Kaikki nimet, osoitteet ja puhelinnumerot ovat keksittyjä, eikä demo ole yhteydessä mihinkään oikeaan järjestelmään.

**Demo:** https://kotovademo.netlify.app (ei tunnuksia)

**Tekninen kuvaus:** [TECHNICAL-README.md](TECHNICAL-README.md) (toiminnot, säännöt, tietomalli, testaus ja rajaukset tarkemmin)

## Tiivistelmä

**Ongelma.** Kotisiivousyrityksen työnjohtajan aamu: siivooja ilmoittaa sairastuneensa, ja hänen päivän kohteilleen pitää löytää sijainen nopeasti. Sijaisen pitää olla töissä ja ehtiä (työaika, muut keikat ja siirtymä kohteesta toiseen), eikä hän saa olla allerginen asiakkaan lemmikeille. Jos ketään ei löydy, asiakkaalle ehdotetaan uutta aikaa. Samalla työnjohtaja vastaa asiakkaiden puheluihin: varauksen tarkistus, peruutus ja uusi varaus.

**Työnkulku ja poikkeukset.**
1. Työntekijä merkitään sairaaksi. Demo näyttää ensin, mitkä kohteet vapautuvat, ja vahvistuksen jälkeen ne nousevat **Vaatii huomiota** -ryhmään.
2. Kohteelle näytetään sopivat tekijät puhelinnumeroineen ja syyt, miksi muut eivät sovi. Klikkaus asettaa sijaisen.
3. Jos kukaan ei sovi, demo ehdottaa kolme uutta aikaa seuraavilta 14 päivältä ja muotoilee asiakkaalle tekstiviestin.

**Tärkeimmät valinnat.**
- **Säännöt yhdessä paikassa** ([src/sijaiset.ts](src/sijaiset.ts)), samat kaikkialla: sijaiset, uudelleenajoitus ja uuden kohteen ajat. Backend tarkistaa ne uudelleen tallennettaessa ja lukitsee rivit, jottei kaksi samanaikaista valintaa anna samalle tekijälle päällekkäisiä keikkoja.
- **Syyt näkyviin, ei pelkkää lopputulosta.** Työnjohtaja näkee, miksi joku ei sovi, ja voi esimerkiksi soittaa vapaalla olevalle.
- **Poikkeukset ensin.** Kortit on varattu huomiota vaativille kohteille, muut ovat tiiviinä listana.
- **Tietosuoja.** Sairaus on terveystieto: asiakkaalle kerrotaan vain "henkilöstön äkillinen este", ei syytä eikä työntekijän nimeä. Asiakkaiden numerot näkyvät peitettyinä.
- **Kiinteä demokello 8:15**, jotta demo näyttää johdonmukaiselta mihin aikaan tahansa avattuna.
- **Tekniikka:** React ja TypeScript, Express Netlify Functionina, Postgres (Netlify Database). Paikallisesti ajettavissa ilman tunnuksia.

**Testaus.** 46 yksikkötestiä säännöille (sijaiset, siirtymäaika, uudelleenajoitus, haku ja tekstiviestin tietosuoja). Backendin reitit testattiin paikallista Postgresia vasten (virheelliset syötteet, vanhentunut tieto, samanaikaiset tallennukset). Käyttöliittymä tarkistettiin käsin ja kuvakaappauksin läppärin ja puhelimen kokoisilla näytöillä. Tarkemmin: [Miten testattiin](TECHNICAL-README.md#miten-testattiin).

**Keskeneräistä.** Kotisiivouksen ydinasioista puuttuvat **toistuvat siivoukset** (esim. joka toinen viikko) ja **sama siivooja samalle asiakkaalle**. Ne olisivat seuraavat askeleet. Lisäksi kohteen statusta ei voi vaihtaa käyttöliittymästä, asiakkaan vastausta tekstiviestiin ei käsitellä, kirjautumista ei ole, eikä käyttöliittymällä ole automaattisia testejä. Kaikki rajaukset: [Kesken / rajaukset](TECHNICAL-README.md#kesken--rajaukset).

## Kokeile näin

Kolme ensimmäistä vaihetta näkyvät myös demon yläosassa.

1. Avaa **Elli Esimerkin** kortti työntekijälistasta ja merkitse hänet sairaaksi tälle päivälle. Kolme kohdetta vapautuu.
2. Vapautuneet kohteet nousevat **Vaatii huomiota** -ryhmään. Avaa kohde, soita tarvittaessa sijaiselle (numero näkyy rivillä) ja aseta vihreä sijainen.
3. Avaa **Viimeistelykatu 7**. Kukaan ei sovi, joten ehdota asiakkaalle uutta aikaa.
4. Asiakas soittaa: kirjoita yläreunan hakuun **040 000 0013** tai **rappu**. Avaa Raija Rappusen varaus ja kokeile peruutusta.
5. Lisää uusi kohde ja nollaa lopuksi demo (**Nollaa demo**).

## Ajaminen paikallisesti

```sh
npm install
npm run dev   # http://localhost:5173
npm test      # sääntöjen yksikkötestit
```

`npm run dev` käynnistää paikallisen Postgresin, ajaa migraatiot ja käynnistää backendin ja Viten. Netlify-tunnuksia ei tarvita, eikä tuotannon tietokantaan kosketa. Paikallinen data on kansiossa `.netlify/db-dev`. Kun poistat kansion, saat tyhjän kannan.

**Julkaisu Netlifyyn:** yhdistä repo Netlifyyn ja luo projektille tietokanta (**Data & Storage → Database**). Funktio on Lambda-tyylinen (Express), joten aseta tietokannan osoite ympäristömuuttujaksi `DATABASE_URL`.

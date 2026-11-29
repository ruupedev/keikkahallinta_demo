# Kotova Demo

Selaimessa toimiva minidemo siivousyrityksen työnjohtajalle: päivän kohteet, tekijät ja poikkeustilanteet yhdessä näkymässä. Kaikki nimet, osoitteet ja puhelinnumerot ovat keksittyjä, eikä demo ole yhteydessä mihinkään oikeaan järjestelmään.

**Demo:** _(Netlify-osoite)_

## Mitä demossa voi tehdä

**Päivänäkymä**
- Ylhäällä **Kokeile näin** -ohje: demon pääpolku kolmessa vaiheessa. Sulkeminen muistetaan selaimeen, ja otsikon *Näytä ohje* tuo sen takaisin.
- Ylimpänä **Vaatii huomiota**: odottavat kohteet ilman tekijää tai myöhässä. Kortti kertoo, montako tekijää sopisi, tai ettei ketään sovi (silloin uudelleenajoitus).
- Muut kohteet kortteina statuksen mukaan: Odottaa, Käynnissä, Valmis. Kortilla näkyy, milloin kohde alkaa tai paljonko on jäljellä.
- Oikealla työntekijät: status, päivän työaika ja keikat aikajärjestyksessä.
- **Nollaa demo** palauttaa esimerkkidatan alkutilaan.

**Kohdepaneeli** (klikkaa kohdekorttia)
- Kohteen tiedot: aika, osoite, lemmikit ja asiakas.
- Kohde ilman tekijää: sopivat tekijät maalattuina. Vihreää klikkaamalla hänet asetetaan tekijäksi. Muut näkyvät himmennettyinä syineen.
- Uudelleenajoitus, jos sopivaa tekijää ei löydy (ks. alla).

**Työntekijäkortti** (klikkaa työntekijää)
- Viikkorytmi: työaika jokaiselle viikonpäivälle. Päivä ilman työaikaa on vapaa.
- Sairauspoissaolot: lisääminen kalenterista ja poistaminen.

**Lisää kohde**
- Osoite valitaan aiemmista tai lisätään uutena asiakastietoineen.
- Päivälle ja kestolle näytetään vapaat ajat, joille löytyy sopiva tekijä, ja tekijä valitaan saman tien.

## Sijaisen säännöt

Tekijä sopii kohteeseen, kun hän on:
- töissä sinä päivänä (ei vapaalla eikä sairaana)
- työaikansa puitteissa, eli kohde mahtuu kokonaan työaikaan
- ilman päällekkäistä vuoroa. Peräkkäiset vuorot (loppu 11:00, alku 11:00) eivät ole päällekkäisiä.
- ilman allergiaa kohteen lemmikeille.

Vapaalla olevat näytetään omana ryhmänään. Samat säännöt ovat käytössä kaikkialla: sijaisissa, uudelleenajoituksessa ja uuden kohteen ajoissa ([src/sijaiset.ts](src/sijaiset.ts)). Backend tarkistaa ne uudelleen ennen jokaista tallennusta, koska selaimen tieto voi olla vanhentunut.

## Poikkeus 1: työntekijä sairastuu

1. Työntekijäkortista valitaan **Merkitse sairaaksi** ja ajanjakso.
2. Kortti näyttää ensin, mitkä Odottaa-kohteet vapautuisivat.
3. Vahvistuksen jälkeen kohteet jäävät ilman tekijää. Käynnissä- ja Valmis-kohteet pysyvät hänellä.
4. Vapautuneelle kohteelle valitaan sijainen kohdepaneelista.

## Poikkeus 2: tekijää ei löydy

- Kohdepaneelin **uudelleenajoitus** etsii seuraavilta 14 päivältä kolme aikaa, joille joku sopii. Kunkin päivän ajaksi valitaan se, joka on lähimpänä alkuperäistä kellonaikaa.
- Asiakkaalle "lähetetään" tekstiviesti uusista ajoista. Demossa viesti tallennetaan vain viestilokiin.
- Tietosuoja (GDPR):
  - Syyksi kerrotaan "henkilöstön äkillinen este". Työntekijän sairaus on terveystieto, eikä sitä tai nimeä kerrota.
  - Viestissä on vain etunimi, päivä ja kellonaika. Osoite jätetään pois.
  - Asiakkaan numero näytetään käyttöliittymässä peitettynä.

## Kokeile näin

1. Avaa **Elli Esimerkin** kortti ja merkitse hänet sairaaksi tälle päivälle. Kolme kohdetta vapautuu.
2. Avaa vapautunut kohde ja aseta vihreä sijainen. [netlify/lib/demodata.ts](netlify/lib/demodata.ts):n alussa on kuvattu, kenen pitäisi sopia mihinkin ja miksi.
3. Avaa **Viimeistelykatu 7**. Kukaan ei sovi, joten kokeile uudelleenajoitusta.
4. Lisää uusi kohde ja nollaa lopuksi demo.

## Tekniikka

| Osa        | Valinta                                     |
| ---------- | ------------------------------------------- |
| Frontend   | React, TypeScript, Vite                     |
| Backend    | Express (Netlify Function, serverless-http) |
| Tietokanta | Postgres (Netlify Database)                 |
| Testit     | Vitest                                      |
| Julkaisu   | Netlify                                     |

| Kansio / tiedosto                                             | Sisältö                                                    |
| ------------------------------------------------------------- | ---------------------------------------------------------- |
| [src/](src/)                                                  | Käyttöliittymä sekä säännöt, joita backend myös käyttää    |
| [netlify/functions/api.ts](netlify/functions/api.ts)          | REST-rajapinta (`/api/...`)                                |
| [netlify/database/migrations/](netlify/database/migrations/)  | Tietokannan rakenne. Netlify ajaa migraatiot deployssa.    |
| [netlify/lib/demodata.ts](netlify/lib/demodata.ts)            | Esimerkkidata                                              |
| [dev/server.ts](dev/server.ts)                                | Paikallinen kehitysympäristö                               |

## Tietomalli

| Taulu         | Sisältö                                                                         |
| ------------- | ------------------------------------------------------------------------------- |
| `tyontekijat` | nimi, allergiat (koira/kissa), puhelin                                          |
| `tyoajat`     | viikkorytmi: viikonpäivä, alku, loppu                                           |
| `poissaolot`  | sairas ajalla alku–loppu                                                        |
| `kohteet`     | osoite, status, päivä, kellonaika, kesto, tekijä (tyhjä = ilman), lemmikit, asiakas |
| `viestit`     | asiakkaalle "lähetetyt" uudelleenajoitusviestit                                 |

Työntekijän status lasketaan päivälle: **Sairas**, jos poissaolo osuu päivälle, muuten **Töissä**, jos päivälle on työaika, muuten **Vapaa**.

## Ajaminen paikallisesti

```sh
npm install
npm run dev   # http://localhost:5173
npm test      # sääntöjen yksikkötestit
```

`npm run dev` käynnistää paikallisen Postgresin, ajaa migraatiot ja käynnistää backendin ja Viten. Netlify-tunnuksia ei tarvita, eikä tuotannon tietokantaan kosketa. Paikallinen data on kansiossa `.netlify/db-dev`. Kun poistat kansion, saat tyhjän kannan.

**Julkaisu Netlifyyn:** yhdistä repo Netlifyyn ja luo projektille tietokanta (**Data & Storage → Database**). Funktio on Lambda-tyylinen (Express), joten aseta tietokannan osoite ympäristömuuttujaksi `DATABASE_URL`.

## Miten testattiin

- **Yksikkötestit** ([src/sijaiset.test.ts](src/sijaiset.test.ts), [src/aikaehdotukset.test.ts](src/aikaehdotukset.test.ts)):
  - sijaisen säännöt ja reunatapaukset (peräkkäiset vuorot, työajan raja)
  - koko sairastumisskenaario
  - aikaehdotukset ja vapaat ajat
  - tekstiviestin sisältö, myös se, ettei viestissä näy terveystietoa, nimeä eikä osoitetta
- **Backendin reitit** testattiin paikallista Postgresia vasten:
  - onnistuneet tallennukset ja virheelliset syötteet
  - vanhentuneet tiedot (esim. tekijä ehti varautua)
  - kaksi samanaikaista asetusta samalle tekijälle: vain toinen menee läpi

## Kesken / rajaukset

- Demon kello on kiinteä 8:15 (`DEMO_KELLO` tiedostossa `src/aika.ts`). Esimerkkidatan statukset eivät etene itsestään, joten oikealla kellolla näkymä olisi iltapäivällä ristiriitainen ("Käynnissä, venynyt 4 h"). Kello vaikuttaa korttien aikatietoon, uudelleenajoituksen ehdotuksiin ja siihen, mille ajoille kohteen voi lisätä.
- Kohteen statusta (Odottaa → Käynnissä → Valmis) ei voi vielä vaihtaa käyttöliittymästä.
- Tekijää ei voi vaihtaa kohteelle, jolla on jo tekijä. Asettaminen onnistuu vain kohteelle ilman tekijää.
- Asiakkaan vastausta uudelleenajoitusviestiin ei käsitellä (esim. "asiakas valitsi ajan 2").
- Esimerkkidata luodaan uudelleen joka päivä, joten tuleville päiville lisätyt kohteet häviävät päivän vaihtuessa.
- Ei kirjautumista eikä käyttöoikeuksia. Kuka tahansa linkin saanut voi muokata demoa.
- Käyttöliittymällä ei ole automaattisia testejä.

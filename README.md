# Kotova Demo

Selaimessa toimiva minidemo siivousyrityksen työnjohtajalle: päivän kohteet, tekijät ja poikkeustilanteet yhdessä näkymässä. Esimerkkidatassa on 15 työntekijää ja 33 kohdetta. Kaikki nimet, osoitteet ja puhelinnumerot ovat keksittyjä, eikä demo ole yhteydessä mihinkään oikeaan järjestelmään.

**Demo:** https://kotovademo.netlify.app (ei tunnuksia)

## Mitä demossa voi tehdä

**Päivänäkymä**
- Otsikossa päivä ja demon kello (kiinteä 8:15, ks. [Kesken / rajaukset](#kesken--rajaukset)).
- **Kokeile näin** -ohje: demon pääpolku kolmessa vaiheessa. Sulkeminen muistetaan selaimeen, ja otsikon *Näytä ohje* tuo sen takaisin.
- **Vaatii huomiota** ylimpänä: odottavat kohteet ilman tekijää tai myöhässä. Kortti kertoo, montako tekijää sopisi, tai ettei ketään sovi (silloin seuraava askel on uudelleenajoitus). Kun kaikki on hoidettu, ryhmä kertoo sen.
- Muut kohteet tiiviinä riveinä aikajärjestyksessä: **Odottaa**, **Käynnissä** ja **Valmis** (oletuksena kiinni). Rivillä aika, osoite, lemmikit, tekijä ja aikatieto silloin, kun siitä on hyötyä: "Alkaa 15 min päästä" (alle tunti), "Myöhässä", tai käynnissä olevalla "1 h 45 min jäljellä". Kortit on varattu poikkeuksille, jotta ne erottuvat ja sivu pysyy lyhyenä.
- **Työntekijät** sivupalkissa, tehty kestämään kymmeniä tekijöitä: haku nimellä (Enter avaa ensimmäisen osuman), suodatus statuksen mukaan (Töissä / Vapaa / Sairas, määrät näkyvissä) ja tiivis rivi, jossa päivän aikajana: työaika, keikat statuksen väreillä ja punainen viiva demon kellonajan kohdalla. Pitkä lista vierittyy omassa laatikossaan.
- **Nollaa demo** palauttaa esimerkkidatan alkutilaan.

**Kohdepaneeli** (klikkaa kohdekorttia)
- Kohteen tiedot: osoite, lemmikit ja asiakas (puhelinnumero peitettynä).
- Kohde ilman tekijää: tekijät ryhmiteltyinä
  - **Voisi tehdä** (vihreä): klikkaus asettaa tekijäksi.
  - **Vapaalla, voisi kysyä** (keltainen).
  - Molemmissa **Avaa tiedot** avaa työntekijäkortin puhelinnumeroineen paneelin päälle. Kortin sulkeminen palaa samaan kohteeseen, joten soiton jälkeen tekijän voi asettaa heti.
  - **Ei voi tehdä** (määrä näkyy otsikossa): oletuksena kiinni, jottei iso porukka venytä ikkunaa. Avattuna yksi rivi per tekijä syineen (esim. "Työaika 07:00–14:00", "Allergia: Koira", "Päällekkäin: 14:00–16:00 Demotie 20").
- Kohde, jolla on tekijä: tekijän puhelin ja päivän keikat, linkki työntekijäkorttiin.
- Uudelleenajoitus, jos sopivaa tekijää ei löydy (ks. alla).

**Työntekijäkortti** (klikkaa työntekijää)
- Päivän kohteet ja puhelinnumero.
- Sairauspoissaolot: merkitseminen ja poistaminen (ks. Poikkeus 1).
- Viikkorytmi: työaika jokaiselle viikonpäivälle. Päivä ilman työaikaa on vapaa.

**Lisää kohde**
- Osoite valitaan aiemmista tai lisätään uutena asiakastietoineen.
- Päivälle ja kestolle näytetään vapaat ajat, joille löytyy sopiva tekijä (suluissa sopivien määrä), ja tekijä valitaan saman tien.

Kaikki ikkunat mahtuvat tavalliselle läppärin näytölle (1366×768) ilman vieritystä.

## Sijaisen säännöt

Tekijä sopii kohteeseen, kun hän on:
- töissä sinä päivänä (ei vapaalla eikä sairaana)
- työaikansa puitteissa, eli kohde mahtuu kokonaan työaikaan
- ilman päällekkäistä vuoroa. Peräkkäiset vuorot (loppu 11:00, alku 11:00) eivät ole päällekkäisiä.
- ilman allergiaa kohteen lemmikeille.

Vapaalla olevat näytetään omana ryhmänään. Samat säännöt ovat käytössä kaikkialla: kohdekortin sopivien määrässä, sijaisissa, uudelleenajoituksessa ja uuden kohteen ajoissa ([src/sijaiset.ts](src/sijaiset.ts)). Backend tarkistaa ne uudelleen ennen jokaista tallennusta, koska selaimen tieto voi olla vanhentunut.

## Poikkeus 1: työntekijä sairastuu

1. Työntekijäkortista valitaan **Merkitse sairaaksi** ja ajanjakso.
2. Kortti näyttää ensin, mitkä Odottaa-kohteet vapautuisivat.
3. Vahvistuksen jälkeen kohteet jäävät ilman tekijää ja nousevat **Vaatii huomiota** -ryhmään. Käynnissä- ja Valmis-kohteet pysyvät hänellä.
4. Vapautuneelle kohteelle valitaan sijainen kohdepaneelista.

## Poikkeus 2: tekijää ei löydy

- Kohdekortissa lukee "Ei sopivaa tekijää", ja kohdepaneelin **uudelleenajoitus** on valmiiksi auki.
- Uudelleenajoitus etsii seuraavilta 14 päivältä kolme aikaa, joille joku sopii. Kunkin päivän ajaksi valitaan se, joka on lähimpänä alkuperäistä kellonaikaa. Työnjohtaja näkee, kuka ajan tekisi.
- Asiakkaalle "lähetetään" tekstiviesti valituista ajoista. Demossa viesti tallennetaan vain viestilokiin, ja kortille tulee merkintä ehdotuksesta.
- Tietosuoja (GDPR):
  - Syyksi kerrotaan "henkilöstön äkillinen este". Työntekijän sairaus on terveystieto, eikä sitä tai nimeä kerrota.
  - Viestissä on vain asiakkaan etunimi, päivä ja kellonaika. Osoite jätetään pois.
  - Asiakkaan numero näytetään käyttöliittymässä peitettynä.

## Kokeile näin

Sama ohje näkyy demon yläosassa.

1. Avaa **Elli Esimerkin** kortti työntekijälistasta ja merkitse hänet sairaaksi tälle päivälle. Kolme kohdetta vapautuu.
2. Vapautuneet kohteet nousevat **Vaatii huomiota** -ryhmään. Avaa kohde ja aseta vihreä sijainen. [netlify/lib/demodata.ts](netlify/lib/demodata.ts):n alussa on kuvattu, kenen pitäisi sopia mihinkin ja miksi.
3. Avaa **Viimeistelykatu 7**. Kukaan ei sovi, joten ehdota asiakkaalle uutta aikaa.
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
| [src/sijaiset.ts](src/sijaiset.ts)                            | Sijaisen säännöt                                           |
| [src/aikaehdotukset.ts](src/aikaehdotukset.ts)                | Uudelleenajoituksen ehdotukset ja vapaat ajat              |
| [src/aika.ts](src/aika.ts)                                    | Demon kello, kortin aikatieto, "Vaatii huomiota" -sääntö   |
| [src/tekstiviesti.ts](src/tekstiviesti.ts)                    | Asiakkaan tekstiviestin sisältö                            |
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

- **Yksikkötestit** (32 kpl, `npm test`):
  - [src/sijaiset.test.ts](src/sijaiset.test.ts): sijaisen säännöt ja reunatapaukset (peräkkäiset vuorot, työajan raja) sekä koko sairastumisskenaario esimerkkidatan kaikilla 15 tekijällä, myös se, ettei Viimeistelykadulle sovi kukaan
  - [src/aikaehdotukset.test.ts](src/aikaehdotukset.test.ts): aikaehdotukset, vapaat ajat ja tekstiviestin sisältö, myös se, ettei viestissä näy terveystietoa, nimeä eikä osoitetta
  - [src/aika.test.ts](src/aika.test.ts): kortin aikatieto (alkaa pian, myöhässä, jäljellä, tunnin raja) ja "Vaatii huomiota" -sääntö sekä työntekijälistan aikajanan rajat
- **Backendin reitit** testattiin paikallista Postgresia vasten:
  - onnistuneet tallennukset ja virheelliset syötteet
  - vanhentuneet tiedot (esim. tekijä ehti varautua)
  - kaksi samanaikaista asetusta samalle tekijälle: vain toinen menee läpi
- **Käyttöliittymä** tarkistettiin käsin ja kuvakaappauksin: päänäkymä ja kaikki ikkunat 1366×768- ja 1440×900-näytöillä (ei vieritystä), päänäkymä myös puhelimen leveydellä (390 px).

## Kesken / rajaukset

- Demon kello on kiinteä 8:15 (`DEMO_KELLO` tiedostossa `src/aika.ts`). Esimerkkidatan statukset eivät etene itsestään, joten oikealla kellolla näkymä olisi iltapäivällä ristiriitainen ("Käynnissä, venynyt 4 h"). Kello vaikuttaa korttien aikatietoon, uudelleenajoituksen ehdotuksiin ja siihen, mille ajoille kohteen voi lisätä.
- Kohteen statusta (Odottaa → Käynnissä → Valmis) ei voi vielä vaihtaa käyttöliittymästä.
- Tekijää ei voi vaihtaa kohteelle, jolla on jo tekijä. Asettaminen onnistuu vain kohteelle ilman tekijää.
- Asiakkaan vastausta uudelleenajoitusviestiin ei käsitellä (esim. "asiakas valitsi ajan 2").
- Esimerkkidata luodaan uudelleen joka päivä, joten tuleville päiville lisätyt kohteet häviävät päivän vaihtuessa.
- Ei kirjautumista eikä käyttöoikeuksia. Kuka tahansa linkin saanut voi muokata demoa.
- Puhelimella pisimpiä ikkunoita joutuu vierittämään.
- Jatkokehitys isommalle porukalle: oma **Työntekijät-näkymä aikajanana** (rivit = tekijät, vaakasuunnassa kellonaika, palkit = kohteet), jossa vapaat aukot näkyvät koko päivältä kerralla. Sivupalkin aikajana on tämän pienoisversio.
- Käyttöliittymällä ei ole automaattisia testejä.

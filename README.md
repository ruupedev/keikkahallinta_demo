# Kotova Demo

Selaimessa toimiva minidemo siivousyrityksen työnjohtajalle: päivän kohteet, tekijät ja poikkeustilanteet yhdessä näkymässä. Esimerkkidatassa on 15 työntekijää ja 33 kohdetta. Kaikki nimet, osoitteet ja puhelinnumerot ovat keksittyjä, eikä demo ole yhteydessä mihinkään oikeaan järjestelmään.

**Demo:** https://kotovademo.netlify.app (ei tunnuksia). Aloita demon yläosan ohjeesta tai kohdasta [Kokeile näin](#kokeile-näin).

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

**Testaus.** 46 yksikkötestiä säännöille (sijaiset, siirtymäaika, uudelleenajoitus, haku ja tekstiviestin tietosuoja). Backendin reitit testattiin paikallista Postgresia vasten (virheelliset syötteet, vanhentunut tieto, samanaikaiset tallennukset). Käyttöliittymä tarkistettiin käsin ja kuvakaappauksin läppärin ja puhelimen kokoisilla näytöillä. Tarkemmin: [Miten testattiin](#miten-testattiin).

**Keskeneräistä.** Kotisiivouksen ydinasioista puuttuvat **toistuvat siivoukset** (esim. joka toinen viikko) ja **sama siivooja samalle asiakkaalle**. Ne olisivat seuraavat askeleet. Lisäksi kohteen statusta ei voi vaihtaa käyttöliittymästä, asiakkaan vastausta tekstiviestiin ei käsitellä, kirjautumista ei ole, eikä käyttöliittymällä ole automaattisia testejä. Kaikki rajaukset: [Kesken / rajaukset](#kesken--rajaukset).

Alla tarkempi kuvaus toiminnoista, säännöistä ja tekniikasta.

## Mitä demossa voi tehdä

**Päivänäkymä**
- Otsikossa päivä ja demon kello (kiinteä 8:15, ks. [Kesken / rajaukset](#kesken--rajaukset)).
- **Varaushaku** otsikossa, kun asiakas soittaa: löytää tämän päivän ja tulevat varaukset asiakkaan nimellä, osoitteella, postinumerolla tai puhelinnumerolla. Puhelinnumeron kirjoitusasulla ei ole väliä ("040 000 0013", "+358 40 000 0013" tai loppunumerot "0013"). Nuolet ja Enter valitsevat, Esc tyhjentää, ja **/** vie hakuun mistä tahansa. Tämän päivän kohde aukeaa kohdepaneeliin, tulevan päivän varaus omaan ikkunaansa.
- **Kokeile näin** -ohje: demon pääpolku kolmessa vaiheessa. Sulkeminen muistetaan selaimeen, ja otsikon *Näytä ohje* tuo sen takaisin.
- **Vaatii huomiota** ylimpänä: odottavat kohteet ilman tekijää tai myöhässä. Kortti kertoo, montako tekijää sopisi, tai ettei ketään sovi (silloin seuraava askel on uudelleenajoitus). Kun kaikki on hoidettu, ryhmä kertoo sen.
- Muut kohteet tiiviinä riveinä aikajärjestyksessä: **Odottaa**, **Käynnissä** ja **Valmis** (oletuksena kiinni). Rivillä aika, osoite, lemmikit, tekijä ja aikatieto silloin, kun siitä on hyötyä: "Alkaa 15 min päästä" (alle tunti), "Myöhässä", tai käynnissä olevalla "1 h 45 min jäljellä". Kortit on varattu poikkeuksille, jotta ne erottuvat ja sivu pysyy lyhyenä.
- **Työntekijät** sivupalkissa, tehty kestämään kymmeniä tekijöitä:
  - haku nimellä (Enter avaa ensimmäisen osuman) ja suodatus statuksen mukaan (Töissä / Vapaa / Sairas, määrät näkyvissä)
  - tiivis rivi: nimi, allergiat, status ja päivän aikajana, jossa työaika, keikat statuksen väreillä ja punainen viiva demon kellonajan kohdalla. Tuntiasteikko (06, 08, …, 20) pysyy näkyvissä vieritettäessä.
  - hiiri aikajanalla: vihje näkyy heti palkin vieressä. Keikan kohdalla "08:30–10:00 Hämeenkatu 12 B 7 · Koira · Odottaa", tyhjän kohdan kohdalla koko vapaa aukko "Vapaa 10:00–11:00 (1 h)", työajan ulkopuolella työaika. Samalla pystyviiva näyttää saman kellonajan kaikilla riveillä, joten näkee heti, kuka on vapaana esim. klo 14.
  - keikkapalkin klikkaus avaa suoraan sen kohteen, rivin muu osa avaa työntekijäkortin
  - vapaalla ja sairaana olevilla aikajanan tilalla "Ei työaikaa tänään" tai sairauden ajanjakso
  - lista vierittyy omassa laatikossaan, joka mahtuu aina ruutuun
- **Nollaa demo** palauttaa esimerkkidatan alkutilaan.

**Kohdepaneeli** (klikkaa kohdekorttia tai -riviä)
- Yhtenäinen otsake (sama myös tulevan varauksen ikkunassa): päivä, tila ja tekijä merkkeinä, aika ja osoite otsikkona, sitten kesto, paikkakunta, lemmikit sekä asiakas ja peitetty puhelinnumero.
- Kohde ilman tekijää: tekijät ryhmiteltyinä
  - **Voisi tehdä** (vihreä): klikkaus asettaa tekijäksi.
  - **Vapaalla, voisi kysyä** (keltainen).
  - Molemmissa tekijän puhelinnumero soitettavana linkkinä nimen vieressä: sijaiselle soitetaan yleensä ensin. Numeron klikkaus ei aseta tekijää.
  - Molemmissa **Avaa tiedot** avaa työntekijäkortin puhelinnumeroineen paneelin päälle. Kortin sulkeminen palaa samaan kohteeseen, joten soiton jälkeen tekijän voi asettaa heti.
  - **Ei voi tehdä** (määrä näkyy otsikossa): oletuksena kiinni, jottei iso porukka venytä ikkunaa. Avattuna yksi rivi per tekijä syineen (esim. "Työaika 07:00–14:00", "Allergia: Koira", "Päällekkäin: 14:00–16:00 Demotie 20").
- Kohde, jolla on tekijä: kapeampi ikkuna, jossa tekijän puhelin, työaika ja päivän keikat sekä linkki työntekijäkorttiin.
- Uudelleenajoitus, jos sopivaa tekijää ei löydy (ks. alla).
- **Asiakas peruu ajan…** ikkunan alareunassa: peruutus varmistuksen jälkeen. Kohde poistuu listoilta ja tekijä vapautuu. Vain odottavan kohteen voi perua, ja backend tarkistaa sen. Sama peruutus löytyy myös tulevan päivän varauksen ikkunasta.

**Työntekijäkortti** (klikkaa työntekijää)
- Päivän kohteet ja puhelinnumero.
- Sairauspoissaolot: merkitseminen ja poistaminen (ks. Poikkeus 1).
- Viikkorytmi: työaika jokaiselle viikonpäivälle. Päivä ilman työaikaa on vapaa.

**Lisää kohde**
- Aiempi asiakas haetaan nimellä, osoitteella tai puhelinnumerolla (sama hakusääntö kuin varaushaussa), tai lisätään uutena asiakastietoineen.
- Päivälle ja kestolle näytetään vapaat ajat, joille löytyy sopiva tekijä (suluissa sopivien määrä), ja tekijä valitaan saman tien.

Kaikki ikkunat mahtuvat tavalliselle läppärin näytölle (1366×768) ilman vieritystä.

## Sijaisen säännöt

Tekijä sopii kohteeseen, kun hän on:
- töissä sinä päivänä (ei vapaalla eikä sairaana)
- työaikansa puitteissa, eli kohde mahtuu kokonaan työaikaan
- ilman päällekkäistä vuoroa. Peräkkäiset vuorot (loppu 11:00, alku 11:00) eivät ole päällekkäisiä.
- ehtii paikalle: jos edellinen tai seuraava keikka on eri osoitteessa, väliin tarvitaan vähintään **30 minuuttia siirtymäaikaa**. Samassa osoitteessa siirtymää ei tarvita. Syy näkyy muodossa "Siirtymä alle 30 min: 13:30–14:30 Kuvitelmankatu 3 B".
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
| [src/aika.ts](src/aika.ts)                                    | Demon kello, aikatieto, "Vaatii huomiota" -sääntö, aikajanan rajat |
| [src/KohdeKortti.tsx](src/KohdeKortti.tsx), [src/KohdeRivi.tsx](src/KohdeRivi.tsx) | Poikkeuskortti ja tavallinen kohderivi             |
| [src/KohdeOtsake.tsx](src/KohdeOtsake.tsx)                    | Kohteen yhteinen otsake kohdepaneeliin ja varausikkunaan   |
| [src/TyontekijaLista.tsx](src/TyontekijaLista.tsx)            | Työntekijäpalkki: haku, suodatus, aikajana                 |
| [src/haku.ts](src/haku.ts)                                    | Hakusääntö: varaushaku ja asiakashaku (nimi, osoite, puhelin) |
| [src/aikajana.ts](src/aikajana.ts)                            | Mitä aikajanan kohdassa on: keikka, vapaa aukko vai työajan ulkopuolella |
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

- **Yksikkötestit** (46 kpl, `npm test`):
  - [src/sijaiset.test.ts](src/sijaiset.test.ts): sijaisen säännöt ja reunatapaukset (peräkkäiset vuorot, työajan raja) siirtymäaika (alle 30 min eri osoitteessa, tasan 30 min riittää, sama osoite ei vaadi) sekä koko sairastumisskenaario esimerkkidatan kaikilla 15 tekijällä, myös se, ettei Viimeistelykadulle sovi kukaan
  - [src/aikaehdotukset.test.ts](src/aikaehdotukset.test.ts): aikaehdotukset, vapaat ajat ja tekstiviestin sisältö, myös se, ettei viestissä näy terveystietoa, nimeä eikä osoitetta
  - [src/aika.test.ts](src/aika.test.ts): kortin aikatieto (alkaa pian, myöhässä, jäljellä, tunnin raja) ja "Vaatii huomiota" -sääntö sekä työntekijälistan aikajanan rajat
  - [src/haku.test.ts](src/haku.test.ts): haku nimellä, osoitteella ja postinumerolla, monen sanan haku, puhelinnumero eri kirjoitusasuissa, liian lyhyt numero ei osu
  - [src/aikajana.test.ts](src/aikajana.test.ts): aikajanan vihje: keikka, vapaan aukon rajat (myös keikan loppuhetki), työajan ulkopuolella
- **Backendin reitit** testattiin paikallista Postgresia vasten:
  - onnistuneet tallennukset ja virheelliset syötteet
  - vanhentuneet tiedot (esim. tekijä ehti varautua)
  - kaksi samanaikaista asetusta samalle tekijälle: vain toinen menee läpi
  - varaushaku eri kirjoitusasuilla ja peruutuksen rajat: käynnissä oleva kohde (409), olematon (404), virheellinen tunniste (400)
- **Käyttöliittymä** tarkistettiin käsin ja kuvakaappauksin:
  - kaikki ikkunat 1366×768- ja 1440×900-näytöillä (ei vieritystä)
  - päänäkymän pituus mitattiin ennen ja jälkeen rivinäkymän: läppärillä 3,7 → 2,6 näytöllistä, puhelimella (390 px) 9,6 → 5,4
  - työntekijäpalkki: haku, suodattimet ja Enter, viimeisen nimen näkyminen eri vierityskohdissa sekä 56 rivin stressitesti
  - "Avaa tiedot" ei aseta tekijää vahingossa, ja kortin sulkeminen palaa samaan kohteeseen
  - varaushaku: "/"-pikanäppäin, nuolet ja Enter, tämän päivän ja tulevan varauksen avaus, peruutus loppuun asti, Esc tyhjentää, Lisää kohteen asiakashaku ja Enter-valinta
  - aikajanan vihje keikan, aukon ja työajan ulkopuolen kohdalla, pystyviiva kaikilla riveillä, keikkapalkin klikkaus avaa kohteen ja muu kohta työntekijäkortin

## Kesken / rajaukset

- Demon kello on kiinteä 8:15 (`DEMO_KELLO` tiedostossa `src/aika.ts`). Esimerkkidatan statukset eivät etene itsestään, joten oikealla kellolla näkymä olisi iltapäivällä ristiriitainen ("Käynnissä, venynyt 4 h"). Kello vaikuttaa korttien aikatietoon, uudelleenajoituksen ehdotuksiin ja siihen, mille ajoille kohteen voi lisätä.
- Kohteen statusta (Odottaa → Käynnissä → Valmis) ei voi vielä vaihtaa käyttöliittymästä.
- Tekijää ei voi vaihtaa kohteelle, jolla on jo tekijä. Asettaminen onnistuu vain kohteelle ilman tekijää.
- Asiakkaan vastausta uudelleenajoitusviestiin ei käsitellä (esim. "asiakas valitsi ajan 2").
- Peruttu kohde poistetaan eikä jää historiaan. Asiakkaalle ei lähetetä peruutusvahvistusta, eikä varausta voi siirtää toiseen aikaan (sen voi perua ja lisätä uudelleen).
- Asiakkaita ei ole omana taulunaan: asiakastiedot ovat kohteilla, ja asiakashaku etsii niistä.
- Esimerkkidata luodaan uudelleen joka päivä, joten tuleville päiville lisätyt kohteet häviävät päivän vaihtuessa.
- Ei kirjautumista eikä käyttöoikeuksia. Kuka tahansa linkin saanut voi muokata demoa.
- Puhelimella pisimpiä ikkunoita joutuu vierittämään.
- Siirtymäaika on kiinteä 30 min osoitteesta riippumatta. Oikeasti se riippuisi välimatkasta (esim. kartta-API). Uuden kohteen vapaissa ajoissa siirtymä vaaditaan aina, koska osoitetta ei vielä käytetä laskennassa. Tallennus tarkistaa sen osoitteen kanssa.
- Kotisiivouksen jatkokehitys: **toistuvat siivoukset** (joka viikko tai joka toinen viikko) ja **sama siivooja samalle asiakkaalle**. Jälkimmäinen olisi myös hyvä lisäkriteeri sijaisen valinnassa: ensin tekijä, joka on käynyt asiakkaalla ennenkin.
- Jatkokehitys isommalle porukalle: oma **Työntekijät-näkymä aikajanana** (rivit = tekijät, vaakasuunnassa kellonaika, palkit = kohteet), jossa vapaat aukot näkyvät koko päivältä kerralla. Sivupalkin aikajana on tämän pienoisversio, ja nykyinen rivinäkymä jäisi sen rinnalle puhelimelle, jossa aikajana ei mahdu.
- Käyttöliittymällä ei ole automaattisia testejä.

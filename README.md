# Kotova Demo

Selaimessa toimiva minidemo siivousyrityksen työnjohtajalle. Demon tiedot ovat keksittyjä.

## Käyttäjä

Työnjohtaja

## Työnkulku

Päivän kohteet, tekijän vaihto ja status: **Odottaa → Käynnissä → Valmis**

**Lisää kohde:** valitaan osoite aiemmista tai lisätään uusi, sitten päivä ja kesto. Sovellus näyttää vapaat ajat, joille löytyy sopiva tekijä, ja tekijä valitaan saman tien.

## Poikkeus: työntekijä sairastuu

- Työntekijäkortista merkitään sairaaksi ja valitaan ajanjakso kalenterista.
- Kortti näyttää ensin, mitkä kohteet vapautuisivat. Vasta vahvistuksen jälkeen ajanjakson Odottaa-kohteet jäävät ilman tekijää.
- Jokaiselle kohteelle ehdotetaan sijaista. Ehdolla ovat ne, jotka ovat:
  - töissä
  - työaikansa puitteissa (kohde mahtuu kokonaan työaikaan)
  - ilman päällekkäistä vuoroa
  - ilman allergiaa kohteen lemmikeille.
- Vapaa-tilaiset näytetään omana ryhmänään.
- Sopivaa työntekijää klikkaamalla hänet asetetaan tekijäksi. Backend tarkistaa säännöt uudelleen ennen tallennusta.

## Poikkeus: tekijää ei löydy

- Kohteelle, jolle kukaan ei sovi, voi tehdä **uudelleenajoituksen**. Sovellus etsii seuraavilta 14 päivältä kolme aikaa, joille löytyy sopiva tekijä. Kunkin päivän ajaksi valitaan se, joka on lähimpänä alkuperäistä kellonaikaa.
- Asiakkaalle "lähetetään" tekstiviesti, jossa ehdotetaan uusia aikoja. Demossa viesti tallennetaan vain viestilokiin.
- Viesti noudattaa tietosuojaa (GDPR):
  - Syyksi kerrotaan "henkilöstön äkillinen este". Työntekijän sairaus on terveystieto, eikä sitä tai nimeä kerrota.
  - Viestissä on vain etunimi, päivä ja kellonaika. Osoite jätetään pois.

## Tekniikka

| Osa        | Valinta                                     |
| ---------- | ------------------------------------------- |
| Frontend   | React, TypeScript, Vite                     |
| Backend    | Express (Netlify Function, serverless-http) |
| Tietokanta | Postgres (Netlify Database)                 |
| Julkaisu   | Netlify                                     |

## Tietomalli

**Työntekijä**

| Kenttä       | Arvot                                                  |
| ------------ | ------------------------------------------------------ |
| Nimi         | esim. Elli Esimerkki                                   |
| Allergiat    | Koira, Kissa (tyhjä = ei allergioita)                  |
| Työaika      | viikkorytmi: viikonpäivälle alku ja loppu, muuten vapaa |
| Poissaolot   | sairas ajalla alku–loppu                               |

Status lasketaan päivälle: **Sairas**, jos poissaolo osuu päivälle, muuten **Töissä**, jos päivälle on työaika, muuten **Vapaa**.

**Kohde**

| Kenttä   | Arvot                                       |
| -------- | ------------------------------------------- |
| Osoite   | osoite, postinumero, kaupunki               |
| Status   | Odottaa / Käynnissä / Valmis                |
| Varaus   | päivämäärä ja kellonaika                    |
| Kesto    | minuutteina                                 |
| Tekijä   | työntekijä (tyhjä = ilman tekijää)          |
| Lemmikit | Koira, Kissa (tyhjä = ei lemmikkejä)        |

## Esimerkkidata ja testaus

Esimerkkidata on tiedostossa [netlify/lib/demodata.ts](netlify/lib/demodata.ts). Kohteet ovat aina kuluvalle päivälle. Kun päivälle ei ole kohteita, backend luo ne automaattisesti. `POST /api/nollaa` palauttaa demon alkutilaan.

Kokeile poikkeusta merkitsemällä **Elli Esimerkki** sairaaksi. Tiedoston alussa on kuvattu, ketä kullekin vapautuvalle kohteelle pitäisi ehdottaa ja miksi.

## Ajaminen paikallisesti

```sh
npm install
npm run dev   # http://localhost:5173
```

`npm run dev` käynnistää paikallisen Postgresin, ajaa migraatiot ja käynnistää backendin ja Viten. Netlify-tunnuksia ei tarvita, eikä tuotannon tietokantaan kosketa. Paikallinen data on kansiossa `.netlify/db-dev`. Kun poistat kansion, saat tyhjän kannan.

Taulut luodaan migraatioilla kansiossa [netlify/database/migrations/](netlify/database/migrations/). Netlify ajaa ne deployssa ja `npm run dev` käynnistyksen yhteydessä.

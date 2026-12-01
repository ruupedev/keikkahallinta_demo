# Kotova Demo

Minidemo kotisiivousyrityksen työnjohtajalle: päivän kohteet, tekijät ja poikkeustilanteet samassa näkymässä.

**Demo:** https://kotovademo.netlify.app (ei tunnuksia) · **Tarkempi kuvaus:** [TECHNICAL-README.md](TECHNICAL-README.md)

## Ongelma

Siivooja sairastuu aamulla, ja hänen kohteilleen pitää löytää nopeasti sijainen. Sijaisen pitää olla töissä ja ehtiä paikalle (työaika, muut keikat, siirtymä), eikä hän saa olla allerginen asiakkaan lemmikeille. Jos sopivaa ei löydy, asiakkaalle ehdotetaan uutta aikaa.

1. Työntekijä merkitään sairaaksi, ja hänen kohteensa nousevat **Vaatii huomiota** -ryhmään.
2. Kohteelle näytetään sopivat sijaiset sekä syy, miksi muut eivät sovi. Sijainen asetetaan klikkaamalla.
3. Jos kukaan ei sovi, demo ehdottaa kolmea uutta aikaa ja muotoilee asiakkaalle tekstiviestin.

Lisäksi demossa on varaushaku asiakkaan soittaessa, peruutus ja uuden kohteen lisäys.

## Tärkeimmät valinnat

- **Säännöt yhdessä paikassa** ([src/sijaiset.ts](src/sijaiset.ts)), joten sijaisten valinta, uudet ajat ja uuden kohteen lisäys toimivat samoin.
- **Syyt näkyviin.** Työnjohtaja näkee, miksi joku ei sovi, ja voi esimerkiksi soittaa vapaapäivää viettävälle.
- **Poikkeukset ensin.** Huomiota vaativat kohteet näkyvät kortteina, muut tiiviinä listana.
- **Tekniikka:** React + TypeScript, Express Netlify Functionina, Postgres (Netlify Database).

## Testaus

Käytettävyyttä testattiin kehityksen aikana käyttämällä demoa selaimessa. Säännöillä on lisäksi automaattiset yksikkötestit (`npm test`).

## Keskeneräistä ja jatkokehitys

- **Reittisuunnittelu karttapalvelulla** (esim. Google Maps API): todellinen siirtymäaika kohteiden välillä nykyisen kiinteän 30 minuutin sijaan ja päivän keikkojen järjestäminen järkeviksi reiteiksi.
- **Toistuvat siivoukset** (esim. joka toinen viikko).
- Käyttöliittymää voisi vielä selkeyttää ja viimeistellä, etenkin dialogeja (esim. Lisää kohde).
- Demo on tehty tietokoneen selaimelle. Puhelimella se toimii, mutta käyttöä ei ole vielä optimoitu.
- Kohteen tilaa ei voi vaihtaa käyttöliittymästä, eikä kirjautumista ole. Kaikki rajaukset: [TECHNICAL-README.md](TECHNICAL-README.md#kesken--rajaukset).

## Kokeile näin

1. Avaa **Pilottipolku 1** ja valitse vihreä sijainen.
2. Avaa **Viimeistelykatu 7**. Kukaan ei sovi, joten ehdota asiakkaalle uutta aikaa.
3. Merkitse **Elli Esimerkki** sairaaksi ja aseta hänen kohteilleen sijaiset.
4. Hae yläreunasta **rappu** ja peru varaus.
5. **Nollaa demo** palauttaa kaiken alkutilaan.

Demon kello on kiinteä 8:15.

## Ajaminen paikallisesti

```sh
npm install
npm run dev   # http://localhost:5173, käynnistää myös paikallisen Postgresin
npm test
```

Netlify-tunnuksia ei tarvita.

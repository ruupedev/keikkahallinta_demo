Käyttäjä:
    Työnjohtaja

Työnkulku:
    Päivän kohteet, tekijän vaihto, status Odottaa → Käynnissä → Valmis

Poikkeus:
    Työntekijä sairastuu
        - Odottaa-kohteet jäävät ilman tekijää
        - Sijaisehdotus: Töissä, ei päällekkäistä vuoroa, ei allergiaa kohteen lemmikeille
        - Vapaa-tilaiset omana ryhmänään

Frontend:
    React
    TS

Backend:
    Express (Netlify Function, serverless-http)
    Postgres (Netlify Database)

Julkaisu:
    Netlify

Db:
    Työntekijä:
        - Nimi
            (Elli Esimerkki)
        - Status
            (Töissä)(Vapaa)(Sairas)
        - Allergiat
            (Koira)(Kissa), tyhjä = ei
    Kohde:
        - Osoite
            (Osoite, Postikoodi, Kaupunki)
        - Status
            (Odottaa)(Käynnissä)(Valmis)
        - Varaus
            (PVM)(Kello)
        - Kesto
            (minuutteina)
        - Tekijä
            (työntekijä, tyhjä = ilman tekijää)
        - Lemmikit
            (Koira)(Kissa), tyhjä = ei

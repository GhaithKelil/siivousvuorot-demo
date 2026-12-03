# Siivousvuorot – minidemo

**Kokeile demoa:** https://ghaithkelil.github.io/siivousvuorot-demo/

Tämä on pieni demo siivousyrityksen työnjohdolle. Se näyttää yhden päivän työt.

**Tavallinen päivä.** Työnjohtaja antaa työt siivoojille. Siivooja aloittaa työn ja merkitsee sen valmiiksi.

**Poikkeus.** Siivooja on sairas. Hänen työnsä, jotka eivät ole vielä alkaneet, tarvitsevat uuden siivoojan. Jo alkaneet työt jäävät ennalleen. Demo näyttää, kuka on vapaa. Jos kukaan ei ole vapaa, työ menee soittolistalle. Soittolistalla on valmis viesti asiakkaalle. Jos sairaus merkittiin väärin, sen voi perua. Silloin työt, joita kukaan ei ole vielä ottanut, palaavat siivoojalle.

Kaikki muutokset näkyvät sivulla "Muutokset".

## Näkymät

- **Valikko** vasemmalla: Vuorot, Soittolista ja Muutokset. Numero kertoo, montako asiaa odottaa.
- **Vuorot**: päivän aikajana. Jokaisella siivoojalla on oma rivi ja oma väri.
- **Työpäivä / Koko vuorokausi**: aikajana näyttää joko klo 06–18 tai koko vuorokauden 00–24. Koko vuorokausi rullataan sivulle.
- **Demon kello**: ylhäällä voi valita kellonajan (alussa 07:30). Punainen Nyt-viiva näyttää sen. Demo toimii näin samalla tavalla mihin aikaan tahansa.
- **Puhelinversio**: puhelimella aikajanan tilalla on lista. Työt ilman siivoojaa ovat ylimpänä. Jokainen siivooja on oma kortti, ja hänen työnsä näkyvät kortin alla. Valikko on ylhäällä. Kun painat työtä, sivu siirtyy työn tietoihin.

Kaikki nimet, osoitteet ja puhelinnumerot ovat keksittyjä. Demossa ei ole kirjautumista.

## Käynnistys

Tarvitset Node.js:n (versio 20 tai uudempi) ja Gitin.

```bash
git clone https://github.com/GhaithKelil/siivousvuorot-demo.git
cd siivousvuorot-demo
npm install
npm run dev
```

Avaa sitten osoite, jonka komento näyttää (yleensä http://localhost:5173).

Testit:

```bash
npm test
```

Muutokset tallentuvat selaimeen. Painike **Aloita alusta** palauttaa demon alkuun.

## Säännöt

Siivooja **ei voi** saada työtä, jos
- hänellä on toinen työ samaan aikaan
- työ on hänen työaikansa ulkopuolella
- kohteessa on lemmikki ja hän on allerginen
- kohteessa pestään ikkunoita, eikä hän pese ikkunoita
- hän on sairas.

Demo **varoittaa**, jos
- matka edellisestä tai seuraavasta kohteesta on yli 10 km
- töiden välissä on liian vähän aikaa matkaan.

Vapaat siivoojat näytetään tässä järjestyksessä:
1. ensin ne, jotka ehtivät ajoissa (matka-aika riittää)
2. sitten ne, jotka tuntevat asiakkaan (ovat siivonneet kodin ennen). Heillä on merkki "Tuntee asiakkaan".
3. sitten lähin siivooja
4. jos matka on sama, ensin se, jolla on vähemmän töitä.

Demo näyttää myös, miksi muut siivoojat eivät sovi.

## Kansiot

```
src/logic/         säännöt (ei Reactia)
  types.ts         tietojen rakenne
  areas.ts         postinumeroalueet ja matkat
  schedule.ts      säännöt ja siivoojien järjestys
  state.ts         kaikki muutokset kulkevat tämän kautta
  seed.ts          keksityt esimerkkitiedot
  *.test.ts        testit
src/components/    näkymät (valikko, aikajana, puhelimen lista, työn tiedot, soittolista, muutokset)
src/storage.ts     tallennus selaimeen
```

Säännöt ovat erillään näkymistä. Siksi ne voi testata helposti.

## Testaus

Automaattiset testit (Vitest, 38 kpl) ovat tiedostoissa `src/logic/*.test.ts`. Ne testaavat
- aikojen laskemisen ja päällekkäiset työt
- säännöt: allergia, ikkunat, työaika, sairas siivooja
- siivoojien järjestyksen, myös sen, että siivooja ilman matka-aikaa on viimeisenä
- sen, että asiakkaan tunteva siivooja on ensin
- sairastumisen: työt siirtyvät, mutta valmis tai jo alkanut työ ei siirry
- sairauden perumisen: vapaat työt palaavat, mutta toiselle annettu työ ei palaa
- asiakasviestin: sairaudesta kerrotaan vain, jos siivooja oli sairas
- sen, että sääntöjä rikkovaa jakoa ei tallenneta.

GitHub Actions ajaa testit jokaisen pushin jälkeen. Demo julkaistaan GitHub Pagesiin käsin (Actions → Run workflow), ja vain jos testit menevät läpi.

Käsin testasin selaimessa
- tavallisen päivän: työn antaminen, aloitus ja valmis
- sairaan siivoojan kaikki kolme tilannetta (ei ketään, yksi vaihtoehto, kaksi vaihtoehtoa)
- soittolistan ja muutoslistan
- että muutokset säilyvät, kun sivu ladataan uudelleen
- Työpäivä- ja Koko vuorokausi -näkymät
- puhelinversion: lista, valikko ja työn avaaminen.

## Mitä puuttuu

- Matkat ovat arvioita. Oikeaa karttaa ei käytetä.
- Avaimen hakeminen toimistolta ei lisää matka-aikaa.
- Ei palvelinta, tietokantaa eikä käyttäjiä.
- Viestejä ei oikeasti lähetetä.
- Vain yksi päivä näkyy.

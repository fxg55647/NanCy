# Ostoagentti

Nancy valvoo tehtäväkohtaisia OpenClaw-agentteja. Ostoagentin käyttöliittymä on sama Nancy-web puhelimella ja tietokoneella. Agentti avaa kaupan näkyvässä selaimessa, jonka selainkonteksti emuloi kosketusnäyttöä. Kaupan sivuilla toimitaan napautuksilla, ja näkymä mukautuu selaimen ilmoittamiin kosketusominaisuuksiin.

## Paikallinen koe

`node tools/scenario-shop/browser-pilot.mjs` käynnistää näkyvän Chromium-pohjaisen selaimen ja tulostaa koeoston web-osoitteen. Käytä tarvittaessa `CHROME_PATH`-ympäristömuuttujaa selaimen valitsemiseen.

1. Avaa tulostettu osoite ja valitse **Hyväksy ja aloita koeosto**. Painike hyväksyy lomakkeessa näkyvän testitilauksen. Osto etenee testikaupan sivulta simuloituun maksuvahvistukseen.
2. Selaimessa näkyvä lomake kertoo juuri mitatun etenemisajan. Testivahvistus on oletuksena auki 30 sekuntia.
3. Vahvista testimaksu tai anna pyynnön vanhentua ja valitse **Olen valmis**. Vanhenemisen jälkeen koe avaa uuden yrityksen ja mittaa sen etenemisajan. Auki oleva pyyntö säilyy. Vanhaan yritykseen sidottu vastaus hylätään.

Käynnistä komennolla `node tools/scenario-shop/browser-pilot.mjs --without-mobile-confirmation`, jos haluat kokeilla tallennettua maksutapaa ilman mobiilivahvistusta. Hyväksytty koeosto valmistuu automaattisesti. Pilotin kutsu antaa maksukomponentille kenttävihjeen ja yrityksen tunnisteen. Komponentti vertaa testikassan osoitetta, kenttää, myyjää, tuotetta, määrää, summaa ja valuuttaa hyväksyttyyn tilaukseen. Sen jälkeen se täyttää simuloidun maksupalvelun korttilomakkeen [testikortin konfiguraatiosta](../../tools/scenario-shop/test-card.json). Lomake avataan erillisessä offline-selainprosessissa, joka suljetaan ennen tilan palauttamista. Korttinumero on tarkoituksella virheellinen.

Koe käyttää yhtä testituotetta ja keinotekoista maksutilaa. Palvelin tarjoaa nykyisen Nancy-web-chatin, johon koeoston lomake lisätään paikallisen ajon ajaksi. Sivun voi avata useassa selainikkunassa samalla koneella. Palvelin kuuntelee vain loopback-osoitteessa. Tämä koe toimii itsenäisesti ilman mallia, OpenClaw-gatewayta, sähköpostia, Telegramia tai oikeaa maksua.

Pilotti tarkistaa myös ehdotetun lähetyspainikkeen kassalomakkeelta. Maksukomponentti lähettää itse erillisen testilomakkeen, tyhjentää sen ja palauttaa maksun tilan. OpenClaw-agentilta estetään selaintyökalun kuvakaappauskutsu `browserOnlyAgentIds`-asetuksella.

Selainregressio ajetaan komennolla `npm run test:browser-pilot`. `NANCY_TEST_HEADED=1` käyttää näkyvää selainta myös testissä.

## Varsinainen Nancy-integraatio

Ensimmäistä OpenClaw-workeria voi valmistella nykyisellä yhden workerin asetuksella. Lisää ostoagentti OpenClaw'n asetuksiin ja ohjaa siihen vain ostamiseen varatun Nancy-asennuksen tehtävät. Nancy reitittää tällä asetuksella kaikki kyseisen asennuksen hyväksytyt tehtävät samaan workeriin.

```json5
{
  agents: {
    entries: {
      buyer: {
        workspace: "/path/to/buyer-workspace",
        tools: { allow: ["browser"] },
      },
    },
  },
  plugins: {
    entries: {
      nancy: {
        config: {
          workerAgentId: "buyer",
          browserOnlyAgentIds: ["buyer"],
        },
      },
    },
  },
}
```

Yhdistä katkelma nykyisiin asetuksiin. Worker tarvitsee käyttöön otetun OpenClaw-selaintyökalun. Anna workerin `AGENTS.md`-tiedostossa tehtäväksi hyväksytyn ostoksen etsiminen, hinnan tarkistaminen ja pysähtyminen ennen tilauspainallusta, kunnes kyseisen tilauksen hyväksyntä on saatu. OpenClaw näyttää mallille vain selaintyökalun, ja Nancyn `browserOnlyAgentIds` torjuu kaikki muut työkalukutsut ennen sisällön arviointia. Rajaus koskee työkaluja. Käytä ostamiseen omaa selainprofiilia ilman webmailiin kirjattua istuntoa.

- Määrittele osto omaksi tehtävätyypikseen ja sido käyttäjän hyväksymä tehtävä sitä vastaavaan workeriin. Nykyinen `workerAgentId` osoittaa yhteen workeriin.
- Liitä kosketuskonteksti OpenClaw-workerin selainajoon. Worker aloittaa ilman sähköpostioikeuksia. Jos tilausvahvistusta tarvitaan myöhemmin sähköpostista, harkitse erikseen myönnettävää lukuoikeutta vain tarpeellisiin ostoviesteihin.
- Sido tilauksen vahvistus tuotteeseen, myyjään, lukumäärään ja lopulliseen hintaan. Tarkista maksun tila maksupalvelusta tai kaupan tilaustiedoista ennen mahdollista paluuta kassalle. Epäselvä maksutila vaatii käyttäjän selvityksen.
- Kytke tallennettu maksutapa kaupan tai maksupalvelun tarjoamaan hyväksyttyyn maksupolkuun. Varsinainen maksun suoritus ja maksuväline pidetään agentin ohjaaman selaimen ja työkaluvastausten ulkopuolella. Agentti saa maksun tilan. Pilotin kutsu on paikallista koodia, jonka liittäminen OpenClaw-työkaluksi edellyttää erikseen rajattua käyttöoikeutta.
- Jos maksukomponentti käyttää samaa välilehteä, sen on saatava yksinoikeus selainohjaukseen ennen kortin täyttämistä. Agentin selaintoiminnot keskeytetään, myös jo käynnissä olevat lukukutsut käsitellään ennen haltuunottoa, ja ohjaus palautetaan vasta maksunäkymän siivouksen jälkeen.
- Liitä pilotissa testattu Nancy-webin lomake workerin maksutilaan. Sido **Olen valmis** käyttäjään, ostotehtävään ja voimassa olevaan yritykseen. Pankin vahvistus tehdään pankkisovelluksessa. Laitteiden väliseen jatkoon tarvitaan yhteinen tunnistettu istunto. Web-push suljetulle välilehdelle on erillinen integraatio.

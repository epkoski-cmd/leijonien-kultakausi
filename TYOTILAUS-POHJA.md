# Työtilaus – pohja

Kopioi pohja viestiin ja täytä. Lyhyt riittää: tärkeimmät ovat **rajaus** ja **hyväksymiskriteerit**.
Pysyvät säännöt (valmiin määritelmä, oletusvaltuudet, raportin muoto) ovat CLAUDE.md:ssä, joten niitä ei tarvitse toistaa.

```
TYÖTILAUS
Tavoite (miksi): <kenen ongelma ratkeaa, mikä havainto tämän käynnisti>
Tehtävä: <mitä tehdään>
Rajaus, ei tehdä: <mitä jätetään pois>
Hyväksymiskriteerit:
- Kun <tilanne>, niin <havaittava lopputulos>.
- ...
Testaus: <miten kriteerit todennetaan, esim. selaintesti puhelimen leveydellä, simulointi, kaksi pelaajaa>
Valtuudet: <poikkeukset CLAUDE.md:n oletuksiin, esim. "saat muuttaa offsetia ±0,2">
Pysähdy, jos: <esim. ratkaisu vaatisi tasapainomuutoksen tai palvelimen>
Aika: <esim. 30 min>
Raportti: <jos haluat jotain tavallisesta poikkeavaa>
```

## Hyvä hyväksymiskriteeri
- Havaittava: "Kun avaan oman haastelinkkini, näen ilmoituksen enkä vertailua itseäni vastaan."
- Ei tulkinnanvarainen: ~~"Flow on selkeä."~~ ~~"Ei bugeja."~~
- Kertoo tilanteen ja lopputuloksen, ei toteutusta: ~~"Lisää isOwnResult-funktio."~~
- Numerot, kun ne ovat tärkeitä: "Tavoitteeseen pyrkivä draft onnistuu kultatasolla alle 10 %:ssa kausista."

## Esimerkki 1: testikierros (ei koodimuutoksia)
```
TYÖTILAUS
Tavoite: löytää bugit ennen kuin kaverit löytävät ne.
Tehtävä: pelaa 10 vapaata draftia (5 turnaus-, 5 aikakausiarvonnalla) ja Päivän haaste kahtena pelaajana haastelinkin kautta.
Rajaus, ei tehdä: ei korjauksia, ei koodimuutoksia repoon.
Hyväksymiskriteerit:
- Jokainen löydös on kirjattu toistettavasti: askeleet, odotettu ja todellinen tulos.
- Löydökset on luokiteltu: estää pelaamisen / häiritsee / kosmeettinen.
- Konsolivirheet on tarkistettu jokaisesta kaudesta.
Testaus: Playwright puhelimen leveydellä (390 px) ja tietokoneen leveydellä (1100 px).
Pysähdy, jos: peli ei käynnisty lainkaan.
Aika: 30 min.
Raportti: löydökset vakavimmasta alkaen ja ehdotus korjausjärjestykseksi.
```

## Esimerkki 2: ominaisuus
```
TYÖTILAUS
Tavoite: pelaaja kokeilee erilaisia kenttiä, kun hänellä on kauden tavoite (IDEAT.md 18.3).
Tehtävä: tavoitteet, vaihe 2: kohdetavoitteen valinta ennen draftia ja eteneminen draftin aikana.
Rajaus, ei tehdä: ei uusia tavoitteita, ei tasomuutoksia, ei jakokuvan muutoksia.
Hyväksymiskriteerit:
- Kun vapaa draft alkaa, voin valita yhden saavuttamattoman tavoitteen tai jättää valitsematta.
- Kun valitsen pelaajan, mitattavan tavoitteen eteneminen päivittyy (esim. "Ikä 4/6 alle 26 v").
- Kun tavoite ei ole enää mahdollinen, se näkyy himmennettynä.
- Päivän haasteessa valintaa ei näy.
Testaus: selaintesti puhelimen leveydellä, vähintään kolme eri tavoitetta läpi.
Pysähdy, jos: eteneminen vaatisi muutoksia tavoitteiden määrittelyyn game-core.js:ssä.
Aika: 30 min.
```

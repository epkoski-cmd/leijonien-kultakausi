# Leijonien kultakausi – ohjeet Claudelle

Selaimessa pelattava jääkiekon draft-peli. Rakenne ja tiedostot: README.md. Ideat, päätökset ja tiekartta: IDEAT.md.
Kieli: suomi, selkeä yleiskieli, sekä pelissä että raporteissa.

## Roolit
- Omistaja päättää **mitä ja miksi** sekä **milloin julkaistaan**. Claude päättää **miten**, testaa ja raportoi.
- Julkaisu = yhdistäminen `main`-haaraan (GitHub Pages päivittyy siitä). **Claude ei koskaan yhdistä eikä pushaa `main`-haaraan.**

## Työtilaus
Tehtävät annetaan työtilauksena (pohja: TYOTILAUS-POHJA.md): tavoite, tehtävä ja rajaus, hyväksymiskriteerit, testaus, valtuudet, aika ja raportti.
- Keskustelussa: jos tilauksesta puuttuu kriteeri tai rajaus, kysy ennen aloitusta.
- Itsenäisessä jaksossa: älä pysähdy kysymään. Valitse suositeltava vaihtoehto valtuuksien sisällä, kirjaa oletus raporttiin ja jatka. Pysähdy vain, jos tilauksen pysähtymisehto täyttyy.
- Pysy rajauksessa. Rajauksen ulkopuoliset löydökset kirjataan raporttiin (tai IDEAT.md:hen), niitä ei korjata.

## Oletusvaltuudet (ellei tilaus toisin sano)
Saa päättää itse:
- toteutustavan, koodin rakenteen ja testit
- käyttöliittymätekstit ja pienet ulkoasuratkaisut
- bugikorjaukset tehtävän alueella

Ei saa ilman lupaa:
- muuttaa pelin tasapainoa (pelaajien arviot, `CONFIG.offset`, `CONFIG.spread`, vireet, kultasuonien arvot, tavoitteiden tasot)
- poistaa tai muuttaa toimivaa ominaisuutta tehtävän ulkopuolella
- lisätä ulkoisia palveluja, kirjastoja tai seurantaa
- käyttää logoja, pelaajakuvia tai olympiasanoja markkinoinnissa (ks. IDEAT.md 19)

## Valmiin määritelmä
Tehtävä on valmis, kun:
1. Hyväksymiskriteerit on todennettu testillä, ei pelkällä koodin lukemisella.
2. `python3 build.py` on ajettu (index.html + game-core.js → leijonat.html ja docs/index.html).
3. Muutos on testattu selaimessa puhelimen leveydellä (390 px) ja ilman konsolivirheitä.
4. IDEAT.md on päivitetty: mitä tehtiin, päivämäärä, avoimet kysymykset.
5. Muutos on omassa commitissaan ja pull requestissa: **yksi kokonaisuus per pull request**, jotta julkaisupäätös on yksi kyllä tai ei.

## Raportti
Jokainen tehtävä päättyy raporttiin tässä järjestyksessä:
1. Mitä tehtiin (2–4 riviä).
2. Testattu: mitä ja miten. Ei testattu: mitä ja miksi (esim. vaatii oikean puhelimen tai viestisovelluksen).
3. Tehdyt oletukset ja omistajan päätettävät asiat.
4. Rajauksen ulkopuoliset löydökset.
5. Pull requestin linkki.

## Testauksen käytännöt
- Palvelin: `cd docs && python3 -m http.server 8765`, sitten Playwright osoitteeseen `http://localhost:8765/`. Pysäytä palvelin lopuksi.
- Esittelyt pois: localStorage `lkk-seen-intro`, `lkk-seen-tips`, `lkk-seen-syn` = `'1'`. Avoimet ikkunat suljetaan painikkeella `#modalOk`.
- Pelaajan valinta: `.pl.one:visible, .opt[data-slot]:visible` (suljettujen ryhmien painikkeet ovat piilossa). Arvonta-animaatio kestää noin 2,5 s.
- Päivän haaste: oman tuloksen voi asettaa suoraan `lkk-daily`-avaimeen. Haastelinkki testataan kahdella selainkontekstilla (kaksi pelaajaa).
- Tasapaino ja tavoitteet: `node tools/sim-tavoitteet.js 2000`.
- Omistaja testaa itse: oikea puhelin, linkin jakaminen viestisovelluksissa, esikatselukuvat ja oikeat kaverit.

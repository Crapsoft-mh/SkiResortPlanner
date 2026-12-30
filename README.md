# SkiResortPlanner

En karta för att hitta skidorter i Alperna nära en flygplats. Filtrera på restid med bil eller tåg och buss, bilväg och fallhöjd. Varje skidort har ett kort med restider, pist, liftar och snöprognos.

## Starta sidan

```bash
python3 starta.py
```

Öppna sedan http://localhost:8123. Lägg till `?testsno` i adressen för att prova snöfallet.

## Språk

Sidan finns på svenska, engelska och franska. All text ligger i `public/i18n.js`, där det också står hur man lägger till ett språk.

## Publicera

Sidan är statisk och ligger i `public/`. På Cloudflare Pages: inget ramverk, tomt byggkommando och `public` som utdatamapp. Säkerhetsinställningarna ligger i `public/_headers`; en ny extern tjänst måste läggas till där. Byter sidan adress ska länkarna i `<head>` i `public/index.html` ändras.

## Uppdatera datan

Kör skripten i den här ordningen. De behöver Python 3 och `curl`, och sparar källdata i `raw/`, som inte ingår i repot.

| Skript | Skapar | Innehåll |
|---|---|---|
| `hamta_data.py` | `public/data.js` | Skidorter och flygplatser (`--uppdatera` hämtar ny källdata). Bynamn som sökningen på kartan saknar läggs till i `RESORT_ALIASES` |
| `berakna_bilvag.py` | `public/drive.js` | Bilväg och restid |
| `berakna_tag.py` | `public/train.js` | Restid med tåg och buss en vald lördag (`DATE` i skriptet) |

Snöprognosen i headern och "snöar just nu" (`public/forecast.json`) skapas av `hamta_prognos.py`. GitHub Actions tittar var tredje timme om den behöver förnyas (två, tre gånger om dagen), se `.github/workflows/snoprognos.yml`.

Restiderna är ungefärliga. Tidtabellerna har luckor, särskilt i Frankrike och Italien.

## Källor

- Skidorter och liftar: [OpenSkiMap](https://openskimap.org), bygger på [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL)
- Flygplatser: [OurAirports](https://ourairports.com/data/)
- Bilvägar: [OSRM](https://project-osrm.org) och [Valhalla](https://github.com/valhalla/valhalla), på data från OpenStreetMap
- Tåg och buss: [Transitous](https://transitous.org/sources/), endast för icke-kommersiella projekt med öppen källkod
- Snö och väder: [Open-Meteo](https://open-meteo.com), gratis för icke-kommersiellt bruk
- Karta: [OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org) och höjddata från [Tilezen/Mapzen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

## Kontakt

lab@numbernine.se

## Licens

Koden har [MIT-licens](LICENSE). Datan i `public/data.js`, `public/drive.js` och `public/train.js` följer källornas egna villkor.

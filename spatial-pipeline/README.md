# Spatial Pipeline

Live demo: <https://demos.regenstudio.world/spatial-pipeline/>

*In English:* Spatial Pipeline joins Dutch 3D BAG buildings with IMRO zoning plans in the browser and exports two open files: `model.glb` (glTF 2.0 geometry with a BAG id per building) and `attributes.jsonld` (JSON-LD attributes, looked up by that id). Nothing is uploaded. Open source under the MIT License; the documentation below is in Dutch.

> 3D BAG-gebouwen en IMRO-bestemmingsplannen gekoppeld in je browser, geëxporteerd als glTF-geometrie plus JSON-LD-attributen.
>
> De demo combineert Nederlandse 3D BAG-gebouwen met een of meer IMRO-bestemmingsplannen (IMRO2008 en IMRO2012, automatisch herkend) tot één doorzoekbare linked-data-laag. Je krijgt twee bestanden: `model.glb` met de geometrie en een BAG-id per pand, en `attributes.jsonld` met de attributen, op te zoeken via datzelfde id. Je eigen bestanden worden niet geüpload.

## Het probleem

Wie bestemmingsplannen in 3D wil laten zien, loopt tegen twee dingen aan. De gegevens liggen verspreid: gebouwen in de 3D BAG, bestemmingen in honderden gemeentelijke IMRO-plannen met dubbelbestemmingen die per plan verschillen, en schema's die per jaar wijzigen. En een 3D-viewer die geometrie en alle attributen in één keer laadt, wordt traag zodra het gebied groter wordt.

De pipeline pakt beide aan:

1. Geometrie en attributen apart. glTF bevat alleen de vormen en de id's. JSON-LD bevat de attributen. Een viewer laadt de vormen en kan de gegevens van een pand ophalen wanneer iemand erop klikt.
2. Meerdere bronnen met herkomst. Eén 3D BAG-tegel en meerdere IMRO-plannen worden geometrisch gekoppeld (punt-in-polygoon). Per regel blijft bewaard welk plan hem leverde.

## Werking

1. Sleep een CityJSON 2.0-bestand in (3D BAG-tegel, gezipt of niet).
2. Sleep een of meer IMRO GML-plannen in. IMRO2012 en IMRO2008 worden automatisch herkend.
3. Optioneel: sleep een context-laag in (CSV of GeoJSON met punten of lijnen, bijvoorbeeld nutsvoorzieningen).
4. De pipeline:
    - leest de CityJSON: gebouwen met BAG-id, mesh en footprint;
    - leest de IMRO GML: enkelbestemmingen, dubbelbestemmingen en planregels;
    - koppelt geometrisch: de primaire bestemming komt van het eerste plan dat past (in laadvolgorde), dubbelbestemmingen worden allemaal verzameld, en per regel blijft de herkomst bewaard;
    - bouwt een 3D-scène met drie weergaven (bestemming, bron-plan, voorbeeld-analyse).
5. Klik op een gebouw voor de bestemming, de dubbelbestemmingen, de BAG-attributen en het plan waar elke regel vandaan komt.
6. Download:
    - `model.glb`: glTF 2.0 binary, te laden in onder meer Unity (UnityGLTF), Unreal, Blender, Babylon, three.js en Godot;
    - `attributes.jsonld`: JSON-LD met `@context` (GeoSPARQL, IMRO en BAG), met herkomst per plan en de uitkomst van een eventuele analyse.

Of klik "Voorbeelddata laden" voor de voorbeeldset uit Tiel: 1306 gebouwen en twee bestemmingsplannen, Tiel-Oost uit 2013 (IMRO2012) en de binnenstad uit 2010 (IMRO2008).

## Weergaven

| Weergave | Toont | Waarvoor |
|---|---|---|
| Bestemming (standaard) | Vlakken en gebouwen in de kleur van hun bestemmingshoofdgroep | Hoe het bestemmingspatroon eruitziet |
| Bron-plan | Vlakken en gebouwen in de kleur van het plan dat ze dekt (grijs: geen plan) | Welk plan welk gebied dekt |
| Analyse: HV-station | Per vlak geschikt, beperkt of uitgesloten. Alleen actief met een context-laag met stations | Een voorbeeld van wat je met de gekoppelde data kunt doen |

## Lokaal draaien

ES-modules hebben een HTTP-server nodig (`file://` werkt niet). Vanuit de root van de repo:

```bash
python3 -m http.server 8765
# open http://localhost:8765/spatial-pipeline/
```

## Stack

| Onderdeel | Bibliotheek | Versie | Licentie | Locatie |
|---|---|---|---|---|
| 3D-rendering | [three.js](https://github.com/mrdoob/three.js) (mrdoob en bijdragers) | 0.170.0 | MIT | `lib/three.module.js` |
| Camerabesturing | OrbitControls (three.js-addon) | 0.170.0 | MIT | `lib/addons/controls/` |
| glTF-export | GLTFExporter (three.js-addon) | 0.170.0 | MIT | `lib/addons/exporters/` |
| Triangulatie | [earcut](https://github.com/mapbox/earcut) (Mapbox) | 2.2.4 | ISC | `lib/earcut.js` |
| Punt-in-polygoon | [turf.js](https://github.com/Turfjs/turf) | 7.2.0 | MIT | `lib/turf.min.js` |
| Tweede viewer | [model-viewer](https://github.com/google/model-viewer) (Google), alleen op `viewer-2.html` | 4.2.0 | Apache-2.0; meegebundelde Lit-onderdelen BSD-3-Clause | `lib/model-viewer.min.js` |
| Lettertypen | Inter, Playfair Display, KoHo | | SIL Open Font License 1.1 | `assets/fonts/` |

Alle bibliotheken en lettertypen staan in deze repo; er wordt niets van een CDN geladen. Ze houden hun eigen licentie, los van de MIT-licentie van de demo zelf. Versies: [`lib/README.md`](lib/README.md).

## Architectuur

```
Drop-zones (CityJSON + 1..N IMRO-plannen + optionele context-laag)
        │
        ▼
┌─────────────────────────────────────────────────────────────┐
│ Pipeline in de browser                                      │
│  • CityJSON-parser → panden + BAG-id's + mesh               │
│  • IMRO-parser (herkent IMRO2008 / IMRO2012)                │
│  • Geometrische koppeling (turf.js punt-in-polygoon):       │
│      - primair: eerste plan dat past                         │
│      - dubbelbestemmingen: alle treffers                     │
│      - herkomst: plan-id + naam + datum + schema             │
│  • Optionele context-laag (CSV / GeoJSON)                    │
│  • Optionele analyse, afhankelijk van de context-laag        │
│  • three.js-scène → GLTFExporter → .glb (geometrie)          │
│  • JSON-LD-writer met @context + herkomst (attributen)       │
└─────────────────────────────────────────────────────────────┘
        │                                │
        ▼                                ▼
   3D-viewer                     Downloads
   (klik op een pand,            model.glb (geometrie + id's)
    drie weergaven)              attributes.jsonld (linked data)
```

Coördinatenstelsel: RD / EPSG:28992 van begin tot eind. Alle invoer gebruikt het al, dus er is geen herprojectie nodig.

## Locatie-analyse voor hoogspanningsstations

Drop-zone ③ neemt een optionele context-laag aan (CSV of GeoJSON, RD-coördinaten). De pipeline herkent het soort laag. Een laag met een `voltage_kv`-veld geldt als stations-laag en zet in de werkbalk de weergave *"Analyse: HV-station"* aan. Die doet per enkelbestemmingsvlak een eerste, grove beoordeling:

| Criterium | Uitkomst |
|---|---|
| Hoofdgroep is leiding, bedrijf, bedrijventerrein, verkeer, agrarisch of waterstaat | geschikt |
| Hoofdgroep is wonen, woongebied, natuur, recreatie, sport, cultuur of maatschappelijk | uitgesloten |
| Vlak kleiner dan 2000 m² | beperkt |
| Dubbelbestemming met waarde-archeologie, natuur of cultuur overlapt | beperkt |
| Middelpunt van het vlak ligt in een woonbestemming | uitgesloten |
| Bestaand station van 50 kV of meer binnen 1,5 km | genoemd als reden, verandert de uitkomst niet |

Om het te proberen: klik *"Probeer voorbeeld: HV-stations-laag"* onder drop-zone ③. De stations in die laag zijn illustratief, niet het echte net. Een eigen GeoJSON met een `voltage_kv`-veld werkt ook.

## Voorbeelddata

Licenties en bron-URL's: [`sample-data/README.md`](sample-data/README.md). Overzicht: [`sample-data/manifest.json`](sample-data/manifest.json).

De set bestaat uit 3D BAG-tegel `9-580-504`, versie `v20250903` (CC-BY 4.0), en twee bestemmingsplannen van de gemeente Tiel: `NL.IMRO.0281.BP00009-va01` (Tiel-Oost, IMRO2012, vastgesteld 2013) en `NL.IMRO.0281.BP00001-oh01` (binnenstad, IMRO2008, 2010). Het binnenstadsplan gebruikt het oudere schema, zodat te zien is dat de parser beide aankan. De optionele context-laag `hv-stations-tiel.geojson` is verzonnen en geeft het echte net niet weer.

Alle plannen zijn openbare data zonder beperkingen op herverspreiding.

## Privacy

Bestanden die je in de drop-zones sleept, blijven in de browser-tab. Inlezen, koppelen en exporteren gebeurt lokaal; er wordt niets geüpload. Bibliotheken en voorbeelddata komen van dezelfde site (`lib/*`, `sample-data/*`).

De demo vraagt wel publieke open data op bij deze diensten, en bij geen andere:

| Host | Wanneer | Wat |
|---|---|---|
| `api.luchtmeetnet.nl` en `iq.luchtmeetnet.nl` (RIVM) | Bij het laden van de pagina, daarna elke 5 minuten zolang de tab open is | De laatste PM10-meting en de gegevens van één vast meetstation (`NL10741`, Nijmegen). Vult het luchtkwaliteitspaneel. De API stuurt het verzoek door naar `iq.luchtmeetnet.nl`. |
| `data.3dbag.nl` (TU Delft) | Alleen na een klik op "Live ophalen vanuit bron" | De vaste 3D BAG-tegel `9-580-504` |
| `www.ruimtelijkeplannen.nl` | Alleen na een klik op "Live ophalen vanuit bron" | De twee vaste voorbeeldplannen |

Elk verzoek is een gewone GET op een vaste URL, zonder inhoud van je bestanden, zonder cookie en zonder sleutel. Zoals bij elk webverzoek ziet de ontvangende server je IP-adres en de standaard browser-headers. Wie dat niet wil, blokkeert `api.luchtmeetnet.nl`: de pipeline werkt dan gewoon, alleen het luchtkwaliteitspaneel blijft leeg.

## Licentie

Open source onder de [MIT-licentie](LICENSE): je mag de code vrij gebruiken, aanpassen en verspreiden, ook commercieel, zolang de copyrightregel van Regen Studio B.V. (2024-2026) en de licentietekst meegaan. Dat geldt voor de code van deze demo (HTML, CSS en JavaScript in deze map). De meegeleverde bibliotheken en lettertypen houden hun eigen licentie (zie Stack). De naam, het logo en de afbeeldingen van Regen Studio (`assets/images/`) vallen er niet onder: vervang die als je de code hergebruikt. De andere demo's in deze repository vallen onder hun eigen licentie.

## Mogelijke uitbreidingen

- Een kleine attribuut-server die per BAG-id JSON-LD teruggeeft, zodat een viewer echt alleen opvraagt waar op geklikt wordt.
- Een voorbeeld in Unity dat `model.glb` laadt en bij een klik die server aanroept.
- Ondersteuning voor IMRO2024 en omgevingsplannen onder de Omgevingswet.
- Samenvoegen van meerdere 3D BAG-tegels over de tegelranden heen.
- Hoogte van het maaiveld uit de AHN-puntwolk onder de gebouwen.
- Kleinere glTF-bestanden met compressie-extensies (`KHR_mesh_quantization`, Draco).

## Beperkingen

- IMRO2008 en IMRO2012 werken; IMRO2024 en omgevingsplannen nog niet.
- Geen IFC-import (BIM-bestanden).
- Context-lagen alleen in RD / EPSG:28992.
- De analyse is een eerste, grove beoordeling en vervangt geen planologische toets.
- Triangulatie via earcut werkt meestal, maar complexe niet-vlakke oppervlakken kunnen misgaan.
- De glTF-export gebruikt de standaard `GLTFExporter` van three.js, zonder compressie-extensies.
- Meerdere tegels tegelijk is niet getest.

# Voorbeelddata

De knop "Voorbeelddata laden" laadt één 3D BAG-tegel en twee bestemmingsplannen uit Tiel. Het ene plan gebruikt het nieuwere IMRO2012-schema, het andere het oudere IMRO2008, zodat te zien is dat de demo beide aankan. De stations-laag voor de voorbeeld-analyse laad je apart met de knop "Probeer voorbeeld: HV-stations-laag" onder drop-zone ③. Overzicht van alle bestanden: [`manifest.json`](manifest.json).

Alle bestanden zijn openbare open data en mogen worden herverspreid.

## 3D BAG-tegel

- Bestand: `9-580-504.city.json.gz`
- Bron: 3DBAG (TU Delft 3D Geoinformation Group), versie `v20250903`
- Download: `https://data.3dbag.nl/v20250903/tiles/9/580/504/9-580-504.city.json.gz`
- Licentie: CC-BY 4.0
- Formaat: CityJSON 2.0, gzip
- Gebouwen: 1306, elk met BAG-id
- Gebied (RD / EPSG:28992): x 158584 tot 159418, y 432939 tot 433897
- CRS: `https://www.opengis.net/def/crs/EPSG/0/7415` (RD plus NAP-hoogte)

## Bestemmingsplan Tiel-Oost

- Bestand: `NL.IMRO.0281.BP00009-va01.gml`
- Bron: ruimtelijkeplannen.nl
- Download: `https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0281.BP00009-va01/NL.IMRO.0281.BP00009-va01.gml`
- Formaat: IMRO2012 1.1 (Geonovum)
- Plan: Bestemmingsplan Tiel-Oost, gemeente Tiel, plandatum 16 oktober 2013
- Inhoud: 460 enkelbestemmingen, 21 dubbelbestemmingen, 130 functieaanduidingen
- CRS: `urn:ogc:def:crs:EPSG::28992`

## Bestemmingsplan binnenstad Tiel

- Bestand: `NL.IMRO.0281.BP00001-oh01.gml`
- Bron: ruimtelijkeplannen.nl
- Download: `https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0281.BP00001-oh01/NL.IMRO.0281.BP00001-oh01.gml`
- Formaat: IMRO2008 (Geonovum), het oudere schema
- Plan: Bestemmingsplan binnenstad, gemeente Tiel, plandatum 13 oktober 2010
- Inhoud: 143 enkelbestemmingen, 3 dubbelbestemmingen
- CRS: `urn:ogc:def:crs:EPSG::28992`

De twee plannen grenzen aan elkaar en de tegel ligt over die grens heen. In de weergave "Bron-plan" zie je welk plan welk deel dekt.

## Context-laag `hv-stations-tiel.geojson` (optioneel)

- Met de hand gemaakt voor de demo, 2026-12-01
- Formaat: GeoJSON FeatureCollection in RD / EPSG:28992
- Soort: `hv-stations`, herkend aan het veld `properties.voltage_kv`
- Inhoud: drie stations en twee verbindingen met verzonnen namen

De stations en verbindingen zijn verzonnen. Ze geven het echte hoogspanningsnet niet weer; gebruik voor echt werk de open data van de netbeheerders. Zodra de laag geladen is, verschijnt in de werkbalk de knop "Analyse: HV-station", een eerste, grove beoordeling per enkelbestemmingsvlak.

## Tegels zoeken met `find_tiles.py`

Het script zoekt in de `tile_index.fgb` van 3DBAG welke tegels in een RD-rechthoek liggen. Het heeft het Python-pakket `flatgeobuf` nodig.

```bash
uv pip install --python .venv/bin/python flatgeobuf
.venv/bin/python find_tiles.py  # pas BBOX aan
```

## Coördinaten

Alle invoer staat in RD / EPSG:28992, dus de koppeling rekent direct op x en y zonder herprojectie. De CityJSON gebruikt EPSG:7415: RD voor x en y, NAP-hoogte in meters voor z.

## Opnieuw downloaden

```bash
curl -sL -o 9-580-504.city.json.gz \
  "https://data.3dbag.nl/v20250903/tiles/9/580/504/9-580-504.city.json.gz"

for PLAN in NL.IMRO.0281.BP00009-va01 NL.IMRO.0281.BP00001-oh01; do
  curl -sL -o "${PLAN}.gml" \
    "https://www.ruimtelijkeplannen.nl/documents/${PLAN}/${PLAN}.gml"
done
```

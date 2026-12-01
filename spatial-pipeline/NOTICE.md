# Spatial Pipeline notice

Spatial Pipeline is licensed under the PolyForm Noncommercial License 1.0.0 (`https://polyformproject.org/licenses/noncommercial/1.0.0/`). Source code copyright © 2024-2026 Regen Studio B.V.

This notice acknowledges third-party open-source software bundled in the `lib/` directory.

## Bundled libraries

### three.js
- **Version**: 0.170.0
- **Author**: mrdoob and three.js contributors
- **License**: MIT
- **URL**: https://github.com/mrdoob/three.js
- **Files**: `lib/three.module.js`, `lib/addons/`

### OrbitControls (three.js addon)
- **Author**: three.js contributors
- **License**: MIT
- **URL**: https://github.com/mrdoob/three.js/blob/master/examples/jsm/controls/OrbitControls.js
- **Files**: `lib/addons/controls/OrbitControls.js`

### GLTFExporter (three.js addon)
- **Author**: three.js contributors
- **License**: MIT
- **URL**: https://github.com/mrdoob/three.js/blob/master/examples/jsm/exporters/GLTFExporter.js
- **Files**: `lib/addons/exporters/GLTFExporter.js`

### BufferGeometryUtils (three.js addon)
- **Author**: three.js contributors
- **License**: MIT
- **URL**: https://github.com/mrdoob/three.js/blob/master/examples/jsm/utils/BufferGeometryUtils.js
- **Files**: `lib/addons/utils/BufferGeometryUtils.js` (vendored if/when needed)

### earcut
- **Version**: 2.2.4
- **Author**: Mapbox
- **License**: ISC
- **URL**: https://github.com/mapbox/earcut
- **Files**: `lib/earcut.js`

### turf.js
- **Version**: 7.2.0
- **Author**: Turfjs contributors (Mapbox-originated)
- **License**: MIT
- **URL**: https://github.com/Turfjs/turf
- **Files**: `lib/turf.min.js`

### @google/model-viewer
- **Version**: 4.2.0
- **Author**: Google LLC
- **License**: Apache-2.0 (package); BSD-3-Clause (bundled Lit dependencies, declared in source headers)
- **URL**: https://github.com/google/model-viewer
- **Files**: `lib/model-viewer.min.js` (~1 MB; loaded ONLY on `viewer-2.html`, not on the main demo)
- **Purpose**: provides the `<model-viewer>` web component used by `viewer-2.html` to show the exported `.glb` in a second, independent engine.

## Runtime data-fetches (live external APIs)

The demo fetches public Dutch open data from three services, and from no others. Your own files are never sent anywhere. No authentication, no cookies, no API keys. Every request is a plain GET on a fixed URL; as with any web request, the receiving server sees your IP address and standard browser headers. Verifiable in the browser's Network panel or with `tests/outbound_check.py`.

### Luchtmeetnet open API (RIVM)
- **API**: `https://api.luchtmeetnet.nl/open_api` (answers with a redirect to `iq.luchtmeetnet.nl`)
- **Endpoints called**: `/stations/NL10741`, `/measurements?station_number=NL10741&formula=PM10`
- **Data license**: CC0 1.0
- **When**: on page load, then every 5 minutes while the tab is open. Nothing is stored in the browser.
- **Purpose**: shows a live PM10 reading next to the model, as an example of an attribute that comes from a separate open source.

### 3DBAG (TU Delft)
- **URL**: `https://data.3dbag.nl/v20250903/tiles/9/580/504/9-580-504.city.json.gz`
- **When**: only after a click on "Live ophalen vanuit bron".

### ruimtelijkeplannen.nl
- **URLs**: the GML files of the two sample plans under `https://www.ruimtelijkeplannen.nl/documents/`
- **When**: only after a click on "Live ophalen vanuit bron".

## Open-data inputs (sample-data/)

### 3D BAG (CityJSON tile)
- **Source**: 3DBAG, TU Delft 3D Geoinformation Group
- **License**: Creative Commons Attribution 4.0 (CC-BY 4.0)
- **URL**: https://3dbag.nl/
- **File**: `sample-data/9-580-504.city.json.gz`

### IMRO bestemmingsplannen (GML)
- **Source**: ruimtelijkeplannen.nl
- **License**: open data (no redistribution restrictions)
- **Files**:
    - `sample-data/NL.IMRO.0281.BP00009-va01.gml`: Bestemmingsplan Tiel-Oost (IMRO2012)
    - `sample-data/NL.IMRO.0281.BP00001-oh01.gml`: Bestemmingsplan binnenstad, Tiel (IMRO2008)

## Licence of the application code

The Spatial Pipeline application source code (HTML/CSS/JS in this directory excluding `lib/`) is licensed under the PolyForm Noncommercial License to allow free use for research, education, evaluation, and personal projects, while reserving commercial deployment to a separately-negotiated license with Regen Studio B.V. The bundled MIT/ISC libraries above retain their original licenses regardless of how this application is used.

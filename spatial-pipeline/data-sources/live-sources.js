/*
 * Live publieke open-data bronnen voor de "Live ophalen vanuit bron" knop.
 * Dezelfde pipeline op actuele data, rechtstreeks uit de publieke bronnen,
 * zonder API-sleutel.
 *
 * (c) 2024-2026 Regen Studio B.V. — MIT License (see LICENSE in this folder)
 *
 * CORS-status (geverifieerd 2026-05-11):
 *   - data.3dbag.nl                : Access-Control-Allow-Origin: *
 *   - www.ruimtelijkeplannen.nl    : Access-Control-Allow-Origin: *
 */

// 1-op-1 mapping van sample-data filenames → live publieke URLs.
// Wordt geraadpleegd door loadSamples(useLive=true) in app.js.
export const LIVE_URLS = {
  '9-580-504.city.json.gz':
    'https://data.3dbag.nl/v20250903/tiles/9/580/504/9-580-504.city.json.gz',
  'NL.IMRO.0281.BP00009-va01.gml':
    'https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0281.BP00009-va01/NL.IMRO.0281.BP00009-va01.gml',
  'NL.IMRO.0281.BP00001-oh01.gml':
    'https://www.ruimtelijkeplannen.nl/documents/NL.IMRO.0281.BP00001-oh01/NL.IMRO.0281.BP00001-oh01.gml',
};

/**
 * Resolveer een sample-data filename naar een fetch-URL.
 * useLive=false  → './sample-data/<file>'  (bundled, offline)
 * useLive=true   → publieke open-data URL  (live, CORS-open)
 */
export function resolveSourceUrl(filename, useLive) {
  if (useLive && LIVE_URLS[filename]) return LIVE_URLS[filename];
  return `sample-data/${filename}`;
}

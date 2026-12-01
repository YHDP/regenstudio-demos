#!/usr/bin/env python3
"""Query 3DBAG tile_index for the sample area, list candidate tiles."""
import flatgeobuf as fgb

# Voorbeeldgebied Tiel (binnenstad en Tiel-Oost)
# RD-coords (EPSG:28992)
BBOX = (158300, 433000, 158900, 433600)  # around the border of the two sample plans

print(f"querying tile_index.fgb for bbox {BBOX}...")
reader = fgb.HTTPReader('https://data.3dbag.nl/latest/tile_index.fgb', bbox=BBOX)

tiles = []
for t in reader:
    tiles.append({
        'tile_id': t.properties.get('tile_id'),
        'cj_download': t.properties.get('cj_download'),
        'obj_download': t.properties.get('obj_download'),
        'gpkg_download': t.properties.get('gpkg_download'),
    })

print(f"\n{len(tiles)} tiles in bbox:\n")
for t in tiles:
    print(f"  {t['tile_id']}")
    print(f"    cj:  {t['cj_download']}")
print()

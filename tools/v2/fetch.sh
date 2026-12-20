#!/bin/sh
# Télécharge les données Natural Earth (domaine public) utilisées pour générer la carte v2 dans /tmp/geo.
mkdir -p /tmp/geo && cd /tmp/geo || exit 1
B=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
for f in ne_10m_land ne_10m_lakes ne_10m_geography_regions_polys ne_10m_geography_marine_polys \
         ne_10m_populated_places ne_10m_geography_regions_elevation_points ne_10m_rivers_lake_centerlines_scale_rank \
         ne_10m_minor_islands; do
  [ -s $f.geojson ] || curl -sS -o $f.geojson $B/$f.geojson
done
# reliefs et couleurs (paquet PyPI basemap-data : etopo1.jpg et bmng.jpg)
if [ ! -s /tmp/bmd/mpl_toolkits/basemap_data/etopo1.jpg ]; then
  pip download basemap-data --no-deps -d /tmp/bmd >/dev/null 2>&1
  (cd /tmp/bmd && unzip -oq basemap_data-*.whl 'mpl_toolkits/basemap_data/bmng.jpg' 'mpl_toolkits/basemap_data/etopo1.jpg' 'mpl_toolkits/basemap_data/shadedrelief.jpg')
fi

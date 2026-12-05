# AIGAMERIA stage plates

The stage renders **only** these photographs. Each world is two of them — a far
plate and a mid plate — multiplied into four Z-planes, cropped, defocused and
graded in CSS. Nothing is painted, cut out or generated at runtime.

All 20 files are cropped copies of Wikimedia Commons photographs, downscaled to 1920 px on the long edge and graded on stage with CSS filters. They are **not** in-game artwork: each is a real environment photograph standing in for its world until licensed game key art is in place.

| File | Commons source | Licence |
| --- | --- | --- |
| `tactical-far.jpg` | https://commons.wikimedia.org/wiki/File:New_York_Midtown_Skyline_at_night_-_Jan_2006_edit1.jpg | CC BY-SA 3.0 |
| `tactical-mid.jpg` | https://commons.wikimedia.org/wiki/File:NOAA_Aircraft_Operations_Center_Hangar_interior.jpg | Public domain |
| `mw-far.jpg` | https://commons.wikimedia.org/wiki/File:New_York_City_at_night_HDR.jpg | CC BY-SA 2.0 |
| `mw-mid.jpg` | https://commons.wikimedia.org/wiki/File:Farnborough_Portable_Airship_Hangar_at_Sunset.jpg | CC BY-SA 4.0 |
| `ea-far.jpg` | https://commons.wikimedia.org/wiki/File:Kadriorg_Stadium_floodlights_and_Maakri_high-rises.jpg | CC BY 4.0 |
| `ea-mid.jpg` | https://commons.wikimedia.org/wiki/File:Floodlight_match_at_Sincil_Bank_Stadium,_home_of_Lincoln_City_-_geograph.org.uk_-_6358501.jpg | CC BY-SA 2.0 |
| `rdr-far.jpg` | https://commons.wikimedia.org/wiki/File:Desert_sunset_over_the_Sandia_mountains.jpg | Public domain |
| `rdr-mid.jpg` | https://commons.wikimedia.org/wiki/File:Sunset_in_the_desert_of_Eastern_Washington.jpg | CC BY 4.0 |
| `cs-far.jpg` | https://commons.wikimedia.org/wiki/File:National_Airways_Hangar_(former)_interior,_Dunedin,_NZ.jpg | CC BY-SA 3.0 |
| `cs-mid.jpg` | https://commons.wikimedia.org/wiki/File:SECOND_FLOOR_WAREHOUSE_SPACE._VIEW_TO_WEST._-_Commercial_and_Industrial_Buildings,_Dubuque_Paper_Company_Warehouse,_280_Iowa_Street,_Dubuque,_Dubuque_County,_IA_HABS_IOWA,31-DUBU,13-N-11.tif | Public domain (HABS, US Government) |
| `crimson-far.jpg` | https://commons.wikimedia.org/wiki/File:Medieval_castle_ruins_clonmacnoise.jpg | CC BY-SA 4.0 |
| `crimson-mid.jpg` | https://commons.wikimedia.org/wiki/File:Eger_castle_-_ruins_of_the_romanesque_basilica.JPG | CC BY-SA 3.0 |
| `scifi-far.jpg` | https://commons.wikimedia.org/wiki/File:The_Atomium,_Brussels_-_54578545913.jpg | CC0 |
| `scifi-mid.jpg` | https://commons.wikimedia.org/wiki/File:Neuss_(DE),_Raketenstation_Hombroich,_Langen_Foundation_--_2014_--_7404.jpg | CC BY-SA 4.0 |
| `racing-far.jpg` | https://commons.wikimedia.org/wiki/File:1_singapore_f1_night_race_2012_city_skyline.jpg | see Commons file page |
| `racing-mid.jpg` | https://commons.wikimedia.org/wiki/File:Singapore_Street_Circuit_before_race.jpg | see Commons file page |
| `strategy-far.jpg` | https://commons.wikimedia.org/wiki/File:Chess_pieces_close_up.jpg | see Commons file page |
| `strategy-mid.jpg` | https://commons.wikimedia.org/wiki/File:Chess-king.JPG | see Commons file page |
| `story-far.jpg` | https://commons.wikimedia.org/wiki/File:Misty_Mountain_Forest.jpg | see Commons file page |
| `story-mid.jpg` | https://commons.wikimedia.org/wiki/File:Misty_Mountain_Slope.jpg | see Commons file page |


## Before shipping

The CC BY-SA plates require **attribution and share-alike**, so a build that ships them must carry these credits and license its own derivative under the same terms. The safest route is to replace every plate with licensed game key art (or art commissioned for AIGAMERIA) and keep this table as the record of what was used during design. The public-domain plates (NOAA hangar, Sandia sunset, HABS warehouse) are unrestricted.

## Models (no longer on stage)

`public/models/*.glb` (about 40 MB) are **not loaded by the hub any more** — the stage is photographic. They are left in the project in case a real 3D world comes back; their credits are in `public/models/ASSET-CREDITS.md`. Delete the folder to cut about 40 MB from the preview download.

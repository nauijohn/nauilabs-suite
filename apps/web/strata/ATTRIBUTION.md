# Attribution — data, pictures, fonts and code

Strata is a portfolio project. Everything in it that was not written for it comes from an open source, is stored in this repo, and is credited here. Nothing is fetched from another site when the app runs; the links below are attribution references only. No endorsement by any creator, agency or institution is implied.

## Data

Fetched from NYC Open Data on 2026-12-22 by `scripts/pack-city.ts`, which writes `public/city/manhattan.bin` and `src/city/summary.json`. Run the script again to refresh the data, then update the date here.

### Building Footprints
- Source: NYC Open Data — https://data.cityofnewyork.us/d/5zhs-2jue
- License: none is listed in the catalogue. NYC Open Data's own FAQ says “There are no restrictions on the use of Open Data” — https://www.nyc.gov/opendata/get-started/FAQs (read 2026-12-22). The source, the date and the changes are credited here all the same.
- Changes: Manhattan only (45,034 outlines); features that are not buildings, garages or skybridges left out; a footprint in several pieces kept as several buildings; outlines moved from degrees to metres and rounded to 0.1 m; heights converted from feet to metres; only the outline, roof height, construction year and name of each building kept. In the animation alone, an unnamed building whose recorded year is before 2002 and ends in 0 or 5 rises at some point in the ten years around it; the recorded year is what the page states.

### Borough Boundaries
- Source: NYC Open Data — https://data.cityofnewyork.us/d/gthc-hcne
- License: as above.
- Changes: Manhattan only; outline simplified to within 2 m.

### Parks Properties
- Source: NYC Open Data — https://data.cityofnewyork.us/d/enfh-gkve
- License: as above.
- Changes: Manhattan only; outlines simplified to within 2 m; names and all other fields dropped.

## Pictures

The archival pictures in `public/moments/` are in the public domain. Each was cropped, converted to greyscale, resized to 640 px wide and encoded as WebP.

### grid.webp
- Title: Map of the city of New York and island of Manhattan, as laid out by the commissioners (the Commissioners' Plan of 1811)
- Creator: William Bridges, from the survey by John Randel Jr., 1811
- Source: Library of Congress, via Wikimedia Commons — https://commons.wikimedia.org/wiki/File:William_Bridges_-_Map_of_Manhattan_-_1811_-_001.jpg
- License: public domain (published in 1811).
- Changes: border trimmed; greyscale; resized; encoded as WebP.

### flatiron.webp
- Title: Flat-iron corner after snow storm, New York City
- Creator: Detroit Publishing Co., 1905
- Source: Library of Congress, Detroit Publishing Company collection, via Wikimedia Commons — https://commons.wikimedia.org/wiki/File:Flatiron_Building,_New_York_City,_NY_4a12277a_original.jpg
- License: public domain. The Library of Congress reports no known restrictions on publication for this collection.
- Changes: cropped to the building; greyscale; resized; encoded as WebP.

### empire-state.webp
- Title: Empire State Building (aerial view, "Airscapes" series)
- Creator: US Army Air Forces, undated (the series runs 1917–1964)
- Source: US National Archives, identifier 68145840, via Wikimedia Commons — https://commons.wikimedia.org/wiki/File:NARA_Empire_State_Building.jpg
- License: public domain, as a work of the US federal government. The National Archives lists its use as unrestricted.
- Changes: cropped; greyscale; resized; encoded as WebP.

### trade-center.webp
- Title: World Trade Center (left) and lower Hudson River shipping seen from the Staten Island Ferry
- Creator: Wil Blanche, May 1973, for the Environmental Protection Agency's DOCUMERICA project
- Source: US National Archives, identifier 549892, via Wikimedia Commons — https://commons.wikimedia.org/wiki/File:WORLD_TRADE_CENTER_(LEFT)_AND_LOWER_HUDSON_RIVER_SHIPPING_SEEN_FROM_THE_STATEN_ISLAND_FERRY_-_NARA_-_549892.jpg
- License: public domain, as a work of the US federal government. The National Archives lists its use as unrestricted.
- Changes: slide border cropped away; greyscale; contrast stretched; resized; encoded as WebP.

## Fonts
- Sofia Sans Variable — © 2019 The Sofia Sans Project Authors, OFL 1.1 (via @fontsource-variable/sofia-sans)
- Sofia Sans Condensed Variable — © 2019 The Sofia Sans Project Authors, OFL 1.1 (via @fontsource-variable/sofia-sans-condensed)

## Code
- three.js — MIT (via three)
- React Three Fiber — MIT (via @react-three/fiber)
- earcut — ISC (via earcut)
- Lucide icons — ISC (via lucide-react)

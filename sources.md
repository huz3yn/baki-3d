# Mənbələr

| Mənbə | Nə üçün | Lisenziya |
|---|---|---|
| OpenStreetMap | bina konturları, yollar, parklar, ağaclar, sahil | ODbL, "© OpenStreetMap contributors" |
| GlobalBuildingAtlas (zhu-xlab) | OSM-də olmayan binalar, hündürlüklər | konturlar ODbL; **hündürlüklər CC BY-NC 4.0: kommersiya istifadəsi qadağandır**. Satış və ya reklamlı versiya üçün hündürlüklər başqa mənbə ilə əvəz olunmalıdır |
| SRTM 1" | relyef | NASA/USGS, ictimai mülkiyyət |
| Copernicus Sentinel-2 L2A (22 avqust və 11 oktyabr 2026) | dam rəngləri, yaşıllıq, torpaq rəngi (10 m) | pulsuz, "Contains modified Copernicus Sentinel data 2026" |
| Meta / WRI 1 m Canopy Height | ağacların yeri və hündürlüyü | CC BY 4.0 |
| Wikidata, Wikimedia Commons | bina siyahısı, baxış üçün fotolar | CC0; fotolar yalnız baxılıb, modeldə yoxdur |
| city-3d skill (ildargiv) | OSM çevirməsi | MIT |

## Təxmini olan hissələr
- Qərb qala divarı OSM-də yoxdur: Kiçik Qala küçəsinin xarici tərəfi ilə çəkilib (`approx: 1`).
- Fasadlar (pəncərə, qapı, balkon, rəng) prosedurdur, real binaların şəkli deyil.
- Ağaclar: aşağıdakı "Whole city from the air" bölməsinə baxın.
- Alov Qüllələri və günbəzlər sadə formadır (4-cü hissə).

## Second pass: metro, streets, landmarks

- `data/wide.json`: OpenStreetMap (ODbL) extract, bbox 40.3535,49.8185 to 40.3795,49.8540, streets, crossings, signals, parks, water, trees.
- Reference photos (looked at only, nothing from them is in the model): Wikipedia / Wikimedia Commons pictures of the İçərişəhər station, Maiden Tower, Old City, Philharmonic Hall, Ismailiyya, Shirvanshahs' Palace.
- Read off photos, so approximate: metro pyramid height (17 m) and portal, Philharmonic towers and domes, Ismailiyya crest and windows, minaret heights, tower slit positions.
- No photo was checked for the position of the Cümə Məscidi minaret.
- Inferred: street widths where OSM has no lane count, lane markings, parked cars, most street lamps, bins and benches, trees inside parks, palm positions, how merged old-town blocks are split into houses, and the west city wall line.

## Third pass: other buildings and streets

- `data/facts.json`: 66 buildings described one by one (floors, wall colour, window shape, ground floor, balconies, roof, corner tower, gable) from 317 geotagged Wikimedia Commons thumbnails. The photos were only looked at; none is in the model.
- Each photo was matched to a footprint by its coordinates and address. Colours, heights in metres, gable outlines and exact balcony positions are read by eye.
- Buildings without a photo keep the OpenStreetMap floor count or the GlobalBuildingAtlas height. 243 had neither and take the median height of their neighbours. Their colour, windows and balconies are typical of the area, not of the actual house.
- From OpenStreetMap tags: sett streets, lane counts, one-way arrows, crossings without markings, signalled crossings, bus stops with a shelter, cycle tracks, parking rules, underpass stairs.
- Inferred: corner radii of kerbs, stop line and arrow positions, parked cars. The green colour of cycle tracks was seen in one photo (Əziz Əliyev street) and applied to all of them.

## Fourth pass: shops, signs, street detail

Extra source: `data/poi.json`, OpenStreetMap contributors (ODbL), query in `data/poi.query.txt`. A second set of 138 Wikimedia Commons photographs was looked at for reference only; nothing from them is in the model.

Mapped (OpenStreetMap): shop, cafe, bank, hotel and pharmacy names and positions; cash machines; house numbers and street names; statues, street clocks, the flagpole, sculptures; fountains and pool outlines; bus stop names; stop and give-way signs, speed cameras, pedestrian crossings, turn restrictions, one-way streets, speed limits; fences, hedges, lift gates.

Inferred:
- Shopfront design, colours, interiors, awnings, tables and lettering. Names are set in plain type; no logos are copied. Places without a mapped name carry a generic word (Market, Kafe, Aptek).
- Each shop is moved to the nearest street wall, so it can be off by a few metres or sit on the wrong side of a corner.
- Road signs follow from the mapped rule (one-way street gives a no-entry sign at its end). The exact post position is estimated. "No stopping" and "parking" signs follow the mapped kerb parking tags.
- Street doors, downpipes and their positions.
- 379 of the 531 shop entries carry their mapped name; 152 are unnamed on the map and show a generic word. 17 entries were left out because no free wall was found nearby.
- Statues are simplified figures at the mapped position; size, pose and facing are estimated.
- The market court beside the Maiden Tower: position mapped, size and orientation estimated from photographs.
- Fountains Square: pool outlines mapped; the edge and scale of the wave paving estimated from photographs.
- 22 more buildings in `data/facts.json` take storeys, colour and windows from photographs. They were matched by the photo's own coordinates, so a neighbour may have been picked in a few cases (Yusif Məmmədəliyev 19, Boyuk Qala 23 and 27 are the least certain).

## Painted look sample (resm.html)

- Shows only the circle of 165 m around the Maiden Tower. Buildings behind it are plain blocks from the same map data, faded by mist.
- Colours, clouds, stars, lamp light and tower floodlights are designed, not measured. The sun follows a simple arc from east to west, not the real path for a date.

## Painted look on the whole map

- `index.html` opens the whole map in the painted look. `?style=real` and `?style=gold` open the two earlier looks; `resm.html` keeps the small sample.
- The moving sun redraws its shadow map in slices over several frames (`src/shadow.js`), so shadows move in small steps when the day runs fast.

## Nizami street pilot

- Scope: the pedestrian part from the fountain (about 30 m along the street) to the Landau house (about 460 m). Sixteen buildings are described front by front in `data/nizami.json`; `src/fronts.js` builds them, `src/zone.js` holds the street coordinates and the detailed strip.
- Reference: openly licensed photographs in Wikimedia Commons "Category:Nizami Street, Baku" and its per-house subcategories. They were looked at only; no picture is stored or used as a texture. No Google, Yandex or 2GIS street imagery was used.
- Read from photographs: number of floors, window shapes, arcades, round and cut corners, balcony type, domes, clock tower, attic railing, paving pattern, lamps, planters, benches, the raised bed with trees.
- Estimated: exact heights (from floor counts), exact balcony positions, wall colours, bay widths, fan size of the paving (2.7 m), spacing of lamps and benches, texts on the finger posts (left blank).
- No usable photograph: the two set-back houses behind the garden, the house north of the fountain, the north side past Səməd Vurğun street. They keep the general style.
- `tools/build.mjs` now adds mapped buildings that the height data had left out (14, among them Nizami 56) and no longer drops neighbours that share a first corner.
- The side drive mapped across the street at about 308 m is cut back, because photographs show paving there.
- Fan paving, lamps, planters and benches reach about 370 m; around the Landau house only the buildings were done.
- The two earlier looks (`?style=real`, `?style=gold`) show the new street, but their sun shadows still cover only the old area.
- The three-storey arcaded corner house in the photograph "Nizami, Rəsul Rza və Nigar Rəfibəyli küçələrinin kəsişməsi" was not modelled: it most likely stands one block south of no. 50, outside this strip.

## Whole city, first detail pass

- The detailed circle grew from 640 m to 1040 m. Landmarks there (Carpet Museum, Mugham Centre, Taza Pir, Presidential Administration, Flame Towers and others) are modelled one by one in `src/icons.js`; which side is the front was read off photographs with a known camera position (`data/photo-notes.md`). Their detail heights are estimates.
- Houses without a photograph take the typical style of their quarter (`data/quarters.json`), or of the nearest photographed quarter. They look like the area, not like the actual house. Some of the street photographs behind this are from 2015.

## Whole city from the air (December 2026)

Measured or mapped:
- Map radius is now about 2 km. Outlines and heights: OpenStreetMap and GlobalBuildingAtlas. Relief was cut again with the new coastline.
- Coast, piers and yacht harbour: OpenStreetMap, state of 2026-12-23.
- Roof colours, lawns and bare ground: Sentinel-2, 22 August and 11 October 2026. One satellite cell is 10 m, so a small roof takes a mix of itself and its surroundings.
- Trees: about 7,800 crowns with height from the Meta/WRI canopy map, 500 mapped trees. The pictures behind the canopy map are several years old; crowns where the 2026 satellite shows no green were dropped (about 430, including those that could not be moved off a street).
- Television tower: every part and height from OpenStreetMap (310 m).

Read off photographs (180 looked at, Wikimedia Commons; photo dates vary, some are ten years old): storeys, colours, windows and corner towers of about 140 more buildings in `data/facts-wikidata.json`; 84 floor counts were changed this way; they are read by eye, and a photo can be older than the house's present state. Metre heights follow from the floor count. Large blocks (over 3,700 m²) may be several houses under one outline; four of them carry the storeys and colour of the one house in the photograph (their heights agree with the atlas within 4 m). Where a photograph did not settle the storeys, only colour and windows were taken.

Estimated:
- About 3,300 young trees in parks: placed at random where the satellite shows green but the canopy map has no crown.
- Trees standing on a mapped carriageway were moved to the kerb (about 1,290).
- Shape details and minaret corners of the mosques, Mirvari café, Baku wheel (60 m) and parachute tower; the direction the wheel faces.
- Dəniz Mall: outline mapped; the eight-pointed plan, shells and glass were later rebuilt from the architects' published pictures (Chapman Taylor and others); small details are read by eye.
- Which side of a newly added house carries its gable, corner tower or minaret was chosen by rule (the edge or corner facing the street or junction), not checked against a photograph with a known camera position.
- Streets run to the edge of the map (`data/ring.json`, OpenStreetMap, 2026-12-23), but past about 1100 m they are drawn from a coarser map, and buildings there have no shops, balconies or street furniture.

Not used: Google Maps, Google Earth, Yandex and 2GIS imagery. Google's terms do not allow building a model from it.

Other sources checked: Panoramax (191 pictures, January 2020, not used), KartaView (nothing for this area).

`tools/satellite.mjs` joins these sources during `node tools/build.mjs`. `tools/aerial/` keeps the one-off scripts that prepared `satellite.json`, `canopy.json`, `coast.json` and `facts-wikidata.json`; they expect the raw downloads, which are not stored here.

## Landmarks checked from every side

- `src/civic.js`: Government House, opera, puppet theatre, National Drama, Song Theatre, Young Spectators' Theatre, Nizami cinema, Heydar Aliyev Palace, Wedding Palace, the front of İsmailiyyə and six houses of Neftchilar Avenue were rebuilt from frontal photographs found through Bing Images and Wikimedia Commons. The pictures were only looked at. Widths come from the map; heights are read in proportion to the width. Backs that no picture shows keep plain windows.
- Which side of the Heydar Aliyev Palace is the front follows from the mapped fountain in the east, the reflection in the night pictures and the ratio of width to height.
- The race paddock on Azadlıq Square (OpenStreetMap way 822375068) and one shape beside it are left out: they stand a few weeks a year. The second one is an inference. The satellite colour under them was replaced with the median of the paving around.
- Night lighting of these buildings follows night photographs, except the opera, for which none was found.
- `src/garlands.js`: the chandeliers over Nizami street. Size and height read off two photographs in proportion to the street; the spacing of 11 m and the first and last position are estimates.


## Pass of 23 December 2026: Maiden Tower, park, old town, shopping streets, courtyards

Pictures were only looked at, never traced or used as textures.

- Maiden Tower: plan and section by Don-kun, "Jungfrauenbastei.png", CC BY 3.0, https://commons.wikimedia.org/wiki/File:Jungfrauenbastei.png; text of icherisheher.gov.az, azer.com and Wikipedia.
- Seaside park: street photographs by geomapper69 on Mapillary (January 2015, CC BY-SA), stock aerials found through Bing Images. Evergreen crowns: Sentinel-2 scenes of February and December 2026 (green in winter); species split between pine, cypress and round evergreen is estimated.
- Square and car park before Dəniz Mall: live OpenStreetMap and aerials on alamy (2YEW219) and iStock (2169876696). The three lawns are placed by eye.
- Bakı İdman Sarayı: photograph on eventoffice.info.
- Qoşa Qala: front photograph on atelier-pummer.com; inner side and old town streets on Mapillary (31 January 2015). Tower positions of the north wall are mapped; heights are read by eye.
- Shirvanshahs' palace: portal measured against a visitor in a photograph (6.3 m wide, 10.3 m high); the palace height was lowered from 13 to 8 m above the upper court for the same reason. Murad gate: position mapped, size read against the wooden door. The roof of the dervish's tomb by eye.
- İslam Səfərli street: opened to walkers on 1 May 2026 (https://president.az/en/articles/view/72266); photographs on crossmedia.az, aztv.az and nocomment.az. Bed depth follows the measured gap between houses; counts and spacing are estimated.
- Planned pedestrian streets (Rəsul Rza, Xaqani, Yusif Məmmədəliyev, Topçubaşov, Tolstoy): decision reported on 20 May 2026 (https://report.az/infrastruktur/bakida-daha-bir-nece-merkezi-kuce-piyadalasdirilir); no report of completion found, so they follow OpenStreetMap.
- Courtyards: 96 buildings with inner rings from live OpenStreetMap (`tools/courtyards.mjs`). Before, blocks outside the centre were drawn solid.
- Xaqani garden and the pedestrian parts of Rəsul Rza, Qoqol and Xaqani streets: photographs of 14 September 2024 (https://president.az/en/articles/view/66836, https://www.azernews.az/nation/231231.html, https://www.trend.az/azerbaijan/society/3945010.html). Outlines of the planted islands are from OpenStreetMap; kerbs, posts, lamps and benches are placed by rule.
- Rəsulzadə street: photograph at No. 4 on dreamstime.com; the place was confirmed by the mapped café on the corner. The figure of the paving is simplified.
- Removed as outdated: 294 unnamed outlines in cleared sites inside mapped parks (eight or more together, where the August satellite sees plants), and 118 in the middle of mapped streets.

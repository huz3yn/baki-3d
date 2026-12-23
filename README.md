# Bakı 3D

Bakının mərkəzinin həqiqi xəritə məlumatından qurulmuş 3D modeli. Brauzerdə işləyir (Three.js), rəsm üslubundadır, gecə-gündüz dövrü var. Hələ hazırlanır.

A 3D model of central Baku built from real map data. It runs in the browser (Three.js), has a painted look and a day and night cycle. Work in progress.

## İşə salmaq / Run

Node.js lazımdır. Node.js is required.

```
npm install
npm run dev
```

Sonra http://localhost:5199/ ünvanını aç. Then open http://localhost:5199/.

`npm run data` xəritə faylını (`public/city.json`) `data/` qovluğundan yenidən yığır. It rebuilds the map file from `data/`.

## Məlumat və lisenziyalar / Data and licences

| Mənbə / Source | Lisenziya / Licence |
|---|---|
| © OpenStreetMap contributors | ODbL |
| GlobalBuildingAtlas, building heights | CC BY-NC 4.0 |
| Meta / WRI Canopy Height | CC BY 4.0 |
| SRTM, NASA / USGS | public domain |
| Copernicus Sentinel-2, 2026 | contains modified Copernicus Sentinel data |

Bina hündürlükləri yalnız qeyri-kommersiya istifadəsi üçündür. Building heights are for non-commercial use only.

Hansı hissənin ölçülmüş, hansının təxmini olduğu [sources.md](sources.md) faylındadır. What is measured and what is estimated is listed in [sources.md](sources.md).

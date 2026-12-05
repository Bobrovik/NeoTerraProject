# Planet

The planet page is the monitoring view at `/planet`. `PlanetPage` composes the globe, the HUD, and the side column. The globe itself is `GlobeView` in `src/3d/GlobeView.tsx`.

![Planet page. The globe, planetary status, intelligence list, layer toggles, and Aurora are visible. Clouds are on. Music is stopped.](../assets/screenshots/planet.png)

*Planet route after the lazy view finished loading. Captured from the local dev server. Feed numbers on the left are whatever the forwards returned at that moment. They are not part of the source code.*

## Purpose

Show Earth, the demo cities, and published layers on one frame. The frame is a research display. It does not forecast, and it does not invent a world total from national rows.

## What is on the frame

- Equirectangular satellite imagery from `public/textures/earth/`, on the same latitude and longitude mapping as the country borders.
- A day/night boundary from the subsolar point. `src/domain/solar-position.ts` uses UTC, Earth’s obliquity, and Greenwich sidereal time. Night illumination is `earth-lights.png`, masked to land and to the night side. `earth-night.jpg` is in the texture folder and is not the light source.
- A cloud shell that uses the same subsolar direction and fades on the night side. Clouds are a visual shell, not a data layer. The legend can turn them off.
- Illustrative LEO, MEO, and GEO satellites in the same Three.js scene, with thin orbital paths. Decorative orbital rings, degree ticks, the sweep line, and the surface graticule are not drawn.
- An asymmetric trace on the top and upper-right border of the Earth frame. The trace does not cross the globe.
- Music along the bottom of the frame. Tracks are `planetPlaylist` in `src/features/planet/planet-playlist.ts`, files in `public/audio/`. Playback starts only after the control is used. The audio element stays mounted while layers change.

The header emblem is `public/models/logo.glb`. On the planet route it sits in front of an orbital halo. The file is Draco-compressed and is decoded on the main thread because the Draco worker does not return the mesh. The logo and the music control stay outside the globe canvas.

## Layers

`PlanetLayers` toggles feeds. Extra layers default off.

| Layer | Data | Rule |
| --- | --- | --- |
| Flags and cities | Demo snapshot | Gold marks. Selecting one can open the city |
| Conflicts | UCDP candidate points through `/ucdp-feed` | Country-only precision is not drawn |
| Forest | World Bank national percent | Not a stand map. JRC and Hansen rasters are not loaded |
| Freshwater | National series | Per person is not a stock |
| Minerals | USGS major nonfuel deposits, OFR 2005-1294 | Locations through 2009. Not reserves or mine status. Oil and gas are not in that file |
| Population | World Bank national rows | Rows are not added into a world total |
| Air traffic | OpenSky `/states/all` through `/opensky-feed` | A missing position is not drawn. A missing heading is not shown as a number. The layer does not invent a military class |

Air-traffic markers coast only for the poll interval, using the last reported speed and heading. That coast is kept separate from the stored fixes. The trail is those fixes inside a 5, 15, or 30 minute window. Markers are smaller when the camera is far from the globe. Anonymous worldwide requests cost 4 of 400 daily credits, so the poll interval is 25 seconds and slows when few credits remain. ADS-B Exchange is not used. adsb.fi public queries cover at most 250 nautical miles and are not merged into the global layer.

## Status, intelligence, and clocks

`usePlanetaryStatus` reads World Bank world aggregates (`WLD`) and NOAA Mauna Loa CO₂. The cache key inside `future-city.planet-feeds.v1` is `planetary-status`. A request is sent again 60 seconds after the attempt finishes. Indicators without a series show `UNKNOWN`. Opening an indicator shows a canvas-centered detail. Population and conflict details reuse country borders, national population shades, and UCDP points.

`useIntelligenceFeed` fetches the whitelist in `src/domain/intelligence-sources.ts` through `/intelligence-feed/:sourceId`. Items are classified locally, deduped by link, and stored in `future-city.intelligence-feed.v1`. Retrieval time is stored separately from publication time.

WORLD TIME is a top-center control, not a row inside Planetary Status. It opens clocks for a fixed city list. Each clock uses that city’s IANA zone through `Intl`. No clock request is sent. Daylight saving stays in the zone data.

## HUD geometry

`src/features/planet/hud-contour.ts` builds the brand frame. The long line leaves the end of the last rise. The monitoring frame uses `public/textures/planet/hud-circuit.svg`, an original schematic. The note beside that file records the origin. Planet-local cut corners and circuit traces are not the same geometry as the rectangular panels on other routes.

## Dependencies

Three.js r186, `@react-three/fiber`, `@react-three/drei`, and the Vite forwards in `vite.config.ts`. The page does not call OpenSky, UCDP, World Bank, NOAA, or the RSS hosts directly from the browser.

## Related

- [Explore the planet](../workflows/explore-planet.md)
- [Feed forwards](../configuration/vite-feeds.md)
- [3D module](../modules/three.md)

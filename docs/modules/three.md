# 3D

`src/3d` turns records into meshes. It does not own the catalog.

## Globe

`GlobeView` is the planet canvas. `EarthSurface` is the shader: day texture, `earth-lights.png` at night, and the cloud shell. The smoothstep edges for daylight, city lights, and twilight live in that shader. Changing them changes the terminator. Do not add a debug view unless a task asks for one.

`earth-geometry.ts` maps longitude and latitude to the sphere the borders use. Country borders, names, and markers stay on the vector overlay.

`AircraftLayer` draws OpenSky positions. Coasting is computed in `src/domain/aircraft.ts` and passed in. The layer does not invent a heading.

`SatelliteLayer` draws the illustrative LEO, MEO, and GEO samples from `satellite-tracking.ts`.

## City

`CityScene` draws boxes, cylinders, roads, and flow lines. `resolveFlowSegments` chooses the segments. Selection comes from the route, not from a second store inside the canvas.

The system diagram is not in this folder. It is SVG in the systems feature.

## What stays outside the canvas

The header logo is `PlanetLogo` in the feature folder, mounted by the shell. Planet music is `PlanetMusic`. Both sit in the DOM so a layer toggle does not reload the GLB or the audio element.

## Libraries

`three` 0.186.1, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9. The city map is MapLibre GL 6.15.0 and is not a Three.js view. Its worker is packaged by `mapLibreWorker()` in `vite.config.ts`.

## Related

- [Planet](../core-systems/planet.md)
- [City model](../core-systems/city.md)

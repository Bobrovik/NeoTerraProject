# Feed forwards

`vite.config.ts` installs forwards for `server` and `preview`. A static host without these forwards cannot read UCDP, OpenSky, World Bank, NOAA, or the intelligence whitelist from the browser, because those calls are written against the local paths.

| Browser path | Upstream | Rewrite |
| --- | --- | --- |
| `/ucdp-feed` | `https://ucdp.uu.se` | Strip the prefix |
| `/opensky-feed` | `https://opensky-network.org` | Prefix becomes `/api` |
| `/world-bank-feed` | `https://api.worldbank.org` | Strip the prefix |
| `/noaa-co2-feed` | `https://gml.noaa.gov` | Strip the prefix |
| `/intelligence-feed/:sourceId` | The `feedUrl` of that id in `intelligence-sources.ts` | Middleware, not `server.proxy` |

An unknown intelligence id returns HTTP 404 and the text `Unknown intelligence source`. A failed fetch returns HTTP 502. The middleware sends `Accept` for RSS, Atom, XML, and JSON, and a `User-Agent` of `FutureCity/0.1 (research RSS reader; NeoTerraProject)`.

`/maplibre-gl-worker.cjs` is served by `mapLibreWorker()` in dev, preview, and the production bundle. It is the MapLibre worker with the ESM export stripped so the city map can start.

OpenSky anonymous worldwide requests spend 4 of 400 daily credits. The aircraft hook, not the proxy, chooses the 25 second interval.

## Related

- [Planet](../core-systems/planet.md)
- [Troubleshooting](../troubleshooting/common-issues.md)

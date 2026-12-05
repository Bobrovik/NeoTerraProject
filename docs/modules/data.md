# Data

`src/data` loads the demo snapshot, reads and writes browser keys, and adapts remote feeds. It does not choose what a page draws.

## Demo snapshot

`src/data/demo` exports `demoCatalogSource`. `load` runs the integrity check and returns `records.ts`. `CatalogProvider` calls that once. Pages use the context value.

Do not import `records.ts` from a feature to bypass the provider. A test may import it.

## Storage adapters

Each adapter owns one key and one parser. A write that fails validation does not replace the previous value. Adapters do not read each other's keys.

| Adapter | Key |
| --- | --- |
| `layout-storage.ts` | `future-city.layouts.v1` |
| City project import and export | `future-city-project` version 1, a downloaded file, not a storage key |
| `planet` feed cache | `future-city.planet-feeds.v1` |
| `intelligence-feed-storage.ts` | `future-city.intelligence-feed.v1` |
| `resource-catalog-storage.ts` | `future-city.resource-catalog.v1` |
| Settings | `future-city.settings.v1` |
| `quantity-library-storage.ts` | `future-city.quantity-library.v1` |

`readResourceCatalog` passes `{ resourceIds: builtinResourceIds }` so produces and uses links may cite a built-in resource id that is not in the file.

## Feeds

| Module | Upstream through Vite |
| --- | --- |
| `world-bank.ts`, `world-bank-world.ts` | `/world-bank-feed` |
| `noaa-co2.ts` | `/noaa-co2-feed` |
| UCDP loader | `/ucdp-feed` |
| `opensky-feed.ts` | `/opensky-feed` |
| `intelligence-feed.ts` | `/intelligence-feed/:sourceId` |

Loaders return the parsed series or an error the page can show. They do not invent a number when the body is missing. Status caching and the 60 second retry live with the planet hooks, not in a shared job runner.

## Related

- [Browser storage](../configuration/browser-storage.md)
- [Feed forwards](../configuration/vite-feeds.md)

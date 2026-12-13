# Browser storage

Five browser stores and one settings record. None is a server database. Keys are independent. A catalog write must not change a layout key, and a layout write must not change a catalog key.

| Key | Version | Contents |
| --- | --- | --- |
| `future-city.layouts.v1` | Writes 2. Reads 1 or 2 | City drafts and user cities |
| `future-city.planet-feeds.v1` | 1 | Cached planet feeds, including `planetary-status` |
| `future-city.intelligence-feed.v1` | 1 | Intelligence items and per-source retrieval status |
| `future-city.resource-catalog.v1` | 1 | `{ version, cards, links, overrides? }` |
| `future-city.settings.v1` | 1 | `{ version, language }` with `en` or `ru` |
| `future-city.quantity-library.v1` | 1 | User properties, quantities, and units |

The city project file is a download named as `future-city-project` version 1. It is not one of these keys.

## Parse rules

- A missing catalog key is an empty catalog. A missing quantity library is an empty user library. A missing settings file is English and is not overwritten until the user chooses a language.
- A corrupt file or an unknown version is left in place and is not treated as empty.
- The layout parser rejects unknown shapes. Catalog cards do not belong in `future-city.layouts.v1`. Optional `waterSources`, `reservoirs`, `waterDistribution`, `resourceDemands`, `resourceConsumption`, `populations`, and `productionProcesses` are omitted when a city has none. An older draft without those lists still loads. A distribution record may name a reservoir and still omit every quantity. A demand record may name an object and still omit every quantity.
- Missing numbers stay absent. Do not store a missing number as zero.
- Built-in quantity definitions and built-in resource cards are code. They are not copied into these keys on startup.

## Overrides

`overrides` on the resource catalog is a list of partial patches. A key present on the patch replaces that field of the built-in. A key absent on the patch keeps the built-in value. Removing the patch restores the built-in. A user card with the same id is stored in `cards` and is not converted into a patch.

## Related

- [Data flow](../architecture/data-flow.md)
- [Resource catalog](../core-systems/resource-catalog.md)

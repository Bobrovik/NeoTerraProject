# Domain

`src/domain` is the layer tests can import without a browser. Modules here do not render. Geometry helpers that already import Three.js are the exception recorded in `AGENTS.md`.

## City snapshot

`types.ts` defines `City`, `CityObject`, `CitySystem`, `Road`, `ResourceType`, `ResourceFlow`, `CatalogDocument`, `ProjectTask`, and `ReliabilityStatus`.

`integrity.ts` fails a snapshot whose ids do not resolve. `npm test` includes that check for the demo file. Adding a demo city or object without matching ids fails the test.

`search.ts` exports `searchCatalog(snapshot, rawQuery)`. It searches the city snapshot, not resource cards.

`system-graph.ts` exports `buildSystemGraph(snapshot, systemId)` for the SVG system page.

`balance.ts` exports `calculateEnergyBalance`. Callers in the city energy panel pass the energy records. Do not fold catalog measurements into this function unless a task says to. `resource-solver.ts` exports `resolveResourceBalance`. Its only entry calls `calculateEnergyBalance` for `resource:electricity`. Other resource ids, including potable water, return `unsupported`. `water-treatment.ts` exports `calculateWaterTreatment`. That function is not the electricity balance and is not registered. `water-storage.ts` exports `reportWaterSource` and `calculateReservoirStock` for `resource:water.surface-freshwater`. Those functions are separate from treatment and are not registered. Optional `waterSources` and `reservoirs` on a city draft store only values that were entered. `water-distribution.ts` exports `calculateWaterDistribution` and `reportCityDistribution`. The city report reads the reservoir outflow that left the basin. Optional `waterDistribution` may name that reservoir and still omit every quantity. It is not registered. `resource-economy.ts` exports `allocateResource` and `reportCitySurfaceEconomy`. Allocation uses delivered surface freshwater and does not change the distribution or reservoir result. Actual consumption is stored separately. Optional `resourceDemands` and `resourceConsumption` may name an object and still omit every quantity. Optional `populations` may name a residential building and omit the headcount. `prepareDemand` fills a missing request from that headcount only when a per-person quantity and a matching interval are stored. `production.ts` exports `calculateProduction` and `setProductionProcess`. A process is optional on a workshop or a production facility. Potential and actual output stay separate, and the result is not connected to the electricity, treatment, reservoir, or allocation reports. `resource-dashboard.ts` exports `presentResourceDashboard` and `assessConservation`. It reads the existing electricity and surface-freshwater reports and does not write a draft. A missing accounting term stays incomplete. The operating model, and the line between what is implemented and what is still conceptual, is the resource-based economy section of `docs/city-development/resource-system.md`.

`geo.ts` and the city placement helpers convert WGS84 and local meters. The map click path uses those functions rather than a second formula in the component.

## Resource catalog

`resource-catalog.ts` is the versioned parser. `resourceCatalogVersion` is `1`. `parseResourceCatalog(value, context)` returns a result object. Callers branch on success. They do not catch a throw for a bad file. Storage leaves a bad file untouched when parse fails.

`catalog-message.ts` is the closed set of failure codes. UI maps codes to English and Russian sentences. A new failure needs a code and both dictionaries. The Russian dictionary is typed as `Record<keyof typeof en, string>`, so a missing Russian key does not typecheck.

`resource-catalog-form.ts` holds `CardDraft`, `createCardDraft`, `cardToDraft`, and `applyCardDraft`. Empty numeric fields stay `null` or omitted. `applyCardDraft` rebuilds a catalog from the cards it was given. A built-in save must not write that presented catalog back as the user file. `CatalogCardPage` diffs against the built-in and calls `saveBuiltinOverride` instead.

`resource-catalog-view.ts` exports `listCatalogCards` and `CatalogListQuery`.

`resource-network.ts` exports `inspectResourceNetwork`, `resourceNetwork`, `addCatalogLink`, `removeCatalogLink`, and `linkEnds`.

## Civilization library

`civilization-taxonomy.ts` exports `civilizationTaxonomy`, `taxonomyCategory`, and `taxonomyLabel`. Category ids are stable. Labels are looked up. They are not parsed back into ids.

`civilization-resources.ts` exports `builtinResources`, `builtinResourceIds`, `builtinToCard`, and `builtinCatalogLinks`.

`civilization-catalog.ts` exports `presentResourceCatalog`, `saveBuiltinOverride`, `clearBuiltinOverride`, `builtinPatchFromCard`, and `validateBuiltinLibrary`.

## Planet calculations

| Module | Export to know |
| --- | --- |
| `solar-position.ts` | Subsolar point for the Earth shader |
| `world-clock.ts` | Fixed city list and `Intl` zones |
| `aircraft.ts` | Coasting and trail window |
| `planet-feed.ts` | Feed shapes shared by loaders |
| `planet-status.ts` | Indicator ids and `UNKNOWN` |
| `intelligence-sources.ts` | Whitelist. The Vite proxy looks up a source by id |
| `intelligence-feed.ts` | Parse, classify, and dedupe |
| `satellite-tracking.ts` | Illustrative orbit samples |

## Quantity

See [Quantity library](../core-systems/quantity-library.md). The folder is the implementation. Card pages call it. They do not reimplement conversion.

## Related

- [Data](data.md)
- [Resource catalog](../core-systems/resource-catalog.md)

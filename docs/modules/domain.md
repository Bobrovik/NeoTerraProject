# Domain

`src/domain` is the layer tests can import without a browser. Modules here do not render. Geometry helpers that already import Three.js are the exception recorded in `AGENTS.md`.

## City snapshot

`types.ts` defines `City`, `CityObject`, `CitySystem`, `Road`, `ResourceType`, `ResourceFlow`, `CatalogDocument`, `ProjectTask`, and `ReliabilityStatus`.

`integrity.ts` fails a snapshot whose ids do not resolve. `npm test` includes that check for the demo file. Adding a demo city or object without matching ids fails the test.

`search.ts` exports `searchCatalog(snapshot, rawQuery)`. It searches the city snapshot, not resource cards.

`system-graph.ts` exports `buildSystemGraph(snapshot, systemId)` for the SVG system page.

`balance.ts` exports `calculateEnergyBalance`. Callers in the city energy panel pass the energy records. Do not fold catalog measurements into this function unless a task says to.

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

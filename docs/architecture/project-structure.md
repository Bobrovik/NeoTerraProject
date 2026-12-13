# Project structure

```text
src/
  main.tsx          browser entry
  app/              router, shell, product config
  domain/           types and pure functions
  data/             demo snapshot, storage, feed adapters
  features/         pages
  3d/               Three.js scenes
  shared/           controls, i18n, search, styles
public/
  models/logo.glb   header emblem, Draco-compressed
  textures/earth/   globe imagery and SOURCES.txt
  textures/planet/  HUD schematic
  audio/            planet playlist files
docs/               this manual and earlier notes
```

## Domain files that carry a subsystem

| File | Role |
| --- | --- |
| `types.ts` | City, object, system, flow, road, document, task |
| `integrity.ts` | Demo snapshot references must resolve |
| `search.ts` | `searchCatalog` over the city snapshot |
| `system-graph.ts` | SVG layout for one system |
| `balance.ts` | `calculateEnergyBalance` for the energy display |
| `resource-solver.ts` | Electricity-only lookup. Other resource ids are unsupported |
| `water-treatment.ts` | Explicit potable-water treatment account. Not registered and not stored on a draft |
| `water-storage.ts` | Surface-freshwater source availability and reservoir stock. Optional draft fields. Not registered |
| `water-distribution.ts` | Surface-freshwater distribution from a reservoir. Optional draft field. Not registered |
| `resource-economy.ts` | Demand, priority allocation, actual consumption, and an optional residential headcount. Not registered |
| `production.ts` | One optional production process. It does not feed electricity, treatment, storage, or allocation |
| `resource-dashboard.ts` | Read-only city economy report. It does not allocate |
| `resource-catalog.ts` | Card parser, version 1 |
| `resource-catalog-form.ts` | Draft to card |
| `resource-catalog-view.ts` | List filters |
| `resource-network.ts` | Produces and uses graph, link add and remove |
| `civilization-taxonomy.ts` | Stable category ids and English and Russian labels |
| `civilization-resources.ts` | Built-in resource records and their links |
| `civilization-catalog.ts` | Merge built-ins with the stored file and overrides |
| `quantity/` | Dimensions, units, conversion |
| `planet-feed.ts`, `aircraft.ts`, `solar-position.ts`, `world-clock.ts` | Planet calculations |
| `intelligence-sources.ts`, `intelligence-feed.ts` | Whitelist and local classification |

## Feature folders

`home`, `planet`, `city`, `objects`, `systems`, `catalog`, `documents`, `tasks`, `about`, `not-found`.

Planet and city pages are `React.lazy` in the router so the home page does not download Three.js.

## Tests

Tests sit beside the module as `*.test.ts`. Vitest includes `src/**/*.test.ts` and uses the Node environment. There is no browser test runner in `package.json`.

The built-in civilization library has no `civilization-catalog.test.ts` in the tree. `validateBuiltinLibrary` exists and is the check that function is written to perform. Treat the library as source that has not had that dedicated test file added yet.

## Related

- [Domain module](../modules/domain.md)
- [Build](../development/build-process.md)

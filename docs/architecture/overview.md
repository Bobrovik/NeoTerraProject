# Architecture overview

Future City is one React 19 application. Vite builds it. There is no application server. Third-party feeds are read in development and preview through Vite forwards.

## Layers

![The six boxes are the shell, features, 3D, domain, data, and browser storage.](../assets/diagrams/layers.svg)

| Layer | Path | Responsibility |
| --- | --- | --- |
| Shell | `src/app`, `src/shared` | Routes, header, language, search, status |
| Features | `src/features` | Pages and forms. They do not keep a second copy of a building |
| 3D | `src/3d` | Globe, Earth shader, city meshes, flow lines |
| Domain | `src/domain` | Types and pure functions. React and Three.js stay out of this layer except geometry modules that already import Three |
| Data | `src/data` | Demo records, `localStorage` adapters, feed parsers |

`src/main.tsx` is the only entry that mounts the tree.

## Two models that must stay apart

```mermaid
flowchart LR
  subgraph city [City snapshot]
    RT[ResourceType]
    RF[ResourceFlow]
    CO[CityObject]
  end
  subgraph cards [Universal catalog]
    CC[CatalogCard]
    CL[CatalogLink]
  end
  RT --- RF
  RF --- CO
  CC --- CL
```

`ResourceType` and `ResourceFlow` live in `src/domain/types.ts`. They describe a named flow inside one city system. A road is not a pipe. A flow is not a distribution network.

`CatalogCard` lives in `src/domain/resource-catalog.ts`. A card has no city id. A later city instance may point at a card and keep its own location and stock. That instance type is not implemented. Do not document it as a feature.

## Certainty

`ReliabilityStatus` on city records is `verified`, `engineering-fact`, `fresco-principle`, `hypothesis`, or `demo`. Demo cities stay `demo` unless a source says otherwise.

Scientific verification on a catalog card is a different field: `unverified`, `partially-verified`, or `verified`. Card status `draft | verified | archived` is editorial status, not that science field.

## Earlier note

[Architecture sketch](../ARCHITECTURE.md) describes the first four layers and says there is no localization library. That sentence is out of date. Catalog copy comes from `src/shared/i18n`. City and planet copy is still English in the components.

## Related

- [Project structure](project-structure.md)
- [Lifecycle](application-lifecycle.md)
- [Data flow](data-flow.md)

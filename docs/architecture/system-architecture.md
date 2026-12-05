# Systems

The running application is these systems. They share the shell and the idea of a stable id. They do not share a store.

```mermaid
flowchart TB
  Shell[App shell]
  Planet[Planet monitoring]
  City[City layout]
  Catalog[Resource catalog]
  Quantity[Quantity library]
  Docs[Documents and tasks]
  Shell --> Planet
  Shell --> City
  Shell --> Catalog
  Shell --> Docs
  Catalog --> Quantity
  Planet --> City
```

The planet globe can open a city. The catalog does not read the city layout file. The city energy display does not read catalog cards.

## Planet

`PlanetPage` is one monitoring frame and a right column. The left edge holds planetary status, the intelligence feed, and the conflict plot. The right column holds layers, cities, and the selected object. Music sits along the bottom of the Earth frame and stays mounted when layers change.

Details are in [Planet](../core-systems/planet.md).

## City

A city has objects in local meters, Y up, roads, and optional systems. Viewer and editor share `CityLayout`. The editor adds layout tools, the Systems tab, and the inspector.

Details are in [City model](../core-systems/city.md).

## Resource catalog

Cards, produces and uses links, related and depends-on links, and a code library of built-in resources. The list and the card page show the merged catalog. The network page reads the stored user file so the built-in library does not fill the graph with unconnected warnings.

Details are in [Resource catalog](../core-systems/resource-catalog.md).

## Quantity library

Built-in dimensions and units are code. User definitions are `future-city.quantity-library.v1`. A card measurement may cite a property and a unit. A missing number stays `null`.

Details are in [Quantity library](../core-systems/quantity-library.md).

## Documents and tasks

Documents and the seeded tasks are records in the demo snapshot. New tasks live in `CatalogProvider` state for the session.

Details are in [Documents and tasks](../core-systems/documents-and-tasks.md).

## Shell

`AppShell` uses the planet terminal palette on every route: the same header emblem, cyan line, and dark grid. Page layouts stay their own. Cards, forms, and dialogs outside the planet frame use the shared panel fill and cyan edge. Tokens are in `src/shared/styles/tokens.css`.

The brand contour is measured from the emblem and the title. Its last rise ends before the first navigation link. The emblem stays at the left of the brand zone. Search and the online mark stay on the right. On catalog routes the search field shrinks so the language switch fits.

## Related

- [Data flow](data-flow.md)
- [Routes](../reference/routes.md)

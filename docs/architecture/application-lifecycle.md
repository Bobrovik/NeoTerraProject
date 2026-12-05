# Application lifecycle

## Startup

```mermaid
sequenceDiagram
  participant HTML as index.html
  participant Main as main.tsx
  participant Lang as LanguageProvider
  participant Cat as CatalogProvider
  participant Router as RouterProvider
  HTML->>Main: div#root
  Main->>Lang: read settings key
  Main->>Cat: demoCatalogSource.load
  Cat->>Cat: check integrity
  Main->>Router: AppShell and routes
```

`index.html` has one `div#root`. If that element is missing, `main.tsx` throws `Root element was not found.`

`demoCatalogSource` checks referential integrity and returns the records in `src/data/demo/records.ts`. Pages read that snapshot from context. They do not import the demo file to render a city.

Strict Mode is on. Effects that fetch may run, abort, and run again. A first planetary-status or intelligence request can end with status 0 for that reason. The next attempt is the one that fills the cache.

## Route load

`AppShell` is the parent route. It draws the header, breadcrumbs, and the outlet.

`PlanetPage` and `CityLayout` are lazy. `Suspense` shows `LoadingState` with the label `Loading view…`. Opening a system route unmounts the city canvas because the system page is a sibling, not a child of `CityLayout`. The object inspector is a child route, so choosing another object keeps the WebGL context.

## Leaving a page

City edits write `future-city.layouts.v1` through the layout parser. Catalog saves write `future-city.resource-catalog.v1` through `parseResourceCatalog`. Closing the tab keeps those keys. Refreshing the page reloads the demo snapshot from code and the drafts from the browser.

Reset city drops the draft for that city and shows the demo records again. Demo ids are not overwritten by an imported project file. An import of a demo city becomes `city:${stem}-imported`.

## Related

- [Setup](../getting-started/setup.md)
- [Data flow](data-flow.md)

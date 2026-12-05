# Data flow

## City snapshot

```mermaid
flowchart LR
  Records["src/data/demo/records.ts"]
  Source[demoCatalogSource]
  Provider[CatalogProvider]
  Pages[City planet documents tasks]
  Records --> Source --> Provider --> Pages
  Layout["future-city.layouts.v1"] --> Pages
```

`CatalogSource.load()` returns a `CatalogSnapshot`. The only source wired at startup is `demoCatalogSource`. User cities and moved objects come from the layout file and overlay that snapshot in the city feature. The demo file on disk is not rewritten by the editor.

## Resource catalog

```mermaid
flowchart TB
  Key["future-city.resource-catalog.v1"]
  Parse[parseResourceCatalog]
  Builtins[builtinResources in code]
  Merge[presentResourceCatalog]
  List[Catalog list and card page]
  Network[Catalog network page]
  Key --> Parse
  Parse --> Merge
  Builtins --> Merge
  Merge --> List
  Parse --> Network
```

`readResourceCatalog` passes `builtinResourceIds` into the parser so a user link may name a built-in resource that is not stored in the file. The first read with no key is an empty catalog. A corrupt file or an unknown version is left in place and is not treated as empty.

`presentResourceCatalog` skips a built-in when a user card has the same id, applies an override patch when one exists, appends user cards unchanged, then appends built-in links whose ends exist, then user links.

Saving a built-in writes `saveBuiltinOverride` on the stored catalog. Saving a user card writes the user cards and keeps overrides. Deleting a built-in is hidden. **Restore built-in record** calls `clearBuiltinOverride`.

## Planet feeds

Status, conflicts, forests, freshwater, population, minerals, and aircraft each have a loader under `src/data`. Status and intelligence are cached and requested again 60 seconds after an attempt finishes. Aircraft polls OpenSky on a 25 second interval and slows when few daily credits remain.

The globe does not sum national population rows into a world total. Indicators without a series show `UNKNOWN`.

## Quantities

A measurement stores a value, a unit, and optional bounds. Changing to a compatible unit converts the number through the dimension model. An incompatible unit is not offered. User definitions are validated before they are stored. Built-in definitions are not written into the user file.

## Related

- [Browser storage](../configuration/browser-storage.md)
- [Resource catalog](../core-systems/resource-catalog.md)

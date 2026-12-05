# Future City

Future City is the product name of NeoTerraProject (`package.json` name `future-city`). It is a browser research model of a resource-based city and a planet. It is not a simulation, and the demonstration cities are not construction proposals.

This manual describes the application as it is implemented. Older notes under [Earlier notes](ARCHITECTURE.md) were written before the resource catalog, planet feeds, and shell palette. Where they disagree with this manual, the source code and this manual are the current description.

## Start here

- [Introduction](getting-started/introduction.md) — what the application contains.
- [Installation](getting-started/installation.md) — Node 22, install, and the dev server.
- [Architecture](architecture/overview.md) — layers and the two catalogs.
- [Planet](core-systems/planet.md), [City](core-systems/city.md), and [Resource catalog](core-systems/resource-catalog.md).

## How the program is put together

```mermaid
flowchart TB
  subgraph shell [Browser shell]
    Main["src/main.tsx"]
    Router["src/app/router.tsx"]
    Shell["AppShell"]
  end
  subgraph features [Pages]
    Planet[Planet]
    City[City viewer and editor]
    Catalog[Resource catalog]
  end
  subgraph pure [Pure and stored data]
    Domain["src/domain"]
    Demo["Demo CatalogSnapshot"]
    Browser["localStorage keys"]
  end
  Main --> Router --> Shell
  Shell --> Planet
  Shell --> City
  Shell --> Catalog
  Planet --> Domain
  City --> Domain
  Catalog --> Domain
  Domain --> Demo
  Catalog --> Browser
  City --> Browser
  Planet --> Browser
```

![Application layers](assets/diagrams/layers.svg)

![Home page with the shared header, Aurora, and Meridian.](assets/screenshots/home.png)

The shell draws the same header on every route. Page layouts stay their own. City placement, planet feeds, and catalog cards do not share one file.

## Reading this manual

Pages name the source file and the symbol they describe. A missing number in the product stays absent. The manual does not fill that gap with an example value.

!!! note "Documentation server"
    The site is MkDocs Material. Install and serve it with the steps in [This manual](development/documentation.md). That toolchain is not part of `npm run build`.

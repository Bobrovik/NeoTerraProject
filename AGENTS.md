# NeoTerraProject

## Project Overview

NeoTerraProject (package `future-city`, product name Future City) is a browser research model of a resource-based city and planet. It connects planetary resource layers, city layouts, objects, systems, documents, and tasks. The city and planet interface is English. The resource catalog interface can be shown in English or Russian; English is the default. One id is meant to identify the same thing in the mesh, the inspector, a system membership, and a flow endpoint.

## Architecture

Layers:

- `src/domain` — types and pure functions. No React or Three.js except where a module already imports Three for geometry.
- `src/data` — demo records, catalog loading, `localStorage`, and remote feed adapters.
- `src/features` — pages and forms.
- `src/3d` — city and globe scenes.
- `src/shared` — controls, status, search, breadcrumbs.
- `src/app` — shell, router, config.

The in-memory catalog (`CatalogSnapshot`) is cities, object categories, city objects, resource types, systems, flows, roads, documents, and tasks. The resource/source/consumer card catalog is a separate domain model in `src/domain/resource-catalog.ts`. Its browser adapter is `src/data/resource-catalog-storage.ts`. List filtering and sorting live in `src/domain/resource-catalog-view.ts`. The form draft is converted by `src/domain/resource-catalog-form.ts`. Physical dimensions, quantities, units, and property definitions are pure functions in `src/domain/quantity`. User definitions are stored by `src/data/quantity-library-storage.ts`. Relationship queries, integrity notices, and link add/remove live in `src/domain/resource-network.ts`. Pages: `src/features/catalog/CatalogPage.tsx`, `src/features/catalog/CatalogCardPage.tsx`, and `src/features/catalog/CatalogNetworkPage.tsx`.

## Routing

Router: `src/app/router.tsx`. Shell: `src/app/AppShell.tsx`.

- `/` Home
- `/planet` Planet
- `/catalog` resource, source, and consumer cards
- `/catalog/network` graph and list of produces and uses connections
- `/catalog/new` and `/catalog/:cardId` create, view, and edit one card
- `/cities/:cityId` city viewer, plus `objects/:objectId`
- `/cities/:cityId/systems/:systemId`
- `/editor` and `/editor/:cityId` city editor, plus object routes
- `/documents` and `/documents/:documentId`
- `/tasks`
- `/about`

Viewer and editor share `CityLayout`. The viewer does not render the Systems tab, layout tools, or the right inspector.

## Data Model

Defined in `src/domain/types.ts`.

- `City`, `CityObject`, `CitySystem`, `Road` are city-scoped. Object placement is local meters, Y-up.
- `ResourceType` is a named unit and color. `ResourceFlow` links two objects inside one system and may carry quantity, unit, interval, capacity, and loss. A flow is not a distribution network. A road is not a pipe.
- `Metric` on a city object is a display string plus reliability, not a numeric quantity.
- `ReliabilityStatus`: `verified`, `engineering-fact`, `fresco-principle`, `hypothesis`, `demo`.
- `CatalogDocument` and `ProjectTask` link back to city, object, or system ids.

Demo cities Aurora (`city:aurora`) and Meridian (`city:meridian`) stay in the demo snapshot. They do not receive automatic rates or tutorial writes.

Resource catalog cards are universal records, not city objects and not instances placed in a city. One card has `kind`: `resource`, `source`, or `consumer`. A source and a consumer are separate cards today. A later city instance may both produce and consume; that does not require a new card kind now. Shared fields include status, scarcity, and priority. Scarcity is a supply classification. It is separate from physical abundance, total reserves, recoverable reserves, and supply deficit. Those accounts are optional measurements. A missing number is `null`. A card does not store a city id, a region id, or a region label. A saved file that still has those fields is read, and the next save omits them. Measurements inside an old regional record stay. The place names do not.

A characteristic is a property definition plus one or more measurements. Property definitions, physical quantities, and units live in `src/domain/quantity`. A dimension is seven integer exponents: mass `M`, length `L`, time `T`, electric current `I`, thermodynamic temperature `Θ` (stored as `Th`), amount of substance `N`, and luminous intensity `J`. The zero dimension is the dimensionless quantity `1`. A quantity is not a unit. An affine unit converts to the coherent unit of the same dimension by `factor * value + offset`. A defined unit, such as pH, NTU, or CFU/100 mL, has no numeric conversion. Absolute temperature and a temperature interval share the dimension `Θ` and do not convert into each other. Symbol matching is case sensitive.

The built-in library is code. User-defined properties, quantities, and units are the only records in `future-city.quantity-library.v1`. A card measurement may cite `propertyId` and `unitId`. It may also carry `valueOrigin` (`measured`, `experimental`, `calculated`, `model`, `regulatory`, `design`), method, uncertainty, lower and upper values, a text value, and the temperature or pressure at which it was taken. Several measurements may cite one property. A missing number stays absent.

A new measurement starts by choosing a property definition. Search matches the English name, the Russian name, the physical quantity, the category, and the units that property allows. The measurement then records a value, one of those units, an origin, a date, and a study. Extra bounds, uncertainty, method, temperature, pressure, and conditions stay closed until opened. Creating a definition is a separate form and writes only `future-city.quantity-library.v1`. The same dimension does not make two properties interchangeable: density and a mass concentration keep their own units. Origin records how a number was obtained. A range stays on the lower and upper values. `quantityKind` remains the legacy closed set: `mass`, `volume`, `density`, `power`, `energy`, `productionRate`, `consumptionRate`, `reserve`, `area`, `count`, `efficiency`. Power and energy are different kinds. A stock and a rate are different kinds. A new measurement writes `quantityKind` only when its quantity id is exactly mass, volume, density, power, energy, or area, or when the property is the built-in efficiency property. Anything else keeps the entered value and unit and omits `quantityKind`. Reading a legacy measurement does not invent a property. A measurement without `propertyId` is shown as needing a physical quantity. Optional `measuredAt`, `periodStart`, `periodEnd`, `conditions`, `evidenceId`, and `aspect` sit on a measurement. `aspect` is `property`, `quality`, `requirement`, `metric`, or `operation`. A missing aspect stays a quantitative metric. A requirement is one recorded value. A range uses the measurement's lower and upper values.

Evidence records have their own ids. A measurement may cite one of them. A draft may have an empty evidence list. Source-only and consumer-only fields live in `sourceProfile` and `consumerProfile`.

Links are separate records. `produces` connects a source card to a resource card. `uses` connects a consumer card to a resource card. A link that cites a missing card, or the wrong kind of card, is rejected. A link does not store a rate; rates stay on measurements.

## Data Persistence

Five separate browser stores, plus one interface-settings record. None is a server database.

- `future-city.layouts.v1` — city drafts and user cities. File versions `1 | 2`. Writes use version 2. Parse still accepts version 1. An optional `plan` on a draft is the circular masterplan from `src/domain/city-plan.ts`. A draft without `plan` is unchanged.
- City project file `future-city-project` version 1 — one city export/import. Demo ids are not overwritten. An import of a demo city becomes `city:${stem}-imported`.
- `future-city.planet-feeds.v1` version 1 — cached planet feeds.
- `future-city.intelligence-feed.v1` version 1 — cached global intelligence items and per-source retrieval status. The planet page requests the whitelist again 60 seconds after each attempt finishes. Whitelisted RSS and JSON sources are fetched only through the Vite `/intelligence-feed/:sourceId` forward in dev and preview.
- `future-city.resource-catalog.v1` version 1 — `{ version, cards, links }`. The first read with no key is an empty catalog. A corrupt file or an unknown version is left in place and is not treated as empty. Writes go through the catalog parser and touch only this key. No demonstration cards are seeded. The file does not store translations of a card.
- `future-city.settings.v1` version 1 — `{ version, language }` where language is `en` or `ru`. A missing, corrupt, or unknown file is read as English and is not overwritten until the user chooses a language. The choice is interface copy only.
- `future-city.quantity-library.v1` version 1 — `{ version, properties, quantities, units }` for definitions a person adds. Built-in definitions stay in code and are not written into this file. A missing key is an empty user library. A corrupt file or an unknown version is left in place and is not treated as empty. The catalog key stays version 1.

Missing values stay absent. Do not store a missing number as zero.

## Implemented Features

- City viewer and editor, object placement, roads, schematic 3D, energy balance (`calculateEnergyBalance`), and a single-city project file.
- Planet layers: flags, armed conflicts, forest resources, freshwater, mineral deposits, population, and air traffic. Extra layers default off. Air traffic uses the OpenSky anonymous `/states/all` snapshot through the Vite `/opensky-feed` forward. A missing position is not drawn. A missing heading is not shown as a number. OpenSky does not identify military aircraft, and the layer does not invent that class. Anonymous worldwide requests cost 4 of the 400 daily credits, so the poll interval is 25 seconds and slows when few credits remain.
- The planet page is one monitoring frame plus the right column. Planetary status (World Bank world aggregates, NOAA Mauna Loa CO₂, UCDP conflicts), a global intelligence RSS feed, and the existing conflict plot sit on the left edge of the Earth frame. Status indicators are cached under `planetary-status` in `future-city.planet-feeds.v1` and requested again 60 seconds after each attempt finishes. They open a canvas-centered detail view. Population and conflict details reuse the existing country borders, national population shades, and UCDP event points. World Bank and NOAA requests use `/world-bank-feed` and `/noaa-co2-feed` Vite forwards in dev and preview. Intelligence uses official feeds listed in `src/domain/intelligence-sources.ts`, classifies items locally, dedupes by link, and stores retrieval time separately from each item’s publication time. Global population, a combined resource total, and pollution stay absent. The conflict plot uses the UCDP candidate coordinates and the recorded-event count for that file period. The right column keeps layers, cities, and the selected object. The header carries a small rotating logo loaded from `public/models/logo.glb`. On the planet route the header shows the rotating `public/models/logo.glb` emblem in front of an orbital halo. That file is Draco-compressed, and the header decodes it on the main thread because the Draco worker does not return the mesh. The brand contour is measured from that emblem and the title, and its long line leaves the end of the last rise. Illustrative LEO, MEO, and GEO satellites move in the same Three.js scene as the globe, with thin orbital paths and depth-tested occlusion. The left readings use a small chamfer. The music deck line rises over the track title, drops across the waveform, and fades toward play. The Earth frame is not clipped. The right column keeps its own panel geometry. Music stays along the bottom of the Earth frame, uses the files in `src/features/planet/planet-playlist.ts` from `public/audio/`, and starts only after the control is used. Decorative orbital rings, degree ticks, the sweep line, and the surface graticule are not drawn. The Earth frame’s top and upper-right border carry an asymmetric trace; that trace does not cross the globe. The shell uses the planet terminal palette on every route: the same header emblem, cyan line, and dark grid. Page layouts stay their own. Cards, forms, and dialogs outside the planet frame use the shared panel fill and cyan edge. The primary navigation group starts just after the brand contour’s last rise, so the page links do not cross that line. The emblem stays at the left of the brand zone.
- The planet globe uses equirectangular satellite imagery from `public/textures/earth/` on the same latitude and longitude mapping as the country borders. A separate cloud shell can be turned off from the legend. Borders, names, and markers stay on the vector overlay.
- Forest and population color countries from national World Bank statistics. They are not forest-stand maps or counts of people inside a shape.
- Conflicts are UCDP candidate points through the Vite `/ucdp-feed` forward. Country-only precision is not drawn.
- Air traffic positions, altitude, speed, and heading come from OpenSky state vectors. Between snapshots a marker coasts only for the poll interval, using the last reported speed and heading, and that coast is kept separate from the stored fixes. The trail is those reported fixes, fading toward the oldest one, and it stays inside the selected 5, 15, or 30 minute window. Markers are smaller when the camera is far from the globe. ADS-B Exchange is not used because its worldwide feed is not free. adsb.fi public queries cover at most 250 nautical miles, so they are not merged into the global layer.
- Minerals are USGS major nonfuel deposits (OFR 2005-1294). Shape and color mark the category. Oil, natural gas, reserves, and mine status are not in that file.
- Resource catalog types, versioned storage, a `/catalog` list, a card form, and a `/catalog/network` page. The form and the network page read and write the same catalog file. A source can record the resources it produces, and a consumer can record the resources it uses. The network draws those links and can add or delete them. A link is not a flow, and the page does not calculate a balance. No seeded cards. Built-in civilization resources live in code (`src/domain/civilization-resources.ts`) and are merged by `presentResourceCatalog` for the list and the card page. The network page keeps reading the stored file. A built-in edit is a partial override. There is no `civilization-catalog.test.ts` yet.
- Scientific characteristics: a built-in quantity and unit library, user-defined definitions, dimension checks, and unit conversion inside the existing card sections. The pump relation `P = ρ × g × Q × H / η` is checked as a dimension identity for power. There is no hydraulic calculation.

## Current State

Branch: `feature/building-placement`. Remote: `origin` → `https://github.com/Bobrovik/NeoTerraProject.git`.

The resource catalog list, card editor, relationship network, and scientific characteristic library are in the app.

The working tree may contain edits outside a catalog commit. Do not fold unrelated files into a catalog commit.

## Technical Decisions

- Keep city layout storage, planet feed cache, and the resource card catalog in separate versioned keys. The layout parser rejects unknown shapes, so catalog cards do not belong in `future-city.layouts.v1`. A link that cites a missing card is rejected rather than stored.
- Do not reuse `ResourceType` or `ResourceFlow` as the universal card. Those types are city-flow records. A universal card has its own id. A city instance, when one exists, points at that card and keeps location, stock, and actual performance for itself.
- Catalog search, filters, and sorting are pure functions. Kind, text, category, scarcity, priority, and status apply together. Text matches name, summary, category, and subcategory.
- The card form keeps an editing draft and writes a catalog card on save. An empty numeric field stays `null` or omitted. Deleting evidence clears measurement references to that id. A URL does not set verification. Catalog labels, buttons, statuses, and messages come from `src/shared/i18n`. A new language is another dictionary with the same keys; components are not rewritten for it. The RU / EN switcher is `LanguageSwitcher`, shown on catalog routes, and the saved choice also sets the catalog navigation label. Names, descriptions, categories, units, conditions, and study text stay as entered. The form shows name, category, description, status, priority, and scarcity first. Image stays in a closed section. Studies are entered once and chosen as a measurement's data source. Extra measurement fields stay closed until opened. Characteristics are added by group: property, quality or requirement, metric, and operation. Each named account still holds one measurement; several measurements of one kind go in the measurement list. Catalog failures are stable codes in `src/domain/catalog-message.ts`; the page translates the code.
- Deleting a catalog card removes that card and every link that cites its id, including produces, uses, related, and depends-on, then returns to the catalog list. The card's own studies go with it. Other cards, their measurements, and `future-city.quantity-library.v1` stay. City layouts stay. Deletion asks for the card name and can be cancelled.
- Produces and uses links stay the catalog link records. The network page adds and deletes those records through the same parser and storage key. Replacing a connection is a delete followed by an add. Missing or wrong-kind links and duplicate endpoint pairs are errors. A card with no connection is a warning, and the page does not delete it. The graph is plain SVG in three columns. Above 18 visible nodes it asks for a focus before drawing.
- Absence of a measurement is not zero. Priority is not scarcity. A stock is not a replenishment rate. Power (kW) is not energy (kWh). A physical quantity is not a unit. pH is a logarithmic activity, and NTU and CFU stay method-specific units.
- Do not invent scientific numbers. A demo value must be labeled demo. A link is not verification. Do not invent a property for a legacy `quantityKind`, and do not invent a `quantityKind` for a quantity that is not one of the explicit mappings.
- Changing a compatible unit converts the entered number through the dimension model. An incompatible unit is not offered. User definitions are validated for dimension, id, factor, and unit compatibility before they are stored. Selecting a library quantity fills its dimension and compatible units.
- Do not rewrite `calculateEnergyBalance`, the editor/viewer split, or city import unless the task requires it.
- The planet logo and the planet music control stay outside the globe canvas. Adding or removing a track is a change to `planetPlaylist` only.
- The planet HUD uses published world-level series (World Bank `WLD`, NOAA GML) for status; it does not sum national rows into synthetic totals. Globe layer feeds still follow the country-level rules: national population rows are not added into a world total, freshwater per person is not a stock, and mineral locations are not reserves. Indicators without a connected series show `UNKNOWN`. The music element stays mounted while layers and the globe change, so a track is not reloaded by those controls.
- The Planet monitoring frame uses an original schematic at `public/textures/planet/hud-circuit.svg`. It is not a third-party texture. The note beside it records that.
- Earth imagery stays in `public/textures/earth/`. Origins and terms are in `SOURCES.txt` beside those files. They are copies of three-globe and three.js example images, not direct NASA downloads. The day/night boundary follows the subsolar point from UTC, Earth’s obliquity, and Greenwich sidereal time. Night illumination is `earth-lights.png`, the three.js r170 city-light map, masked to land and to the night side of the same subsolar boundary. `earth-night.jpg` stays in the texture folder and is not the light source. Clouds use the same subsolar direction and fade out on the night side. The surface, the atmosphere, and the clouds are visual shells. They do not change coordinates, borders, or planet-layer data. Clouds are not a data layer. The WORLD TIME control opens a canvas-centered clock for a fixed list of cities. Each clock uses that city’s IANA zone through `Intl`, so daylight saving stays in the zone data. No clock request is sent.
- Node on PATH may be 18. Use portable Node 22 at `%LOCALAPPDATA%\node-v22.23.3-win-x64` for tests, `tsc`, and ESLint. PowerShell does not accept `&&`.

## Known Issues

- `src/features/city/CityFileActions.tsx` has an existing `react-refresh/only-export-components` warning.
- JRC and Hansen forest rasters are not loaded. Forest color is a national percent.
- UCDP is readable in dev and preview only when the Vite forward is present.
- USGS major deposits are nonfuel locations through 2009, not reserves or mine status.

## Next Steps

The catalog is a universal library. City placement, actual stock, and current performance stay out of the card. The compact bilingual form is `src/features/catalog/CatalogCardPage.tsx`. Characteristics are chosen from the quantity library or defined by the user; they are not a fixed table of pipeline fields.

Stop here. Do not start a city-instance catalog stage unless a new task asks for it. Do not seed scientific examples. Do not add a hydraulic simulator until a task asks for that calculation.

The habitat slice is implemented. `template:habitat` cites `resource:electricity`, stores no consumption until the inspector saves a role, and is drawn from `habitatParts`. `isResidentialHabitat` also matches an object whose `facilityType` is absent and whose category is `category:habitat`, so the Aurora and Meridian habitats use that mesh without a rewritten record. An electricity role may omit any rate. A missing rate stays absent, and a typed zero stays zero. Do not put the training kWh back onto a habitat. `template:energy-source` is the solar facility. It cites `resource:electricity`, stores no production until the inspector saves a role, and is drawn from `solarParts`. A missing line limit is not unlimited capacity. The remaining city roadmap in `docs/city-development/roadmap.md` stays a proposal.

`docs/city-development/circular-plan.md` is the circular masterplan. Bands 1 and 2 are implemented. `src/domain/city-plan.ts` holds `referenceCityPlan()` (`plan:fresco-reference`, 8 sectors, 0–1200 m), `planOverlay`, `setCellFunction`, and `planningWarnings`. `setCityPlan` stores a copy. The editor draws the overlay only when the draft has a plan and the Master plan layer is on. Create reference plan is explicit. Aurora and Meridian are not given a plan by themselves. The reference radii are NeoTerra defaults, not historical measurements. A missing plan produces no warning. Placement warnings do not block a save. Changing a cell does not change objects, roles, or flows. Commercial zoning is outside the plan. Band 3 has `template:healthcare` and `template:education`. Placement writes no resource reference and no rate. `healthcareParts` and `educationParts` draw them unless `representation.kind` is `model`. The stored proximity rules still use 400 m unless that plan field is changed. `template:controlled-environment-agriculture` maps to the plan function `food` and writes no yield. `template:water-treatment` maps to `water`, cites `resource:potable-water`, and writes no volume and no flow. `template:water-source` and `template:reservoir` also map to `water` and cite `resource:water.surface-freshwater`. Placement writes no quantity. `agricultureParts`, `waterTreatmentParts`, `waterSourceParts`, and `reservoirParts` draw them unless the representation is a model. Food production is not calculated. There is no city-wide water balance. The visual-style id, plan roads, and the remaining archetypes stay proposals. Do not generate buildings from the plan. Do not add a food solver or a city-wide water solver until a task defines that family's unit, interval, and tests. `docs/city-development/resource-system.md` is the resource account. Population demand and the other families remain a proposal. `src/domain/resource-solver.ts` looks up one solver: `resource:electricity` calls `calculateEnergyBalance`, and every other id, including `resource:potable-water`, returns `unsupported`. The city energy view still calls `reportCityElectricity`. `calculateEnergyBalance` stays the electricity day solver. `calculateWaterTreatment` in `src/domain/water-treatment.ts` reads an explicit source, treatment loss, treatment capacity, and interval. It does not read a city draft, and placement still writes no water rate. `reportWaterSource` and `calculateReservoirStock` in `src/domain/water-storage.ts` read an explicit surface-freshwater quantity. A missing quantity stays missing, and an entered zero stays zero. Optional `waterSources` and `reservoirs` on a draft are omitted until entered. They are not registered, and treatment output is not reservoir inflow. `calculateWaterDistribution` in `src/domain/water-distribution.ts` reads an explicit surface-freshwater input, request, capacity, interval, and loss. A missing loss stays missing. `reportCityDistribution` uses the reservoir's delivered outflow as that input and does not subtract it again. Optional `waterDistribution` on a draft may name the reservoir and still omit every quantity. NeoTerra stores that infrastructure main with no operational numbers. It is not a `ResourceFlow`. The main is not registered. `allocateResource` in `src/domain/resource-economy.ts` allocates one explicit supply by ascending priority, with demand id as the tie break. Actual consumption is a separate record and cannot exceed the allocation. NeoTerra stores one surface-freshwater demand with no quantity. Optional `populations` may name a residential building and omit the headcount. A per-person quantity fills a missing request only when the headcount, quantity, unit, and interval are entered. NeoTerra’s north habitat stores that identity with no count. Healthcare and education can store a demand. The category does not change `allocateResource` order. The city Economy view reads those reports and does not allocate again. Its flow explorer marks infrastructure separately from a calculated delivery, and an accounting check stays incomplete when a term is missing. Food, heat, waste, and materials stay unimplemented there. `src/domain/production.ts` stores an optional process on a workshop or a production facility. `calculateProduction` reports theoretical, capacity-limited, and input-constrained potential, and it keeps entered actual output separate. A missing capacity or input stays missing. The result is not electricity production, not treatment output, not reservoir inflow, and not allocation supply. NeoTerra stores no process. Do not register a water solver, and do not invent a per-person rate. The resource-based economy section of `docs/city-development/resource-system.md` is the operating model, including stages that are not in the source. Internal allocation does not use money. A stage on that page is implemented only when the source named there exists. Do not treat a conceptual recovery, production, or exchange step as a city balance. Do not register food, materials, goods, or waste until a task defines that family's unit, interval, and tests. `city:neoterra` is a demonstration layout in the demo snapshot. Aurora and Meridian stay as they are. The NeoTerra distribution center mesh is `public/models/distribution-center.glb` and does not change the facility type.

The editor toolbar in `CityLayout` is grouped into View, File, Building, Edit, and Filter. The building list and the category filter are dropdowns. `docs/city-development/editor-workspace.md` records that grouping and the later Master plan, Infrastructure, Resources, and Analysis areas. Those areas are not in the interface yet.

### City development conventions

- A city object is not a catalog card. A future citation stores the card id. The card stays in `future-city.resource-catalog.v1`.
- `ResourceType` and `ResourceFlow` stay the city-flow records. Shared ids (`resource:electricity`, `resource:potable-water`, `resource:solid-waste`) name the same thing. They do not merge the two types.
- Requirements use the quantity library. The city draft does not grow its own unit table.
- `sampleEnergyAssumptions` are training figures. They are not saved as user rates and they are not measurements.
- A missing rate stays absent. Do not display it as zero.
- Procedural city geometry stays in Three.js. Instancing and level of detail wait until many objects share a mesh.
- A road is not a resource link. A flow line is not a solved network.
- Electricity is the only balance function. Do not add water, materials, or waste solvers without a defined unit, interval, and tests.
- Manual pages must say whether a city behavior is in the source or only proposed.

## Documentation manual

The technical manual is the MkDocs site configured by `mkdocs.yml`. Pages live in `docs/`. How to build and serve it is `docs/development/documentation.md`.

On Windows, `agents.md` and `AGENTS.md` are the same path. The maintenance rules below are that file. Do not add a second root file under the other spelling. It would replace this guide.

### Mandatory documentation maintenance rules

1. Before modifying code, inspect the relevant pages under `docs/`.
2. Understand which pages describe the affected functionality.
3. After implementing or modifying functionality, update those pages.
4. Document new classes, functions, modules, APIs, configuration options, and workflows when they are part of the change.
5. Update architecture diagrams when system relationships or dependencies change.
6. Update data-flow diagrams when processing or communication changes.
7. Update screenshots when the user interface or a visual workflow changes. Do not keep a picture of a screen that no longer matches.
8. Add a page when a new subsystem or major feature appears.
9. Update `mkdocs.yml` when a page is added.
10. Check and repair broken internal links.
11. Verify that referenced source files, images, and diagrams exist.
12. Ensure the manual describes the current implementation.
13. Do not leave a page describing outdated behavior.
14. Do not replace a detailed page with a superficial summary.
15. Preserve existing pages unless an update is genuinely necessary. The earlier notes `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md`, and `docs/ru/города.md` stay unless a task updates them.
16. Do not add a second page for functionality that already has one. Extend the existing page.
17. Keep terminology, formatting, and diagram style consistent with the current manual. Name real files and symbols. Do not invent behavior.
18. Add a dated entry to `docs/changelog.md` when the manual changes.

### Mandatory post-task documentation workflow

After a user prompt that changes application code or behavior:

1. **Analyze changes.** List modified and new source files.
2. **Identify impact.** Name the manual pages, diagrams, screenshots, and references those files affect.
3. **Update documentation.** Edit the existing page or add one, and update `mkdocs.yml` when navigation changes.
4. **Update visuals.** Adjust Mermaid or SVG when the relationships changed. Recapture a screenshot only after opening that screen.
5. **Validate.** Check internal links, image paths, source references, outdated sentences, navigation entries, and Mermaid fences. Run `py -3 -m mkdocs build` when the manual changed.
6. **Report.** State pages created, pages modified, diagrams or screenshots created or updated, validation results, and known gaps.

Documentation maintenance is part of finishing a code change. If the prompt does not change application code or behavior, do not edit the manual unless the prompt asks for documentation. If the change is too large to document in the same turn, document what was finished and list the remaining gaps. Do not skip the report.

### Manual conventions

- The product name in prose is Future City. The package name is `future-city`. The repository is NeoTerraProject.
- City `ResourceType` / `ResourceFlow` and catalog `CatalogCard` stay separate in every diagram and page.
- A missing measurement is not documented as zero.
- Built-in resource cards and built-in units are code. They are not described as rows seeded into `localStorage`.
- `docs/ARCHITECTURE.md` is an earlier sketch. Current behavior belongs in `docs/architecture/` and `docs/core-systems/`.
- Screenshots belong in `docs/assets/screenshots/` and are added only after the screen was actually opened.
- Do not put MkDocs into the application `package.json` dependencies. `docs/requirements.txt` is the documentation install.

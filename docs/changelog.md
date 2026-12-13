# Documentation changelog

## 2026-12-13

- Added an optional production process in `src/domain/production.ts`. `calculateProduction` keeps theoretical output, capacity, input limits, and entered actual output separate. A workshop does not produce by itself. The result is not electricity, treatment, reservoir inflow, or allocation supply. NeoTerra stores no process.
- Extended the city Economy view with a flow explorer and accounting checks. A missing term stays incomplete. A calculated delivery is the only operational arrow. The view still does not write the city or allocate on its own.
- Added the city Economy view. It reads the electricity day balance and the surface-freshwater allocation and does not create a second allocator. Missing data stays unset. Food, heat, waste, and potable supply are shown as not implemented.
- Added optional `populations` on a city draft. A record names one residential building and may omit the headcount. `prepareDemand` uses a per-person quantity only when the request is absent and the headcount, unit, and interval match. Healthcare and education can store a demand. The essential label does not change allocation order. NeoTerra stores the north habitat identity with no count. Aurora and Meridian are unchanged.
- Documented the resource-based economy in `docs/city-development/resource-system.md`. The section describes the intended physical cycle, including production, waste recovery, resilience, and external exchange, and marks each area implemented, partial, planned, or conceptual from the source. No city calculation was added.
- Added demand, allocation, and consumption in `src/domain/resource-economy.ts`. `allocateResource` serves the smallest priority first and breaks ties by demand id. Available supply equals allocated quantity plus remaining supply. Actual consumption is separate and cannot exceed the allocation. NeoTerra stores a surface-water consumer with no operational quantity. The connection is dashed and is not a stored flow.

- Added surface-water distribution in `src/domain/water-distribution.ts`. `calculateWaterDistribution` reports delivered volume, loss, unmet delivery, and unused input. `reportCityDistribution` uses the reservoir outflow that left the basin and does not subtract it again. NeoTerra stores an infrastructure main with no operational quantities and no water flow. The main is drawn as a dashed line and is not a stored flow.

## 2026-12-06

- Added surface-water source and reservoir accounts in `src/domain/water-storage.ts`. `reportWaterSource` and `calculateReservoirStock` use `resource:water.surface-freshwater`. A missing quantity stays missing. NeoTerra places both facilities with no stored quantity. Treatment, distribution, and demand stay unconnected. `calculateWaterTreatment` and `calculateEnergyBalance` are unchanged.
- Recorded the water infrastructure lifecycle in `docs/city-development/resource-system.md`. It is a proposal. `calculateWaterTreatment` and the electricity registry are unchanged.
- Added the NeoTerra demonstration city (`city:neoterra`) on the reference plan, with the current placeable facilities and no resource rates. Its distribution center uses an original model at `public/models/distribution-center.glb`. Aurora and Meridian are unchanged.
- Added `calculateWaterTreatment` in `src/domain/water-treatment.ts`. It turns an entered source, loss, capacity, and interval into a potable-water volume. A missing required input stays unavailable. The function is not registered, and city drafts are unchanged.
- Added `src/domain/resource-solver.ts`. `resolveResourceBalance` calls `calculateEnergyBalance` for `resource:electricity` and returns `unsupported` for every other resource id. The electricity function and the city energy view are unchanged.
- Extended `docs/city-development/resource-system.md` with population demand, stock and flow distinctions, the electricity-only solver lookup, and visual independence. The lookup is not implemented. `calculateEnergyBalance` is unchanged.
- Added `docs/city-development/resource-system.md`. It audits the current electricity balance and proposes later accounts for water, food, materials, and waste. No solver or city file changed.
- Catalog link code now reads each role's own fields. Deleting a card also removes `related` and `depends-on` links that cite it. The network label covers all four roles.
- Added controlled-environment agriculture and water treatment as placeable buildings. Agriculture maps to the food zone and stores no yield. Water treatment cites `resource:potable-water`, maps to the water zone, and stores no volume. Neither placement creates a flow. Food production and water balance are not calculated.
- Added Healthcare and Education as placeable buildings. `template:healthcare` and `template:education` set the facility type and category, write no resource reference, and draw `healthcareParts` or `educationParts` until a model replaces the mesh. The plan still warns from its stored proximity rules. A warning does not block a save.

## 2026-12-05

- The city scene draws a stored master plan: rings, sectors, zone fills, and labels from `planOverlay`. Create reference plan is explicit. A selected zone can change its cell function. The object inspector shows the plan function, ring, sector, and `planningWarnings`. No buildings are generated.
- Implemented band 1 of the circular plan in `src/domain/city-plan.ts`. A draft may store `plan`. The reference template uses eight sectors and 0–1200 m as NeoTerra defaults. Warnings explain a zone or distance mismatch and do not block a save. The editor does not draw the plan.
- Grouped the city editor toolbar into View, File, Building, Edit, and Filter. Building choice and the category filter are dropdowns. Rotate, Delete, and Finish road stay disabled until they apply. The master-plan panel remains a proposal in `docs/city-development/editor-workspace.md`.
- Added `docs/city-development/circular-plan.md`. It is a proposal for a configurable circular masterplan, functional zones, placement warnings, and a later split between archetype, configuration, and visual style. No city code was changed. The first implementation slice named there is the pure plan geometry, and it waits for approval.
- Recorded the solar facility on `template:energy-source`: procedural panels from the stored size, electricity production on the existing role, and delivery only when a connection has an entered limit. The energy view shows generation, consumption, delivered energy, and unmet demand separately.
- Recorded that Aurora and Meridian habitats without `facilityType` use the residential mesh through `category:habitat`, and that an electricity rate can be saved while the other rates stay absent. Replaced `docs/assets/screenshots/city-aurora.png` with the current viewer.
- Recorded the habitat slice: procedural parts from the stored size, an electricity resource citation, and no default consumption.
- Added this MkDocs Material manual under `docs/`.
- Added `mkdocs.yml`, `docs/requirements.txt`, the layer diagram, and the manual stylesheet.
- Recorded the planet, city, catalog, quantity, and storage behavior from the current source.
- Recorded that `validateBuiltinLibrary` has no `civilization-catalog.test.ts` yet.
- Left `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md`, and `docs/ru/города.md` in place and linked them as earlier notes.
- Appended the documentation maintenance rules to `AGENTS.md`. On Windows that path is the same file as `agents.md`.

Screenshots taken from `npm run dev` at `http://localhost:5173/` and saved under `docs/assets/screenshots/`:

- `home.png` — home, with Aurora and Meridian
- `planet.png` — planet frame after the lazy view loaded
- `catalog.png` — catalog list showing the built-in resources
- `city-aurora.png` — Aurora viewer
- `city-solar.png` — Aurora editor, energy view, with the solar facility connected to North habitat
- `city-editor.png` — Aurora editor toolbar grouped into View, File, Building, and Edit
- `city-master-plan.png` — Aurora editor with the reference master plan layer on

`py -3 -m mkdocs build --strict` completed without a link or file warning. MkDocs printed its own notice about a future MkDocs 2.0. That notice is not a build failure.

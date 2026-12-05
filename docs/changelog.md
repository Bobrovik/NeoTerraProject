# Documentation changelog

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

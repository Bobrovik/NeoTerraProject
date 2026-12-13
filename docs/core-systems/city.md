# City model

A city is a `City` in `src/domain/types.ts`. Aurora (`city:aurora`), Meridian (`city:meridian`), and NeoTerra (`city:neoterra`) are the demo cities. They stay in `src/data/demo/records.ts`. They do not receive automatic rates or tutorial writes. Aurora and Meridian are unchanged. NeoTerra is a circular layout on the reference plan. Its distribution center uses `/models/distribution-center.glb`. That file is original geometry: a low drum, a dome, an oculus, and eight petals. It is not a copy of a published drawing. The model does not set the facility type. Opening NeoTerra uses `neoterraCityPlan()` from `draftFromSnapshot` when this browser has no saved draft for that city. `CityLayout` reads that initial draft for the plan overlay. A saved draft replaces it, and the file is written only when the city is edited. A saved draft for Aurora or Meridian is left in place.

The [city systems audit](../city-development/audit.md) is the inventory of what this prototype does. The [target architecture](../city-development/target-architecture.md), the [circular city plan](../city-development/circular-plan.md), and the [roadmap](../city-development/roadmap.md) are proposals. The [resource system page](../city-development/resource-system.md) records the electricity balance, the surface-freshwater accounts, and the demand allocator that are in the source. Its resource-based economy section also records the stages that are still planned or conceptual. Distribution is in the source for an entered main. A residential building can store a headcount, and a missing request can use an entered per-person quantity. The Economy view (`?view=economy`) shows those reports. It does not add electricity and water into one total. A workshop can store a production process; the calculated output is not one of those reports. NeoTerra does not store a process. Food, materials, and waste are not city balances. Those pages are not extra features of this page.

![Aurora viewer. North habitat and East habitat are residential blocks. The other buildings stay boxes. Thin lines are the demonstration energy flows.](../assets/screenshots/city-aurora.png)

*Aurora at `/cities/city:aurora` in the viewer. The editor tools are not on this screen.*

![NeoTerra from above. The reference rings, sector lines, and radial roads are visible. Buildings sit in the core, the research ring, the residential belts, and the outer belts.](../assets/screenshots/city-neoterra.png)

*NeoTerra at `/cities/city:neoterra`. The plan overlay is on. Water, materials, and information layers are empty because those flows are not stored.*

![The NeoTerra distribution center. A pale dome with an oculus and eight low petals sits at the plan center. The facility is still a distribution center.](../assets/screenshots/city-neoterra-distribution.png)

*The same city with the plan overlay off, so the camera sits near the center. The mesh is `/models/distribution-center.glb`. The facility type, category, and size are unchanged.*

![The NeoTerra surface-water intake on the waterway. The inspector shows the resource id and an availability that is not set.](../assets/screenshots/city-neoterra-water-source.png)

*Editor at `/editor/city:neoterra/objects/object:neoterra:surface-source`. The intake cites `resource:water.surface-freshwater`. The available volume is not set, and the reading says a missing value is not zero.*

![The NeoTerra surface-water reservoir, a shallow basin on the waterway in sector 5.](../assets/screenshots/city-neoterra-reservoir.png)

*Editor at `/editor/city:neoterra/objects/object:neoterra:reservoir`. The basin cites the same surface-freshwater id. No stock and no capacity are stored. It is not connected to the treatment plant.*

![The NeoTerra surface-water distribution node beside the reservoir. A dashed line joins them. The inspector shows every operational field as not set.](../assets/screenshots/city-neoterra-water-distribution-inspector.png)

*Editor at `/editor/city:neoterra/objects/object:neoterra:water-distribution`. The node cites `resource:water.surface-freshwater` and names the reservoir. No input, request, capacity, or loss is stored. The reading says the calculation is missing the reservoir outflow, and a missing value is not zero. The dashed line is infrastructure. It is not a stored flow, and it has no arrow. Turning the water layer off removes the line.*

![The NeoTerra surface-water consumer beside the distribution node. The inspector shows the demand as not set and the allocation as not calculated.](../assets/screenshots/city-neoterra-surface-consumer.png)

*Editor at `/editor/city:neoterra/objects/object:neoterra:surface-consumer`. The offtake cites `resource:water.surface-freshwater`. Requested demand, priority, and consumption are not set. The allocation is missing the delivered supply. The dashed line to the distribution node has no arrow.*

## Records

| Type | Scope | Meaning |
| --- | --- | --- |
| `City` | One city | Name, WGS84 position, and the records that belong to it |
| `CityObject` | One city | Placement in local meters, Y up. Position is the center of the mesh |
| `Road` | One city | A path of points. A road is not a pipe |
| `CitySystem` | One city | A named membership, such as energy |
| `ResourceType` | Snapshot | Name, unit, and color for a flow |
| `ResourceFlow` | One system | Two member objects, a resource type, and optional quantity fields |
| `Metric` | One object | A display string plus reliability, not a numeric quantity |

`ReliabilityStatus` is `verified`, `engineering-fact`, `fresco-principle`, `hypothesis`, or `demo`.

Object `representation` is a box, a cylinder, or a model. A residential habitat is drawn as a plinth, a body, floor bands, a roof with a ridge, a door, and window rows from `habitatParts` in `src/domain/habitat-geometry.ts`. The parts use the object's stored size. `isResidentialHabitat` is true when `facilityType` is `habitat`, and also when `facilityType` is absent and `categoryId` is `category:habitat`. That second case is how Aurora's North habitat and East habitat, and Meridian's West habitat, use the residential mesh without a new facility type and without changing their ids, positions, or sizes. An object that already has another `facilityType`, such as a workshop, stays a box even if its category is `category:habitat`. A solar facility is `facilityType: 'energy-source'`. `solarParts` in `src/domain/solar-geometry.ts` builds a pad, a plant building, tilted panel rows, and supports from the stored size. Aurora's solar field uses that mesh. Placement of `template:energy-source` cites `resource:electricity` and does not write a production rate. A healthcare facility is `facilityType: 'healthcare'`. `healthcareParts` in `src/domain/civic-geometry.ts` builds a plinth, a body, a roof, a canopy, and a cross from the stored size. An education facility is `facilityType: 'education'`. `educationParts` builds a plinth, a hall, a roof, a lantern, and a window band. Neither template writes a resource reference or a rate. A controlled-environment agriculture facility is `facilityType: 'controlled-environment-agriculture'`. `agricultureParts` in `src/domain/supply-geometry.ts` builds a plinth, a hall, a roof, and four roof bays from the stored size. Placement writes no yield and no resource reference. A water treatment facility is `facilityType: 'water-treatment'`. `waterTreatmentParts` builds a pad, a house, a pipe, and two tanks. Placement cites `resource:potable-water` and writes no volume and no flow. A surface-water source is `facilityType: 'water-source'`. `waterSourceParts` builds a pad, a channel, and a small house. A reservoir is `facilityType: 'reservoir'`. `reservoirParts` builds a basin and a rim. Both cite `resource:water.surface-freshwater` and write no quantity. A surface-water distribution node is `facilityType: 'water-distribution'`. `waterDistributionParts` builds a pad, a pipe, and a house. Placement cites surface freshwater and writes no volume, capacity, or loss. NeoTerra's draft names the reservoir as the upstream end of that main and stores no operational quantity. The main is not a `ResourceFlow`. A surface-water consumer is `facilityType: 'surface-water-consumer'`. Placement cites surface freshwater and writes no demand. NeoTerra stores one demand with no quantity. The line from the distribution node to that offtake is dashed and has no arrow. Food production is not calculated. Placement does not run `calculateWaterTreatment`, `reportWaterSource`, `calculateReservoirStock`, or `calculateWaterDistribution`. A model representation replaces any of these procedural meshes and leaves the facility type, size, resource references, and placement in place. The remaining templates stay boxes or cylinders. For a cylinder, `size.x` is the diameter and `size.y` is the height.

The electricity form can save one rate at a time. A blank field is omitted. A typed `0` is stored as zero. Saving does not create a flow. `calculateEnergyBalance` still reads the rates that are present. A missing rate contributes nothing to the day, and a missing priority is treated as 1 during that calculation. Neither stand-in is written back onto the draft.

## Viewer and editor

`/cities/:cityId` is the viewer. `/editor/:cityId` is the editor. Both render `CityLayout` with a different `intent`. The viewer does not render the Systems tab, the layout tools, or the right inspector.

Layout places buildings on a 4 m grid, moves and rotates them, and draws roads by clicking points or objects. Systems creates or deletes resource links. Those links are records only. Map uses MapLibre and the OpenFreeMap style from `appConfig.mapStyleUrl`. A click stores latitude and longitude and converts them into the local meter frame. The MapLibre worker is served by the Vite plugin in `vite.config.ts` because the package worker is not left as an ES module export in the bundle.

`?view=schematic|flows` and `?category=` belong to the city scene. Search uses `searchCatalog` and then navigates.

## Energy display

`calculateEnergyBalance` in `src/domain/balance.ts` reads the energy flows it is given and returns a display balance. It is not a hydraulic calculation and not a city-wide solver. The pump relation `P = ρ × g × Q × H / η` is checked in the quantity library as a dimension identity for power. There is no hydraulic simulator. `resolveResourceBalance` in `src/domain/resource-solver.ts` calls that function for `resource:electricity` and returns `unsupported` for every other id. The city energy view still reads `reportCityElectricity`. `calculateWaterTreatment` calculates potable output from an explicit source, loss, capacity, and interval. A water-treatment building still stores only the potable-water citation. `reportWaterSource` and `calculateReservoirStock` read surface-freshwater quantities saved on a source or a reservoir. `calculateWaterDistribution` reads a distribution main. The NeoTerra intake, reservoir, and distribution node start with those quantities unset. The distribution main is drawn as infrastructure until the calculation is ready.

![Aurora editor with the energy view on. The solar facility and the habitats are drawn from their stored sizes. Line labels show capacity, sent energy, and delivered energy.](../assets/screenshots/city-solar.png)

*Aurora editor, energy view. The new solar facility is connected to North habitat. The numbers are the balance result for the rates saved in that browser.*

The energy view separates generation, consumption, delivered energy, and unmet demand. Those figures come from a ready balance. A line label shows the saved capacity, the amount sent, and the amount delivered. A connection with no limit is not treated as unlimited: the balance stays unavailable and the line has no amount. A source that is producing and has no demand is marked as generating. A consumer with unmet demand is marked as undersupplied. The training action is a separate button. Its numbers are not written when a solar facility or a habitat is placed.

## Files

Download JSON writes one city project file, `future-city-project` version 1. Load reads that file. Demo ids are not overwritten. An import of a demo city becomes `city:${stem}-imported`.

Drafts for cities created or edited in the browser live in `future-city.layouts.v1`. Writes use file version 2. The parser still accepts version 1. A draft may include `plan`. When the field is absent, the city has no masterplan and `planningWarnings` returns nothing. Create reference plan writes the reference template. The Master plan layer draws it in the city scene. Reset city drops that draft.

Adding a city from the planet page stores a name, an id such as `city:harbor`, and a WGS84 position. The editor then opens an empty grid. Remove city deletes only a city created this way.

## 3D

`CityScene` turns objects into meshes and flows into lines. `resolveFlowSegments` decides which lines exist. The mesh component draws them. The system page does not use that canvas. `buildSystemGraph` lays out an SVG diagram for one system.

Opening a system leaves the city route and unmounts the canvas. The object inspector is a nested route, so another object does not recreate the WebGL context.

## Related

- [Edit a city](../workflows/edit-city.md)
- [Browser storage](../configuration/browser-storage.md)

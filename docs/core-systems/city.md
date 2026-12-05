# City model

A city is a `City` in `src/domain/types.ts`. Aurora (`city:aurora`) and Meridian (`city:meridian`) are the demo cities. They stay in `src/data/demo/records.ts`. They do not receive automatic rates or tutorial writes.

The [city systems audit](../city-development/audit.md) is the inventory of what this prototype does. The [target architecture](../city-development/target-architecture.md), the [circular city plan](../city-development/circular-plan.md), and the [roadmap](../city-development/roadmap.md) are proposals. They are not extra features of this page.

![Aurora viewer. North habitat and East habitat are residential blocks. The other buildings stay boxes. Thin lines are the demonstration energy flows.](../assets/screenshots/city-aurora.png)

*Aurora at `/cities/city:aurora` in the viewer. The editor tools are not on this screen.*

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

Object `representation` is a box, a cylinder, or a model. A residential habitat is drawn as a plinth, a body, floor bands, a roof with a ridge, a door, and window rows from `habitatParts` in `src/domain/habitat-geometry.ts`. The parts use the object's stored size. `isResidentialHabitat` is true when `facilityType` is `habitat`, and also when `facilityType` is absent and `categoryId` is `category:habitat`. That second case is how Aurora's North habitat and East habitat, and Meridian's West habitat, use the residential mesh without a new facility type and without changing their ids, positions, or sizes. An object that already has another `facilityType`, such as a workshop, stays a box even if its category is `category:habitat`. A solar facility is `facilityType: 'energy-source'`. `solarParts` in `src/domain/solar-geometry.ts` builds a pad, a plant building, tilted panel rows, and supports from the stored size. Aurora's solar field uses that mesh. Placement of `template:energy-source` cites `resource:electricity` and does not write a production rate. Other templates stay boxes or cylinders. For a cylinder, `size.x` is the diameter and `size.y` is the height.

The electricity form can save one rate at a time. A blank field is omitted. A typed `0` is stored as zero. Saving does not create a flow. `calculateEnergyBalance` still reads the rates that are present. A missing rate contributes nothing to the day, and a missing priority is treated as 1 during that calculation. Neither stand-in is written back onto the draft.

## Viewer and editor

`/cities/:cityId` is the viewer. `/editor/:cityId` is the editor. Both render `CityLayout` with a different `intent`. The viewer does not render the Systems tab, the layout tools, or the right inspector.

Layout places buildings on a 4 m grid, moves and rotates them, and draws roads by clicking points or objects. Systems creates or deletes resource links. Those links are records only. Map uses MapLibre and the OpenFreeMap style from `appConfig.mapStyleUrl`. A click stores latitude and longitude and converts them into the local meter frame. The MapLibre worker is served by the Vite plugin in `vite.config.ts` because the package worker is not left as an ES module export in the bundle.

`?view=schematic|flows` and `?category=` belong to the city scene. Search uses `searchCatalog` and then navigates.

## Energy display

`calculateEnergyBalance` in `src/domain/balance.ts` reads the energy flows it is given and returns a display balance. It is not a hydraulic calculation and not a city-wide solver. The pump relation `P = ρ × g × Q × H / η` is checked in the quantity library as a dimension identity for power. There is no hydraulic simulator.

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

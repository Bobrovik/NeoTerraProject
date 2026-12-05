# City systems audit

This page records what the city prototype does in the current source. The [target architecture](target-architecture.md), the [circular city plan](circular-plan.md), and the [roadmap](roadmap.md) are proposals. They are not implemented.

The running city is a placement model plus records. A colored box, a road line, or an energy tint is not evidence of a solved network.

## How the pieces connect

```mermaid
flowchart TB
  subgraph demo [Code and browser]
    Records["src/data/demo/records.ts"]
    Layout["future-city.layouts.v1"]
    Project["future-city-project file"]
  end
  subgraph city [City draft]
    Objects[CityObject]
    Roads[Road]
    Systems[CitySystem]
    Flows[ResourceFlow]
    Roles["resourceRoles and linkLimits"]
  end
  subgraph draw [Three.js]
    Mesh[CityObjectMesh]
    Lines[FlowLines and RoadLines]
    Energy[Energy tint and card]
  end
  subgraph other [Separate stores]
    Catalog["CatalogCard file"]
    Quantity["Quantity library"]
  end
  Records --> Objects
  Layout --> Objects
  Project --> Objects
  Objects --> Mesh
  Flows --> Lines
  Roles --> Energy
  Flows --> Energy
  Catalog -.-> Objects
  Quantity -.-> Objects
```

The dashed lines are absent. A `CityObject` does not store a catalog card id. It does not store a `propertyId`. `Metric` is a display string plus reliability, not a quantity-library measurement.

## Inventory

| Area | Status | Where it lives |
| --- | --- | --- |
| City, object, system, flow, road types | Implemented | `src/domain/types.ts` |
| Demo Aurora and Meridian | Implemented | `src/data/demo/records.ts` |
| Viewer and editor share one scene | Implemented | `CityLayout`, intent `view` or `edit` |
| Box and cylinder meshes | Implemented | `CityObjectMesh` |
| One GLB, fitted to the stored size | Implemented for Commons | `modelFit` in `src/domain/model.ts`, `public/models/test-cube.glb` |
| Editor templates | Implemented, five boxes | `buildingTemplates` in `src/domain/buildings.ts` |
| 4 m grid, place, move, rotate 90°, resize, delete | Implemented | `src/domain/layout.ts`, `CityLayout` |
| Roads as point paths | Implemented | `Road`, `RoadLines`. A road does not carry a resource |
| Resource link create and delete | Implemented | Editor Systems form. The link is a record |
| Flow lines between object centers | Implemented | `resolveFlowSegments` |
| Layer toggles | Implemented for buildings, roads, energy, water, materials, information | `src/features/city/layers.ts` |
| Electricity day balance | Implemented when roles and limits are supplied | `calculateEnergyBalance`, `reportCityElectricity` |
| Sample kWh figures | Implemented as labeled training numbers | `sampleEnergyAssumptions` in `src/domain/energy-view.ts` |
| Entered rates on a draft | Implemented | `CityDraft.resourceRoles`, `EnergyRatesForm`. Empty means unset. Storage is saved and not used in the balance |
| Map placement | Implemented | MapLibre click to local meters, refused past 20 km |
| User city from the planet or editor | Implemented | Name, id, WGS84. Empty grid |
| Layout file and one-city project file | Implemented | `future-city.layouts.v1` version 2, `future-city-project` version 1 |
| Catalog cards and quantity library | Implemented, not read by the city scene | Their own keys |
| Undo, redo, duplicate | Not implemented | |
| Terrain, districts, instancing, LOD | Not implemented | The ground is a flat grid |
| Water, materials, goods, or waste balance | Not implemented | Those `ResourceType` rows exist. Only electricity has a solver |
| Procedural facades, roofs, solar, vegetation | Residential habitats use `habitatParts`. An `energy-source` uses `solarParts`: pad, plant, tilted panels, and supports. Other objects stay primitives or a GLB | `src/domain/habitat-geometry.ts`, `src/domain/solar-geometry.ts`, `CityObjectMesh` |

## City data model

`City` stores an id, name, summary, description, WGS84 latitude and longitude, `developmentStatus` (`concept` or `schematic`), and reliability.

`CityObject` stores an id, `cityId`, name, `categoryId`, description, placement, representation, optional `facilityType`, `systemIds`, `metrics`, reliability, and `documentIds`.

Placement is local meters, Y up. Position is the center of the mesh. For a box, `size` is width, height, and depth. For a cylinder, `size.x` is the diameter and `size.y` is the height. `placeObject` sets Y to half the template height so the base sits on the ground. `updateObjectDetails` does the same after a resize. Width, height, and depth must be greater than 0 and at most 200 m.

`ObjectCategory` is a name, description, and color in the demo snapshot. The editor templates use `category:distribution`, `category:energy`, `category:habitat`, and `category:production`.

`facilityType` is a free string. `energyFacilityRole` recognizes `energy-source`, `distribution-center`, `habitat`, `workshop`, and `production-facility`. A missing `facilityType` with `category:habitat` is also a consumer. Anything else is `unassigned` and gets no sample electricity role. Habitats are consumers for the label, and the training action still leaves their rates blank.

`CitySystem` is a membership list. `kind` is a string such as `energy`. It is not a hydraulic network.

`ResourceFlow` joins two member objects and a `ResourceType`. Optional `quantity`, `unit`, `interval`, `capacity`, `loss`, and `basis` may be stored. The line drawer does not read them. The electricity solver reads separate `LinkLimit` records on the draft, not those optional flow fields.

`ResourceType` is a city-flow name, unit, color, description, and `flowKind`. The demo file names electricity, potable water, materials, goods, solid waste, and information. `resource:electricity`, `resource:potable-water`, and `resource:solid-waste` are the same ids the catalog library uses for the same things. The records are still different types.

`Road` is a list of control points or object ids. It is not a pipe and it does not create a flow.

## Viewer and editor

`/cities/:cityId` and `/editor/:cityId` both mount `CityLayout`. The viewer does not render layout tools, the Systems tab, or the right inspector. The object inspector is a child route, so picking another object keeps the WebGL context. Opening a system page unmounts that canvas and draws an SVG from `buildSystemGraph`.

Editor tools are Select, Place, and Draw road. Place uses the selected template and snaps X and Z to `GRID_METERS` (4). Rotate adds 90° around Y. Delete removes the object. Roads and flows that cited it lose that endpoint. The property form edits name, description, and size. There is no duplicate command and no undo stack. Each edit replaces the city draft and writes the layout key.

## Infrastructure layers

`InfrastructureLayers` toggles buildings, roads, and four link kinds. A flow is shown when its resource type's `flowKind` matches a checked kind. `goods` and `waste` are not layer kinds. `flowsForLayers` keeps a flow whose kind is outside the four toggles, so a future goods line would stay visible. Aurora's demo lines are electricity. Water, materials, and information read empty on that city.

## Energy

`calculateEnergyBalance` takes one resource type, the existing flows, object roles, and link limits. It returns a day balance in kWh: generated, requested, delivered, shortfall, per-object constraint, and per-link sent and arrived amounts. It does not create connections. It does not read catalog cards. `stores` and `stock` are accepted and not used.

`sampleElectricityRole` fills 100 kWh for a source and 30 kWh for a workshop or production facility, with a 100 kWh line capacity. It does not fill a habitat. The module comment says these are training figures, not measured standards, and they are not written into the catalog. The energy view can show them so the demo diagram has numbers. `EnergyRatesForm` writes real draft roles. Each rate is optional. An empty field is omitted. Zero is stored only when the user types zero. A saved demand does not create a flow.

When the energy view is on, `CityObjectMesh` tints a mesh green, amber, or red from `supplyTone` and draws a frame. `EnergyCard` shows the selection figures. `EnergyGrid` draws the lines used by that view. Turning the view off returns the object's own color. The tint is a reading of the balance result, not a second simulation.

## Persistence

| Store | What it keeps |
| --- | --- |
| Demo module | Aurora, Meridian, their objects, the electricity flows, categories, resource types |
| `future-city.layouts.v1` | Drafts and user cities. Writes version 2. Reads version 1 or 2 |
| `future-city-project` | One downloaded city. Demo ids are not replaced. An import of a demo id becomes `city:${stem}-imported` |

Reset city drops that city's draft. Remove city deletes only a city created in the browser. Catalog and quantity keys are not written by these paths.

## Planet

A city mark uses the city's latitude and longitude. Opening it routes to the city viewer. Creating a city stores the WGS84 origin and an empty draft. The globe does not send terrain, population, or catalog measurements into the city. Local meters are a flat offset from that origin (`src/domain/geo.ts`). Past 20 km the map refuses the point. Within about 5° of a pole, local meters are not built.

## UI

The city page uses the shared shell, panel tokens, and MapLibre for the map tab. Search from the header uses `searchCatalog` on the demo snapshot, not the resource-card file. Documents linked from an object still open `/documents/:documentId` inside the documentation center.

## Limitations that are already visible

- Five editor templates are boxes. They do not define a resource requirement.
- Categories are labels. They are not a closed set of residential, commercial, industrial, public, water, transport, or green objects.
- One mesh is created per object. There is no instancing and no level of detail.
- The ground is flat. Placement does not sample terrain.
- Only electricity has a balance function.
- Sample kWh and entered kWh can both exist. A reader can mistake the sample for a measurement if the label is missed.
- Flow `quantity` and link `capacity` are different fields. The solver uses the draft limit.
- The catalog and the quantity library cannot be cited from a building.

## Related

- [City model](../core-systems/city.md)
- [Target architecture](target-architecture.md)
- [Roadmap](roadmap.md)

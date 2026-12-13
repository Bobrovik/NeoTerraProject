# Proposed city architecture

Everything on this page is a proposal. It is not in the application. The current behavior is the [city systems audit](audit.md).

The [circular city plan](circular-plan.md) is the current strategic proposal. Its zone list replaces the commercial, industrial, and public category line below. This page still describes the object fields, the electricity record, and the editor path.

The proposal keeps Three.js, the city draft, `ResourceType`, `ResourceFlow`, the resource-card catalog, and the quantity library. It does not add a second resource database and it does not replace `CatalogCard` with a city object.

## Object model

A city object should keep the fields it has today: id, city, name, category, placement, representation, facility type, system membership, metrics, reliability, and documents.

Proposed fields, absent until a task adds them:

| Field | Role |
| --- | --- |
| `subtype` | A stable id under the category, such as `habitat.row`. The category stays the coarse class |
| `catalogRefs` | Ids of existing `CatalogCard` records this object produces or uses. The card stays in the catalog file |
| `requirements` | Measurements that cite `propertyId` and `unitId` from the quantity library. A missing number stays absent |
| `operationalStatus` | A small closed set, separate from `ReliabilityStatus` and from catalog science verification |

Zone functions named by the circular plan, without pretending they exist as templates now: residential, research, education, healthcare, culture, food, manufacturing, energy, water, recycling, transport, and ecology. Roads stay paths. Further assets wait until a task names them.

`ResourceType` remains the city-flow handle: name, unit, color, `flowKind`. Where the thing is the same, the id stays shared with the catalog (`resource:electricity`, `resource:potable-water`, `resource:solid-waste`). The object points at the card. It does not copy the card's name, summary, or measurements.

A requirement uses the quantity library the catalog already uses. Density and a mass concentration stay different properties. Power and energy stay different. A stock and a rate stay different. The city draft does not gain its own unit table.

`Metric` stays a display string. It is not the place for a new numeric requirement.

## What stays a record rather than a solved network

A `ResourceFlow` remains a directed link between two objects in one system. A `Road` remains a path. Water, materials, goods, and waste do not gain a solver by renaming a layer. A balance function is added only for a resource whose units, interval, and loss rule are written down and tested. Electricity already has that function for one day in kWh. Extending it is a change to `calculateEnergyBalance`, which this proposal does not start.

`stores` and `stock` stay unused until a task defines how storage changes the day result.

Sample figures in `sampleEnergyAssumptions` stay training data. A reference building must not call them. Its shown requirement is the draft role, or nothing when the role is absent.

## Visualization

The renderer stays `@react-three/fiber` and Three.js r186. A new engine is not justified. The scene already draws one mesh per object, and the cities in the demo are small.

The proposed geometry is procedural and driven by the object's size and subtype:

- Footprint from `size.x` and `size.z`.
- Height from `size.y`.
- A small set of styles, chosen by subtype, not by a random seed stored as truth.
- Facade bands, window rows, and a roof chosen from that style.
- Optional roof features, such as a solar band or a green band, only when the object record says they are present.
- Roads stay lines until a task defines a width. They are not given a sidewalk mesh in the first slice.
- Vegetation and districts wait until an object or a group record exists for them.

Instancing and level of detail become useful when many objects share one geometry. They are not required for one reference building. The first procedural mesh can be a single `BufferGeometry` built from the box size. It should not allocate a unique high-poly mesh per window.

GLB files remain an override. `modelFit` already scales a model to the stored size. A missing file already falls back to the primitive.

## Editor

The editor already selects, places on the 4 m grid, moves, rotates by 90°, resizes within 200 m, edits name and description, draws roads, creates and deletes flows, and saves the draft.

Proposed workflow, in this order, not as a row of new buttons:

1. Choose a template that already has a category, subtype, and representation rule.
2. Place it on the grid. The ground stays flat until terrain exists.
3. Move, rotate, and resize with the tools that already call `layout.ts`.
4. Edit requirements in the inspector, citing catalog cards and quantity properties.
5. Connect an existing flow. Do not invent a connection from the template.
6. Save through the layout key that already exists.

Undo and redo are a stack of drafts, not a second file format. Duplicate copies the object, assigns a new id, and offsets the position by one grid cell. Alignment snaps to the same 4 m grid. None of that exists yet.

## Resource picture

For electricity, the picture is the one already calculated:

- Production and consumption come from `ObjectResourceRole` on the draft.
- Line capacity, loss, and in-service come from `LinkLimit`.
- `reportCityElectricity` is the city reading.
- The mesh tint and `EnergyCard` show that reading.

Water, materials, and waste would follow the same shape only after their units and interval are defined. Until then their layers stay visibility toggles. The [resource system page](resource-system.md) is the later account for those families. Its electricity lookup calls `calculateEnergyBalance` and does not replace this page. The function itself is unchanged.

A city-wide balance is the sum of one resource's object results. It is not a sum across resources, and it is not a sum of catalog cards.

## Related

- [Audit](audit.md)
- [Circular city plan](circular-plan.md)
- [Resource system proposal](resource-system.md)
- [Roadmap](roadmap.md)
- [Quantity library](../core-systems/quantity-library.md)
- [Resource catalog](../core-systems/resource-catalog.md)

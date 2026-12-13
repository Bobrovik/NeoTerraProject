# City development roadmap

The habitat slice below is implemented. The rest of this roadmap is still a proposal. The current city, including that slice, is described in the [audit](audit.md) and the [city model](../core-systems/city.md). Bands 1 and 2 of the [circular city plan](circular-plan.md) are implemented. The editor draws a stored plan and can override one cell. It does not generate buildings.

## Implemented: habitat

`template:habitat` cites `resource:electricity` and does not write a consumption. `habitatParts` builds a plinth, body, floor bands, roof, ridge, door, and windows from the stored size. `CityObjectMesh` draws that for a residential habitat that is not a GLB. A residential habitat is `facilityType: 'habitat'`, or an older object whose `facilityType` is absent and whose category is `category:habitat`. Aurora North and East habitats are the second kind. Their records are not rewritten. The inspector edits the electricity role through the existing draft, and a blank rate stays absent. `sampleElectricityRole` skips habitats, so the training action does not fill 40 kWh for them. Older drafts that omit `resourceRefs` still load. `template:energy-source` is the solar facility. `solarParts` draws it from the stored size, and the same electricity role records production. A direct connection still needs an entered line limit before `calculateEnergyBalance` reports delivery. `template:healthcare` and `template:education` are placeable civic facilities. They cite no resource and write no rate. `healthcareParts` and `educationParts` draw them until a model representation replaces the mesh. `template:controlled-environment-agriculture` maps to the food zone and writes no yield. `template:water-treatment` cites `resource:potable-water`, maps to the water zone, and writes no volume. Neither placement creates a flow. Food production and water balance are not calculated.

## Order

Work stays in this order. A later band does not start by skipping an earlier one.

| Band | What it is for | Depends on |
| --- | --- | --- |
| A. Architecture | Optional object fields and parsers that old drafts still accept | Current `CityObject` and layout file |
| B. Core city | One reference object with real stored requirements | A |
| C. Visualization | Procedural mesh for that one object | B |
| D. Editor | The existing place, move, rotate, and resize path edits that object | B |
| E. Resources | Catalog id and quantity property cited by the requirement | A and the current catalog |
| F. Simulation | Show the electricity balance from entered roles only | E, existing `calculateEnergyBalance` |
| G. Polish | More subtypes, instancing, vegetation, undo | A working reference object |

Visual polish before the reference object would decorate the five boxes without a data path.

## A. Critical architecture

**Optional citations on a city object.** Needed so a building can name a catalog card and a quantity without a new database. Code: `CityObject` in `src/domain/types.ts`, `parseLayout` in `src/data/layout-storage.ts`, `placeObject` in `src/domain/layout.ts`. A missing citation stays absent. An unknown card id is a validation error, not a blank card. Risk: a strict parser rejects drafts that predate the field. The field must be optional.

**Keep sample kWh out of saved roles.** Needed so training numbers are not written as if the user entered them. Code: `sampleElectricityRole` and the energy view caller. Risk: Aurora's diagram loses numbers until roles are entered. The sample path can remain behind an explicit demo action. It must not be the default save.

## B and E. Reference building

The first complete slice is one habitat.

Why a habitat: `template:habitat` already exists, `energyFacilityRole` already treats it as a consumer, and the inspector already edits electricity roles. A new building type would add a category before the data path works.

The habitat, when this slice is implemented, should:

- Use id prefix `object:` and template `template:habitat`.
- Store size, position, and a 90° rotation as it does now.
- Cite `resource:electricity` by id, which is both the city flow type and the built-in catalog card. It does not copy the card.
- Store consumption as a quantity-library measurement or as the existing `ObjectResourceRole.consumes` for the electricity day. One of those is the source of the shown number. The other is not invented beside it. The smaller change is the role that `EnergyRatesForm` already writes.
- Show that number, or nothing when it is unset. It does not call `sampleElectricityRole`.
- Draw a procedural box from `size`: a body, a floor band, and a window row. No GLB library.

Expected result: place a habitat, enter a consumption, reload, see the same number and the same mesh.

Risks: mixing the sample 40 kWh with the entered role; writing the catalog card into the layout file; treating the window row as a measured facade.

### Files for that slice

| File | Change |
| --- | --- |
| `src/domain/types.ts` | Optional citation fields, only if the slice needs them |
| `src/domain/buildings.ts` | Habitat template notes the electricity consumer role |
| `src/domain/layout.ts` | Place and validate the optional fields |
| `src/data/layout-storage.ts` | Accept old drafts that omit the fields |
| `src/domain/energy-view.ts` | Do not apply the sample role to this object |
| `src/features/objects/ObjectInspector.tsx` | Show the catalog id and the entered role |
| `src/3d/CityObjectMesh.tsx` | Procedural habitat geometry when the template says so |
| `src/domain/layout.test.ts`, `src/domain/energy-view.test.ts` | Old draft loads; unset consumption is absent; entered consumption round-trips |

No new npm dependency. No new storage key.

## C. Visualization after the slice

Parametric styles, roofs, solar bands, and green roofs are further templates. Each one is a function of size plus an explicit feature flag on the object. Instancing waits until many objects share that geometry. Roads keep `RoadLines` until a width exists on `Road`.

## D. Editor after the slice

Duplicate, undo, and redo are draft operations in `layout.ts` and a stack in `CityLayout`. They are not required to prove the habitat. Alignment stays the 4 m grid.

## F. Simulation after the slice

Electricity keeps `calculateEnergyBalance`. The habitat's entered role is an input. Water, materials, and waste stay without a solver until a task defines the unit, the interval, and the test. `stores` stays unused until that task says how storage changes the day.

## G. Polish

More architectural styles, vegetation, districts, and level of detail. None of these change the balance.

## Testing

- Parser tests: a version 2 draft without the new fields still loads. A draft with an unknown catalog id fails validation and does not replace the previous file.
- Balance tests: a habitat with no role does not become 40 kWh. A habitat with an entered role uses that role.
- `npm run typecheck`.
- Browser: place the habitat in the editor, set a consumption, reload, confirm the mesh and the number. Open the viewer and confirm the tools are absent. Open Aurora and confirm its demo electricity path still draws.

## Resource-based economy

The operating model is the resource-based economy section of the [resource system page](resource-system.md). Internal allocation is physical. Money is not an input to a city balance. The status of each family is on that page and is not repeated here as finished work.

The progression that page records, after the accounts already in the source, is food yield, industrial recipes, waste recovery, a city simulation that keeps incompatible units apart, and an external physical exchange. A residential headcount and an entered per-person request are already in `src/domain/resource-economy.ts`. The Economy view shows those reports and does not make an unimplemented family look calculated. A production process can be stored on a workshop or a production facility; NeoTerra does not store one, and the calculated output is not supply. Food, heat, and waste are not started. Bands 5A through 5E and the demand allocator in `src/domain/resource-economy.ts` stay the history of what was built. This list does not move them.

## Related

- [Audit](audit.md)
- [Target architecture](target-architecture.md)
- [Circular city plan](circular-plan.md)
- [Resource system](resource-system.md)

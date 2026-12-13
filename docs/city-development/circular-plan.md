# Circular city planning proposal

Bands 1 and 2 are in the source. `src/domain/city-plan.ts` defines the plan, the reference template, the geometry, and the warnings. A city draft may store an optional `plan`. Aurora and Meridian do not receive one unless someone uses Create reference plan. The editor draws that plan with `planOverlay` and can change one cell's function. It does not generate buildings. Healthcare, Education, controlled-environment agriculture, and water treatment are placeable. The visual-style id, plan roads, and the remaining archetypes are still proposals. Food production is not calculated, and there is no city-wide water balance. `calculateEnergyBalance` is unchanged. The [resource system page](resource-system.md) records the shared account and the resource-based economy, including the stages that are not in the source. Its electricity lookup is in the source. A water treatment calculation exists for an explicit input and is not registered. Surface-water source availability, reservoir stock, and distribution from a reservoir are separate explicit accounts on that page. An entered surface-freshwater demand can be allocated from delivered water. Population demand and the rest of the water lifecycle remain a proposal. Food, materials, and waste solvers are not. NeoTerra (`city:neoterra`) is a demonstration layout on this reference plan. Sector 7 of the research ring is set to manufacturing because the reference rings have no manufacturing band. Research, culture, recycling, transport, and a core civic hall have no placeable template, so the layout does not invent them.

The [city model](../core-systems/city.md) describes the current records. The [audit](audit.md) is the inventory. The [roadmap](roadmap.md) records the habitat and solar slices that are already built. This page is the next planning direction. It does not replace those records.

## Sources

The spatial description comes from The Venus Project, read on 5 December 2026:

- [Circular city](https://www.thevenusproject.com/resource-based-economy/environment/circular-city/)
- [Transportation](https://www.thevenusproject.com/resource-based-economy/technology/transportation/)
- [What is the plan?](https://www.thevenusproject.com/faq/what-is-the-plan/)

Those pages give a functional order and a transportation intent. They do not give radii, angles, coordinates, population, or a file format. Every meter and every field below is a NeoTerra engineering choice and is marked as one.

`ReliabilityStatus` already includes `fresco-principle`. A masterplan inspired by these pages would use that status on the plan record. A saved production rate remains `demo` or whatever status the user stored. The plan does not upgrade a number into a measurement.

## 1. Planning principles

Published aims, kept as aims:

- A new city is planned as a whole system. The pages prefer that to retrofitting an old street grid.
- The plan is circular because each sector stays near the center, and a traveler can return without reversing the same path.
- One sector pattern can be repeated around the center. The circular-city page says one part is designed and repeated eight times.
- The city is a research and resource-management place. The plan page calls the experimental city a test of design parameters, with a survey of land, production, transport, people, and carrying capacity.
- Energy use is meant to stay low, and the named sources are renewable: wind, solar, heat concentration, geothermal, photovoltaic, and others on the outer land.
- Homes are described as adaptable and, in the self-contained dwelling section, able to carry their own thermal and photovoltaic supply.
- Food is grown in indoor hydroponic, aeroponic, and aquaponic facilities and in outdoor agricultural belts. Dining on the cultural band is access to food, which this project treats as a resource service.
- Parks and gardens are part of the city, including the landscape between homes.
- The plan page asks for an environmental study before a mega-project. This model can record a warning. It does not perform that study.

NeoTerra decisions that follow from those aims:

- Functional zones are the planning objects. Buildings are placed into zones. The generator does not scatter buildings.
- Eight sectors are the reference template. The sector count is stored on the plan, so another count remains possible.
- A rule explains a mismatch. The first version warns and still saves the object.
- Commerce, shops, malls, and office districts are outside this taxonomy. The earlier proposal page listed commercial among future categories. For zoning, this page replaces that list.
- Money, rent, and price are outside the model.
- The existing planet feeds are a separate monitoring frame. They are not the global resource survey named in the plan page.

## 2. Spatial model

The city frame is already local meters, Y up. X is east and Z is north. Object position is the center of the mesh. The plan uses that same frame.

A plan has a center `(cx, cz)`, an ordered list of rings, and an integer sector count `n`. Sector `0` begins at a stored offset. In the reference template the offset is `0`, so sector `0` starts at north and proceeds toward east.

For a point `(x, z)`:

```text
dx = x - cx
dz = z - cz
radius = hypot(dx, dz)
angle = atan2(dx, dz)          // 0 at north, increasing toward east
sector = floor(wrap(angle - offset) / (2π / n))
```

`wrap` brings the angle into `[0, 2π)`. A point on the boundary between sector `k` and sector `k + 1` belongs to sector `k`. The last sector includes the angle `2π`.

A ring is an annulus, `innerRadius <= radius < outerRadius`. The innermost ring may start at radius `0` and is the central disk. A point on an outer boundary belongs to the next ring. A point beyond the last outer radius is outside the plan.

The published belt order, from the center outward, is the reference sequence. The radii are NeoTerra defaults for a plan about 1 km across, chosen so the existing 4 m grid can still place a habitat. They are editable fields. They are not measurements from the source pages.

| Order | Published role | Plan function | Reference inner–outer (m) |
| --- | --- | --- | --- |
| 1 | Central dome: cybernated systems, education, communications, health and child care | `core` | 0–80 |
| 2 | Eight access buildings around the dome | `transport` | 80–140 |
| 3 | Research rings next to the access centers | `research` | 140–320 |
| 4 | Culture, arts, theater, exhibitions, exercise, dining, amenities | `culture` | 320–420 |
| 5 | Residential districts in gardens | `residential` | 420–620 |
| 6 | Modular towers with homes, learning, food, and recreation | `residential` | 620–740 |
| 7 | Indoor growing and outdoor agricultural belts | `food` | 740–900 |
| 8 | Circular waterway for irrigation and filtration | `water` | 900–960 |
| 9 | Outer recreation, ecology, and renewable energy | `ecology` and `energy` | 960–1200 |

The source text places three research rings in one band and lists the towers after the residential districts. The table keeps that order and gives the research band one ring until a user splits it. The outer belt has two functions on one ring: ecology as the land use, and energy as an allowed facility function. That split is an engineering reading of the sentence that sets the perimeter aside for recreation and for renewable energy.

The eight access buildings are places in the access ring, one per sector when `n` is 8. The reference template stores those places as reservations: a sector index, a radius, and a function. Applying the template does not create buildings.

```mermaid
flowchart TB
  center["Center (cx, cz)"] --> disk["Ring: core"]
  disk --> access["Ring: transport reservations"]
  access --> research["Ring: research"]
  research --> culture["Ring: culture and food access"]
  culture --> homes["Rings: residential"]
  homes --> fields["Ring: food production"]
  fields --> water["Ring: water"]
  water --> outer["Ring: ecology, with energy allowed"]
```

A cell is one ring in one sector. Its primary function is the ring function unless the cell overrides it. A reservation is a point inside a cell, not a second city.

Radial lines are the sector boundaries. Circular corridors follow a stored radius inside a ring. Both are geometry the plan can describe. Writing them as roads is a later slice.

## 3. Functional taxonomy

These functions name zones and, later, building archetypes. They are not twelve new templates.

| Function | What it is for | What exists today |
| --- | --- | --- |
| `core` | Dome functions: systems coordination, learning, care, communications | No object |
| `residential` | Homes | `template:habitat`, `category:habitat` |
| `research` | Laboratories and science | No object |
| `education` | Learning outside the research buildings | `template:education`, `category:education`. A core cell also allows it |
| `healthcare` | Care, including the child care named in the dome | `template:healthcare`, `category:healthcare`. A core cell also allows it |
| `culture` | Arts, gathering, exercise, recreation | No object |
| `food` | Growing, and access to meals | `template:controlled-environment-agriculture`, `category:agriculture`. Placement sets no yield. Dining stays in this function |
| `manufacturing` | Making goods and equipment | `template:workshop`, `template:production-facility`, `category:production` |
| `energy` | Renewable supply | `template:energy-source`, `category:energy` |
| `water` | Irrigation, filtration, and later supply | `template:water-treatment` cites `resource:potable-water`. `template:water-source` and `template:reservoir` cite `resource:water.surface-freshwater`. Placement sets no volume. The water layer toggle is still empty |
| `recycling` | Recovery of materials | No object. The circular-city page does not name this belt. It is included because a resource economy has to recover materials |
| `transport` | Movement of people and goods inside the plan | No passenger system. `template:distribution-center` remains a resource hub |
| `ecology` | Gardens, parks, and outer open land | No object |

`objectPlanFunction` reads the current object. `habitat`, including a missing facility type with `category:habitat`, is `residential`. `energy-source` is `energy`. `workshop` and `production-facility` are `manufacturing`. `healthcare` and `education` use those functions, including a missing facility type whose category is `category:healthcare` or `category:education`. `controlled-environment-agriculture` is `food`. `water-treatment`, `water-source`, and `reservoir` are `water`. A missing facility type with `category:agriculture` or `category:water` uses the same mapping. Another `facilityType` that is already a function id uses that function. `distribution-center` is unmapped. A warning does not call it a shop or a transveyor.

## Building layers

A placed building keeps three records apart.

| Layer | What it stores | Healthcare and education |
| --- | --- | --- |
| Function | `facilityType`, `categoryId`, and any `resourceRefs` | `healthcare` or `education`. Placement writes no resource reference and no rate |
| Configuration | `placement.size`, and an optional electricity role | Size comes from the template. A blank rate stays absent. A typed zero stays zero |
| Visual | `representation`, or the procedural parts when the representation is not a model | `healthcareParts` and `educationParts`. A model url replaces the mesh and leaves the other two layers in place |

The 400 m care and learning distance is `proximityRules` on the stored plan. The building components do not copy that number. A warning still saves the object.

Controlled-environment agriculture uses facility type `controlled-environment-agriculture`. `objectPlanFunction` maps it to `food`, and the stored food rule warns when the building is outside a food cell. The template writes no resource reference, no yield, and no link. Food production is not calculated.

Water treatment uses facility type `water-treatment`. It maps to `water`, and the stored water rule warns when the building is outside a water cell. Placement cites the existing city type `resource:potable-water`. It writes no volume and creates no flow. `calculateWaterTreatment` is a separate explicit account and is not called from placement. A surface-water source and a reservoir use the same water cell. They cite `resource:water.surface-freshwater` and write no quantity. `reportWaterSource` and `calculateReservoirStock` are not called from placement. A surface-water distribution node uses the same water cell. It cites `resource:water.surface-freshwater` and writes no quantity. `calculateWaterDistribution` is not called from placement. A surface-water consumer uses the same water cell. It cites `resource:water.surface-freshwater` and writes no demand. `allocateResource` is not called from placement.

`agricultureParts` and `waterTreatmentParts` draw the two meshes from the stored size. A model representation replaces either mesh and leaves the facility type, category, size, resource references, rates, placement, and connections in place.

Manufacturing is in the taxonomy because the plan page redesigns industrial plants, and because the editor already has those two templates. It is not given a ring in the reference template. A manufacturing object on that template warns until a cell allows `manufacturing`.

## 4. Masterplan record

The plan is an optional object on the city draft inside `future-city.layouts.v1`. The layout file stays version 2. A draft with no `plan` is the current draft. Aurora and Meridian have no plan.

```ts
type CityPlan = {
  version: 1
  id: string
  name: string
  center: { x: number; z: number }
  sectorCount: number
  sectorOffsetRadians: number
  rings: PlanRing[]
  cells: PlanCell[]
  reservations: PlanReservation[]
  rules: PlanRule[]
  proximityRules: PlanProximityRule[]
  reliability: Reliability
}

type PlanRing = {
  id: string
  name: string
  innerRadius: number
  outerRadius: number
  functionId: PlanFunction
}

type PlanCell = {
  ringId: string
  sector: number
  functionId: PlanFunction
}

type PlanReservation = {
  id: string
  ringId: string
  sector: number
  radius: number
  functionId: PlanFunction
  label: string
}

type PlanRule = {
  id: string
  objectFunction: PlanFunction
  allowedZoneFunctions: PlanFunction[]
  severity: 'warning'
  reason: string
}

type PlanProximityRule = {
  id: string
  objectFunction: PlanFunction
  nearFunction: PlanFunction
  maxMeters: number
  reason: string
}
```

`cells` stores overrides only. A missing cell uses the ring's `functionId`. `sectorCount` must be an integer of at least 1. Ring radii must increase, and each `innerRadius` must equal the previous `outerRadius` in the reference template. A gap is allowed only when the stored rings say so, and the gap is outside every zone.

The reference template lives in code as `referenceCityPlan()`, id `plan:fresco-reference`. `setCityPlan` copies a plan onto a draft. The editor does not call it. After a copy is saved, the draft is the source. Editing the code template does not rewrite a saved city.

No second database. Resource cards stay in `future-city.resource-catalog.v1`. Quantities stay in the quantity library. `ResourceType` and `ResourceFlow` stay the city-flow records.

## 5. Geometry module

`src/domain/city-plan.ts` owns the math. It does not import React or Three.js.

- `locatePlanPoint(plan, x, z)` returns the ring, the sector, the radius, the angle, and whether the point is outside.
- `cellFunction(plan, location)` returns the override or the ring function.
- `ringCorridor(plan, ringId, radius)` returns a polyline of the circle at that radius, in the local XZ frame, with a fixed segment count.
- `sectorRay(plan, sector, inner, outer)` returns the boundary segment.
- `planningWarnings(plan, objects)` returns the messages in section 8.

The module does not import React or Three.js. The scene can later draw the polylines it returns. The first slice does not draw them.

Sector count and radii are arguments. The tests use 8 and also a count other than 8, so eight cannot become a hidden constant.

## 6. Archetype, configuration, and visual asset

Three records stay independent.

```mermaid
flowchart LR
  archetype["Archetype: function, resource ids, role kind"]
  configuration["Configuration: size, placement, entered rates"]
  visual["Visual asset: procedural style or model URL"]
  archetype --> object["CityObject"]
  configuration --> object
  visual --> object
  object --> flows["ResourceFlow and roles stay on the object"]
```

**Archetype.** What the building is for. Today this is split across `facilityType`, `categoryId`, and `resourceRefs`. A habitat is residential and may cite `resource:electricity` as a consumer. A solar facility is energy and may cite the same resource as a source. The archetype does not store the kWh. Placement still writes no rate.

**Configuration.** The stored placement and the entered role. `placement.size` is the footprint and height. `ObjectResourceRole` remains the electricity production and consumption record. Blank stays absent. Zero stays zero. A later equipment flag, such as a photovoltaic skin on a home, belongs here only when a task defines the field. The source pages describe that skin. This proposal does not add it in the first slice.

**Visual asset.** How the object is drawn. `representation.kind === 'model'` already replaces the mesh with a GLB and scales it with the existing fit. Habitat and solar procedural parts already run only when the object is not a model. The proposed addition is an optional `visualStyleId`. When it is absent, `energy-source` still uses `solarParts` and a residential habitat still uses `habitatParts`. When it is present, a small registry in code maps the id to a mesh function. Swapping the style or the GLB leaves the id, placement, `resourceRefs`, role, and flows in place.

The registry is code, like the building templates. It is not a new storage key and not a new renderer. Three.js and `@react-three/fiber` stay.

## 7. Asset replacement

The assignment path already exists in `CityObjectMesh`: a model URL wins. Habitat, solar, healthcare, education, agriculture, and water treatment each have a procedural mesh that runs only when the representation is not a model. An optional `visualStyleId` is still a proposal.

| Stored choice | Drawn mesh | Function and rates |
| --- | --- | --- |
| No `visualStyleId`, primitive representation, habitat or energy-source | Current `habitatParts` or `solarParts` | Unchanged |
| `visualStyleId` naming another registered style | That style, still sized from `placement.size` | Unchanged |
| `representation.kind === 'model'` | The GLB, with the current fallback if the file is missing | Unchanged |

A style that ignores `placement.size` is a defect. Selection, movement, rotation, and resize keep using the stored size, as they do now.

## 8. Placement rules

Rules are records on the plan. The reference template ships with a set the user can edit. The checker reads the records. It does not hide a private list of allowed pairs in the function body.

Reference warnings:

| Object function | Allowed zones in the reference template | Reason shown |
| --- | --- | --- |
| `residential` | `residential` | A home belongs in a residential belt |
| `energy` | `energy`, `ecology` | Generation belongs in an energy zone. The reference outer belt is ecology and also allows renewable energy |
| `food` | `food` | Growing belongs in the agricultural belt |
| `research` | `research`, `core` | Research belongs in the research rings or the core |
| `education` | `education`, `core`, `residential` | Learning belongs in the core, a learning cell, or a residential district |
| `healthcare` | `healthcare`, `core` | Care belongs in the core or a care cell |
| `culture` | `culture` | A cultural building belongs on the cultural band |
| `manufacturing` | `manufacturing` | The reference rings do not include a manufacturing cell, so this warns until one is assigned |
| `water` | `water` | Water works belong on the waterway |
| `recycling` | `recycling`, `manufacturing` | Recovery belongs in a recovery or manufacturing cell |
| `ecology` | `ecology` | Open land stays on an ecology cell |

An object whose function is unmapped produces no zone warning. An object outside every ring warns that its center is outside the masterplan. A city with no plan produces no planning warning.

Healthcare and education add a proximity rule, also stored: the object's center should lie within a stored distance of a residential cell, measured to the nearest point of that cell. The reference distance is 400 m, an engineering default. The warning names the distance and the missing residential cell. It does not compute a route.

The first checker uses the object center only. Footprints that cross a boundary can wait. The message includes the object name, the object function, the zone function under the center, and the rule reason.

Save, move, and delete stay available. The editor can list the warnings beside the object. The viewer can show the same list without the editing tools.

## 9. Transportation

Published proposals, left as proposals:

- Inside the city, transveyors move on circular, radial, and vertical paths and replace the role of buses and elevators. An outer circular route joins the radial and vertical runs.
- Between cities, the transportation page names maglev trains, aircraft, VTOL aircraft, and sea freight. Airports are described with radial runways. Those are intercity systems.
- The plan page asks for cities and transport to be redesigned together so they stay clean and usable.

NeoTerra decisions:

- `Road` stays a path of control points and object anchors. A road is still not a resource flow.
- A later slice may write a ring or a radial line into a `Road` by sampling `ringCorridor` or `sectorRay`. That is a drawing of a path. It is not a passenger simulation.
- Vertical movement does not fit `Road`, which has no height along the path. A vertical link would be a new record and is out of this proposal's first slices.
- Transveyors, maglev, VTOL, and freighters are not objects in the first slices.
- The distribution center is not turned into a station by this page.

## 10. Resource-oriented checks

The first spatial feedback is the warning list in section 8, plus the electricity balance that already exists. Each check has a visible input.

| Question | Input the first version uses | What it refuses to invent |
| --- | --- | --- |
| Is generation in an energy zone? | Object function and the cell under the center | A yield from the zone area |
| Is a home in a residential belt? | The same pair | A population count |
| Can care and learning be reached from homes? | The stored proximity distance | A street network or a travel time |
| Is electricity connected and delivered? | The existing role, flow, and line limit | A rate from the fact that a line is drawn |
| Is water available? | A source and a reservoir can cite surface freshwater. NeoTerra stores no quantity until one is entered. Treatment still cites potable water and does not run from placement | A throughput, a purification efficiency, or a volume taken from the waterway ring |
| What is the environmental effect? | A warning when the rule says the function is outside its zone | An impact score |

`calculateEnergyBalance` stays the electricity day. Production remains separate from delivered energy. A missing line limit remains unavailable. Sample assumptions stay on the training action.

A later optimizer needs a written objective, constraints, and units before any code. This page does not define that objective.

## 11. Editor workflow

The current editor remains the way to place, move, rotate, resize, connect, and save. The planning steps are a later mode on that same editor. They do not replace Layout or Systems.

```mermaid
flowchart TD
  template["1. Choose a plan template"] --> size["2. Set the center and the outer radius"]
  size --> rings["3. Edit ring radii and functions"]
  rings --> sectors["4. Set the sector count and the offset"]
  sectors --> zones["5. Override cells where a sector differs"]
  zones --> generate["6. Save the masterplan geometry"]
  generate --> infrastructure["7. Place infrastructure the user chose"]
  infrastructure --> buildings["8. Place buildings the user chose"]
  buildings --> connect["9. Connect resources with the current flow tools"]
  connect --> validate["10. Read the warning list and the electricity balance"]
```

Step 6 saves rings, sectors, and rules. It creates no buildings. Steps 7 and 8 use the templates that already exist, plus later archetypes one at a time. Step 9 uses `ResourceFlow` and the electricity role. Step 10 explains mismatches. It does not move an object to "fix" it.

The viewer shows the plan and the warnings without the placement tools.

## 12. Implementation roadmap

Work waits for an explicit approval. The approved task should name one band. A later band does not start by skipping an earlier one.

| Band | Result | Left untouched |
| --- | --- | --- |
| 1. Plan geometry | Implemented. `city-plan.ts`, the reference template, warnings, and optional `plan` on the draft | Scene, templates, solver, and the Aurora and Meridian records |
| 2. Plan overlay | Implemented. The editor and the viewer draw `planOverlay` when the draft has a plan and the Master plan layer is on | No generated buildings |
| 3. Apply template | One command copies `plan:fresco-reference` onto the open draft after confirmation | Demo cities gain a plan only if the user applies it there |
| 4. Visual style id | Optional style on the object, registry defaults matching habitat and solar | Roles, flows, and placement |
| 5. Plan roads | A command writes one circular or radial `Road` from the plan geometry | No movement simulation |
| 6. One new archetype | A single function from the taxonomy, with a stored resource role and a test | The other functions stay names |

Band 1 is the smallest sound step. It can be tested without a scene and without a new building. Band 6 is not part of that step. Water, recycling, research, and transport buildings wait for their own task, with a unit and an interval before any new balance.

## 13. Tests for band 1

When band 1 is approved, the tests should cover:

- A point in sector `0` at north, and the next point across the boundary, for 8 sectors and for 6 sectors.
- A point on a ring boundary belonging to the outer ring.
- A point beyond the last radius reported as outside.
- A cell override beating the ring function.
- A residential center in an energy cell producing the residential rule's reason.
- An energy center in an energy cell producing no zone warning.
- An unmapped distribution center producing no zone warning.
- A missing plan producing no warning and surviving a layout round-trip.
- An Aurora draft without `plan` keeping its object ids, positions, and empty `resourceRoles`.
- A Meridian draft round-trip with no plan and no new flows.
- A saved plan round-trip keeping radii, sector count, and rules.
- A sector count of 1 and a sector count of 8 both locating a point.
- The electricity tests that already exist, unchanged, including missing versus zero and a missing line limit.

`npm test` for the new module and `layout.test.ts`, then `tsc` and the production bundle, with the known catalog union errors reported separately if they remain.

## 14. Compatibility

- Layout version stays 2. `plan` is optional. Version 1 files still parse.
- No new `localStorage` key.
- `CityObject` fields used today stay required exactly as they are. `visualStyleId` arrives in band 4, optional, and absent means the current mesh.
- Habitat classification stays `facilityType === 'habitat'`, or a missing facility type with `category:habitat`.
- Solar classification stays `facilityType === 'energy-source'`.
- `calculateEnergyBalance` is not rewritten.
- Roads, flows, and catalog cards are not converted into zones.
- Reset city still drops the browser draft, including a plan if one was saved there.
- Demo ids are still not overwritten by import.

## Related

- [City model](../core-systems/city.md)
- [Audit](audit.md)
- [Proposed object architecture](target-architecture.md)
- [Roadmap](roadmap.md)

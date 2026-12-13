# Unified resource system proposal

The electricity lookup in `src/domain/resource-solver.ts` is implemented. `calculateWaterTreatment` in `src/domain/water-treatment.ts` is a separate treatment account for an explicit input. It is not registered, and a city draft does not store that input. `reportWaterSource` and `calculateReservoirStock` in `src/domain/water-storage.ts` are separate surface-freshwater accounts. A draft may store them. They are not a city water balance and they are not registered. `calculateWaterDistribution` in `src/domain/water-distribution.ts` is a separate surface-freshwater distribution account. A draft may store a main. It is not registered. `allocateResource` in `src/domain/resource-economy.ts` is a separate demand and allocation account. A draft may store a demand and a consumption. It is not registered. A draft may also store a population record on a residential building. A per-person quantity fills a request only when that request is absent and the headcount, quantity, unit, and matching interval are entered. NeoTerra stores the north habitat identity with no headcount. `calculateProduction` is a separate optional process and is not registered. NeoTerra stores no process. Food, heat, waste, and the other families on this page are not implemented. `calculateEnergyBalance` is unchanged. No facility gained a production or consumption rate from this page.

The [city model](../core-systems/city.md) is the current city record. The [resource catalog](../core-systems/resource-catalog.md) and the [quantity library](../core-systems/quantity-library.md) are the current identity and unit libraries. The [target architecture](target-architecture.md) still describes object fields and the editor path. This page is the resource-accounting proposal those pages point at. The operating model below includes stages that are not in the source. A later heading marks each one.

## Resource-based economy

NeoTerra is intended to operate as a physical resource-based economy. The city exists, runs, and develops according to the resources it can obtain, transform, store, distribute, and consume, and according to the production capacity that can act on those resources. Money is not a prerequisite for an internal allocation or for a physical operation. A cubic metre of water, a kilowatt-hour, and a mass of material are not prices. They are not added together.

The absence of money is not the absence of constraint. A missing input, a full store, a line that is out of service, a production capacity, a travel time, and a labor hour that has not been entered are still limits. The city does not satisfy a demand by creating the resource. It reports the shortage and can later answer it by production, a reserve, an external physical exchange, or a smaller request. None of those answers is implemented as a city-wide controller.

This section is the intended cycle. The [verified implementation](#verified-current-implementation) and the [status matrix](#implementation-status) say what the source does today. The [roadmap](roadmap.md) keeps the habitat and solar history. It does not absorb this cycle as finished work.

### Quantities that stay distinct

| Quantity | Meaning | What it is not |
| --- | --- | --- |
| Physical resource | One catalog identity, such as `resource:water.surface-freshwater` or `resource:electricity` | A sum across families |
| Production capacity | How much a process can do over an explicit interval | The stock sitting in a store |
| Stock | A quantity at one moment | A rate, and not a demand |
| Flow | A quantity moving over an interval, or a direction recorded by `ResourceFlow` | Proof that the quantity was calculated |
| Demand | What a consumer requests over an interval | Consumption, and not zero when the field is absent |
| Allocation | How much of an explicit supply is assigned to that request | Delivery through a pipe, and not consumption |
| Delivery | What a transport or distribution account says arrived | The allocation, unless a task connects them |
| Actual consumption | What was used | The allocation, unless someone entered that use |
| Loss | Quantity that left the useful stream in a named process | Unmet demand |
| Secondary resource | An output of a recovery process, with its own identity | A copy of the primary stock |
| Unmet demand | Requested quantity that was not allocated or not delivered | A missing measurement |

A missing number stays absent. An entered zero stays zero. Stocks, rates, and capacities do not convert into each other unless the quantity library can convert the units and an interval was entered where a rate becomes a volume or an energy.

### How the city is meant to run

The intended operation is one cycle. Each stage names a physical change. A resource does not appear, vanish, or get counted twice unless a transformation, a loss, or an external exchange is part of the account.

1. **Acquisition.** The city takes a primary resource from a source it can name: surface freshwater, sunlight, a mineral class, a crop, or an external shipment. The catalog already names those classes. Only surface freshwater has a city source account, and NeoTerra stores no volume on it.
2. **Extraction or production.** A facility turns a source or an input into an output. Electricity production is the only production the day solver reads, and only from an entered role. A solar mesh does not produce a number by itself.
3. **Transformation.** Treatment, manufacture, and food processing change identity. `calculateWaterTreatment` turns an explicit source into `resource:potable-water`. It is not wired to a city draft. No factory recipe is in the source.
4. **Storage.** A stock is held apart from the flow that filled it. `calculateReservoirStock` does this for surface freshwater when the quantities are entered. Electricity `stores` and `stock` can be saved and are not read by the day balance. Food storage is a catalog card, `resource:food.stored-food`, with no city quantity.
5. **Transport and distribution.** A network moves a resource from storage or production toward consumers. Surface-freshwater distribution and the electricity line balance are the two accounts that exist. A road is not a resource link.
6. **Allocation.** An explicit supply is divided across explicit requests. `allocateResource` does this for one resource and one interval. Electricity uses its own day solver instead. Neither solver invents supply.
7. **Consumption.** A consumer records what it used. That record cannot exceed the allocation in `resource-economy.ts`. Electricity `consumes` is the request the day solver tries to meet. It is not a second meter of what was used after delivery.
8. **Waste.** Use and processing leave `resource:solid-waste`, `resource:water.wastewater`, or another waste identity. Those cards exist. No city account collects them.
9. **Collection and processing.** A future sanitation or recycling work would read a waste stock and a capacity. `resource:urban.sanitation` and `resource:capacity.recycling` name the works. They store no rate.
10. **Recovery.** A future process would emit a secondary resource under its own id. Recovered metal is not a new mine. Treated wastewater is not `resource:potable-water` unless a treatment account says so.
11. **Return to production.** The secondary resource can be an input to a later process. That link is not in the source. `resource:urban.circular-flow` is marked `future` on the catalog card.

Hospitals, schools, housing, workshops, and farms are placeable buildings. Placement does not give them a water, food, material, or medicine rate. Essential services are intended to carry a higher allocation priority when a demand is entered. No emergency-reserve account exists.

A surplus is an unallocated remainder or a stock that was not drawn down. The allocation report calls the first one remaining supply. The reservoir report calls the second one ending stock. They are not the same number, and neither is redirected automatically. A deficit is unmet demand or a distribution shortfall. The source reports it. It does not start a new plant.

### Resource categories

The catalog in `src/domain/civilization-resources.ts` is the identity list. City `ResourceType` rows share an id when they are the same thing. This table names the families the economy is meant to cover. It does not add ids.

| Family | Existing identities | City calculation today |
| --- | --- | --- |
| Water | `resource:water.surface-freshwater`, `resource:water.groundwater`, `resource:water.atmospheric`, `resource:potable-water`, `resource:water.process`, `resource:water.wastewater` | Source, reservoir, distribution, and demand for surface freshwater. Treatment is an explicit function and outputs potable water. Groundwater, atmospheric water, process water, and wastewater have no city account |
| Energy | `resource:electricity`, `resource:energy.solar-radiation`, `resource:energy.wind`, `resource:energy.hydro-flow`, `resource:energy.biomass`, `resource:energy.geothermal-heat`, `resource:energy.fossil-fuel`, `resource:energy.heat-supply`, `resource:energy.storage` | Electricity day balance only. Heat supply is a catalog card. Hydro flow is not a freshwater volume |
| Food and agriculture | `resource:bio.crops`, `resource:food.staples`, `resource:food.stored-food`, `resource:food.animal-products`, `resource:agriculture.seed`, `resource:agriculture.feed`, `resource:agriculture.irrigation` | Controlled-environment agriculture can be placed. It writes no yield. Irrigation capacity is not a volume of water |
| Raw materials | `resource:mineral.construction-stone`, `resource:mineral.sand-gravel`, `resource:mineral.industrial-minerals`, `resource:organic.timber` | Catalog cards. No extraction account |
| Manufactured materials | `resource:material.glass`, `resource:material.ceramics`, `resource:material.polymers`, `resource:material.composites`, `resource:goods`, `resource:materials` | `resource:materials` and `resource:goods` are city flow types. No factory balance reads them |
| Biological resources | `resource:bio.livestock`, `resource:bio.fisheries`, `resource:bio.pollinators`, `resource:ecosystem.forests` | Catalog cards. A forest ecosystem is not timber |
| Construction materials | `resource:construction.cement`, `resource:construction.concrete`, `resource:construction.structural-timber`, `resource:construction.masonry` | Catalog cards. No bill of materials |
| Healthcare supplies | `resource:health.medicines`, `resource:health.devices`, `resource:health.facilities` | The healthcare building is placeable and stores no supply |
| Recyclable material and waste | `resource:solid-waste`, `resource:capacity.recycling` | The waste id is a city flow type. No mass and no recovery rate are stored |
| Secondary resources | No separate “secondary” flag | A recovered output would use an existing material or water id, or a later card. This page does not create one |

Each family keeps its own unit. Water volumes, electricity energy, food mass, and a recycling capacity are not one total.

### Production

`calculateProduction` reads one stored process. The output exists only after that process has the quantities it needs, and an entered actual output is still separate from potential. `template:workshop` and `template:production-facility` place buildings. They do not define a recipe, and NeoTerra does not store one. The solar facility produces electricity only after an electricity role is saved. That role is not this process.

Future chains are dependencies between existing cards, not new ids. Crops depend on soil, water, and seed. Staple foods depend on crops. Stored food depends on staples. Potable water depends on a source and on electricity in the catalog notes, and the treatment function does not read a city power role. Cement and concrete depend on minerals and fuel. Medicines depend on process chemicals. None of these dependencies is a solver.

### Consumers

A consumer is an object or, later, a population group that can request one or more resources. The buildings that can be placed today include habitats, healthcare, education, agriculture, workshops, production facilities, the distribution center, and the water works. Only two consumer paths store a request:

- Electricity uses `ObjectResourceRole.consumes` on the city draft. A habitat can store that role. Placement does not write it.
- Surface freshwater uses `resourceDemands`. NeoTerra’s surface-water consumer stores that identity with no quantity. A habitat, a clinic, or a school can store a demand from the inspector. Placement does not write one.

Requested demand, allocated supply, delivered quantity, actual consumption, and unmet demand stay separate. `allocateResource` assigns supply. It does not write consumption. `reportCityDistribution` delivers surface freshwater to the main. It does not read the consumer demand. The electricity solver delivers along `ResourceFlow` rows. It does not write an “actually used” meter.

A residential request can be entered directly, or it can be the product of an entered headcount and an entered per-person quantity over the same interval. The product is not added to an entered request. Electricity `consumes` is not written from the headcount. Healthcare and education can store their own demand. That category label does not change who is served first. Public administration and emergency services have no facility type. Transport demand is not modeled. Labor is a constraint this model must not ignore later. It is not a resource id and it is not calculated.

### Allocation

`allocateResource` is the reusable rule. Its policy id is `priority-ascending`. A smaller priority is served first. Equal priorities are ordered by demand id, ascending. The supply quantity and each in-service demand must share a compatible unit and the same interval duration. An out-of-service consumer takes nothing. A missing supply or a missing in-service request yields no totals.

Available supply equals allocated quantity plus remaining supply. For each in-service consumer, requested demand equals allocated quantity plus unmet demand. The function does not increase the supply to close a gap.

Electricity allocation is a different function, `calculateEnergyBalance`. It also refuses to treat a missing line limit as unlimited capacity, and it reports a shortfall instead of inventing generation. The two policies are not one registry entry. Water allocation is not registered.

An emergency reserve, a protected share for clinical facilities, and a rule that drops ordinary demand before clinical demand are intended and not implemented. A priority field can be entered on a surface-freshwater demand or on an electricity role. That field is not a hospital protocol.

Allocation is not purchasing. No price, wage, tax, or budget decides the split.

### Recovery

The circular step is intended and not implemented. Collection would read a waste stock. Sorting and treatment would be explicit processes with losses. Recycling and biological processing would emit a named secondary resource. Examples that belong to a later task, and are not results in the application:

- Organic waste can become compost or a biogas feedstock. `resource:energy.biomass` exists. No conversion function writes it from `resource:solid-waste`.
- A metal card can receive recovered metal. That mass is not a new mine output.
- `resource:water.wastewater` can be treated into `resource:water.process` for a technical use. Drinking water would be a separate process that names `resource:potable-water`. `calculateWaterTreatment` does not read a source resource id. Its output id is always potable water for the volume it accepts. It is not connected to a wastewater stock, and calling it is not a claim that the input was wastewater or freshwater.
- Construction rubble can be processed toward `resource:mineral.sand-gravel` or another existing construction card. No such process exists.

`resource:capacity.recycling` is a capacity, not a recovered mass. `resource:urban.circular-flow` is a future catalog card, not a running loop.

### Infrastructure

Infrastructure is the works that make a later flow possible. The catalog names water supply, sanitation, electricity generation, heat supply, and energy storage. The city draws electricity lines from `ResourceFlow`, a surface-freshwater main from `waterDistribution`, and roads from `Road`. Warehouses and heating networks are not city objects with accounts.

A pipe, a road, a power line, or a tank does not mean the resource is moving or available. NeoTerra’s main and its consumer connection are dashed and have no arrow while their quantities are unset. An electricity line without a limit does not deliver. A distribution center mesh does not set a facility type and does not carry water.

### Resilience

Resilience, in this economy, is the ability to keep essential physical services running when a source, a plant, or a line fails. The intended tools are a named reserve, a higher priority for critical demands, an allocation that runs again on the remaining supply, a second source, a lower request, and a record of what failed. Financial savings are not that reserve.

What exists today is narrower. An electricity role can store a priority, and the day solver serves a smaller number first. A surface-freshwater demand can store a priority for `allocateResource`. A reservoir can store a stock when someone enters it. NeoTerra’s stock is unset. There is no emergency flag, no import record, and no recovery scenario.

### External exchange

A later city may take in a physical resource it does not produce and send out a surplus it does not need. The shipment would be a quantity of an existing resource id over an interval, with a direction. Equipment that the city cannot make would arrive as `resource:goods` or a more specific card, still as a quantity, not as a price.

Money can be added later as an optional external valuation. It must not become an input to `calculateEnergyBalance`, `allocateResource`, or a water account. Prices, wages, taxes, markets, and gross product are not in the source and are not part of this stage.

### Principles

- One catalog id is the resource. City flows reuse that id. They do not create a second database.
- City drafts, the catalog, and the quantity library stay in separate storage keys. New draft fields stay optional.
- Domain calculations do not read the mesh. A GLB does not change a facility type, a resource id, or an account.
- Units come from the quantity library. An interval is entered when a rate becomes an amount.
- A missing value is not zero. An entered zero is zero.
- A stock, a rate, and a capacity stay different.
- Demand, allocation, delivery, and consumption stay different.
- The same water is not subtracted twice. Treatment output is not reservoir inflow.
- Rules are deterministic and covered by tests before they are called a balance.
- A demonstration city does not receive invented operational quantities.

### Implementation status

The status is taken from the source named in the row. A page that describes a future stage is not an implementation.

| Area | Status | What the source does |
| --- | --- | --- |
| Resource catalog | IMPLEMENTED | `src/domain/resource-catalog.ts` and `src/domain/civilization-resources.ts`. Cards, links, and built-in ids. A link has no rate |
| Quantity library | IMPLEMENTED | `src/domain/quantity`. Built-in definitions in code. User definitions in `future-city.quantity-library.v1` |
| Water source | PARTIALLY IMPLEMENTED | `reportWaterSource` reads an entered surface-freshwater availability. NeoTerra’s intake stores none. The function is not registered |
| Reservoir | PARTIALLY IMPLEMENTED | `calculateReservoirStock` reads entered stock, capacity, inflow, and outflow. Treatment output is not an inflow |
| Water treatment | PARTIALLY IMPLEMENTED | `calculateWaterTreatment` accepts an explicit input and returns potable water. A city draft does not store that input |
| Water distribution | PARTIALLY IMPLEMENTED | `calculateWaterDistribution` and `reportCityDistribution`. NeoTerra stores the main without quantities. The line is not a `ResourceFlow` |
| Electricity | IMPLEMENTED | `calculateEnergyBalance` and `resolveResourceBalance` for `resource:electricity` only. The day solver does not read stored energy |
| Resource demand | PARTIALLY IMPLEMENTED | `resourceDemands` can store a request, a unit, an interval, and a priority. A habitat, clinic, or school can store one from the inspector. NeoTerra’s surface-water consumer stores the identity only. Electricity demand remains `consumes` |
| Resource allocation | PARTIALLY IMPLEMENTED | `allocateResource` implements `priority-ascending` for an explicit supply. `reportCitySurfaceEconomy` uses delivered surface freshwater when the distribution result is ready. It is not registered |
| Actual consumption | PARTIALLY IMPLEMENTED | `resourceConsumption` is optional and cannot exceed the allocation. NeoTerra stores none. Electricity has no separate consumption meter |
| Population demand | PARTIALLY IMPLEMENTED | Optional `populations` names a residential building. The headcount may be omitted. A per-person quantity is used only when the request is absent. NeoTerra stores no headcount and no coefficient. Food, heat, and waste are not calculated |
| Industrial production | PARTIALLY IMPLEMENTED | `calculateProduction` in `src/domain/production.ts` reads one optional process on a workshop or a production facility. NeoTerra stores neither process. The result is not connected to electricity, treatment, storage, distribution, or allocation |
| Agriculture | PARTIALLY IMPLEMENTED | The agriculture building can be placed on a food cell. It writes no yield and no water demand |
| Food production | PLANNED | Catalog cards exist. No production function |
| Waste processing | CONCEPTUAL | `resource:solid-waste` and `resource:water.wastewater` exist as identities. No collection account |
| Circular economy | CONCEPTUAL | `resource:capacity.recycling` stores no rate. `resource:urban.circular-flow` is a future card. No recovery function |
| Economic balance reporting | PARTIALLY IMPLEMENTED | The Economy view reads `reportCityElectricity` and `reportCitySurfaceEconomy` separately. It does not add kWh to cubic metres. Food, heat, and waste stay unimplemented |
| External resource exchange | CONCEPTUAL | No import, export, or shipment record |
| City resilience | CONCEPTUAL | Priority on an entered electricity role or water demand is the only related field. No reserve policy and no failure scenario |

### Intended progression

These stages follow the accounts above. A stage is not started by this page.

1. Resource infrastructure and physical accounting. Electricity, surface-freshwater source, reservoir, and distribution are in the source to the extent the matrix says. Treatment is explicit and unwired. Other families are not.
2. Resource demand and allocation. The reusable allocator and one unset NeoTerra consumer are in the source. Electricity keeps its own day balance.
3. Population and facility consumption. Not started. Housing, care, learning, and municipal services would each store their own requests.
4. Industrial production chains. A generic process can be stored and calculated. No NeoTerra recipe is stored. Electricity generation, agriculture, treatment, and material chains are not running on that process.
5. Agriculture and food production. The building is placed. The yield is not started.
6. Waste and circular recovery. Not started.
7. An integrated city simulation. Not started. It would call the family accounts. It would not add their units into one number.
8. External physical exchange, with money left outside the physical accounts. Not started.

## Verified current implementation

Three stores stay separate. None of them is a balance.

| Store | Key | What it holds today |
| --- | --- | --- |
| Resource catalog | `future-city.resource-catalog.v1` | Universal cards and `produces`, `uses`, `related`, and `depends-on` links. A link has no rate |
| Quantity library | `future-city.quantity-library.v1` | User-defined properties, quantities, and units. Built-in definitions stay in code |
| City draft | `future-city.layouts.v1` | Objects, systems, `ResourceFlow` links, optional `resourceRoles`, optional `linkLimits`, an optional plan, and optional `waterSources`, `reservoirs`, `waterDistribution`, `resourceDemands`, and `resourceConsumption` |

A city `ResourceType` is not a catalog card. Where the thing is the same, the id is shared. The city type list in `src/data/demo/records.ts` is electricity, potable water, surface freshwater, materials, goods, and solid waste. Surface freshwater uses the catalog id `resource:water.surface-freshwater`. The display unit `m3` is not a stored volume.

### Implemented

Electricity for one day is the only balance.

`calculateEnergyBalance` in `src/domain/balance.ts` reads existing `ResourceFlow` rows for one `resourceTypeId`, the `ObjectResourceRole` rows for that id, and a `LinkLimit` for every one of those flows. The result is not stored. The inputs are not rewritten.

The result keeps these quantities apart:

| Result field | Meaning in the current solver |
| --- | --- |
| `generated` | Sum of entered production |
| `requested` | Sum of entered consumption |
| `LinkBalance.capacity` | The most a line may send |
| `LinkBalance.sent` | What the line sends, after capacity and what the source can pass on |
| `LinkBalance.arrived` | What remains after the line loss |
| `delivered` | What is counted toward requests |
| `shortfall` | Requested consumption that did not arrive |
| `ObjectBalance.forwarded` | What an object sends onward |

`reportCityElectricity` returns `not-set` when no electricity role is stored, `unavailable` when the solver refuses, and `ready` with the balance otherwise. A missing line limit is a refusal. The report message is that the link has no limit. The line is not treated as unlimited.

The inspector writes a role through `energyRoleFromFields`. A blank field is omitted. A typed zero is stored. An all-blank save is rejected. `stores` and `stock` can be saved. The day calculation does not read them.

`sampleEnergyAssumptions` is 100 kWh/day of production, 30 kWh/day of workplace consumption, and 100 kWh/day of line capacity. `sampleElectricityRole` and `loadEnergyExample` write those figures only when that training action is used. Habitats are skipped. A facility whose electricity role is `unassigned` is skipped. The figures are not catalog measurements.

### Partial

`ObjectResourceRole` already has `resourceTypeId`, so a role can name a resource other than electricity. The inspector form and `energyRoleFromFields` always write `resource:electricity`. `stores` and `stock` are validated and persisted, and the graph builder ignores them.

`ResourceFlow` may carry `quantity`, `unit`, `interval`, `capacity`, `loss`, and `basis`. `createConnection` writes none of those fields. Its reliability note says the link is a direction and the quantity is not calculated. The solver reads capacity, loss, and in-service from `LinkLimit`, not from the flow.

A missing production or consumption is treated as no contribution inside one solver run (`?? 0`). A missing priority is treated as 1 inside that run. Those stand-ins are not written back onto the draft.

`energyFacilityRole` labels a habitat as a consumer, a solar facility as a source, a distribution center as a distribution node, and a workshop or production facility as a consumer. Healthcare, education, agriculture, water treatment, a surface-water source, and a reservoir stay `unassigned`. The label does not create a rate.

The city can create a flow for any of the five city resource types. Only electricity flows are passed to the solver. Water, materials, goods, and waste layers in the editor are visibility toggles.

### Placeholder

| Record | What exists | What is absent |
| --- | --- | --- |
| `resource:potable-water` | City type, display unit `m3`, catalog card with the same id. Water treatment cites it and creates no flow. `calculateWaterTreatment` can read an explicit source, loss, capacity, and interval | The draft stores none of those inputs. The registry does not call the water function. Placement still writes no volume |
| `resource:food.staples`, `resource:food.stored-food`, `resource:bio.crops` | Catalog cards. Agriculture maps to the plan function `food` | No city food type, no yield, no food balance |
| `resource:materials`, `resource:goods` | Coarse city types. The catalog does not copy these ids | No mass balance. They are not substitutes for a named material card |
| `resource:solid-waste` | Shared city type and catalog card. `resource:capacity.recycling` is a capacity card with no recovery rate | No recycling building, no waste balance |
| `resource:water.surface-freshwater` | Catalog card and city type with the same id. A water source and a reservoir cite it. `reportWaterSource` and `calculateReservoirStock` read an entered quantity | The NeoTerra objects store no quantity until one is entered. The registry does not call either function |
| `resource:water.groundwater`, `resource:water.process`, `resource:water.wastewater`, `resource:water.atmospheric` | Catalog cards | Not the source used by this slice, and not city flow types |

Catalog links do not carry rates. A catalog `produces` or `uses` link is not a city `ResourceFlow`. A city `resourceRefs` list is not a role and not a flow.

## Proposed architecture

One resource family is one conservation story. Electricity, water, food, and materials do not share one equation. They share an identity, a quantity, a time basis, and a lifecycle. The solver for a family is registered by `resourceTypeId`. Electricity's registration is the function that already exists.

```mermaid
flowchart LR
  catalog["Catalog card and quantity library"] --> identity["Resource identity"]
  identity --> account["City account on one object"]
  account --> production["Production"]
  account --> consumption["Consumption"]
  account --> storage["Storage"]
  production --> distribution["Distribution link"]
  storage --> distribution
  distribution --> consumption
  distribution --> transformation["Transformation"]
  transformation --> production
  consumption --> recovery["Recovery"]
  recovery --> production
```

The diagram is a proposal. Only the electricity path from an entered production, through a limited link, to an entered consumption is calculated today. Storage, transformation, and recovery have no solver.

### Resource identity

The stable id stays the catalog id when the city and the catalog name the same thing.

| Family | Id to keep | Do not add |
| --- | --- | --- |
| Electricity | `resource:electricity` | A second electricity id |
| Potable water | `resource:potable-water` | A parallel drinking-water id |
| Food | `resource:food.staples` for the product, `resource:food.stored-food` for the stock, `resource:bio.crops` for the crop | `resource:food`, and do not reuse `resource:goods` |
| Raw materials | The specific catalog card, such as `resource:mineral.sand-gravel` or `resource:organic.timber` | A solver on the coarse city id `resource:materials` |
| Manufactured materials | The specific catalog card, such as `resource:metal.iron-steel` or `resource:construction.structural-timber` | A solver on `resource:goods` |
| Reusable materials | A recovered product card chosen when that slice is approved, plus `resource:capacity.recycling` as capacity rather than mass | An invented recovered-mass id on this page |
| Waste | `resource:solid-waste` for solids. `resource:water.wastewater` stays a different card | One waste id that covers solids and wastewater |

A city flow type is added only when a slice names the unit, the interval, and the tests. Adding `resource:food.staples` to the city type list would be that later slice, using the catalog id, not a new spelling.

### Production, consumption, storage, distribution

A city account is the existing `ObjectResourceRole`, extended only when a slice needs a field the role does not have. Today the role can store production, consumption, storage capacity, stock, and priority for one object and one resource id.

| Lifecycle step | Record that already exists | Rule that stays |
| --- | --- | --- |
| Production | `produces` | Absent until entered. Zero means none |
| Consumption | `consumes` | Absent until entered. Zero means none |
| Storage capacity | `stores` | Saved and unused by the electricity day |
| Stock | `stock` | Saved and unused by the electricity day |
| Distribution | `ResourceFlow` plus `LinkLimit` | A flow is a direction. Capacity, loss, and in-service live on the limit |
| Priority | `priority` | Absent until entered. The electricity run uses 1 only as a calculation stand-in |

Transformation and recovery are defined with stocks and flows below. No rates exist for them now.

### Units and time

A simulation quantity is a number plus a quantity id and a unit id from the quantity library, plus a time basis when the number is a rate.

| Idea | Proposed representation | Electricity today |
| --- | --- | --- |
| Unit | `unitId` from the quantity library | The balance result fixes `unit: 'kWh'` |
| Quantity | The library quantity, such as energy, volume, or mass | Energy, reported as kWh for one day |
| Time basis | An interval id on the account, such as `day` | `interval: 'day'` on the balance result |
| Capacity | A limit on a link, in the same unit and interval as the account | `LinkLimit.capacity` in kWh for that day |
| Storage amount | `stock`, in the stock unit, not in the rate unit | Field exists and is unused |
| Losses | A fraction from 0 to 1 on the link limit | `LinkLimit.loss` |
| Missing value | The field is omitted | A blank inspector field is omitted |
| Explicit zero | The number 0 is stored | A typed 0 is stored |

The city draft does not gain its own unit table. A display string in `Metric` is not a simulation quantity. A catalog measurement is not copied onto the city object.

Electricity stays per day because that is the tested interval. Water, food, and materials choose their own interval when their solver is approved. A food season and an electricity day are not the same period, and the architecture does not add them into one total.

## Population and essential services

A population record is `PopulationRecord` in `src/domain/resource-economy.ts`. It has an id, the residential object id, and an optional count. One building holds one record. `setPopulation` accepts a habitat (`facilityType` `habitat`, or no facility type and `category:habitat`). A clinic or a school is rejected. The count is omitted until someone types it. A typed zero stays zero. Household size and demographic fields are not stored, because no calculation reads them.

`prepareDemand` chooses the allocation input:

| Basis | When it is used | What allocation reads |
| --- | --- | --- |
| Configured | `requested` is present | That entered quantity. A theoretical product may sit beside it and is not added |
| Population | `requested` is absent, the cited headcount is present (including zero), and the per-person quantity and both intervals match | Headcount times the per-person quantity, in the per-person unit, over that interval |
| Unset | The request is absent and the product cannot be formed | The stored demand, so a missing request stays unavailable |

A per-person quantity needs a unit from the quantity library and its own interval. A mismatched interval with no entered request is `interval-mismatch`. The same mismatch beside an entered request leaves the entered request in place and omits the theoretical product. A missing headcount or a missing coefficient does not become zero.

`category` on a demand is `residential` or `essential`. It is a label. `allocateResource` still sorts by priority, then demand id. An essential service is not served before a residence unless its priority says so. When the surface-freshwater report is ready, `residentialRequested` and `essentialRequested` sum the requests in that result. A category with no request in the result omits its sum.

The habitat inspector can save the headcount and a demand. The healthcare and education inspectors can save a demand and mark it essential. They do not receive a headcount. Public administration and emergency services have no facility type and no template. Potable water (`resource:potable-water`) can be named on a demand. It has no city supply until treatment is connected, so that report stays unavailable. Surface freshwater is not treated as drinking water.

NeoTerra stores `population:neoterra:habitat-north` on `object:neoterra:habitat-north` with no count and no per-person quantity. Aurora and Meridian store no population. Deleting the building removes its population record. Electricity `consumes` is not written from the headcount.

These accounts stay out of this stage:

| Area | What is stored now | What is not calculated |
| --- | --- | --- |
| Habitat | Optional headcount and an optional resource demand | A second electricity term from residents. Food, heat, and waste |
| Healthcare and education | An optional demand, category `essential` | A served-population count, a medical model, or a curriculum |
| Agriculture | The building only | A yield from headcount |
| Water treatment | The existing explicit treatment account | A volume computed from population |

## Stocks, flows, capacity, transformation, and recovery

These words name different quantities. A future solver has to say which one it reads. The examples below have no stored numbers.

| Term | Definition | Electricity today |
| --- | --- | --- |
| Stock | An amount at one moment | `stock` can be saved and the day calculation ignores it |
| Flow | An amount produced, consumed, or transferred over an interval | `produces`, `consumes`, `sent`, and `arrived` are one-day energy quantities |
| Capacity | A maximum stock or a maximum rate | `stores` is an unused stock limit. `LinkLimit.capacity` is the maximum a line may send in the day |
| Transformation | A process that consumes one or more inputs and produces one or more outputs | Electricity has no transformation solver. `calculateWaterTreatment` is a separate potable-water account and is not the electricity equation |
| Recovery | A process that returns used material to a reusable stream | No recovery solver |

A loss is quantity that leaves the useful stream over the interval. On an electricity line it is `LinkLimit.loss`, a fraction from 0 to 1, applied to what the line sends. An unavailable result means the solver refused, including a missing electricity line limit. Unmet demand is requested or population need that was not delivered. Those three are different.

### Water treatment

`calculateWaterTreatment` keeps the water quantities apart. It uses `unit:m3` and `unit:L` for volume, `unit:m3-s` and `unit:m3-h` for flow, and `unit:s`, `unit:h`, or `unit:d` for the interval. Those ids are the quantity library. The city type's display string `m3` is not a second unit. A litre converts to cubic metres. A flow does not convert to a stock, and a kilowatt-hour does not convert to a volume.

| Quantity | What the function reads | What it does not do |
| --- | --- | --- |
| Source | A flow. The volume is that rate times the entered interval | It does not choose `resource:water.surface-freshwater`, `resource:water.process`, or `resource:water.atmospheric`. Those cards stay identities |
| Treatment loss | A fraction from 0 to 1 of the source volume | A missing fraction is not 0. The result is unavailable |
| Potential output | Source volume minus that loss | It is not assumed to equal the source |
| Treatment capacity | A maximum output flow over the same interval | A missing capacity is not unlimited. The result is unavailable |
| Potable output | The potential output, capped by that capacity. The id is `resource:potable-water` | The building citation is not this number |
| Unmet treatment | Potential output that capacity did not take | It is not unmet facility demand |
| Distribution loss | An entered fraction of the potable output | When the fraction is omitted, distribution is absent. An entered 0 is no loss |
| Stock | A volume at one moment | It is not added to the output and does not serve demand |
| Storage capacity | A maximum stock | It is not a flow and not the treatment capacity |
| Consumption | An entered facility flow over the same interval | A missing consumption is not zero and not a per-person figure |

A missing source, capacity, interval, or treatment loss makes the report `unavailable`. An explicit zero is calculated. The function does not read `ObjectResourceRole`, `ResourceFlow`, or `LinkLimit`, and it does not call `calculateEnergyBalance`.

The water-treatment template still only cites `resource:potable-water`. Placement writes no role, no flow, and no volume. A model representation replaces the mesh and leaves the facility type, category, size, and citation in place. Habitat, healthcare, education, and agriculture templates do not receive a water consumption from this function.

`calculateWaterTreatment` does not read a headcount. A residential demand is a separate record. It is not added to treatment output or to an electricity `consumes` role. A missing headcount or a missing per-person quantity leaves that request unset.

`resolveResourceBalance` still returns `unsupported` for `resource:potable-water`. The electricity lookup takes a `BalanceInput`. That input has no source, treatment capacity, interval, or treatment loss, so registering the water function there would report a solver that cannot read a draft. `unsupported` stays that registry result. `unavailable` stays the water function's result when its own required inputs are missing.

### Agriculture, as a future transformation

The hall has no resource citation and no yield. A later description would keep:

- Inputs: separate roles, for example potable water and electricity, each with its own unit and interval.
- Output: `resource:food.staples` over a configured production interval. A growing season is a valid interval. It is not an electricity day.
- Stock: `resource:food.stored-food` if the slice is about storage rather than harvest.
- Crop identity: `resource:bio.crops` remains the biological card, not the flow quantity.

A missing output stays absent. Population size does not produce a yield.

### Materials, processing, and recovery

A workshop or production facility can later cite named material cards as inputs and outputs. `resource:materials` and `resource:goods` stay coarse city labels and are not those cards. A process records each input flow, each output flow, and any residual `resource:solid-waste`. Recovery takes solid waste or a named scrap card and produces a named material card. `resource:capacity.recycling` stays a capacity description, not the recovered mass. Residual waste that is not recovered stays on `resource:solid-waste`. No mass is implied.

## Solver registry contract

`resolveResourceBalance` in `src/domain/resource-solver.ts` is the lookup. It has one active entry.

| Resource id | Registry result |
| --- | --- |
| `resource:electricity` | The existing `calculateEnergyBalance` function |
| Any other id, including potable water, food, materials, goods, and solid waste | Unsupported |

The electricity entry receives the same `BalanceInput` a direct call receives. `registeredResourceSolver('resource:electricity')` is `calculateEnergyBalance`. The lookup calls that function with the caller's input object and, when the function returns `ok: true`, returns that balance object as `ready`. It does not write roles, limits, or stand-in zeros. It does not read `stores` or `stock`. It does not require a draft migration. It does not add a catalog.

Callers keep three outcomes apart:

| Outcome | When |
| --- | --- |
| Unsupported | The id has no registered function. The registry does not call a solver and does not return a zero balance |
| Unavailable | The electricity function was called and refused. `reportCityElectricity` already maps that refusal to `unavailable`, except `no-rates`, which stays `not-set` |
| Ready | The electricity function returned `ok: true`. The city report stays `ready` with the same balance |

`not-set` remains the electricity report for a draft with no electricity role. Unsupported is not `not-set`. A water id is unsupported. An electricity network with a missing line limit is unavailable.

A later family would register its own function under its own id. That function would declare its unit, interval, and equation. It is not a parameter of `calculateEnergyBalance`. Food, materials, goods, and solid waste return `unsupported`. Potable water also returns `unsupported` on this lookup. Its calculation is `calculateWaterTreatment`, which has a different input and is not registered.

The city screen still calls `reportCityElectricity` from `reportDraftElectricity`. That report was not switched to the lookup. `reportCityElectricity` still runs the day function for whatever `resourceTypeId` it is given, and `CityElectricityReport` has no `unsupported` status. Pointing the city report at the lookup would change that contract. The lookup is the tested entry for a resource id. The electricity form and the energy view are unchanged.

## Electricity compatibility

`calculateEnergyBalance` remains the electricity solver. The registry calls it. The function body, the `BalanceInput` fields, the refusal reasons, and the existing tests stay in place until a task asks to change them.

These electricity rules stay visible in any broader account:

- Total generation is `generated`. It is not delivered consumption.
- Available production during the run is what remains after earlier sends. It is not a second stored field today.
- Requested consumption is `consumes` on the role.
- Link capacity is `LinkLimit.capacity`. A missing limit makes the city report `unavailable`.
- Sent quantity is `LinkBalance.sent`. Delivered quantity on that line is `LinkBalance.arrived` after loss.
- Unmet demand is `shortfall`.
- A cycle, a duplicate role, a duplicate limit, a negative rate, or a loss outside 0 to 1 refuses the balance.
- Training values stay on the explicit training action.
- A missing stored rate stays missing. The `?? 0` and priority `1` used inside one run are not written back.

`stores` and `stock` stay unused by this function. Using them would be a change to the electricity day and needs its own tests. This proposal does not make that change.

## Facility integration

A template may cite a resource id. Citing an id does not create a role, a flow, or a number. A facility with no entered rate stays unconfigured. Replacing the visual model does not change that data.

`buildingVisualKind` in `src/domain/civic-geometry.ts` returns `model` when `representation.kind` is `model`. `CityObjectMesh` then draws the GLB. The object keeps its facility type, category, placement size, `resourceRefs`, resource roles, position, and flows. Those fields live on the city object and the draft, not on the mesh.

| Facility | Facility type | Citation today | Electricity label | Later account, still unconfigured |
| --- | --- | --- | --- | --- |
| Habitat | `habitat`, or category `category:habitat` with no facility type | `resource:electricity` | Consumer | Electricity consumption only after the inspector saves it. A future resident count is not that consumption |
| Solar energy facility | `energy-source` | `resource:electricity` | Source | Electricity production only after the inspector saves it |
| Distribution center | `distribution-center` | None | Distribution node | Passes electricity up to each outgoing limit. Placement still creates no link |
| Healthcare | `healthcare` | None | Unassigned | No required resource until a task names one. A future served count is not a rate |
| Education | `education` | None | Unassigned | No required resource until a task names one. A future served count is not a rate |
| Controlled-environment agriculture | `controlled-environment-agriculture` | None | Unassigned | Output card `resource:food.staples` once a food account exists. No yield is implied |
| Water treatment | `water-treatment` | `resource:potable-water` | Unassigned | Output card `resource:potable-water`. Placement does not call `calculateWaterTreatment` and does not fill a reservoir |
| Surface water source | `water-source` | `resource:water.surface-freshwater` | Unassigned | `reportWaterSource` reads an entered volume, or a flow times an entered interval. A missing quantity stays unavailable |
| Surface water reservoir | `reservoir` | `resource:water.surface-freshwater` | Unassigned | `calculateReservoirStock` reads entered stock, capacity, inflow, and outflow. Treatment output is not an inflow |
| Surface water distribution | `water-distribution` | `resource:water.surface-freshwater` | Unassigned | `calculateWaterDistribution` reads an entered input, request, capacity, and loss. It is not the city distribution center. Placement writes no quantity |
| Surface water consumer | `surface-water-consumer` | `resource:water.surface-freshwater` | Unassigned | `allocateResource` reads an entered demand. Placement writes no quantity. The city distribution center is not this consumer |
| Workshop | `workshop` | None | Consumer of electricity | Material cards once a material account exists. No processing rate is implied |
| Production facility | `production-facility` | None | Consumer of electricity | Same as the workshop |
| Recycling | No template | `resource:solid-waste` and `resource:capacity.recycling` exist as cards | None | A later building. No recovery rate is implied |

## Resource allocation

Allocation uses availability, entered need, capacity, loss, and a visible shortage. A service order may use the existing numeric `priority`, where a lower number is served first. That number is not a price. The account has no money, wage, purchase, or profit field. Environmental limits stay the plan warnings already stored on the city plan. A warning explains a mismatch. It does not invent a supply. No resource family is described as simulated unless a function returns a balance. Today the city screen uses `calculateEnergyBalance` for electricity. `calculateWaterTreatment` is a separate explicit account and is not a city water balance.

## Water infrastructure architecture

Source availability, reservoir stock, distribution from a reservoir, and an entered facility demand for surface freshwater are implemented. A residential headcount can fill a missing surface-freshwater request when a per-person quantity is entered. Treatment is not connected to those accounts. Wastewater is not implemented. `calculateWaterTreatment` stays the treatment account described above. A later infrastructure layer may read that result. It does not change the meaning of source volume, process loss, capacity, potable output, or an omitted distribution loss.

### What exists today

| Piece | In the source | What it does not do |
| --- | --- | --- |
| `calculateWaterTreatment` | Explicit source flow, treatment loss, treatment capacity, and interval become a potable volume in cubic metres. Litres and the two library flow units convert. Stock is reported and is not added to the output | It does not read a city, a facility, a flow, or a stored role |
| `resolveResourceBalance` | `resource:electricity` calls `calculateEnergyBalance` | `resource:potable-water` is `unsupported` |
| `calculateEnergyBalance` | One-day electricity | It is not a water equation |
| `reportWaterSource` | An entered surface-freshwater volume, or a flow multiplied by an entered interval, becomes cubic metres. `inService: false` makes that quantity unavailable and does not replace it with zero | It does not create water, and it does not read a reservoir or a treatment plant |
| `calculateReservoirStock` | Ending stock is starting stock plus inflow minus the outflow the basin can supply. Capacity limits the ending stock. Overflow and unmet outflow are separate results | It does not read `calculateWaterTreatment`. A missing stock, capacity, inflow, or outflow stays missing. Starting stock above capacity is invalid |
| Water source and reservoir | Facility types `water-source` and `reservoir`, citation `resource:water.surface-freshwater`. NeoTerra places one of each on the water ring with no stored quantity | Placement writes no flow. The inspector saves `waterSources` or `reservoirs` only after a value is entered |
| Water treatment building | Facility type `water-treatment`, citation `resource:potable-water` | Placement writes no volume and no flow. Its output is not reservoir inflow |
| City type `resource:potable-water` | Display unit `m3` | The display string is not `unit:m3`, and no draft stores a potable-water role |
| Catalog water cards | `resource:water.surface-freshwater`, `resource:water.groundwater`, `resource:water.process`, `resource:water.wastewater`, `resource:water.atmospheric`, `resource:potable-water` | None of these cards stores a volume or a rate |
| `ObjectResourceRole.stores` and `stock` | Saved for an electricity role | The electricity day ignores them. The water function does not read them |
| `ResourceFlow` for potable water | The editor can record a direction | The direction has no water balance. `LinkLimit` is the electricity line contract |
| Quantity library | `unit:m3`, `unit:L`, `unit:m3-s`, `unit:m3-h`, `unit:s`, `unit:h`, `unit:d` | `unit:kWh` does not convert to a volume. A volume does not convert to a flow |
| Population | Headcount is not stored | No per-person water quantity exists |

A label, a mesh, a citation, or a saved electricity `stock` is not a water calculation. `calculateWaterTreatment` was reviewed for this page. Its required inputs, unit conversion, loss fraction, capacity cap, and missing-versus-zero behavior stay. One boundary matters for the next layer: when `distributionLoss` is omitted, unmet demand is compared with plant output, because distribution was not entered. That comparison is not water delivered through a network.

### Implemented source and storage

The source identity is the existing catalog card `resource:water.surface-freshwater`. It is also a city resource type with that id, so a city object can cite it. Groundwater, atmospheric water, process water, and wastewater stay separate cards. Potable water stays the treatment output. The source function does not use those ids.

`reportWaterSource` reads one account.

| Input | Required | Meaning |
| --- | --- | --- |
| `resourceTypeId` | Yes | Must be `resource:water.surface-freshwater` |
| `availability` | For a ready result | A volume (`unit:m3` or `unit:L`) or a flow (`unit:m3-s` or `unit:m3-h`) |
| `interval` | When the availability is a flow | `unit:s`, `unit:h`, or `unit:d`. The volume is flow times that duration. A stored volume does not use the interval |
| `inService` | No | Absent is not a state. `false` keeps the entered quantity on the account and reports the source unavailable. It is not rewritten as zero |

A missing availability is `unavailable`. An entered zero is `ready` with `0` cubic metres. A negative value is invalid. `unit:kWh` is not a water unit.

`calculateReservoirStock` is a separate function. Its conservation step is `ending stock = starting stock + inflow - delivered outflow`. Delivered outflow is the requested outflow when the starting stock plus inflow can cover it. Otherwise the delivered outflow is that available volume, the ending stock is `0`, and the difference is `unmetOutflowCubicMetres`. When the proposed ending stock is above capacity, the ending stock is the capacity and the difference is `overflowCubicMetres`. Remaining capacity is capacity minus ending stock. All four of stock, capacity, inflow, and outflow must be present. A flow used as inflow or outflow needs the same kind of interval. A missing input is not zero. An entered zero is a valid volume. Starting stock above capacity is `invalid` and is not clamped. The function does not call `calculateWaterTreatment`, so treatment output is not inflow.

Both results use cubic metres. The draft stores the entered unit. `waterSources` and `reservoirs` are optional lists on the city draft in `future-city.layouts.v1`. A file that omits them still loads. Clearing the fields removes the list. Deleting the object removes its account. Replacing the GLB changes `representation` and leaves the facility type, the resource id, the account, the position, and the links in place.

NeoTerra has `object:neoterra:surface-source` and `object:neoterra:reservoir` on the water ring. Neither object stores a quantity. The inspector shows those fields as not set until a number is saved. There is no water `ResourceFlow` between them, and the treatment plant is not connected to either one.

### Implemented distribution

`calculateWaterDistribution` carries `resource:water.surface-freshwater`. It does not carry potable water. The city distribution center is a different facility and is not this main.

| Input | Required for a ready result | Meaning |
| --- | --- | --- |
| Input volume | Yes | Cubic metres supplied during the interval. `unit:m3` or `unit:L` |
| Requested delivery | Yes | Volume that should arrive |
| Capacity | Yes | A volume limit, or a flow (`unit:m3-s` or `unit:m3-h`) multiplied by an entered interval (`unit:s`, `unit:h`, or `unit:d`) |
| Loss | Yes | A fraction from 0 to 1 of the water sent. Absent is not zero. An entered 0 is no loss |
| `inService` | No | `false` makes the main unavailable and shows no delivery |

The water sent is the smaller of the supplied volume and the capacity. When a request is greater than zero, the sent volume is also limited to the volume needed to meet that request after loss. Delivered volume is the sent volume minus the loss. Unmet requested delivery is the request minus the delivered volume. Unused input is the supplied volume that was not sent. Delivered volume, loss, and unused input add up to the input volume. A zero capacity delivers nothing and leaves the input unused. A missing input, request, capacity, interval, or loss stays unavailable.

`reportCityDistribution` reads `calculateReservoirStock` and uses the outflow that left the basin, which is requested outflow minus unmet outflow. It does not call the reservoir function again to subtract the delivery. An entered distribution input that differs from that outflow is `supply-mismatch`, and no delivery is shown. Treatment output is not reservoir inflow.

NeoTerra adds `object:neoterra:water-distribution` beside the reservoir. `draftFromSnapshot` stores one `waterDistribution` record with the reservoir id and no quantities. The water layer draws that main as a dashed line without an arrow. A ready calculation draws the same path as a measured line. The record is not a `ResourceFlow`. The inspector is `/editor/city:neoterra/objects/object:neoterra:water-distribution`.

### Implemented demand and allocation

`allocateResource` is a standalone account. It is not registered in `resolveResourceBalance`. It does not call `calculateEnergyBalance`, and it does not change `calculateWaterDistribution` or `calculateReservoirStock`.

The policy is `priority-ascending`. A smaller priority is served first. The same priority is ordered by demand id, ascending. An in-service demand needs a requested quantity, a priority, and an interval whose duration matches the supply interval. A missing field keeps the allocation unavailable. An entered zero stays zero. An out-of-service consumer is listed and does not take supply.

The quantity is the amount over that interval. A volume and an energy unit do not convert. Litres convert to cubic metres through the quantity library. The interval is not a second multiplier on a volume.

Available supply equals total allocated quantity plus remaining supply. For each in-service consumer, requested demand equals allocated quantity plus unmet demand. The function does not allocate more than the supply.

Actual consumption is `resourceConsumption`. It is not filled from the allocation. A missing consumption stays unavailable. A consumption larger than the allocation is invalid.

For surface freshwater, `reportCitySurfaceEconomy` uses the distribution delivered volume as supply. Distribution loss is reported beside that volume and is not subtracted again. Reservoir ending stock is a separate line. A distribution capacity is not supply. When the distribution result is not ready, the economy report is unavailable and shows no allocation.

NeoTerra adds `object:neoterra:surface-consumer` beside the distribution node. The draft stores one demand, `demand:neoterra:surface-consumer`, with the surface-freshwater id and no quantity. The water layer draws a dashed line from the distribution node to that offtake. The line has no arrow. It is not a `ResourceFlow`. A demand alone does not make it a measured flow. The inspector is `/editor/city:neoterra/objects/object:neoterra:surface-consumer`.

A surface-freshwater demand on a habitat is prepared before allocation, so an entered headcount and per-person quantity can fill a missing request. Healthcare and education use the same allocator when their demand names surface freshwater. Potable water, food, heat, and waste are not in this report. Agriculture demand and wastewater stay out.

The city Economy view (`?view=economy`) is `presentResourceDashboard` in `src/domain/resource-dashboard.ts`. It reads `reportCityElectricity` and `reportCitySurfaceEconomy` and does not call `allocateResource` itself. Electricity and surface freshwater stay on separate rows. A missing report is “Not calculated”. An entered zero stays zero. Coverage is allocated divided by requested, and it is not calculated when the request is zero. Reserve autonomy is ending stock divided by entered consumption, and it is not calculated from allocation. A demand connection is not drawn as an operational flow. Treatment is not drawn as reservoir inflow.

`assessConservation` checks an equation only when every term is present. A missing term is incomplete, not a mismatch and not zero. A numeric difference is reported and the source report is left as it was. For a ready surface account the checked equations are supply = allocated + remaining, requested = allocated + unmet, allocated = consumed + unused when every consumption is entered, input = delivered + loss + unused, and ending stock = start + inflow − delivered outflow − overflow. The electricity check is requested = delivered + unmet, and only when the day balance is ready. The explorer legend uses an arrow for a calculated quantity, a dash for infrastructure or demand, and a dot for a stage that is not connected. Selecting a stage opens the stored object in the existing inspector. The view does not write the draft.

## Production process

The production account is `src/domain/production.ts`. It is a separate optional list, `productionProcesses`, on the city draft. It does not replace `calculateEnergyBalance`, `calculateWaterTreatment`, `calculateReservoirStock`, `calculateWaterDistribution`, or `allocateResource`.

A process names one workshop or one production facility. The building does not create the process. NeoTerra places both buildings and stores no process. Aurora and Meridian are unchanged.

An input stores a canonical resource id, a required amount, an available amount, and an interval. The available amount is entered on the process. It is not read from the electricity balance or from surface-freshwater delivery. An output stores one primary, secondary, waste, or loss role, and either an expected amount or a coefficient. The coefficient is output per 1 unit of the named input's required quantity, in that input's unit. Capacity is a maximum primary amount over the process interval. An omitted capacity is not unlimited. An omitted efficiency is not applied. An explicit zero stays zero.

`calculateProduction` is pure. It does not write the draft. Theoretical output is the expected amount, or the coefficient times the required input. Capacity-limited output is that amount reduced by capacity and by efficiency when efficiency is entered. Input-constrained output is reduced again by the available input. The limiting factor is named. Actual output is a separate entered record. It is rejected when it is above the input-constrained potential, and the stored number is not reduced. Consumed input is required input times recorded output divided by theoretical output. Unused input is available minus consumed. Shortage is required minus available when the offer is smaller. Those three terms are not filled with zero when a term is missing.

`assessProductionAccount` checks available = consumed + unused only when all three numbers are present. A missing term is incomplete. A numeric difference is a mismatch. Outputs in different dimensions are listed separately and are not added.

The Economy view shows how many buildings can hold a process and how many processes are stored. A configured process is a dash, not an operational arrow, until an actual output is accepted. The following link into storage stays planned. A recorded output is still not delivered supply and not reservoir inflow. The inspector on a workshop or a production facility can store or clear a process. Saving is explicit. The economy view does not save.

Future electricity generation, agriculture, water treatment, and material processing can reuse this record. Those scenarios are not implemented by storing a process type name. Treatment still does not read the draft. Production output still does not enter a reservoir. A later storage band would need an explicit, dimension-compatible connection before an output becomes stock.

### Lifecycle

A city may have any subset of these stages. A missing stage is absent. It is not a zero.

```mermaid
flowchart LR
  source["Source water"] --> intake["Intake"]
  intake --> treatment["Treatment"]
  treatment --> potable["Potable output"]
  potable --> storage["Storage"]
  storage --> network["Distribution"]
  network --> delivered["Delivered water"]
  delivered --> demand["Facility or population demand"]
  demand --> shortage["Unmet demand"]
  delivered --> wastewater["Wastewater, later"]
```

The identities stay separate.

| Stream | Existing id | Use |
| --- | --- | --- |
| Source water | Not chosen. Candidates already in the catalog are `resource:water.surface-freshwater`, `resource:water.groundwater`, and `resource:water.atmospheric` | Intake. Not drinking water |
| Process water | `resource:water.process` | A non-drinking product. Not the treatment output |
| Potable water | `resource:potable-water` | Treatment output and drinking supply |
| Wastewater | `resource:water.wastewater` | Used water. A later collection and reuse stage |

The source used by the implemented accounts is `resource:water.surface-freshwater`. `resource:water.process` is not a substitute for that source, and `resource:water.wastewater` is not potable water.

| Stage | Quantity | Unit family | Required before a result |
| --- | --- | --- | --- |
| Source availability | Volume, or a flow over an entered interval | `quantity:volume` or `quantity:volume-flow` | The entered amount. Missing stays unavailable |
| Intake and transfer | Flow and a transfer capacity with the same time basis | `unit:m3-s` or `unit:m3-h` | Both the flow and the capacity |
| Treatment | The current `calculateWaterTreatment` input | As that function already requires | Source, loss, capacity, and interval |
| Potable output | Volume over that treatment interval | Cubic metres inside the function | The treatment result's `outputCubicMetres` |
| Storage | Stock and storage capacity, both volumes | `unit:m3` or `unit:L` | Each field on its own. One does not fill the other |
| Distribution | Sent flow, pipe capacity, and a loss fraction | Flow units, plus a fraction from 0 to 1 | Sent flow and capacity. Loss only when entered |
| Facility demand | A consumption flow for one facility | The same interval as the delivery being compared | The entered consumption |
| Population demand | Headcount times an entered volume per person | A volume over a named interval | Both numbers. Either missing keeps the aggregate missing |
| Shortage | Demand minus delivered volume | The same volume basis | A present demand and a present delivery |
| Wastewater | A collected volume or flow | Its own later definition | Not in this proposal's first stages |

Flow times an entered duration is a volume. A stored volume is not a flow. Storage capacity is a volume. Treatment capacity and distribution capacity are flows with an explicit interval. Electricity units are not converted into water.

### Storage and distribution

A reservoir or tank is a stock account, not a second treatment plant. The account holds:

- Stock at the start of the interval, a volume.
- Storage capacity, a volume.
- Inflows and outflows, volumes over that interval.
- An entered loss, if the store leaks or evaporates.

The closing stock is opening stock plus inflows minus outflows minus the entered loss. If the opening stock is missing, the closing stock is unavailable. It is not zero, and it is not the storage capacity. A stock is available to the next interval only when that closing volume was calculated and stored. A later interval does not inherit an assumed remainder.

Treatment output, reservoir inflow, and distribution delivery are the same cubic metres only when a connection says the output of one stage is the input of the next. The system total counts each cubic metre once:

- Treatment output is the plant result.
- Reservoir inflow is that output only for a link from the plant to the store.
- Distribution sent is an outflow from the store, or directly from the plant when no store is on that path.
- Delivered water is sent minus an entered distribution loss.
- Adding treatment output to delivered water counts the same water twice. The architecture does not add those terms.

`calculateWaterTreatment` does not perform this chain. Its `distribution` block, when a fraction is entered, is a plant-side loss on the potable output. A future network uses that block only as the plant's own loss. Pipe loss is a separate entered fraction on the distribution link.

### Demand

For one resource id and one interval, demand is one of these, not the sum:

- Facility consumption entered on the facilities that use the water.
- Population demand, which is a headcount times an entered per-person volume.

If the facilities already carry the drinking need, the population figure is a check and is not added. If no facility carries it, the population aggregate can be the demand, and facility delivery serves that demand. If either the headcount or the per-person volume is missing, the aggregate is missing.

No per-person water number is stored on NeoTerra. A habitat inspector can save a headcount and a per-person quantity. A clinic or a school inspector can save that building’s own demand. Agriculture does not gain a water rate. An agriculture demand would be an input to growing, not a population demand. That role does not exist yet.

`priority` on `ObjectResourceRole` can order service when a shortage is calculated: a lower number is served first. The number is not a price, a wage, or a purchase. Allocation remains availability, entered need, capacity, loss, and a visible shortage.

### Reports

These reports are not in the application. A future water report would show source availability, intake, treatment input, treatment output, stock, distribution sent, distribution loss, water delivered, demand, unmet demand, and remaining stock as separate lines.

| Status | Meaning |
| --- | --- |
| Unsupported | The registry has no function for that id. Potable water is unsupported on `resolveResourceBalance` |
| Unavailable | A water function exists and a required input is missing |
| Ready, and the amount is zero | Every required input was entered, and the arithmetic result is zero |
| Ready, with a shortage | Delivery was calculated and demand exceeds it |

### Registry shape

The electricity registry stays a lookup from `resource:electricity` to `calculateEnergyBalance`. Water should not be forced through `BalanceInput`.

The smallest shape that keeps the physics is three process functions plus one report:

- Treatment remains `calculateWaterTreatment`.
- Storage is `calculateReservoirStock`. Distribution is still its own later function, with its own inputs and interval.
- A water report would call those functions and line their outputs up. It does not replace them with one conservation equation, and it does not call `calculateEnergyBalance`.

That report is the water-family entry a later registry could name. It is not registered now. `BalanceInput` cannot carry a surface-freshwater source or a reservoir, and treatment, distribution, and demand are not connected.

### Editor, when a later task builds it

The editor has a surface-water source, the existing treatment plant, a reservoir, a surface-water distribution node, and a surface-water consumer. The inspectors show the entered quantity, the unit, and a missing value as unset. A main with no ready calculation is drawn as infrastructure and is not a stored flow. A demand line stays dashed and has no arrow. A habitat inspector can store a headcount. NeoTerra’s north habitat stores the identity and no count. Each facility keeps its facility type, category, size, resource citations, source or stock fields, position, and connections when its GLB changes. The current distribution center already follows that split: the mesh does not set the facility type.

No shop, retail block, or office is part of this layout. Research, culture, recycling, transport, and a core civic hall have categories or plan functions and no placeable template. The demonstration city does not invent those buildings.

### Implementation stages

Stages 1, 2, 4, and 5 are in the source for surface freshwater. Stage 4 is the distribution main. Stage 5 is an entered facility demand. Stage 6 can fill a missing surface-freshwater request from an entered headcount and per-person quantity. Stages 3, 7, and 8 wait for their own task. Food, heat, and waste are not part of stage 6.

| Stage | Data | Calculation | Persistence | Interface | Tests |
| --- | --- | --- | --- | --- | --- |
| 1. Source | `resource:water.surface-freshwater`, an entered availability, and an interval when the quantity is a flow | `reportWaterSource`. No treatment | Optional `waterSources`. Old drafts omit it | `template:water-source`. No default volume | Missing stays unavailable. Zero stays zero. Groundwater, process water, wastewater, and atmospheric water are different cards |
| 2. Storage | Opening stock and storage capacity as volumes | `calculateReservoirStock` from entered inflows and outflows | Optional `reservoirs`. Electricity `stock` stays unused by the electricity day | `template:reservoir`. Fields stay empty until typed | Stock is not a flow and is not added to treatment output |
| 3. Treatment integration | The current treatment input, linked to a source and optionally a store | Call `calculateWaterTreatment` unchanged | No change to that function's arguments | The water inspector sends the explicit input | The current water tests still pass |
| 4. Distribution | `waterDistribution` cites a reservoir. Input, request, capacity, interval, and loss are entered | `calculateWaterDistribution`. The input is the reservoir's delivered outflow | Optional `waterDistribution`. Old drafts omit it. No water `ResourceFlow` is stored for an unset main | `template:water-distribution` on NeoTerra. Fields stay empty until typed | Missing loss is not zero. Capacity is not stock. Outflow is not subtracted twice |
| 5. Facility demand | `resourceDemands` names an object and a resource. Request, interval, and priority are entered | `allocateResource` against delivered surface freshwater | Optional `resourceDemands` and `resourceConsumption`. Old drafts omit them | `template:surface-water-consumer` on NeoTerra. Healthcare and education can store a demand. Fields stay empty until typed | Missing demand is not zero. Allocation is not consumption. Category does not change the sort |
| 6. Population demand | Optional `populations` on a residential building. Headcount and a per-person quantity are entered | `prepareDemand` fills a missing request. It does not add the product to an entered request | Optional `populations`. Old drafts omit it. NeoTerra stores the north habitat identity and no count | The habitat inspector. Empty stays unset | A missing headcount or coefficient keeps the request unset. Zero times a coefficient is zero |
| 7. Water report | The outputs of stages 1–6 | One reading. It does not recalculate treatment with a different formula | Nothing new if the stage records already exist | The report lines in the inspector | Unsupported, unavailable, zero, and shortage stay distinct |
| 8. Wastewater | `resource:water.wastewater`, entered collection, and a later reuse path | Separate from potable output | A later account | A later building | Not registered with the potable calculation |

The risk in stages 2 and 4 is a draft that stores a water number in the electricity role or in `LinkLimit` without a unit. That would let a cubic metre be read as a kilowatt-hour. The water form has to be separate, and old files have to keep loading with the water fields omitted. No migration is required while the fields are optional and absent.

### Food boundary

A later food account can share the ideas of an explicit interval, missing versus zero, one demand source per resource and interval, stock separate from flow, and a report that distinguishes unsupported, unavailable, zero, and shortage. Food still needs its own production function, its own units, its own interval, its own storage rules, and its own demand. `resource:food.staples`, `resource:food.stored-food`, and `resource:bio.crops` are not water ids. A growing season is not a treatment interval. Shelf life, if it is added, is a food rule. The food function does not call `calculateWaterTreatment` or `calculateEnergyBalance`. Food is not implemented.

## Staged roadmap

Each slice waits for approval. A later slice does not start by rewriting `calculateEnergyBalance`.

### Slice 0. This proposal

No data model, solver, or interface change. The deliverable is this page.

### Slice 1. Register the electricity solver

This slice is in the source. `resolveResourceBalance` binds `resource:electricity` to `calculateEnergyBalance`. Any other id returns `unsupported` and does not call the function.

Solver: no change to `calculateEnergyBalance`. The lookup passes `BalanceInput` through. A successful result is returned as `ready`. A `no-rates` refusal stays `not-set`. Any other refusal stays `unavailable`.

Interface: none. The inspector keeps the electricity form. `reportCityElectricity` still maps no roles to `not-set` and a refusal to `unavailable`. The energy view still calls that report.

Compatibility: drafts are untouched. Tests call the lookup and the function with the same fixture and expect the same balance, including a missing limit and a typed zero. A potable-water id returns unsupported and does not call the electricity function.

### Slice 2. Record the time basis on new electricity roles

Data model: an optional `interval` on `ObjectResourceRole`. Reading an old electricity role with no interval means `day`. Writing a new electricity role stores `day`. The unit stays kWh for that resource.

Solver: `calculateEnergyBalance` still assumes one day. It refuses a role whose interval is present and is not `day`, so a mismatched period cannot be added into the day result.

Interface: the electricity form shows the day basis as text. It does not add a period picker.

Compatibility: old drafts omit `interval` and still load. Tests cover a missing interval, an explicit `day`, and a refusal for another interval.

Documentation: state that the stored interval is the balance period.

### Slice 3. Water treatment endpoints without a balance

Data model: the water-treatment template may cite `resource:potable-water` as the output, which it already does, and one existing source-water card id as an input citation. Both are `resourceRefs`. No role is written.

Solver: none. `reportCityElectricity` ignores the water id.

Interface: the inspector lists the citations under Resources. The electricity form stays blank.

Compatibility: existing water-treatment objects that cite only potable water still load. Tests show no role and no flow after placement.

Documentation: say water balance is still absent.

### Slice 4. Water treatment account

`calculateWaterTreatment` is in the source. It is not a one-day copy of the electricity balance. The interval is an entered duration. Source, treatment loss, and treatment capacity are required. Stock is a volume and is not part of the output. Distribution and facility consumption are calculated only when those numbers are entered.

The draft, the inspector, and `resolveResourceBalance` do not call this function. The source account is a different function. `reportWaterSource` and `calculateReservoirStock` use `resource:water.surface-freshwater`. A treatment input is still not stored on the water-treatment object. A later slice can store that input without giving the other facilities a water rate.

### Slice 5. Food transformation

Data model: city flow type `resource:food.staples`, using that catalog id. An agriculture role may store an output. Inputs such as potable water or electricity are separate roles. No default yield.

Solver: a transformation check that an entered output has its entered inputs cited. It does not invent a crop equation.

Interface: agriculture inspector fields for the output, closed until a number is typed.

Compatibility: agriculture objects with no role stay valid. Tests cover a missing output and an explicit zero output.

Documentation: state that a population food need is a separate account and is still absent. The output is not derived from headcount.

### Slice 6. Named materials and solid waste

Data model: roles use specific catalog material ids and `resource:solid-waste`. `resource:materials` and `resource:goods` stay coarse labels and are not the solver ids.

Solver: a mass balance only after the slice names the unit, the interval, and the loss rule. A workshop role without a rate stays empty.

Interface: no new toolbar button. The inspector edits the role.

Compatibility: workshop and production-facility electricity behavior stays as it is.

Documentation: record which material ids the slice actually balances.

### Slice 7. Recycling building

Data model: one archetype whose citations are `resource:solid-waste` and the recovered material card. `resource:capacity.recycling` stays a capacity card.

Solver: none until slice 6 has a tested mass rule.

Interface: the Building dropdown gains one recovery entry. Placement writes no rate and no link.

Compatibility: no existing object changes.

Documentation: the building page names the citations and says recovery is not calculated until the mass rule exists.

## Risks, unresolved decisions, and non-goals

### Risks and open decisions

- `ObjectResourceRole` is shared by every resource id, while the inspector and the training action assume electricity. A second resource needs its own form so a water number cannot be saved as kWh.
- The solver's internal `?? 0` and priority `1` are easy to mistake for stored values. A registry must not persist those stand-ins.
- `ResourceFlow` already has unused quantity fields, and `LinkLimit` already has the fields the electricity solver reads. A new solver has to choose one of those homes. This proposal keeps capacity and loss on `LinkLimit` so electricity files do not move.
- `resource:materials` and `resource:goods` are city types without catalog cards. Using them as simulation ids would duplicate the named catalog materials.
- Food has three catalog ids for crop, staple product, and stored stock. The food slice has to say which id is the flow. This proposal names `resource:food.staples` as the product and leaves the choice open for review.
- Water treatment's input is not chosen. Surface freshwater, process water, and atmospheric water are different cards. The water slice has to name the input.
- Storage changes the day result for electricity only if a later task says how `stock` enters `calculateEnergyBalance`. That task is not slice 1.
- A link can already be created for potable water, materials, goods, or waste. Those links are directions. A reader can mistake them for a balance. The interface should keep calling them recorded links until a solver exists.
- Catalog type errors were fixed before this proposal. This page does not reopen that work and does not add a catalog kind for a city facility.
- Population demand can be mistaken for facility `consumes`. The one-input rule above is the guard. A slice that adds both into one sum has to show a tested residual.
- No per-person dataset is chosen. Until a task cites one, the per-person field stays absent.
- The water input card, the food flow id, and whether electricity storage enters the day result remain open. They are not decided by this page.

### Non-goals

The electricity lookup and the water treatment function do not change `calculateEnergyBalance`, a resource id, a draft, a storage key, or a building template. They do not add a default rate, a per-person figure, a second catalog, or a stock database. They do not add a shop, an office, a price, or a profit rule. Food, materials, goods, and waste stay unsupported. Potable water stays unsupported on the electricity lookup.

## Related

- [City model](../core-systems/city.md)
- [Resource catalog](../core-systems/resource-catalog.md)
- [Quantity library](../core-systems/quantity-library.md)
- [Proposed city architecture](target-architecture.md)
- [Circular city plan](circular-plan.md)

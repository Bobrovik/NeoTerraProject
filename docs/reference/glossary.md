# Glossary

**Card status.** `draft`, `verified`, or `archived` on a catalog card. Editorial state. Not scientific verification.

**Catalog card.** A universal `resource`, `source`, or `consumer` record in `src/domain/resource-catalog.ts`. Not a city object.

**Catalog snapshot.** The in-memory demo file of cities, objects, systems, flows, documents, and tasks. Loaded by `demoCatalogSource`.

**Civilization model.** `present`, `future`, or `both` on a resource card. `future` means a conceptual requirement, not an installed plant.

**Completeness.** Computed level `identity`, `described`, `linked`, or `measured`. Independent of scientific verification.

**Coherent unit.** The unit of a dimension reached by `factor * value + offset` from an affine unit.

**Demo city.** Aurora or Meridian in `src/data/demo/records.ts`. An editor draft does not rewrite that file.

**Flow.** A `ResourceFlow` between two objects in one city system. Not a solved network and not a catalog link.

**Fresco principle.** A `ReliabilityStatus` for a Venus Project idea. Not a measured fact.

**Override.** A partial `CatalogCardPatch` stored on the resource catalog file. Present keys replace the built-in. Absent keys keep it.

**Reliability status.** `verified`, `engineering-fact`, `fresco-principle`, `hypothesis`, or `demo` on a city record.

**Resource type.** A city-flow name, unit, and color. Not a catalog card. Some ids are shared when they name the same thing.

**Scarcity.** A supply classification on a card. Not a reserve and not a deficit measurement.

**Scientific verification.** `unverified`, `partially-verified`, or `verified` on a catalog card. Built-ins start at `unverified`.

**Subsolar point.** The point on Earth where the sun is overhead, from `solar-position.ts`. The day/night shader uses it.

## Related

- [Resource catalog](../core-systems/resource-catalog.md)
- [City model](../core-systems/city.md)

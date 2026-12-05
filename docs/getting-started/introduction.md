# Introduction

Future City connects a planet view, city layouts, a universal resource catalog, documents, and tasks. One id is meant to identify the same thing in a mesh, an inspector, a system membership, and a flow endpoint.

The city and planet interface is English. The resource catalog can be shown in English or Russian. English is the default. The saved language is interface copy only. Card names stay as entered, except the built-in library which stores both an English name and a Russian name.

## What is implemented

| Area | What you can do | Source |
| --- | --- | --- |
| Planet | Globe, layers, status, intelligence, world time, music | `src/features/planet`, `src/3d/GlobeView.tsx` |
| City | View and edit placement, roads, schematic, map, energy balance display | `src/features/city`, `src/3d/CityScene.tsx` |
| Catalog | Resource, source, and consumer cards, network, built-in library | `src/domain/resource-catalog.ts` |
| Quantities | Dimensions, units, user definitions, card measurements | `src/domain/quantity` |
| Documents and tasks | Notes linked to city records, a session task board | `src/features/documents`, `src/features/tasks` |

## What this application is not

- It does not calculate a city-wide resource balance. `ResourceFlow` may store quantity, unit, interval, capacity, and loss. Those fields are records, not a solved network.
- It does not seed demonstration catalog cards into `localStorage`. The built-in civilization library lives in code and is merged at read time.
- It does not invent scientific measurements. A built-in resource starts with `verification: "unverified"` and an empty measurement list.
- Fresco and Venus Project ideas are labeled as principles or as conceptual requirements. They are not stored as measured facts.

## Two catalogs

The in-memory `CatalogSnapshot` in `src/domain/types.ts` holds cities, objects, systems, flows, roads, documents, and tasks. `ResourceType` there is a city flow type: a name, a unit, and a color.

The universal catalog in `src/domain/resource-catalog.ts` holds cards of kind `resource`, `source`, or `consumer`. A card is not a city object and does not store a city id.

`resource:electricity`, `resource:potable-water`, and `resource:solid-waste` are ids shared with the demo city flow types so the same id can name the same thing. The card and the flow type remain different records.

## Related

- [Installation](installation.md)
- [Systems](../architecture/system-architecture.md)
- [Glossary](../reference/glossary.md)

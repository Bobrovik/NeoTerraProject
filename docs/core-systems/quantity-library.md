# Quantity library

Physical dimensions, quantities, and units are pure functions under `src/domain/quantity`. The catalog form uses them. The city flow types do not.

## Dimension

A dimension is seven integer exponents: mass `M`, length `L`, time `T`, electric current `I`, thermodynamic temperature `Θ` (stored as `Th`), amount of substance `N`, and luminous intensity `J`. The zero dimension is the dimensionless quantity `1`.

A quantity is not a unit. An affine unit converts to the coherent unit of the same dimension by `factor * value + offset`. A defined unit such as pH, NTU, or CFU/100 mL has no numeric conversion. Absolute temperature and a temperature interval share the dimension `Θ` and do not convert into each other. Symbol matching is case sensitive.

The same dimension does not make two properties interchangeable. Density and a mass concentration keep their own units.

## Where definitions live

Built-in properties, quantities, and units are code. User-defined definitions are the only records in `future-city.quantity-library.v1`, version 1: `{ version, properties, quantities, units }`. A missing key is an empty user library. A corrupt file or an unknown version is left in place. Catalog writes do not touch this key.

User definitions are validated for dimension, id, factor, and unit compatibility before they are stored. Selecting a library quantity fills its dimension and compatible units.

## Measurements on a card

A characteristic is a property definition plus one or more measurements. A measurement may cite `propertyId` and `unitId`. It may also carry `valueOrigin` (`measured`, `experimental`, `calculated`, `model`, `regulatory`, `design`), method, uncertainty, lower and upper values, a text value, and the temperature or pressure at which it was taken. Several measurements may cite one property.

A new measurement starts by choosing a property. Search matches the English name, the Russian name, the physical quantity, the category, and the units that property allows. Extra bounds stay closed until opened. Creating a definition is a separate form and writes only the quantity-library key.

`quantityKind` is the legacy closed set: `mass`, `volume`, `density`, `power`, `energy`, `productionRate`, `consumptionRate`, `reserve`, `area`, `count`, `efficiency`. A new measurement writes `quantityKind` only when its quantity id is exactly mass, volume, density, power, energy, or area, or when the property is the built-in efficiency property. Anything else keeps the entered value and unit and omits `quantityKind`. Reading a legacy measurement does not invent a property. A measurement without `propertyId` is shown as needing a physical quantity.

`aspect` is `property`, `quality`, `requirement`, `metric`, or `operation`. A missing aspect stays a quantitative metric. A requirement is one recorded value. A range uses the lower and upper values.

Power and energy are different kinds. A stock and a rate are different kinds. Absence of a measurement is not zero.

## Evidence

Evidence records have their own ids. A measurement may cite one of them. Deleting evidence clears measurement references to that id. A URL does not set verification. Evidence verification (`unreviewed`, `preliminary`, `verified`) is not the card’s scientific `verification` field.

## Pump identity

The relation `P = ρ × g × Q × H / η` is checked as a dimension identity for power. The application does not compute a pump operating point.

## Related

- [Resource catalog](resource-catalog.md)
- [Browser storage](../configuration/browser-storage.md)

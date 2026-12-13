# Resource catalog

The catalog is a universal library of resources, sources, and consumers. Routes:

| Path | Page |
| --- | --- |
| `/catalog` | List and filters |
| `/catalog/new` | New user card |
| `/catalog/:cardId` | View and edit |
| `/catalog/network` | Produces and uses graph |

Pages are `CatalogPage`, `CatalogCardPage`, and `CatalogNetworkPage`.

![Catalog list. The header shows the language switch. The list is built-in resources, including Air, Aluminum, and Animal feed, each marked unverified.](../assets/screenshots/catalog.png)

*Catalog list from the local dev server. The count on that capture was 99 resources, 0 sources, and 0 consumers. That count is the built-in library plus whatever user cards were already in that browser. It is not a constant in the source.*

## Stored file

The key is `future-city.resource-catalog.v1`. The shape is version 1: `{ version, cards, links, overrides? }`. `overrides` is omitted when empty. The parser is `parseResourceCatalog`. Writes go through that parser and touch only this key.

The first read with no key is an empty catalog. A corrupt file or an unknown version is left in place. No demonstration cards are seeded into the key.

A saved file that still has a city id, a region id, or a region label is read. The next save omits those place fields. Measurements inside an old regional record stay.

## Card fields

Shared fields include kind, name, summary, category, subcategory, status, scarcity, and priority. Scarcity is a supply classification. It is separate from physical abundance, total reserves, recoverable reserves, and supply deficit. Those accounts are optional measurements.

Optional fields added for the civilization library:

| Field | Values |
| --- | --- |
| `nameRu` | Russian name. The only stored translation |
| `resourceClass` | `stock`, `material`, `product`, `infrastructure`, `capacity`, `ecosystem`, `information` |
| `civilization` | `present`, `future`, `both` |
| `applications` | String list |
| `verification` | `unverified`, `partially-verified`, `verified` |

`category` and `subcategory` remain strings. Built-in cards store stable taxonomy ids there, not translated labels. `taxonomyLabel` resolves a label for `en` or `ru`.

Card status `draft | verified | archived` is not scientific verification.

## Completeness

`catalogCompleteness` returns `identity`, `described`, `linked`, or `measured`. It does not read `verification`.

- **Measured** when any quantity has a non-null value or a non-empty `textValue`.
- **Linked** when the card is described and a `related` or `depends-on` link mentions its id.
- **Described** when summary, `nameRu`, `resourceClass`, `civilization`, and at least one application are present.
- Otherwise **identity**.

## Links

| Role | Ends | Id |
| --- | --- | --- |
| `produces` | Source to resource | Existing producer id pattern |
| `uses` | Consumer to resource | Existing consumer id pattern |
| `related` | Two resource cards, undirected | `link:related:{sortedA}:{sortedB}` |
| `depends-on` | Two resource cards, directed | `link:depends:{from}:{to}` |

A link that cites a missing card, or the wrong kind, is rejected. A link does not store a rate. `linkEnds` in `src/domain/resource-network.ts` returns the two ids for every role. `produces` and `uses` store `resourceId`. `related` and `depends-on` store `fromId` and `toId`. Deleting a card removes every link that cites its id.

The network page reads the stored user catalog. It does not merge the built-in library, so hundreds of built-in resources do not become “no source or consumer” warnings. The graph is plain SVG in three columns. Above 18 visible nodes it asks for a focus before drawing.

## Built-in library

Records live in `src/domain/civilization-resources.ts`. Taxonomy lives in `src/domain/civilization-taxonomy.ts`. Merge and override helpers live in `src/domain/civilization-catalog.ts`.

`builtinToCard` sets kind `resource`, status `draft`, scarcity `unknown`, priority `P3`, empty quantities, empty evidence, verification `unverified`, and the stamp `2026-01-01T00:00:00.000Z`. A future-only summary states that the thing is a conceptual Fresco or Venus Project requirement, not an installed technology and not a measured result.

Ids reused from city flow types, because they name the same thing: `resource:electricity`, `resource:potable-water`, `resource:solid-waste`. The coarse city types `resource:materials` and `resource:goods` are not copied in as catalog cards.

`presentResourceCatalog` builds the list the catalog page shows:

1. Built-ins whose ids are not already user cards.
2. A patch from `overrides` replaces only the keys present on that patch.
3. User cards are appended unchanged.
4. Built-in links whose ends exist, then user links.

A user card with a colliding id wins entirely and is never rewritten into an override. An unknown override id is stored and does not create a card. A patch whose only key is `id` is dropped. `clearBuiltinOverride` removes the patch, and the built-in record shows again.

Editing a built-in on `CatalogCardPage` diffs the draft against `builtinToCard` and writes `saveBuiltinOverride` on the stored catalog. It does not insert a full card into `cards`. Delete is hidden for a pure built-in. Restore calls `clearBuiltinOverride`.

`validateBuiltinLibrary` checks duplicate ids, the `resource:` prefix, both names, taxonomy membership, the future-text sentence, link targets, and that `builtinToCard` stays unverified with no quantities or evidence. There is no `civilization-catalog.test.ts` yet. Do not describe the library as covered by that missing test.

## Filters

`listCatalogCards` applies kind, text, category, subcategory, resource class, civilization, verification, scarcity, priority, and status together. Text matches name, `nameRu`, summary, category, and subcategory.

The present-day filter shows `present` and `both`. The future filter shows `future` and `both`. The both filter shows only `both`.

## Failures

Stable codes are in `src/domain/catalog-message.ts`. The page translates the code through `src/shared/i18n`. A bad classification or a bad override uses those codes. The page does not invent a second error string in the component.

## Related

- [Work in the catalog](../workflows/catalog-cards.md)
- [Quantity library](quantity-library.md)
- [Data flow](../architecture/data-flow.md)

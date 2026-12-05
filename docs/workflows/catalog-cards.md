# Work in the catalog

## Create a user card

1. Open `/catalog/new`.
2. Enter a name. Set kind to resource, source, or consumer.
3. Leave unknown numbers empty. An empty field is stored as `null` or omitted, not as zero.
4. Add a study once, then cite it from a measurement. A URL does not mark the study verified.
5. Save. The card is written into `future-city.resource-catalog.v1`. The built-in library is not rewritten.

## Edit a built-in resource

1. Open the card from the list. The page loads `presentResourceCatalog`.
2. Change a field and save. The page writes an override patch that contains only the keys that differ from `builtinToCard`.
3. Choose **Restore built-in record** to delete that patch. Fields you did not override were never removed from the built-in.

Delete is not offered for a pure built-in. If a user card uses the same id, that user card wins and the built-in is not shown.

## Filter

The present filter includes `both`. The future filter includes `both`. Choosing both shows only cards marked `both`. Completeness on the list is computed. It does not change when scientific verification changes, unless the edit also changes a field completeness reads.

## Connect a source or a consumer

Open `/catalog/network`. Add a produces link from a source card to a resource card, or a uses link from a consumer card to a resource card. The page reads the stored file. A built-in resource id can be the target because the parser knows `builtinResourceIds`. Replacing a connection is a delete followed by an add. A duplicate pair is an error. A card with no connection is a warning. The page does not delete it.

Related and depends-on links are edited with the resource card, not by flooding this graph with the whole built-in library.

## Related

- [Resource catalog](../core-systems/resource-catalog.md)
- [Quantity library](../core-systems/quantity-library.md)

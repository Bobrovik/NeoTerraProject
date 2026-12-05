# Documents and tasks

Documents and tasks are records in the demo `CatalogSnapshot`. They are not resource-catalog cards.

## Documents

`CatalogDocument` can point at a city, an object, or a system id. Routes are `/documents` and `/documents/:documentId`. `DocumentListPage` and `DocumentPage` read the snapshot from `CatalogProvider`.

The pages render the note that is already in the demo file. They do not open an editor that writes a new document back to disk.

## Tasks

`ProjectTask` uses the same kind of link. `TasksPage` shows the board. Tasks created in the page are kept in `CatalogProvider` state for the browser session. They are not written into `src/data/demo/records.ts` and they are not written to `localStorage`.

Refreshing the page drops those session tasks and shows the demo tasks again.

## Search

`searchCatalog` in `src/domain/search.ts` can return a document or a task hit. Choosing a hit navigates to that route. Search does not query the resource-card file. Catalog text search is `listCatalogCards` on the catalog page.

## Related

- [Application lifecycle](../architecture/application-lifecycle.md)
- [Routes](../reference/routes.md)

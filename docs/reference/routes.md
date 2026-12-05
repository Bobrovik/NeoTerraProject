# Routes

Defined in `src/app/router.tsx`.

| Path | Element | Loaded |
| --- | --- | --- |
| `/` | `HomePage` | With the shell |
| `/planet` | `PlanetPage` | Lazy |
| `/catalog` | `CatalogPage` | With the shell |
| `/catalog/new` | `CatalogCardPage` mode `new` | With the shell |
| `/catalog/network` | `CatalogNetworkPage` | With the shell |
| `/catalog/:cardId` | `CatalogCardPage` mode `existing` | With the shell |
| `/cities/:cityId` | `CityLayout` intent `view` | Lazy |
| `/cities/:cityId/objects/:objectId` | `ObjectInspector` beside the canvas | Child of the layout |
| `/cities/:cityId/systems/:systemId` | `SystemPage` | Sibling. Unmounts the canvas |
| `/editor` | `CityEditorHome` | Lazy |
| `/editor/:cityId` | `CityLayout` intent `edit` | Lazy |
| `/editor/:cityId/objects/:objectId` | Inspector | Child |
| `/editor/:cityId/systems/:systemId` | `SystemPage` | Sibling |
| `/documents` | `DocumentListPage` | With the shell |
| `/documents/:documentId` | `DocumentPage` | With the shell |
| `/tasks` | `TasksPage` | With the shell |
| `/about` | `AboutPage` | With the shell |
| Any other path | `NotFoundPage` | With the shell |

`/catalog/new` is declared before `/catalog/:cardId`, so the word `new` is not captured as a card id.

Query `view` (`schematic` or `flows`) and `category` belong to the city scene. They are not separate routes.

## Related

- [Application lifecycle](../architecture/application-lifecycle.md)
- [Features](../modules/features.md)

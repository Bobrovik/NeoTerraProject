# Features

`src/features` holds pages. A feature asks the domain for a result and renders it.

| Folder | Routes | Notes |
| --- | --- | --- |
| `home` | `/` | Links into the planet and the demo cities |
| `planet` | `/planet` | Lazy. HUD, layers, status, music |
| `city` | `/cities/:cityId`, `/editor`, `/editor/:cityId` | `CityLayout` is lazy. Viewer and editor share it |
| `objects` | Nested `objects/:objectId` and the city summary | Inspector stays beside the canvas |
| `systems` | `systems/:systemId` | SVG from `buildSystemGraph`. Unmounts the city canvas |
| `catalog` | `/catalog`, `/catalog/new`, `/catalog/:cardId`, `/catalog/network` | Merged catalog on the list and card. Stored file on the network |
| `documents` | `/documents`, `/documents/:documentId` | Demo notes |
| `tasks` | `/tasks` | Session adds stay in provider state |
| `about` | `/about` | Product statement |
| `not-found` | Any other path under the shell | `NotFoundPage` |

Catalog pages take copy from `useI18n`. Other pages use English strings in the component. `LanguageSwitcher` is shown from the shell on catalog routes.

`CityFileActions.tsx` exports both a component and helpers. ESLint reports `react-refresh/only-export-components` there. That warning is existing. Do not split the file unless a task asks for it.

## Related

- [Routes](../reference/routes.md)
- [Workflows](../workflows/explore-planet.md)

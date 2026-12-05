# Setup

The application has no account and no server database. Setup is the browser plus one optional map style.

## Product name

`src/app/config.ts` exports `appConfig`:

| Field | Role |
| --- | --- |
| `name` | `Future City`, shown in the header and `document.title` |
| `tagline` | Home page line |
| `publicSiteUrl` | `null`. The About page says a public site has not been set |
| `mapStyleUrl` | OpenFreeMap Liberty, unless `VITE_MAP_STYLE_URL` is a non-empty string |

## Language

`LanguageProvider` reads `future-city.settings.v1`. A missing, corrupt, or unknown file is English and is not overwritten until the user chooses a language. The switcher is on catalog routes. The choice also sets the catalog label in the header.

## First browser load

`src/main.tsx` mounts three providers:

1. `LanguageProvider`
2. `CatalogProvider` with `demoCatalogSource`
3. `RouterProvider` with the router from `src/app/router.tsx`

`CatalogProvider` loads the demo snapshot once. That snapshot is cities, objects, systems, flows, documents, and tasks. It is not the resource-card file.

Separate reads happen when a page needs them:

- city drafts from `future-city.layouts.v1`
- resource cards from `future-city.resource-catalog.v1`
- quantity definitions from `future-city.quantity-library.v1`
- planet and intelligence caches from their own keys

A missing resource-catalog key is an empty card list. The built-in library is then merged in memory by `presentResourceCatalog`. It is not written into the empty key.

## Related

- [Browser storage](../configuration/browser-storage.md)
- [Environment](../configuration/environment.md)
- [Application lifecycle](../architecture/application-lifecycle.md)

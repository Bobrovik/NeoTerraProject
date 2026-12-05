# Shell and shared UI

## Entry and shell

`src/main.tsx` mounts language, the demo catalog, and the router. `src/app/router.tsx` builds `createBrowserRouter`. `src/app/AppShell.tsx` is the parent element: header, `HudContour`, navigation, search, breadcrumbs, and the outlet.

`src/app/config.ts` exports `appConfig`. The document title uses `appConfig.name`.

## Header

The shell uses the planet terminal palette on every route. Selectors are on `.shell`, not only on a page that has `data-planet-terminal`. The emblem is 48 pixels wide and 8 pixels from the left. `.nav` has `margin-left: 22px` so the first link clears the brand contour's last rise. Inter-link spacing is unchanged. Tools can shrink. Catalog search uses a flexible width so the language switch fits near a 1228 pixel header. A forced viewport near 960 pixels can still scroll horizontally because the full link row plus search is wider than that viewport.

Controls use a chamfer `clip-path`. Planet terminal hover glow is suppressed so planet action links keep their red hover. Tokens and the non-planet heading treatment are in `src/shared/styles/tokens.css`.

## Shared pieces

| Path | Role |
| --- | --- |
| `src/shared/i18n` | English and Russian dictionaries, `LanguageProvider`, catalog labels |
| `src/shared/ui/Breadcrumbs.tsx` | Catalog crumbs resolve names through `presentResourceCatalog` |
| `src/shared/ui` status, confirm dialog, search field | Empty, loading, and confirm states |
| `src/shared/styles/tokens.css` | Color, panel fill, type |

Breadcrumbs for a built-in card must use the merged catalog. The stored file does not contain that card, so a lookup in the stored list alone would show the raw id.

## Related

- [Application lifecycle](../architecture/application-lifecycle.md)
- [Environment](../configuration/environment.md)

# Troubleshooting

## The page is blank at startup

`src/main.tsx` throws if `index.html` has no `div#root`. A JavaScript error before `createRoot` also leaves the shell unmounted. The first line to check is that throw.

## Node 18 errors from Vite

The default `node` on `PATH` may be 18. Vite 8 refuses it. Use Node 22.22 or newer. See [Installation](../getting-started/installation.md).

## Planet layers stay empty

UCDP, OpenSky, World Bank, NOAA, and intelligence are forwarded only by `npm run dev` and `vite preview`. A production static host without those forwards cannot load them. Country-only UCDP rows are dropped on purpose. A missing aircraft position is not drawn.

The first Strict Mode request can abort. Wait for the retry before calling the feed broken.

## OpenSky slows or stops

Anonymous worldwide state vectors cost 4 of 400 daily credits. The client lengthens the interval when few credits remain. That is the implemented behavior, not a hang in `AircraftLayer`.

## Catalog looks empty of user cards and full of built-ins

An empty `future-city.resource-catalog.v1` still shows `builtinResources` through `presentResourceCatalog`. User cards appear as well. The network page does not show that library. If you expected “No cards yet”, that empty state applied before the library was merged into the list.

## A built-in edit replaced the whole file

A built-in save must call `saveBuiltinOverride` on the stored catalog. `applyCardDraft` on the merged catalog is only the draft check. Writing that merged catalog back would copy the library into `cards`. If a save did that, restore the previous key from a backup. The manual’s [catalog workflow](../workflows/catalog-cards.md) is the intended path.

## An unknown catalog version

Version 2 is not read. The bytes stay in `localStorage`. Fix the file or remove the key. The parser will not delete it for you.

## Header links wrap or scroll

The first navigation link is offset so it clears the brand contour. At a narrow window the full link row can exceed the viewport. That scroll is the link row, not the emblem moving right.

## City map worker

If the map is blank and the console asks for `maplibre-gl-worker`, confirm the Vite plugin is loaded. `vite.config.ts` serves `/maplibre-gl-worker.cjs` in dev and preview and emits it in the build.

## Related

- [Debugging](../development/debugging.md)
- [Feed forwards](../configuration/vite-feeds.md)

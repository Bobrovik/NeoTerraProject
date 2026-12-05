# Debugging

## Dev server

`npm run dev` prints the local URL. Open `http://localhost:5173`. Feed proxies are on that origin. Opening a static `file://` build will not provide `/ucdp-feed` or `/opensky-feed`.

Strict Mode runs effects twice in development. A first status or intelligence request can abort with status 0. Wait for the second attempt before treating the feed as down.

## Shader and model hot reload

`EarthSurface` keeps a memoized `ShaderMaterial`. A shader edit does not replace that material until a full reload. The header GLB is decoded on the main thread. If the emblem is missing, confirm `public/models/logo.glb` is still the Draco file the loader expects. Do not swap in a different asset to “fix” a decode error without a task that changes the emblem.

## Storage

In the browser devtools, Application storage shows the `future-city.*` keys. Deleting `future-city.resource-catalog.v1` returns the catalog to an empty user file plus the built-in library. Deleting `future-city.layouts.v1` drops user cities and drafts. Demo Aurora and Meridian remain, because they come from code.

A file with `"version": 2` in the resource catalog is ignored and left on disk. The UI keeps showing the last successful read, which may be empty.

## Type errors

Run `npm run typecheck`. PowerShell does not accept `&&`. The TypeScript binary is the one Node 22 resolves through `npm`, not a guessed `node_modules/typescript/bin/tsc` path from an older layout.

## Related

- [Troubleshooting](../troubleshooting/common-issues.md)
- [Browser storage](../configuration/browser-storage.md)

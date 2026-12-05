# Tests

Vitest 5 runs in Node, not in a browser. The include pattern is `src/**/*.test.ts`, set in `vite.config.ts`. React components are not mounted by the test runner.

```text
npm test
```

Use Node 22. On this machine that is `%LOCALAPPDATA%\node-v22.23.3-win-x64`. If `npm test` fails with `Cannot read properties of undefined (reading 'config')` inside Vitest's `describe`, the runner did not load `vite.config.ts`. That failure is environmental. `npm run typecheck` is the check that still runs.

## What the tests cover

Domain tests import pure functions: catalog parsing, storage isolation, quantity conversion, solar position, world clocks, aircraft coasting, planet feeds, intelligence parsing, HUD contour geometry, and demo integrity.

Storage tests use an in-memory `CatalogStore`. They assert that a catalog write does not change the layout key or the quantity library, and that a corrupt catalog file is left as it was.

## What they do not cover

- There is no browser test and no screenshot test in `package.json`.
- There is no `civilization-catalog.test.ts`. `validateBuiltinLibrary` is the function that encodes the library checks. It is not wired to Vitest until that file exists.
- Shader output, MapLibre, and the header layout are checked by running the dev server, not by Vitest.

A demo edit that breaks an id should fail the integrity test. Run `npm test` after changing `src/data/demo/records.ts`.

## Related

- [Debugging](debugging.md)
- [Project structure](../architecture/project-structure.md)

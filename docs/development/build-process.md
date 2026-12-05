# Build

Vite 8 builds the browser bundle. TypeScript 5.9 typechecks it. The two configs are `tsconfig.json` for the application and `tsconfig.node.json` for `vite.config.ts`.

```text
npm run typecheck
npm run build
```

`npm run build` runs both typechecks and then `vite build`. A type error stops the build. The output is static files. Feed forwards exist in `vite dev` and `vite preview`. They are not a Node server you deploy beside the static files unless you add one.

ESLint 10 runs with `npm run lint`. `src/features/city/CityFileActions.tsx` has a `react-refresh/only-export-components` warning. The rest of the lint run is expected to be clean aside from that known warning.

The documentation site is a separate Python tool. It is not part of `npm run build`. See [This manual](documentation.md).

## Related

- [Installation](../getting-started/installation.md)
- [Tests](testing.md)

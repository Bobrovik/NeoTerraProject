# Contributing

## Scope

Change the layer that owns the behavior. A catalog rule belongs in `src/domain` and then in the catalog page. A color belongs in `src/shared/styles/tokens.css` unless it is planet-frame geometry, which stays in the planet feature.

Do not put catalog cards into `future-city.layouts.v1`. Do not use `ResourceFlow` as a universal card. Do not seed scientific measurements into the built-in library. Do not start a city-instance catalog type unless a task asks for it.

## Checks

With Node 22:

```text
npm run typecheck
npm test
npm run lint
```

`npm test` can fail before any test runs when Vitest does not see its config. Say so in the task report and still run `npm run typecheck`.

## Documentation

Update the manual page for the system you changed, and `mkdocs.yml` if you add a page. Then serve the manual and follow a link you added. The documentation section of `AGENTS.md` is the checklist.

## Git

Do not commit unless the task asks for a commit. Do not force-push. Do not merge to `main` unless the task says to. Do not put unrelated planet, catalog, and documentation files in one commit.

## Related

- [Build](build-process.md)
- [This manual](documentation.md)

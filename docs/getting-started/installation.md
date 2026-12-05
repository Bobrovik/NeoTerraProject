# Installation

## Runtime

`package.json` requires Node.js `>=22.22.0`. Vite 8, React Router 8, and Vitest 5 do not run on Node 18.

On the machine used for this repository, `node` on `PATH` may still be 18. Use the portable Node 22 at `%LOCALAPPDATA%\node-v22.23.3-win-x64` for `npm`, `tsc`, ESLint, and tests. PowerShell does not accept `&&`. Run commands one at a time, or separate them with `;`.

## Install and start

```text
npm install
npm run dev
```

`npm run dev` serves the application at `http://localhost:5173`. Use `localhost`, not `127.0.0.1`, when a feed or the dev server is bound to that host.

## Other scripts

| Script | What it runs |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` for `tsconfig.json` and `tsconfig.node.json` |
| `npm test` | `vitest run` with `src/**/*.test.ts` |
| `npm run lint` | `eslint .` |
| `npm run build` | Both typechecks, then `vite build` |

There is no server to deploy. The production build is a static Vite bundle. Planet feeds that use the Vite forwards work in `dev` and `preview`, not as open browser calls to those third-party hosts from a static host that lacks the same proxy.

## Documentation site

The manual uses MkDocs Material and is not installed by `npm install`. See [This manual](../development/documentation.md).

## Related

- [Setup](setup.md)
- [Feed forwards](../configuration/vite-feeds.md)

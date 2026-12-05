# Environment

The application reads one Vite environment variable.

| Variable | Used in | Effect |
| --- | --- | --- |
| `VITE_MAP_STYLE_URL` | `src/app/config.ts` | When it is a non-empty string, the city map uses it instead of `https://tiles.openfreemap.org/styles/liberty` |

There is no `.env` committed for feeds, keys, or credentials. OpenSky, World Bank, NOAA, and UCDP are reached through the dev forwards without a token in the repository. If a host starts requiring a key, the loader for that host has to change. Do not invent a key in the client.

`appConfig.publicSiteUrl` is `null`. The About page uses that to say a public site has not been set.

Node on `PATH` may be 18. Scripts need Node 22.22 or newer. See [Installation](../getting-started/installation.md).

## Related

- [Feed forwards](vite-feeds.md)
- [Build](../development/build-process.md)

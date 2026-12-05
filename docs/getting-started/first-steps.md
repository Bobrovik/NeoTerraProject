# First steps

These paths match the router in `src/app/router.tsx`.

![Home page. The header uses the planet palette. Aurora and Meridian are the two demo cities.](../assets/screenshots/home.png)

*Home, opened at `http://localhost:5173/` while `npm run dev` was running.*

## Open the planet

1. Start `npm run dev` and open `http://localhost:5173/`.
2. Choose **Open the planet**, or the **Planet** link in the header.
3. Drag the globe to rotate it. Scroll to zoom. Gold marks are cities from the demo snapshot.
4. Extra layers stay off until their boxes are checked. Clouds can be turned off from the legend.

The planet route is loaded with `React.lazy`. The first visit shows `Loading view…` until that module arrives.

## Open a city

Home lists Aurora and Meridian. Aurora (`city:aurora`) has a demonstration electricity path. Meridian (`city:meridian`) has objects and no resource system.

The viewer route is `/cities/:cityId`. The editor route is `/editor/:cityId`. They share `CityLayout`. The viewer does not render the Systems tab, layout tools, or the right inspector.

## Open the catalog

`/catalog` lists built-in resource cards plus any cards saved in this browser. Filters cover kind, text, category, subcategory, resource class, civilization model, scientific verification, scarcity, priority, and status.

`/catalog/new` creates a user card. Saving a built-in card writes a partial override. **Restore built-in record** removes that override.

## Read a note or a task

`/documents` lists catalog documents. `/tasks` shows the task board. Tasks you add stay in component state for the session and are not written back into `src/data/demo/records.ts`.

## Related

- [Explore the planet](../workflows/explore-planet.md)
- [Edit a city](../workflows/edit-city.md)
- [Work in the catalog](../workflows/catalog-cards.md)

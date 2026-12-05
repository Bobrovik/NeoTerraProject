# Edit a city

1. Open `/editor` and choose a city, or open `/editor/:cityId` directly.
2. The toolbar groups are View, File, Building, Edit, and Filter. Layout shows Edit. Overview and Systems show Filter.
3. Choose a building from the Archetype dropdown. That switches the tool to Place. Click the grid to place it on the 4 m grid, or move and rotate one that is selected. Placement is local meters, Y up, at the center of the mesh. Rotate and Delete stay disabled until something is selected.
4. Draw a road with Draw road, then Finish road. The road record is not a resource flow.
5. Open Systems to add or delete a `ResourceFlow` between members of a `CitySystem`. The diagram updates from `buildSystemGraph`. The application does not solve the network. Electricity still uses the existing balance.
6. Open Map to place the selected archetype from a longitude and latitude on the OpenFreeMap style.
7. Download JSON saves the layout file. Export city saves one city project file. Load JSON and Import city bring a file back. Loading a demo id does not replace Aurora or Meridian. The imported copy is `city:${stem}-imported`.
8. Reset city removes the browser draft and shows the demo records again. It sits in the File group.

The viewer at `/cities/:cityId` shows the same scene without layout tools. Use it when you only need to inspect.

Objects you add in the editor are in `future-city.layouts.v1`. They are not appended to `src/data/demo/records.ts`. To change the demo catalog, edit that file and run `npm test`. The integrity test fails if an id does not resolve.

## Related

- [Editor workspace](../city-development/editor-workspace.md)
- [City model](../core-systems/city.md)
- [Browser storage](../configuration/browser-storage.md)

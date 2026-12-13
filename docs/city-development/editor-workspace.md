# Editor workspace

The grouped toolbar on this page is in the editor. The five workspace areas below it are a proposal. Rings, sectors, and zone warnings are specified in the [circular city plan](circular-plan.md) and are not stored on a city draft yet.

## What the editor does today

`CityLayout` in `src/features/city/CityLayout.tsx` is both the viewer and the editor. The editor is `/editor/:cityId`. The viewer is `/cities/:cityId` and hides Layout, Systems, and the right inspector.

![Aurora editor in Layout. The toolbar is split into View, File, Building, and Edit. Habitat is chosen in the archetype dropdown, and Place is the active tool.](../assets/screenshots/city-editor.png)

*Aurora editor, Layout. Rotate and Delete are dim because no object was selected when the frame was taken.*

The toolbar is four labeled groups:

| Group | Controls |
| --- | --- |
| View | Overview, Layout, Systems, Map, Economy. Layout and Systems are editor-only. Economy is the resource report |
| File | Open in viewer or editor, export, import. Layout also has Download JSON, Load JSON, and Reset city |
| Building | Shown in Layout and Map. One archetype dropdown lists `buildingTemplates`. In Layout, choosing an entry switches the tool to Place |
| Edit | Layout only: Select, Place, Draw road, Top view, Rotate, Delete, Finish road |
| Filter | Overview and Systems. One category dropdown filters the scene |

Rotate stays disabled until an object is selected. Delete stays disabled until an object or a road is selected. Finish road stays disabled until Draw road is the active tool. The pressed tool is the active one. The status line names the building while Place is active.

The right inspector is the object route. It shows that object's name, category, size, electricity role, and, in Systems, the connection form. City-wide file actions stay in the File group. The canvas keeps the layer list and the Energy view toggle. Energy view reads `calculateEnergyBalance`. Water, materials, and information layers still report that they are empty.

![Aurora editor after Create reference plan, in top view. The rings, sector lines, and labels are the reference plan. The buildings stay at the center.](../assets/screenshots/city-master-plan.png)

*Aurora editor, top view, with the reference plan turned on. The radii are the NeoTerra defaults.*

When a draft has no plan, the editor shows Create reference plan. That copies `referenceCityPlan()` onto the draft and leaves buildings, roads, roles, and links unchanged. Aurora and Meridian do not receive a plan until that button is used. When a plan is present, the Master plan layer on the canvas can show or hide the plan, ring boundaries, sector boundaries, zone fills, and labels. Clicking a zone opens its function, ring, sector, and the rules that name that function. Changing the function writes a cell override through `setCellFunction`. Remove plan deletes only the plan record. Habitat and solar meshes still come from `habitatParts` and `solarParts` when the object is not a GLB. A model URL still replaces the mesh without changing the object's ids, placement, roles, or plan.

Export and import use the city project file. Download JSON and Load JSON use the whole layout file. Reset city drops the browser draft for the open city. This toolbar change does not call any of those actions by itself.

## Problems this grouping addresses

Before this change, view switches, building names, placement tools, and file actions shared one unlabeled stack. The five templates were five toggle buttons, and the same list appeared again on the map. Rotate and Delete looked available when nothing was selected.

The inspector, the electricity form, and the connection form were already contextual. They stay where they are.

## Proposed workspace

These areas are the later editor. They are not separate pages, and they do not add a storage key.

```mermaid
flowchart LR
  view["View and File, top bar"] --> scene["City scene"]
  plan["Master plan"] --> scene
  buildings["Buildings"] --> scene
  infrastructure["Infrastructure"] --> scene
  resources["Resources"] --> inspector["Inspector"]
  analysis["Analysis"] --> inspector
  scene --> inspector
```

| Area | What it will edit | What it must not invent |
| --- | --- | --- |
| Master plan | Center, rings, sectors, zone assignment, stored rules | A city generated from the template. Radii that claim to be historical measurements |
| Buildings | The existing templates, then one new archetype at a time. Size, role, and visual style | A shop, an office, or a price |
| Infrastructure | The current `Road` and `ResourceFlow` records. Later, a road sampled from a ring or a ray | A transveyor simulation, or a water balance |
| Resources | Catalog ids, the electricity role, line capacity, loss, and enabled state | A second catalog, or a rate copied from a drawn line |
| Analysis | Zone warnings and the electricity report that already exists | A score for water, food, materials, or waste |

Selecting a building keeps the object inspector. Selecting a zone, once zones exist, shows that zone's function and rules. Selecting a connection shows the parameters the flow and its line limit actually store. Warnings explain the rule and still save the object.

Changing a visual style or a GLB leaves the archetype, the resource ids, the rates, the placement, and the connections in place. With no style chosen, a habitat still uses `habitatParts` and a solar facility still uses `solarParts`.

## Next implementation step

The [circular city plan](circular-plan.md) bands 1 and 2 are in the editor. The Building dropdown groups the current templates, including Healthcare, Education, Agriculture, and Water. The plan layer does not add a building.

## Related

- [Edit a city](../workflows/edit-city.md)
- [City model](../core-systems/city.md)
- [Circular city plan](circular-plan.md)

# Explore the planet

1. Open `/planet`. Wait for the lazy chunk if this is the first visit.
2. Drag to rotate. Scroll to zoom. Cities from the demo snapshot are marked.
3. Leave extra layers off until you need them. Turning a layer on starts that feed. A failed feed leaves the previous cache or shows the failure the loader returned. It does not draw a placeholder point at latitude 0.
4. Open **WORLD TIME** for the fixed city clocks. Close it to return to the globe. No network request is made for the clocks.
5. Open a planetary status row to see the detail for that indicator. Population and conflict details use the same borders and points as the globe layers.
6. Choose a city mark to open that city. User cities created from the planet form appear after they are stored in the layout key.

Music stays stopped until the control is used. Changing a layer does not restart the track.

Clouds, the atmosphere, and the night lights are visual. Borders and feed points use the geographic coordinates from their own data.

## Related

- [Planet](../core-systems/planet.md)
- [Feed forwards](../configuration/vite-feeds.md)

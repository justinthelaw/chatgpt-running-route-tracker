# Running Route Tracker demo

One **Free draw** loop and one **Follow paths** route in Central Park, recorded continuously at normal 1× speed. Roux shows a simulated location.

[Download the MP4](running-route-tracker.mp4). If playback is unavailable, use the text walkthrough below.

![Blue free-drawn Sheep Meadow loop and green walking route around the Lake](poster.jpg)

## Walkthrough

1. Start with an empty route library and Roux at a simulated Central Park location.
2. Choose **Free draw**, tap around Sheep Meadow, close the loop, and save **Sheep Meadow loop**. Its dashed lines connect the taps directly.
3. Choose **Follow paths** and save **Lake paths**. Two genuine Valhalla pedestrian responses follow the Lake and Ramble paths, visibly bending around mapped features rather than joining taps with straight lines.
4. Edit Lake paths, drag the **color wheel** to green, and save.
5. Open Lake paths and select **Ran**. Pause on the saved confirmation.
6. Reload. Both routes remain, and Lake paths retains its green color and Ran badge. Scroll back to the map overview.

## Timeline

| Time | Visible action or result |
| --- | --- |
| 0:00–0:04 | Opening map and simulated Roux |
| 0:06 | Free draw selected |
| 0:21 | Sheep Meadow loop saved |
| 0:23 | Follow paths selected |
| 0:46 | Bent walking geometry saved |
| 0:51–0:56 | Color wheel and green selection |
| 1:05 | Ran confirmation |
| 1:14 | Reloaded routes and persisted Ran badge |
| 1:21 | Final map overview |

## Recording and verification

- 84.44 seconds; 1280 × 1000; H.264, 25 fps, YUV 4:2:0; MP4 with fast-start metadata.
- Recorded from the unmodified built public source at `d27ccb789bdb1d9900287fe40fc667340bc5560f`, using a disposable Playwright context and an empty local Miniflare D1 database. A synthetic gateway identity authorizes only local test requests.
- Only the initial 10.04 seconds of startup were removed. The remaining take has no speed change, internal cuts, added frames, or overlays.
- Both walking requests reached `valhalla1.openstreetmap.de` with `costing: pedestrian` and returned HTTP 200 during the take. Their 70 and 145 coordinates were saved through the app API. The segments deviate approximately 163 m and 123 m from their endpoint chords. No route response or saved route was seeded or stubbed.
- Genuine OpenStreetMap tiles were cached during rehearsal through the computer's network proxy. The local worker adapter forwards real map-service requests; the application code is unchanged.
- Reload and API assertions verified both routes, the green `#39bd79` color, and Ran status at revision 3. Timestamped UI text and sampled frames were compared with the walkthrough.
- Lint, type checking, production build, 23 unit/integration tests, and the mobile smoke test passed. Full-stream decoding and browser playback checks cover the encoded MP4.

No private Site, real location, account UI, or private saved data appears. The public repository's default title and Roux artwork remain unchanged.

Map attribution: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See the repository's [license](../../LICENSE), [vendor notices](../../public/vendor/), and [Vite shim notices](../../scripts/vite/).

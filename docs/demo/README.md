# Running Route Tracker demo

Two synthetic Central Park routes are drawn and saved through the public app, with a simulated Roux location. This is one continuous take at normal speed.

[![Two saved Central Park routes, with the green Lake loop marked Ran](poster.jpg)](https://raw.githubusercontent.com/justinthelaw/chatgpt-running-route-tracker/0cdb28588b1a55897236992c8c70691745f73b38/docs/demo/running-route-tracker.mp4)

[Download the MP4](https://raw.githubusercontent.com/justinthelaw/chatgpt-running-route-tracker/0cdb28588b1a55897236992c8c70691745f73b38/docs/demo/running-route-tracker.mp4). If video playback is unavailable, use the text walkthrough below.

## Walkthrough

1. Roux appears at a simulated location in Central Park. The route library starts empty.
2. Use **New route** and **Free draw** to draw and save **Sheep Meadow loop**.
3. Draw and save the nearby **Lake loop**.
4. Edit Lake loop, drag the **color wheel** to green, and save the change.
5. Open Lake loop and select **Ran**.
6. Reload the app. Both routes remain saved; Lake loop retains its green color and Ran badge.

## Pacing

The take pauses at the decisions and results, while keeping pointer travel short. Times are approximate.

| Time | Visible result |
| --- | --- |
| 0:00–0:04 | Opening map and Roux location |
| 0:15 and 0:32 | First and second saved routes |
| 0:38–0:46 | Color wheel and green selection |
| 0:53–0:56 | Confirmed Ran status |
| 1:04–1:11 | Reloaded routes and persisted Ran badge |

## Format and checks

- 71.32 seconds; 1280 × 1000; H.264, 25 fps, YUV 4:2:0; MP4 with fast-start metadata.
- Full-stream FFmpeg decoding and HTML5 playback, seeking, and end-of-video checks passed.
- Both routes, the saved green color, and Ran status were verified after reload and through the local API.
- Lint, type checking, production build, 23 unit/integration tests, and the mobile smoke test passed.

## Recording

The recording uses the unmodified built public app at `f1d92e5bc1da8159735542c47cc032b28af1e017`, a disposable Playwright browser context, and an empty local Miniflare D1 database. A synthetic gateway identity authorizes the local test requests; no private Site, account UI, or real location is used.

The MP4 removes only 7.56 seconds of initial startup and plays the remaining take at unchanged 1× speed, without internal cuts, added frames, or overlays. Genuine OpenStreetMap tiles are cached during rehearsal through the computer's network proxy; no fabricated map tiles, preloaded routes, or substituted API responses are used.

The original public repository's default title and Roux artwork remain unchanged. Map attribution: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright); see the repository's [license](../../LICENSE) and [vendor notices](../../public/vendor/).

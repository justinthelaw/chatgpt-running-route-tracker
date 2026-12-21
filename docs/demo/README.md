# Running Route Tracker demo candidate

This candidate demonstrates the public app with synthetic Central Park routes and a simulated Roux location. It does not replace the existing README video; replacement awaits approval.

[![Two saved Central Park routes, with the green Lake loop marked Ran](poster.jpg)](https://raw.githubusercontent.com/justinthelaw/chatgpt-running-route-tracker/bdc35ed9fc4eff194e595d22121c4095ff6c2e4b/docs/demo/running-route-tracker.mp4)

[Download the MP4](https://raw.githubusercontent.com/justinthelaw/chatgpt-running-route-tracker/bdc35ed9fc4eff194e595d22121c4095ff6c2e4b/docs/demo/running-route-tracker.mp4). If video playback is unavailable, use the text walkthrough below.

## Walkthrough

1. Roux appears at a simulated location in Central Park. The route library starts empty.
2. Use **New route** and **Free draw** to draw and save **Sheep Meadow loop**.
3. Draw and save the nearby **Lake loop**.
4. Edit Lake loop, drag the **color wheel** to green, and save the change.
5. Open Lake loop and select **Ran**.
6. Reload the app. Both routes remain saved; Lake loop retains its green color and Ran badge.

## Format and checks

- 62.87 seconds; 1280 × 1000; H.264, 30 fps, YUV 4:2:0; MP4 with fast-start metadata.
- Full-stream FFmpeg decoding and HTML5 playback, seeking, and end-of-video checks passed.
- Both routes, the saved green color, and Ran status were verified after reload and through the local API.
- Lint, type checking, production build, 23 unit/integration tests, and the mobile smoke test passed.

## Recording

The recording uses the unmodified built public app at `f1d92e5bc1da8159735542c47cc032b28af1e017`, a disposable Playwright browser context, and an empty local Miniflare D1 database. A synthetic gateway identity authorizes the local test requests; no private Site, account UI, or real location is used.

Interactions are captured continuously with Playwright. The MP4 trims only the first eight seconds of initial loading and plays the remaining single take uniformly at 2× speed; there are no internal cuts. Map tiles are genuine OpenStreetMap responses, cached during rehearsal through the computer's network proxy; no UI overlays, fabricated map tiles, preloaded routes, or substituted API responses are used. The original public repository's default title and Roux artwork remain unchanged.

Map attribution: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). See the repository's [license](../../LICENSE) and [vendor notices](../../public/vendor/).

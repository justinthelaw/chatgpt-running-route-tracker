# ChatGPT Running Route Tracker

This public source mirror follows Lyndsey and Justin’s Running Routes, with Roux as the current-location marker. The original deployment and its records stay private.

## Set up a personal copy

| Step | What to do |
| --- | --- |
| Customize | Ask for the Site name, appearance, and location marker. Use the owner’s Dot or preferred character and an approved image in `public/`. Sync `.env.example` with `public/site-config.mjs`, the runtime configuration. Center the marker on the visitor’s actual location; never use someone else’s. |
| Create | Register a new owner-private Site and an empty D1 database bound as `DB`. Set the new project ID in the private deployment checkout only. |
| Deploy | Build, apply migrations to the new database, and deploy privately through Sites. Verify an uninvited visitor cannot open it. Invite only people the owner explicitly names and grant only the requested roles. Editors can alter or delete shared routes. |
| Test | Try drawing, saving, changing status, reloading, and adding and removing a landmark. Check phone layout and optional geolocation. Use synthetic coordinates and verify the customized marker only appears after the location is available. |

## Maintain the public mirror

- Transfer reviewed source changes only. Never copy private repository history, Site IDs or URLs, account IDs, deployment or sharing configuration, database exports, route or landmark data, credentials, environment variables, screenshots of saved data, or platform authentication state.
- Do not deploy to, change access on, or run migrations against an existing private Site from this repository. The private deployment workflow stays separate.
- Run `npm ci`, `npm run lint`, `npm run build`, and `npm test`. Review the public diff, including assets, config and migrations, before pushing. Preserve third-party notices in `public/vendor/` and `scripts/vite/`.
- The APIs trust identity set by the Sites gateway. Do not deploy this worker directly to another host or accept an identity header from the browser without adding and verifying that host’s real authentication and access checks.

## PR validation

- Watch CI on the latest PR commit and fix root causes until green. Retry only likely transient failures, with a reasonable limit. Reduce runtime and flakiness without dropping meaningful behavioral coverage. Do not skip or weaken checks.
- Run Codex Code Review on the latest commit. Fix valid P0/P1 findings and rerun review until none remain. For an invalid finding, reply with the evidence and rationale, then resolve the thread.
- After authorization to merge, use a signed squash commit on `main`. PR commits may be unsigned; verify the squash signature and post-merge CI.

## Documentation style

- Put any prose introduction at the top of its section and limit it to 2–3 sentences. Prefer bullets for steps or facts, tables for comparisons, and Mermaid for flows or relationships.
- Keep commands, test cases, and examples intact. Remove repetition, preserve useful detail, and use consistent, descriptive headings.

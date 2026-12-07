# ChatGPT Running Route Tracker

This is the public, source-only mirror of Lyndsey and Justin’s Running Routes. The maintained defaults show their current design, including Roux as the current-location marker. The original deployment and its records are separate and private.

## Set up a personal copy

1. Ask the owner for a Site name, preferred look and a current-location marker. Customize the marker to match their Dot, pet, or any character they choose; use an owner-approved asset. Use the safe appearance values in `.env.example` as a reference. Keep them in sync with `public/site-config.mjs`, the runtime configuration, and place the image in `public/`. Keep the marker centered on the visitor’s actual browser location, and never use someone else’s location.
2. Use the current Sites tools to create a **new, owner-private** Site and a new D1 database with binding `DB`. Start empty, not from another Site’s data. Register and configure the new project ID in the **private deployment checkout** only. The public `.openai/hosting.json` deliberately has no project ID.
3. Build, apply the schema migrations to the new database, and deploy privately through Sites. Verify that an uninvited visitor cannot access it. Leave the Site owner-only unless the owner explicitly names the people they want to share it with and what access each should have. Use Sites sharing, not a public link as a substitute for invitations. Verify access; collaborators who can edit shared routes can alter or delete them.
4. Test drawing and saving a route, switching its status, reloading, and adding and removing a landmark. Check that location permission is optional, the customized marker shows only after location is available, and the UI works on a phone. Test with synthetic coordinates, not anyone’s actual routes.

## Maintain the public mirror

- Transfer reviewed source changes only. Never copy private repository history, Site IDs or URLs, account IDs, deployment or sharing configuration, database exports, route or landmark data, credentials, environment variables, screenshots of saved data, or platform authentication state.
- Do not deploy to, change access on, or run migrations against an existing private Site from this repository. The private deployment workflow stays separate.
- Run `npm ci`, `npm run lint`, `npm run build`, and `npm test`. Review the public diff, including assets, config and migrations, before pushing. Preserve third-party notices in `public/vendor/` and `scripts/vite/`.
- The APIs trust identity set by the Sites gateway. Do not deploy this worker directly to another host or accept an identity header from the browser without adding and verifying that host’s real authentication and access checks.

## PR validation

- Watch CI on the latest PR commit and fix root causes until green. Retry only likely transient failures, with a reasonable limit. Reduce runtime and flakiness without dropping meaningful behavioral coverage. Do not skip or weaken checks.
- Run Codex Code Review on the latest commit. Fix valid P0/P1 findings and rerun review until none remain. For an invalid finding, reply with the evidence and rationale, then resolve the thread.
- After authorization to merge, use a signed squash commit on `main`. PR commits may be unsigned; verify the squash signature and post-merge CI.

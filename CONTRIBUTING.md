# Contributing

Use Node.js 22.13+ on the 22 line or Node.js 24+. The public repository is a source mirror, not a backup of the family Site. Only use synthetic data in code, issues, screenshots and tests.

## Report a problem

Open a [public issue](https://github.com/justinthelaw/chatgpt-running-route-tracker/issues/new/choose) for a non-sensitive bug. Include the browser or Node version, expected and actual behavior, and minimal reproduction steps with synthetic coordinates. Use the [security policy](SECURITY.md) for security or privacy reports.

## Reproduce locally and find the code

After `npm ci`, run `npm run dev` and open [localhost:5173](http://localhost:5173/) for the UI. To reproduce a save or storage problem without a Site, use the local tests below; they apply the migrations to an empty database.

- **UI and route behavior:** [page markup](lib/html.ts) and [browser modules](public/).
- **Worker and APIs:** [worker entry](worker/index.ts), [request handlers](app/api/) and [shared logic](lib/).
- **Storage:** [D1 schema](db/schema.ts) and [migrations](drizzle/).
- **Tests:** [unit, worker integration and mobile smoke](tests/).

Extend existing shared modules rather than copying behavior. Test at the boundary that changed: a function, an API response, or a browser interaction.

## Check a change

```sh
npm ci
npm run lint
npm run typecheck
npm run build
npm test
npx playwright install --only-shell chromium
npm run test:mobile
```

If Chromium needs system libraries on Linux, run `npx playwright install --with-deps --only-shell chromium` instead of the install command above.

Integration and mobile tests use fresh local D1 databases and synthetic identities. The mobile smoke exercises the built app without live map services: deny location, draw and save a run, mark it Ran, and check it in a fresh browser context. For PR review and merge gates, see [AGENTS.md](AGENTS.md#pr-validation).

## Maintain dependencies

Dependabot batches npm and Actions updates weekly, allowing one open version-update PR per ecosystem. Consolidate compatible updates rather than stacking approvals, keep Actions pinned to full commit SHAs, and retain the Node 22.13 floor unless maintainers explicitly change support.

| Hold | Remove when |
| --- | --- |
| TypeScript 7 | The TypeScript ESLint peer range includes TS 7 and lint and CI pass. |
| Cloudflare Vite plugin 2.1.1, Miniflare 5.20261210.1, Wrangler 4.175.0 and corresponding Workers types | A compatible toolchain works on Node 22.13, or maintainers explicitly raise the floor. Update runtime and types together and verify local D1 and worker behavior. |

[PR #7](https://github.com/justinthelaw/chatgpt-running-route-tracker/pull/7) records the evidence for these holds. Keep unaffected and security updates eligible; do not ignore an entire ecosystem.

# ChatGPT Running Route Tracker

Use [CONTRIBUTING.md](CONTRIBUTING.md) for test commands and dependency policy, [docs/RELEASE.md](docs/RELEASE.md#create-a-new-private-site) for new private deployment, and [SECURITY.md](SECURITY.md) for private reporting and the Sites gateway trust boundary.

- Keep the family Site separate. Never deploy to it, change its access or migrate its database from this repo. Transfer reviewed source only, never private history, Site/account IDs or URLs, credentials, configuration, records, screenshots of saved data, or authentication state.
- Use synthetic test data and preserve third-party notices in `public/vendor/` and `scripts/vite/`.

## PR validation

See the [shared maintainer playbook](https://github.com/justinthelaw/law-config/blob/main/docs/setup-ai.md#fix-and-release-a-change) for the full workflow.

- Iterate on the exact current PR head until required CI is green and Codex Code Review is complete and approves that SHA with no outstanding actionable findings. Fix root causes in surgical commits; preserve behavior and runtime performance. Never bandage a real failure, disable or weaken checks, or add unnecessary complexity. Retry only likely transient failures and limit retries.
- If a Codex comment is wrong or out of scope, reply on the PR with evidence and rationale, then resolve it or document why no change is warranted. Never silently ignore valid findings.
- After explicit merge authorization, use a signed squash commit on `main`; verify its signature and post-merge CI.

# Deploy or recover a Tracker Site

[Check changes locally](../CONTRIBUTING.md#check-a-change) before deploying. Use the Sites plugin from the Site owner’s ChatGPT account to publish. Do not publish from another account, GitHub, or CI. Passing CI or merging a PR only validates or updates source.

## Create a new private Site

From the owner’s ChatGPT account, point the Sites plugin at this repository. Start with a new Site and an empty database:

> Follow “Create a new private Site” in this repository’s `docs/RELEASE.md`. Create a new owner-private ChatGPT Site with a fresh database. Call it [name], use [colors], and use [my Dot or chosen character] as the location marker. Keep it private until I tell you who to invite.

| Step | What to do |
| --- | --- |
| Customize | Start with [the example settings](../.env.example) and edit [the runtime settings](../public/site-config.mjs). Replace Roux with an approved image if you like. Show the marker only for the visitor’s own available location. |
| Prepare | Bind an empty D1 database as `DB` and apply migrations. Set the new project ID in the private checkout only. Keep credentials and deployment settings out of GitHub. |
| Publish and verify | Publish the intended source revision with the Sites plugin. Confirm that the plugin reports success for that revision and returns the new Site URL. Test with synthetic records and verify an uninvited visitor cannot access the Site. |
| Invite | Keep the Site owner-only until the owner approves named people and their roles. Editors can change or delete shared records. |

## Update or recover an existing Site

Use the owner’s separate private deployment workflow and confirm the exact Site and action are approved. Verify the backup and migration plan with synthetic data before updating or restoring; check whether restoring would overwrite newer records.

Publish the approved revision to that same Site through the Sites plugin in the owner’s ChatGPT account. Confirm the published revision, the expected Site URL, and that private sharing and existing roles are unchanged unless explicitly authorized. The public mirror cannot restore Site data. Leave the family demo Site untouched; see the [public-mirror boundary](../AGENTS.md).

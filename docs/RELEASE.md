# Deploy or recover a Tracker Site

[Check changes locally](../CONTRIBUTING.md#check-a-change) before deploying. GitHub Actions validates the public source; passing CI or merging a PR does not deploy or update a Site.

## Create a new private Site

Point ChatGPT with Sites access, or your Dot if Sites is available there, at this repo:

> Follow “Create a new private Site” in this repository’s `docs/RELEASE.md`. Create a new owner-private ChatGPT Site with a fresh database. Call it [name], use [colors], and use [my Dot or chosen character] as the location marker. Keep it private until I tell you who to invite.

| Step | What to do |
| --- | --- |
| Customize | Start with [the example settings](../.env.example) and edit [the runtime settings](../public/site-config.mjs). Replace Roux with an approved image if you like. Show the marker only for the visitor’s own available location. |
| Deploy privately | Bind an empty D1 database as `DB`, apply migrations and deploy through Sites. Set the new project ID in the private checkout only. Keep credentials and deployment settings out of GitHub. |
| Invite | Test with synthetic records and verify an uninvited visitor cannot access the Site. Invite only named people with the requested roles. Editors can change or delete shared records. |

## Update or recover an existing Site

Use the owner's separate private deployment workflow and get explicit approval for the target Site and action. Before an update or restore, verify the available backup and migration plan, test with synthetic data, and check whether restoring would overwrite newer records. The public mirror cannot restore Site data. Leave the family demo Site untouched; see the [public-mirror boundary](../AGENTS.md).

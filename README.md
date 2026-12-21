# ChatGPT Running Route Tracker

## Purpose

A mobile-friendly running route tracker for deploying to **ChatGPT Sites** and customizing to your preferences. This public source mirror follows Lyndsey and Justin’s Running Routes, with Roux marking the visitor’s location. It starts without saved routes, landmarks, or private deployment settings.

## Usage

- Draw routes along walking paths or freehand; save, color, and mark them **Ran** or **To Run**.
- Save landmarks and share routes through your own Site.
- OpenStreetMap, Photon, and Valhalla provide maps, place search, and walking directions. Avoid sending sensitive addresses or route points to these public services.

Local demo: draw two Central Park loops with **Follow paths**, change the second route’s color, and mark it **Ran**. Roux shows a simulated location.

https://github.com/user-attachments/assets/d3ed4432-fa42-4e6c-a8b8-c3ff15b8ff5a

## Deployment

[Check changes locally](CONTRIBUTING.md#check-a-change) before deploying. GitHub Actions validates the public source; passing CI or merging a PR does not deploy or update a Site.

### Create a new private Site

Point ChatGPT with Sites access, or your Dot if Sites is available there, at this repo:

> Follow “Create a new private Site” in this repository’s README. Create a new owner-private ChatGPT Site with a fresh database. Call it [name], use [colors], and use [my Dot or chosen character] as the location marker. Keep it private until I tell you who to invite.

| Step | What to do |
| --- | --- |
| Customize | Start with [the example settings](.env.example) and edit [the runtime settings](public/site-config.mjs). Replace Roux with an approved image if you like. Show the marker only for the visitor’s own available location. |
| Deploy privately | Bind an empty D1 database as `DB`, apply migrations and deploy through Sites. Set the new project ID in the private checkout only. Keep credentials and deployment settings out of GitHub. |
| Invite | Test with synthetic records and verify an uninvited visitor cannot access the Site. Invite only named people with the requested roles. Editors can change or delete shared records. |

### Update or recover an existing Site

Use the owner's separate private deployment workflow and get explicit approval for the target Site and action. Before an update or restore, verify the available backup and migration plan, test with synthetic data, and check whether restoring would overwrite newer records. The public mirror cannot restore Site data. Leave the family demo Site untouched; see the [public-mirror boundary](AGENTS.md).

## Contribute

See the [contributor guide](CONTRIBUTING.md) for local setup and issue reports, and the [security policy](SECURITY.md) for private reports. The project uses the [MIT license](LICENSE); third-party files retain their notices.

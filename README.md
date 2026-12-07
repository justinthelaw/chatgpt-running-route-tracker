# ChatGPT Running Route Tracker

## Purpose

A mobile-friendly running route tracker for deploying to **ChatGPT Sites** and customizing to your preferences. This public source mirror follows Lyndsey and Justin’s Running Routes, with Roux marking the visitor’s location. It starts without saved routes, landmarks, or private deployment settings.

![Two synthetic running routes on the San Juan map](docs/images/san-juan-demo-routes.jpg)

*Demo routes drawn for illustration, not navigation.*

## Usage

- Draw routes along walking paths or freehand; save, color, and mark them **Ran** or **To Run**.
- Save landmarks and share routes through your own Site.
- OpenStreetMap, Photon, and Valhalla provide maps, place search, and walking directions. Avoid sending sensitive addresses or route points to these public services.

Local demo: draw a Central Park loop with **Follow paths**, save it, reopen it, and mark it **Ran**.

https://github.com/user-attachments/assets/0b4fa013-a172-402d-9abb-ca667eeb690b

## Deployment

Point ChatGPT with Sites access, or your Dot if Sites is available there, at this repo:

> Read AGENTS.md. Set up a new private ChatGPT Site from this tracker, with a fresh database. Call it [name], use [colors], and use [my Dot or chosen character] as the location marker. Keep it private to me until I tell you who to invite.

| Step | What to do |
| --- | --- |
| Customize | Start with [the example settings](.env.example) and edit [the runtime settings](public/site-config.mjs). Replace Roux with your own approved image if you like. |
| Deploy privately | Follow [AGENTS.md](AGENTS.md) to create a fresh Site and database. Keep credentials and deployment settings out of GitHub. |
| Invite | Share only with people you name. Leave it owner-only if it’s just for you. |

## Develop locally

- Use Node.js 22.13+ on the 22 line or Node.js 24+.
- Run the checks below. The integration tests use local D1 and synthetic records.
- See the [MIT license](LICENSE). Third-party files retain their own notices.

```sh
npm ci
npm run lint
npm run build
npm test
```

# ChatGPT Running Route Tracker

## Purpose

A mobile-friendly running route tracker for deploying to **ChatGPT Sites**, customizable to each person’s preferences. This public source mirror follows Lyndsey and Justin’s Running Routes, with Roux marking the visitor’s location. It includes no saved routes, landmarks, or private deployment configuration.

## Usage

Draw routes along walking paths or freehand, color and save them, mark them **Ran** or **To Run**, and add landmarks. Your data stays in your own Site.

## Deployment

Point ChatGPT with Sites access, or your Dot if Sites is available there, at this repository and ask:

> Read AGENTS.md. Set up a new private ChatGPT Site from this tracker, with a fresh database. Call it [name], use [colors], and use [my Dot or chosen character] as the location marker. Keep it private to me until I tell you who to invite.

Keep the Site private and invite only the people you choose. See [AGENTS.md](AGENTS.md) for the setup and access checks. OpenStreetMap, Photon, and Valhalla provide maps, place search, and walking directions. Avoid sending sensitive addresses or route points to those public services.

Safe appearance defaults are documented in [`.env.example`](.env.example), including the Roux marker. Edit [`public/site-config.mjs`](public/site-config.mjs) to change the running app; the example file is not loaded at runtime. Keep private deployment configuration out of both.

## Develop locally

Requires Node.js 22.13+ on the 22 line or Node.js 24+. Run:

```sh
npm ci
npm run lint
npm run build
npm test
```

The integration tests create their own local D1 database and synthetic records. Read [AGENTS.md](AGENTS.md) for private deployment and sharing instructions. The GitHub repository is not the deployment target and does not deploy the original Site.

The tracker source is MIT licensed. Bundled third-party files retain their own notices. Replace the Roux image with your own approved asset when personalizing.

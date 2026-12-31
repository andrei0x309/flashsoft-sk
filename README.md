# flashsoft.eu

Personal portfolio, projects showcase, and courses/certifications database by **Andrei O. (`andrei0x309`)**, deployed at [https://flashsoft.eu](https://flashsoft.eu).

Built with **SvelteKit (v3)**, **Svelte 5**, **Tailwind CSS v4**, **Supabase**, **Bun**, and **Netlify Edge**.

## Status

[![Netlify Status](https://api.netlify.com/api/v1/badges/2b1b2cc5-2f4b-4752-93af-77ef8eee4a9a/deploy-status)](https://app.netlify.com/sites/fsk/deploys)
[![Better Status](https://uptime.betterstack.com/status-badges/v1/monitor/1u13o.svg)](https://uptime.betterstack.com/status-badges/v1/monitor/1u13o.svg)

## Features

- **Portfolio & Developer Profile:** Showcases skills, technologies, interests, and live GitHub contribution activity.
- **Projects Database (`/projects`):** Filterable by category and technology with pagination, screenshots, demo videos, and Open Graph image generation.
- **Courses & Certifications Database (`/certs`):** Searchable and tag-filterable archive of completed courses and certificates.
- **Admin (`/admin`):** Manage projects, certificates, project categories and technologies, and their associations. Categories and technologies in use cannot be deleted.
- **Contact Form with Proof-of-Work CAPTCHA:** Self-hosted [Cap](https://capjs.js.org/) verification backed by Supabase and SendPulse email delivery.
- **SEO & PWA Ready:** Dynamic XML sitemap, `robots.txt`, IndexNow URL submission, `.well-known/security.txt`, and offline service worker caching.

## Featured Projects

Explore the full list of open-source and personal projects at [https://flashsoft.eu/projects](https://flashsoft.eu/projects):

| Project                       | Category           | Description                                                                                 | Stack                               |
| :---------------------------- | :----------------- | :------------------------------------------------------------------------------------------ | :---------------------------------- |
| **Clear Wallet**              | Browser Extension  | Open-source EVM privacy-focused wallet with Farcaster actions.                              | Vue, Ionic, Ethers, Web3            |
| **Brave Detection Block**     | Browser Extension  | Prevents websites from detecting Brave browser properties.                                  | JavaScript, Web Browser API         |
| **Clear 2FA Authenticator**   | Browser Extension  | Manage and store two-factor authentication (2FA) tokens locally.                            | Vue, TypeScript, Web Browser API    |
| **ScrubRS**                   | Desktop            | Lightweight Windows file and folder shredder with content overwriting and name obfuscation. | Rust, egui, Windows                 |
| **SvelteKit Web Blog**        | Web Dev            | Open-source SSR blog engine with admin panel powering `blog.flashsoft.eu`.                  | SvelteKit, TypeScript, Tailwind CSS |
| **Network Auto Disconnect**   | Mobile / Libraries | Rooted Android utility to automatically disconnect Wi-Fi or mobile data after a timer.      | Kotlin, Android                     |
| **Farcaster Snapchain Utils** | Libraries          | NPM library for interacting with a Farcaster Snapchain node.                                | TypeScript, Bun, Web3               |

## Local Development

### Prerequisites

- [Bun](https://bun.sh/) installed
- Supabase project credentials and SendPulse API keys (see `src/env.ts`)

### Setup & Commands

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Type-check with svelte-check
bun run check

# Lint and format with Biome
bun run lint
bun run format

# Build for production
bun run build
```

## License

MIT

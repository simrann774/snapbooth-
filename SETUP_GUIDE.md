# Setup Guide

## Prerequisites

- Node.js (a current LTS release is recommended)
- npm
- Git
- A modern browser
- A camera-enabled device for testing capture

## Clone the repository

```bash
git clone https://github.com/simrann774/snapbooth-.git
cd snapbooth-
```

If Git creates a folder with a different name, change into that folder instead.

## Install dependencies

```bash
npm install
```

## Start the development server

```bash
npm run dev
```

Vite prints the local URL in the terminal. Open that URL in your browser.

The `dev` script uses `vite --host`, allowing Vite to listen on network interfaces. For a second device to test the local QR handoff, connect both devices to the same trusted Wi-Fi network and use the LAN URL printed or otherwise made available by your development environment.

## Camera permissions

Allow camera access when the browser asks. If the browser does not show a permission prompt:

1. Check the site's camera permission in browser settings.
2. Confirm the camera is not being used exclusively by another application.
3. Use `localhost` or an HTTPS deployment; many browsers restrict camera access on insecure origins.
4. Try switching camera devices in the booth interface.

## Build

```bash
npm run build
```

The build script runs TypeScript project build checks and then Vite production build. Generated files are placed in `dist/`.

## Preview

```bash
npm run preview
```

The preview server is configured with the same local-share Vite plugin. This is useful for local validation, but it should not be mistaken for a production backend.

## Tests

```bash
npm test
```

Vitest runs the test suite in `src/utils/__tests__/photobooth.test.ts`.

## Available npm scripts

| Script | Command | Purpose |
|---|---|---|
| `dev` | `vite --host` | Start the development server. |
| `build` | `tsc -b && vite build` | Type-check/build the application. |
| `preview` | `vite preview --host` | Preview the production build locally. |
| `test` | `vitest run` | Run automated tests once. |

## Environment variables

The inspected source does not define required environment variables. Do not add secrets or private credentials to the repository. If future integrations require credentials, use environment variables and keep real `.env` files out of Git.

# Architecture

## Overview

SnapBooth is a single-page React application built with TypeScript and Vite. The application manages three primary stages—landing, camera capture and strip editing—and also supports a receive-photo screen when the URL contains a `receive` query parameter.

```text
Guest browser
    |
    v
App.tsx
    |
    +--> LandingScreen
    |
    +--> CameraBooth ----> useCamera hook ----> Browser MediaDevices API
    |
    +--> StripEditor ----> HTML Canvas rendering utilities
    |         |
    |         +---------> DeliveryModal ----> Download / QR / Email / WhatsApp / Web Share
    |         |
    |         +---------> MemoryWallModal --> Browser localStorage
    |
    +--> ReceivePhotoScreen ----> Vite local-share endpoints
```

## Main source areas

| Path | Responsibility |
|---|---|
| `src/App.tsx` | Owns the current stage, guest name, captured photos and strip configuration. |
| `src/components/LandingScreen.tsx` | Guest entry and start screen. |
| `src/components/CameraBooth.tsx` | Camera preview, countdown/capture sequence, filter preview and retake flow. |
| `src/components/StripEditor.tsx` | Editing controls, canvas preview, export and modal orchestration. |
| `src/components/DeliveryModal.tsx` | Delivery channel UI and share/download actions. |
| `src/components/ReceivePhotoScreen.tsx` | Loads a photo through the local receive endpoint and offers save/share actions. |
| `src/components/MemoryWallModal.tsx` | Creates and removes event notes. |
| `src/hooks/useCamera.ts` | Camera permission, stream lifecycle, device enumeration and switching. |
| `src/constants/` | Filter, sticker and theme definitions. |
| `src/utils/` | Camera, canvas rendering, export/share and local storage logic. |
| `vite.config.ts` | Vite configuration and in-memory local QR handoff middleware. |

## Application state

`App.tsx` keeps the main session state in React:

- Current stage: `landing`, `camera` or `editor`
- Guest name
- Captured photo objects
- Optional retake slot
- Strip configuration, including layout, filter, colors, caption, date, stickers and text overlays
- Optional receive ID parsed from the URL

The state is held in memory for the active page session; the project does not persist the photo session to a database.

## Camera flow

The `useCamera` hook uses `navigator.mediaDevices.getUserMedia` to request a video stream. It tracks readiness and errors, enumerates video input devices, supports switching cameras where available, and stops the media stream during cleanup.

Camera use requires a compatible browser, permission from the user, and a secure context (HTTPS or localhost in common browser configurations).

## Image processing and strip rendering

The application captures camera frames into image data URLs. The editor uses Canvas utilities to compose the final image:

1. Calculate the strip geometry for the chosen orientation and photo count.
2. Draw the background and selected decorative pattern.
3. Load the selected captured photos.
4. Apply the selected filter, brightness and contrast.
5. Draw photo frames and the Google DevFest 2026 stamp.
6. Draw the caption/date footer.
7. Draw floating text overlays and stickers.

The strip renderer supports vertical and square layouts, and one through four photo slots.

## Photo delivery

The export/share utilities support PNG generation and several browser-mediated options:

- Download a PNG file.
- Use the Web Share API when file sharing is supported.
- Copy a PNG to the clipboard when supported.
- Prepare email and Gmail compose links.
- Prepare WhatsApp share links.
- Generate a QR code using the `qrcode` package.

### Local QR handoff

`vite.config.ts` registers a custom Vite plugin with `/api/local-share` endpoints. A PNG data URL is posted to the Vite server, stored in an in-memory `Map`, and assigned a short random ID. The receiving screen fetches the metadata and image using that ID.

The implementation sets a 15-minute time-to-live and caps the in-memory collection at 40 entries. Data is lost when the server process restarts. This middleware is attached to Vite's development and preview servers; it is not a durable production backend.

When the local endpoint cannot be reached, the delivery UI creates a fallback QR URL with event and guest query parameters. That fallback does not upload or host the image.

## Memory Wall

Memory Wall notes are serialized into browser `localStorage` under the key `snapbooth_devfest_2027_wall_v1`. Notes are available only in the same browser profile/storage context. They are not shared across devices and are not backed up to a server.

## Deployment considerations

The Vite build produces static frontend assets in `dist/`. A static host can serve the frontend, but the local QR handoff middleware is not automatically deployed as a persistent serverless or cloud API. For production QR photo retrieval, implement a dedicated backend or storage service with explicit access controls, expiration, and privacy safeguards.

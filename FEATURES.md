# Features

This document describes features found in the inspected source code.

## Guest landing

- Landing screen branded for DevFest '26.
- Guest name is required before proceeding.
- Displays a browser-local privacy message in the interface.

## Camera booth

- Requests camera access through the browser MediaDevices API.
- Supports front/rear camera switching when available.
- Enumerates camera devices and can cycle through available devices.
- Includes a countdown before the first shot and a timed capture sequence.
- Captures up to four photos in a session.
- Supports retaking an individual slot or restarting the capture session.
- Provides live filter preview.

## Photo filters

The code defines eight filters:

1. Natural
2. Vintage
3. Black and White
4. Warm
5. Cool
6. Film Grain
7. Retro
8. Soft Glow

Brightness and contrast adjustments are also supported by the strip configuration and canvas renderer.

## Strip layouts and styling

- One, two, three or four photo slots.
- Vertical and square strip orientations.
- Ten predefined studio themes.
- Background and border colors.
- Solid, dots, checker, film, stripes, grid, confetti and waves patterns.
- Rounded or sharp photo corners.
- Optional frame borders.
- Caption text, four caption font families and optional date.
- Movable text overlays with color, size and rotation.
- Decorative stickers that can be placed, scaled and rotated.
- A Google DevFest 2026 stamp is rendered on each photo.

## Export and sharing

- Render final strip as PNG.
- Download with a timestamped filename and optional guest-name slug.
- Native file sharing where the browser supports the Web Share API.
- Clipboard image copy where supported.
- Email and Gmail compose links.
- WhatsApp share links.
- QR code generation.
- Local QR handoff through the Vite middleware when running against that server.
- A receiving screen can retrieve the shared image while the in-memory handoff entry is available.

**Important:** Email/Gmail and WhatsApp helpers create prefilled messages/links; they do not themselves guarantee that an image attachment is sent. The UI also supports downloading/copying the PNG for the guest to attach or paste.

## Memory Wall

- Add a note with an author name and message.
- Choose from five note styles: blue, coral, gold, mint and lavender.
- Delete notes.
- Store notes in browser local storage.

The Memory Wall is local to the browser/device and does not synchronize across attendees.

## Compatibility notes

Availability of camera, native sharing, clipboard image writing and Bluetooth APIs depends on browser, operating system, device and secure-context support. The application includes fallbacks for unsupported sharing features.

# Project Overview

## Summary

SnapBooth is a browser-based event photo booth application created for a Google DevFest event. Its purpose is to give attendees a simple way to take a short photo session, personalize the resulting photo strip, and save or share the finished PNG.

**Live demo:** https://getclicked.netlify.app/

**Repository:** https://github.com/simrann774/snapbooth-

## User problem

At an in-person developer event, attendees may want a quick, memorable keepsake that is easy to personalize and take away. SnapBooth turns a camera-enabled device into an interactive photo booth without requiring attendees to install a native application.

## Intended experience

1. A guest opens the landing page and enters a display name.
2. The guest grants camera permission.
3. The booth captures a sequence of photos.
4. The guest edits the strip's layout and appearance.
5. The guest exports or shares the final PNG.
6. Guests can optionally leave a note on the Memory Wall available in that browser.

## Project goals

- Provide a clear, event-friendly kiosk-style flow.
- Support camera capture on compatible desktop and tablet browsers.
- Offer creative customization without a separate image-editing application.
- Make the finished image easy to download or share.
- Keep the initial implementation lightweight, using browser capabilities and a Vite/React frontend.

## Scope observed in the code

The inspected repository contains the React/TypeScript frontend, Canvas-based image composition, browser sharing helpers, a Vite development/preview middleware for short-lived local QR handoff, and browser-local Memory Wall storage.

The repository does not contain a database, user account system, persistent cloud photo storage, or a production API service.

## Audience

- Event attendees using the photo booth
- Event organizers operating the booth
- Developers reviewing or extending the project

## Non-goals of the current implementation

The current code should not be described as a complete multi-tenant SaaS product. It does not currently include account management, a cloud database, durable photo hosting, event administration, analytics, or cross-device synchronization.

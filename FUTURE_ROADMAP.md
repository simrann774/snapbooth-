# Future Roadmap

This roadmap contains potential next steps, not claims about features already implemented.

## Reliability and production readiness

- Replace the development-server in-memory QR handoff with a production API and object storage.
- Add configurable photo expiration and deletion controls.
- Add upload size limits, rate limiting and abuse protection to any public sharing endpoint.
- Add clear attendee consent and privacy messaging before camera capture or photo sharing.
- Test camera and sharing behavior across target tablet and desktop browsers.

## Event operations

- Add an organizer mode for event branding, captions and photo-strip presets.
- Allow event-specific configuration without changing source code.
- Add a simple reset/idle flow suitable for unattended kiosk operation.
- Add optional print support if the event hardware requires it.

## Memory Wall

- If cross-device sharing is desired, move notes from browser local storage to a backend.
- Add moderation and deletion controls before exposing a shared public wall.
- Define a retention policy for event messages.

## Product evolution

- Consider a multi-event model only after the single-event workflow is stable.
- Add analytics only with appropriate disclosure and privacy controls.
- Add automated browser tests for the full guest journey.
- Add accessibility review for keyboard navigation, contrast, labels and touch targets.

## Suggested implementation order

1. Validate the current booth flow on the actual event tablet and camera.
2. Capture and add screenshots to the repository.
3. Resolve the production photo-delivery architecture.
4. Add privacy, retention and operational controls.
5. Add end-to-end tests and accessibility improvements.
6. Consider multi-event or SaaS features.

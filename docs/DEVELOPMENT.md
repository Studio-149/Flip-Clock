# Development handoff

The independent 0.1.0 repository replaces the prepared 0.0.1 probe. Its generic SDK client, TypeScript configuration, pinned npm dependencies and original-license notices derive from Studio 149's tested Busy Jelly 1.0.0 source at 59d37aef9586aa0c294df36e6b4a3e56ec5ac6f1; the package identity is replaced and no Jellyfin logic or settings helper is copied. The application makes no external requests. Preserve its license and lockfile. Do not scaffold over it.

## Build and first check

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run assets # reproduce only the original launcher PNGs and enlarged preview
```

Node 24.16.0; CLI 0.6.0; busy-lib 0.21.1; TypeScript 6.0.3; Vite 8.1.6. Artifact dist/dev.studio149.flipclock.tgz. The app-specific pins deliberately reuse the recent tested app rather than change the shared Lab scaffold's Vite baseline. Run stock official emulator v0.1.0-beta.8, source dc97750700d5a8921d7b34a598b786bbd9381139, firmware 1.5.1/API 27.16.0. Optional Lab runner uses a clean isolated emulator; the public build must not depend on the private Lab. The generic smoke tests launch/OK/Back only; create focused native tests for the real app.

Fetch https://go.busy.app/agents first; it was inaccessible during preparation. Use [stock firmware JS guidance](https://github.com/busy-app/busybar-firmware/blob/1.5.1/applications_js/AGENTS.md), [runtime docs](https://github.com/busy-app/busybar-firmware/blob/1.5.1/documentation/JavaScript%20Applications.dox.md), [catalog guide](https://github.com/busy-app/busy-apps-catalog/blob/main/CONTRIBUTING.md) and [terms](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) for verified constraints. Recheck current instructions before release.

## Implementation order

1. **Time contract:** stock [time API source](https://github.com/busy-app/busybar-firmware/blob/1.5.1/applications/services/web_server/http_api/api_time.c) returns a local timestamp via GET /api/time and zone offset/name through GET /api/time/timezone. Read the actual timestamp shape and test runtime Date behavior on emulator and hardware. Do not assume host local timezone/Intl; avoid modifying the device clock/timezone. Separate wall-clock display from elapsed duration time. Use verified monotonic/elapsed source if available, otherwise anchored epoch readings with explicit discontinuity handling; persist wall/epoch anchors across launch for restoration, validate ranges and avoid negative elapsed. DST changes must not add/subtract an hour from durations. Document handling of manual/NTP clock jumps and invalid clocks. No external network.
2. **Pure models:** format time/date/AM/PM and duration independently; timer/stopwatch state machines and snapshots with schema validation, explicit max and completion once. Derive time from anchors, not interval ticks. Test paused and active state restoration, mode switching, concurrent sessions, reset, invalid state and time corrections.
3. **Native scene renderer:** build actual 72x16/160x80 frames for theme and layout combinations (rear status strip reserved); start with static flip cards, then bounded acknowledgement-paced transitions. Verify all date formats, seconds off/on, AM/PM at midnight/noon, adaptive duration widths and 59:59 / 1:00:00 transition. Use original icon assets; preserve 01:49 sample only for artwork.
4. **Native settings and physical controls:** read grouped settings using independently implemented GET /api/apps/settings; no write to native setup. Use short events and one listener. Implement preset/custom timer editor with clear cancel, reset safeguards and fast-wheel behavior. Test provisional controls on the physical Bar with Berkay before finalizing.
5. **Polish:** original sound cues, optional per-second clicks, local-time quiet hours (including midnight), completion overlay across views, no audio/draw backlog. Test lost/slow draws, recovery, both active timers, long run memory, startup/exit and settings changes.
6. **Release:** stock emulator + actual hardware playtest, exact native gallery, bundled notices and licenses, clean build, local official preflight, exact source pin and separate owner authorization for catalog/contest. Do not rush an unverified release for the deadline.

The first implementation separates preferences.ts, time.ts, timing.ts, flip.ts, pixels.ts, display.ts and main.ts. Original sound cues can be regenerated with npm run sounds. The clock polls the documented local time timestamp/offset; duration anchors use observed Date.now differences with negative and >5 minute discontinuity rejection. Smaller forward corrections may affect elapsed time, and real-device time resolution/latency remains to measure. Native setup theme is persistent; quick theme selection is temporary. Update validation with actual outcomes; do not treat plans or concept art as passed tests.

The rear value is split into seven fixed-position 20x32 bitmap strips. Only changed strips are sent on a digit change; the front is a single 72x16 bitmap. Stable IDs and complete frame fingerprints protect layout changes. The initial renderer sent the full rear 140x32 bitmap each time; this refinement reduces transfer size but is not a measured physical-latency claim.

# Development handoff

Flip Clock 1.0.0 is a public, independent MIT app. Preserve the package ID, lockfile, existing settings schema and original assets. The initial scaffold reused generic SDK tooling from Busy Jelly; no Jellyfin logic or settings helper is copied. The app only calls its local device API.

## Build and verify

```sh
npm ci
npm run typecheck
npm test
npm run build
BUSY_EMULATOR_DIR=/path/to/official/emulator npm run test:native
npm run assets # regenerate the original launcher icons and enlarged preview
```

Node 24.16.0; CLI 0.6.0; busy-lib 0.21.1; TypeScript 6.0.3; Vite 8.1.6. Artifact dist/dev.studio149.flipclock.tgz. The app-specific pins deliberately reuse the recent tested app rather than change the shared Lab scaffold's Vite baseline. Run stock official emulator v0.1.0-beta.8, source dc97750700d5a8921d7b34a598b786bbd9381139, firmware 1.5.1/API 27.16.0. Optional Lab runner uses a clean isolated emulator; the public build must not depend on the private Lab. The app-specific native suite exercises grouped Setup, controls, visual transitions, saved state and sound.

Fetch https://go.busy.app/agents first. Use [stock firmware JS guidance](https://github.com/busy-app/busybar-firmware/blob/1.5.1/applications_js/AGENTS.md), [runtime docs](https://github.com/busy-app/busybar-firmware/blob/1.5.1/documentation/JavaScript%20Applications.dox.md), [catalog guide](https://github.com/busy-app/busy-apps-catalog/blob/main/CONTRIBUTING.md) and [terms](https://github.com/busy-app/busy-apps-catalog/blob/main/TERMS.md) for verified constraints. Recheck current instructions before release.

## Architecture and verification checklist

1. **Time contract:** stock [time API source](https://github.com/busy-app/busybar-firmware/blob/1.5.1/applications/services/web_server/http_api/api_time.c) returns a local timestamp via GET /api/time and zone offset/name through GET /api/time/timezone. Read the actual timestamp shape and test runtime Date behavior on emulator and hardware. Do not assume host local timezone/Intl; avoid modifying the device clock/timezone. Separate wall-clock display from elapsed duration time. Use verified monotonic/elapsed source if available, otherwise anchored epoch readings with explicit discontinuity handling; persist wall/epoch anchors across launch for restoration, validate ranges and avoid negative elapsed. DST changes must not add/subtract an hour from durations. Document handling of manual/NTP clock jumps and invalid clocks. No external network.
2. **Pure models:** format time/date/AM/PM and duration independently; timer/stopwatch state machines and snapshots with schema validation, explicit max and completion once. Derive time from anchors, not interval ticks. Test paused and active state restoration, mode switching, concurrent sessions, reset, invalid state and time corrections.
3. **Native scene renderer:** build actual 72x16/160x80 frames for theme and layout combinations (rear status strip reserved); start with static flip cards, then bounded acknowledgement-paced transitions. Verify all date formats, seconds off/on, AM/PM at midnight/noon, short and fixed-long timer widths and the stopwatch’s one-hour transition. Use original icon assets; preserve 01:49 sample only for artwork.
4. **Native settings and physical controls:** read grouped settings using independently implemented GET /api/apps/settings; no write to native setup. Use short events and one listener. Implement preset/custom timer editor with clear cancel, reset safeguards and fast-wheel behavior. Retest changed controls on the physical Bar before release.
5. **Polish:** original sound cues, optional per-second clicks, local-time quiet hours (including midnight), completion overlay across views, no audio/draw backlog. Test lost/slow draws, recovery, both active timers, long run memory, startup/exit and settings changes.
6. **Release:** stock emulator + actual hardware playtest, exact native gallery, bundled notices and licenses, clean build, local official preflight, exact source pin and separate owner authorization for catalog/contest. Do not rush an unverified release for the deadline.

The first implementation separates preferences.ts, time.ts, timing.ts, flip.ts, pixels.ts, display.ts and main.ts. Original sound cues can be regenerated with npm run sounds. The clock polls the documented local time timestamp/offset; duration anchors use observed Date.now differences with negative and >5 minute discontinuity rejection. Smaller forward corrections may affect elapsed time; see the recorded physical measurements in validation. Native setup theme is persistent; quick theme selection is temporary. Update validation with actual outcomes; do not treat plans or concept art as passed tests.

For the exact successful native source and report see [VALIDATION.md](VALIDATION.md). The attempted seven-strip rear optimization failed native launch and was reverted; do not reintroduce it without isolated profiling and evidence.

### Large numeral assets on the rear

The rear reading introduced in 0.1.12 uses small, opaque, pre-rendered PNG digits. Run `node scripts/make-rear-digits.mjs` to recreate them from the original numbered glyphs if the artwork changes. The device retains numbered elements; send an updated asset path only when its digit or position changes. The normal clock-second tick still updates a separate native text label. Do not send a new rear bitmap for the whole reading or eight inline glyph buffers: an inline XPM candidate exhausted the default 128 KiB heap during the custom-duration flow. Asset paths keep the full-height design without increasing that reservation.


### Reachability review for 1.0.0

- Strict unused-local and unused-parameter checks pass for TypeScript. Mechanical Roll still exists in the flip model and tests but cannot be selected through the shipped Setup parser. It is a deferred experiment, not an available feature.
- The legacy theme-name mapping still translates stored values to the three current faces, so do not remove it as dead code. Older non-instrument rendering paths are retained for direct renderer fixtures and are not selectable through normal Setup.
- The rear glyph source and the deterministic PNG and PCM generators are build and test support, even though the Bar consumes only their outputs. Defer stripping any compatibility or fixture paths to a separately tested code change.

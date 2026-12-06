# Flip Clock

A little mechanical clock for your desk. Three modes, three faces, one satisfying flip.

Independent, offline BUSY Bar application by Studio 149. **Version 0.1.2 development playtest. Not a submitted app.**

![Actual native 01:49 launcher icons, enlarged](docs/icon-preview.png)

## Features and playtest

- Clock, Timer and Stopwatch use flip cards on the front, with plain native digits on the rear for speed. Ordinary second changes go straight to the new digit; larger changes can still flip. The clock has optional seconds (on by default) and an optional date; durations have no date.
- Classic, Station and Color themes. Choose Classic Flip, Board Flip, Mechanical Roll or Off independently of the theme, with three speed settings.
- Clock supports 12-hour AM/PM and 24-hour time, independent date order/year formats and day/month languages. The default proposal is 24-hour, DD.MM.YYYY, rear date and English.
- Timer: presets and custom hours/minutes/seconds. Stopwatch: start, pause and reset, no laps. Independent timing state; switching views does not stop either.
- Always opens in Clock mode; restore saved timing state. No calendar, remote account, relay or background alarm promise.
- Optional original mechanical audio, completion cue and quiet hours; silent by default. Button assignments remain subject to physical testing.
- Original 01:49 launcher art is a nod to Studio 149. The actual 8x8 icon stacks the two digit pairs to keep them recognizable; the 11x11 rear uses grayscale.

[Agreed brief](docs/APP-BRIEF.md) · [Decision record](docs/DECISIONS.md) · [Development sequence](docs/DEVELOPMENT.md) · [Acceptance plan](docs/VALIDATION.md) · [Native artwork](docs/ARTWORK.md)

## Build and test

Node 24.16.0, independent npm lockfile:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

The expected output is `dist/dev.studio149.flipclock.tgz`. Use `BUSY_EMULATOR_DIR=/path/to/official/emulator npm run test:native` for the native smoke/playtest fixture. The app reads actual local device time and settings, stores only local timing snapshots, and makes no external network requests.

No private Lab checkout is necessary to build. Test the final app on stock firmware 1.5.1 / API 27.16.0, and reread current BUSY instructions before release. [MIT license](LICENSE) · [Distribution notices](src/THIRD_PARTY_NOTICES.txt).

## Provisional controls

Turn the wheel to select Clock, Timer or Stopwatch. Start/Pause operates only the selected timing mode. OK on Clock previews a temporary theme (native Setup remains the persistent default); on Timer opens presets/custom duration or re-arm when paused/stopped; on Stopwatch resets only while not running. In an editor turn to adjust, OK selects/advances, Back cancels; Start does not start a timer while editing. Back otherwise exits. Timer completion temporarily overlays any view, then returns to the same view or editor. The first input dismisses the overlay without operating the underlying control. The front labels Timer and Watch separately. The first playtest must settle the controls before release.

Clock time is synchronized with the local `/api/time` timestamp and offset at launch and about every 15 seconds. The runtime has no verified monotonic timer API here; duration anchors use observed `Date.now()` differences, skipping negative or over-five-minute discontinuities while open. Smaller forward clock changes may affect elapsed timing. Reopening restores from a validated UTC timestamp and pauses a saved running session if time is uncertain. This is not a calibrated stopwatch or background alarm. Compact weekday/month labels use documented ASCII transliterations. Display animation shortens or falls back to static when draw acknowledgements are slow. Sounds are optional and off by default. See [validation](docs/VALIDATION.md) for what actually passed.

## Verified development build

[16 focused tests and clean build](https://github.com/Studio-149/Flip-Clock/actions/runs/47675893754) · [24 official emulator checks](https://github.com/Studio-149/Flip-Clock/actions/runs/47675893843) · [Native front/rear PNG captures and report](https://github.com/Studio-149/Flip-Clock/actions/runs/47675893843/artifacts/15997764256). The exact tested source is [`30bb501`](https://github.com/Studio-149/Flip-Clock/commit/30bb501c9c0b3d945d879577f91859cbcca0a0eb). Actual physical timing, animation and controls still need the owner's playtest; this evidence does not establish a release candidate.

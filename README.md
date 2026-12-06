# Flip Clock

A little mechanical clock for your desk. Three modes and a satisfying flip.

Independent, offline BUSY Bar application by Studio 149. **Version 0.1.11 development build. Not a submitted app.**

![Actual native 01:49 launcher icons, enlarged](docs/icon-preview.png)

[Front-face gallery: three faces × four front layouts](docs/front-face-gallery.png)

## Features and playtest

- Clock, Timer and Stopwatch use flip cards on the front, with plain native digits on the rear for speed. In Clock mode the seconds always go straight to the new digit. Classic Flip and Board Flip turn minute and hour cards upward around the middle seam. The clock has optional seconds (on by default) and an optional date; durations have no date.
- Three Clock faces: Graphite Twin, Ivory Counter, and Night Station. Each supports time only, time with seconds, time with date, or time with both. Seconds and date stay on the rear by default. In Setup → Clock & date, choose Seconds display → Front and rear and/or Show date → Front and rear. The front wraps the full selected date onto two lines, including its year. The rear shows it on one line. Timer and Stopwatch use the chosen face with full-height duration cards and a compact state indicator.
- Clock supports 12-hour AM/PM and 24-hour time, independent date order/year formats and weekday languages. The default is 24-hour, DD.MM.YYYY, rear date and English.
- Timer: presets and custom hours/minutes/seconds with end stops and a review before saving. Stopwatch: start, pause and reset, no laps. Independent timing state; switching views does not stop either. Short timers use MM:SS; timers set to an hour or more keep HH:MM:SS through completion. Optional original Bahnhof-inspired finish chime.
- Always opens in Clock mode; restore saved timing state. A countdown that expires while the app is closed displays a single silent completion when you reopen it. There is no calendar countdown, remote account, relay, or background alarm.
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

Turn the wheel to select Clock, Timer or Stopwatch. Start/Pause operates only the selected timing mode. OK on Clock previews a temporary theme (native Setup remains the persistent default); on Timer opens presets/custom duration or re-arm when paused/stopped; on Stopwatch resets only while not running. In a picker, turn to browse, OK selects and Back cancels. In the custom duration editor, turn to adjust, OK advances, and Back steps to the previous field or cancels from Hours. Start does not start a timer while editing. Back otherwise exits. Timer completion temporarily overlays any view, then returns to the same view or editor. The first input dismisses the overlay without operating the underlying control. The front distinguishes Timer and Stopwatch; the rear shows the current state and what the buttons do next.

Clock mode reads the device clock directly in milliseconds. The local `/api/time` endpoint supplies the timezone offset at launch and about every 15 seconds. The runtime has no verified monotonic timer API here; duration anchors use observed `Date.now()` differences, skipping negative or over-five-minute discontinuities while open. Smaller forward clock changes may affect elapsed timing. Reopening restores from a validated UTC timestamp and pauses a saved running session if time is uncertain. This is not a calibrated stopwatch or background alarm. Compact weekday/month labels use documented ASCII transliterations. Display animation shortens or falls back to static when draw acknowledgements are slow. Sounds are optional and off by default. See [validation](docs/VALIDATION.md) for what actually passed.

## Verified development build

See [validation](docs/VALIDATION.md) for the observed results on stock firmware and the physical Bar. This is a development playtest, not a Catalog submission.

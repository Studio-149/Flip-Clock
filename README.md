# Flip Clock

A little mechanical clock for your desk. Three modes, three faces, one satisfying flip.

Independent, offline BUSY Bar application by Studio 149. **Status: development bootstrap 0.0.1, not the working clock or a submitted app.**

![Actual native 01:49 launcher icons, enlarged](docs/icon-preview.png)

## Agreed product

- Clock, Timer and Stopwatch all use animated flip cards. Clock has optional seconds (on by default) and optional date; durations have no date.
- Classic, Station and Color themes. Choose Classic Flip, Board Flip, Mechanical Roll or Off independently of the theme, with three speed settings.
- Clock supports 12-hour AM/PM and 24-hour time, independent date order/year formats and day/month languages. The default proposal is 24-hour, DD.MM.YYYY, rear date and English.
- Timer: presets and custom hours/minutes/seconds. Stopwatch: start, pause and reset, no laps. Independent timing state; switching views does not stop either.
- Always opens in Clock mode; restore saved timing state. No calendar, remote account, relay or background alarm promise.
- Optional original mechanical audio, completion cue and quiet hours; silent by default. Button assignments remain subject to physical testing.
- Original 01:49 launcher art is a nod to Studio 149. The actual 8x8 icon stacks the two digit pairs to keep them recognizable; the 11x11 rear uses grayscale.

[Agreed brief](docs/APP-BRIEF.md) · [Decision record](docs/DECISIONS.md) · [Development sequence](docs/DEVELOPMENT.md) · [Acceptance plan](docs/VALIDATION.md) · [Native artwork](docs/ARTWORK.md)

## Build the starter

Node 24.16.0, independent npm lockfile:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

The expected output is `dist/dev.studio149.flipclock.tgz`. The current probe displays FLIP CLOCK; OK toggles an explicitly fixed 01:49 sample and Back exits. Settings are checked in as a proposed native schema, not yet wired to live behavior.

No private Lab checkout is necessary to build. Test the final app on stock firmware 1.5.1 / API 27.16.0, and reread current BUSY instructions before release. [MIT license](LICENSE) · [Distribution notices](src/THIRD_PARTY_NOTICES.txt).

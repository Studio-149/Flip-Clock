# Flip Clock product decisions

## Approved 1.0.0 scope

| Topic | What ships |
| --- | --- |
| Identity | Flip Clock, Studio 149, MIT. BUSY Catalog category: Clocks. |
| Faces | Graphite Twin (default), Ivory Counter, and Night Station. The chosen face applies to Clock, Timer, and Stopwatch. |
| Card motion | Changed cards, Full board, and Off in Setup; Slow, Normal, and Fast. Minute/hour transitions can flip upward. Ordinary seconds settle directly in all three modes. |
| Mechanical Roll | Deferred from 1.0.0 after the physical playtest. The prototype was removed before the first public build; it is not a Catalog promise. |
| Clock details | Local device time, 12/24-hour, optional seconds/date, and six rear weekday languages. A full front date wraps across two lines. |
| Duration layout | Timers set below an hour use MM:SS. Timers set for at least an hour keep HH:MM:SS through zero so the face does not resize mid-run. Stopwatch expands when elapsed time reaches an hour. |
| Controls and persistence | Start/Pause operates the selected timing mode. Wheel turns switch modes. OK opens the face or timer picker, or resets a stopped stopwatch. The app always opens on Clock and restores independent timing state. |
| Sound and privacy | Original optional clicks and Bahnhof chime, with local quiet hours. No background alarm. No account, telemetry, or external network requests. |

Confirmed after the submission review on 7 December 2026. First-release cleanup removes unused prototypes without changing the shipped modes, artwork or accepted scope. See [validation](VALIDATION.md) and [Catalog preparation](catalog/README.md).

## Development history

The following notes preserve the original proposals and intermediate playtests. Where they differ, the approved 1.0.0 scope above supersedes them.

### Original scope before playtesting

| Topic | Decision |
| --- | --- |
| Identity | Flip Clock; Studio-149/Flip-Clock; proposed ID dev.studio149.flipclock; MIT; Clock & Time |
| Original art | Use 01:49 as the Studio 149 signature in the launcher icon and illustrative preview; never freeze real clock time at this value |
| Modes | Clock, Timer, Stopwatch; no separate Date or event countdown mode |
| Themes | All three: Classic Flip (warm ivory/charcoal), Station Board (amber), Color Tiles (muted teal/amber) |
| Animation | All three selectable styles (changed digits, whole hour/minute board, mechanical intermediate roll); Off and speed settings also included |
| Clock seconds | Optional, on by default; change instantly, including at a minute or hour carry |
| Date | Optional, configurable in Clock only; no date in Timer or Stopwatch |
| Time/date localization | 12-hour AM/PM or 24-hour; configurable date formats including day-first/month-first and short/full year |
| Duration display | Animated flip cards just like Clock; adaptive MM:SS under one hour, HH:MM:SS at or over one hour |
| Timer duration | Presets plus custom hours/minutes/seconds; top Start/Pause controls timing |
| Stopwatch | Simple start/pause/reset, no lap times |
| Concurrent operation | Timer and stopwatch run independently, including while viewing another mode |
| Launch | Always Clock, even if an earlier timing session is restored |
| Sound | Optional mechanical sound with quiet hours |
| Data | Fully offline; no calendar/event source, credentials, companion or external backend |
| Controls | Must be tested physically before final mapping is locked |

### Proposed defaults and details for first implementation

These are practical choices made during design, not additional user approvals: 24-hour default, Clock date placement Off/Rear/Both (Rear default), DD.MM.YYYY default with numeric variants, English default and compact EN/DE/TR/FR/ES/IT labels; rear weekday language independent of numeric date order. Use the Bar's own timezone. Keep native menus English for first release unless broader localization is selected; do not imply translated entire app.

Classic theme and changed-digit style, normal animation speed; sound, per-second clicks and completion audio off. Quiet hours proposed 22:00–07:00, crossing midnight; test equal start/end semantics (proposed full-day mute). Timer presets 1, 5, 10, 15, 25, 30, 60 min, last selected duration remembered; duration ceiling provisionally 99:59:59. Timers may be restored from a validated timestamp/state snapshot; report completion on reopening, do not claim alarms run while closed. Stopwatch runs from an elapsed/time-anchor snapshot. Define and test handling of invalid or moved device time. Completion while open interrupts the current mode briefly with a non-destructive alert; optional sound only outside quiet hours.

Provisional controls: wheel cycles modes; Start/Pause starts or pauses only the selected timing mode; Clock OK opens theme picker; Timer OK opens presets/custom duration and reset/re-arm choices; Stopwatch OK resets only when paused (or stopped). Back cancels editing first, otherwise exits. During duration editing wheel changes the current field, OK advances/confirms; prototype fast adjustment and cancellation. Avoid changing another running mode. Test alternative mappings on the Bar; update docs and eventual catalog controls to actual behavior.

No final design changes, additional event features, or release publication are implied. Keep earlier concept renderings as visual inspiration, not native screenshots.

## Physical playtest decision, 6 December 2026

Use an upward hinge for Classic Flip and Board Flip in Clock mode. The old lower flap lifts, leaving the old top over the new bottom; then the new top opens upward. Reserve that motion for changed minutes and hours (Board Flip still moves the whole hour/minute row). Mechanical Roll remains a distinct style. The seconds stay immediate after the animated-seconds hardware trial stalled. Timer and Stopwatch control and motion behavior are unchanged.

## Graphite Twin playtest

Graphite Twin is an optional Clock face with one hours card and one minutes card, each spanning two digits. On ordinary minute changes the two digits share one physical-looking flap; the hours stay still. Clock seconds and date, when enabled, go on the rear for this face. The other Clock faces and duration modes remain available. Try it without changing your default: Clock OK, turn to Graphite Twin, OK to select. Set it in Setup only if you want it to persist.

## Catalog differentiation

The [official Clock](https://apps.busy.app/apps/app.busy.clock) is the clarity benchmark. [Nixie Clock](https://apps.busy.app/apps/me.negenii.nixie) and [Blocks Clock](https://apps.busy.app/apps/me.negenii.blocks-clock) already offer expressive full-time animation. Do not compete by adding constant movement or filling the face with modes. Graphite Twin is a two-leaf instrument: strong time at a glance, a quiet front, visible mechanism on the minute, with seconds, date and controls on the rear. Keep the screen hierarchy and cadence when judging new details.

The first Graphite font let the fixed seam hide every distinguishing pixel of a few 0/8 combinations. The replacement uses glyphs drawn at seven-pixel width and a test that compares actual settled pixels for every minute in both time formats. The front bearings stay fixed while the full moving leaf briefly catches a contrasting edge. The rear reserves a small separate readout for seconds instead of appending them to the main number.

## Face selection: six finished front layouts

The original Classic Flip, Station Board and Color Tiles stay as individual-digit choices, including their Timer and Stopwatch palettes. Graphite Twin, Ivory Counter and Night Station each use a paired minute flap and share the same tested Clock and timing logic:
- Graphite Twin: two broad graphite leaves, no separator, rear-only seconds when enabled.
- Ivory Counter: contrasting dark numerals on light separate leaves; a dedicated, instant front seconds window when seconds are enabled. Without seconds, the two cards center as a pair.
- Night Station: one continuous teal housing with a shared seam and centered separator; rear-only seconds when enabled.

The three instrument faces show the date on the rear and fall back to Classic for Timer and Stopwatch. The front-face gallery includes all six Clock options, sampled motion, and the three original timing palettes. Its pixels come directly from the app renderer; the times and timer states are illustrative.

## Three lead faces and independent front information

The earlier six-face playtest is superseded. The picker offers only Graphite Twin, Ivory Counter, and Night Station. Existing stored Classic, Color Tiles and Station Board choices resolve to Graphite, Ivory and Night respectively without rewriting the saved preference. Timer and Stopwatch still use a separate Classic layout.

The front can show time alone or add either or both of seconds and a short date. The two leaves stay full-width without extra fields; otherwise they move left and the detail well appears to their right. Seconds always update directly. The front date preserves the selected day/month order and separator without the year; the rear keeps the full formatted date. The show-seconds switch remains the master toggle, and both details default to the rear.

The front detail well is intentionally unlabeled. A two-digit reading without a separator is seconds; a five-character reading with a date separator is the date. If both are enabled, a fine line separates them. The seconds-only layout uses taller digits. The rear's more spacious labels and the Setup controls are unchanged.

## Date-format correction and stable motion colors

The earlier short-date rule is superseded. The front uses the same full selected date as the rear, wrapping around the year without removing digits. Day/month order and their separator remain visible, including the ISO year-first order. With seconds, two compact date lines sit below a separate seconds line. Two- and four-digit year formats must remain visibly distinct.

The moving flap must use only colors already on that face. Its edge and printed digit colors come from the stationary leaves, not a separate highlight hue. Tests compare fixed regions, actual palette colors, and settled pixels at normal minute, hour and midnight carries for all faces and layouts.

## Timer and Stopwatch use the chosen face

The old Timer/Stopwatch banner is superseded. The front uses full-height paired cards and a small T or S badge with a ready, running, paused or finished glyph. The rear keeps the full state and instructions. Timers set for at least an hour keep six digits all the way to zero; shorter timers and the stopwatch stay compact when no hours are present. The custom editor highlights one of Hours, Minutes or Seconds and asks for a final review. Field endpoints clamp rather than wrapping.

The optional completion cue is an original 2.46-second four-note sequence inspired by a railway announcement. A click already in flight cannot replace or drop a completion cue. Leaving the app or using Back to dismiss the finished screen stops it. Audio remains off unless opted in and respects quiet hours.

## One final pass on timing, faces, and setup

Keep Graphite Twin as the default. Ivory Counter and Night Station stay available; a face change should not change how a control works. Keep the paired, bottom-up clock motion and direct clock seconds. Extra text belongs on the rear, but the front must still show that an input was received and why the action did not proceed.

Timer and Stopwatch share the selected face materials with the preset picker. Show the selected duration, not a preset index. Back steps to the previous custom field, then leaves from Hours without saving. Success and mode changes replace older instructions. Keep both short and six-digit timer readouts and the optional Bahnhof cue.

Keep four native Setup sections: Appearance, Clock & date, Animation, and Sound. Clarify screen placement and when controls have an effect. Keep the native field IDs, types, enum values, defaults and schema version unchanged; the BUSY settings schema does not expose a migration hook for combining the two existing seconds settings or a supported way for an app to disable dependent rows or label the platform's underlying controls programmatically.

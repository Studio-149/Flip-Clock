# Flip Clock — product and UX brief

The [decision record](DECISIONS.md) owns agreed scope and provisional defaults. The initial 0.0.1 probe was replaced by the 0.1.0 implementation. This brief describes the intended product; consult VALIDATION.md for actual evidence and provisional choices.

## One visual language across three modes

Mechanical tiles have high-contrast numeral faces, a dark split hinge and restrained transitions. The device is a pixel display, not a physical flip mechanism. Use original artwork; no Vestaboard marks or copied product designs. Theme (Classic/Station/Color) and animation style are separate. Rear grayscale treatment retains hierarchy and contrast rather than copying front colors.

Front 72x16: prioritize the time/duration. Four larger HH:MM or MM:SS cards where possible, six compact HH:MM:SS cards when needed. Clock's AM/PM must remain unambiguous in 12-hour mode; accommodate seconds and an optional numeric date by changing actual card size/spacing, not clipping glyphs. A date row can use a compact numeric font. When date is Rear only or Off, use more height for the time. Use 1 px margins where possible. Rear 160x80 (usable 148x80): larger current value, date and optional weekday/month in Clock, status and controls in Timer/Stopwatch. No dates in duration modes. Native layouts need visual proof for all combinations, including 12h + seconds + full date.

Clock follows actual device wall time, timezone and date. Show optional seconds default on. Support 12h/24h independently of date format. Date placement Off/Rear/Both and date formats in the checked-in schema; numeric format stays exact on rear and front if selected. Day/month names can be localized separately; implement small bounded lookup tables, not Intl. Use tested accented glyphs or disclose compact transliteration fallback. 12-hour noon/midnight and DST/offset changes must be correct.

Timer: choose presets/custom HH:MM:SS, start/pause/resume and re-arm/reset. Show READY, RUNNING, PAUSED or DONE without obscuring remaining time. Zero duration cannot start. Completion is latched once per run; announce it in any active mode without resetting stopwatch or changing the user's selected view permanently. Stopwatch: simple elapsed timer; start/pause/resume, reset only when paused/stopped. Adaptive formatting at one hour (duration seconds are always visible); duration display does not adopt AM/PM or date settings. Both sessions independent, remembered across mode switches and relaunched into Clock. Bound duration counters and avoid accidental reset.

## Animation and sound

- Classic Flip: animate changed digits only.
- Board Flip: animate all major time/duration digits on a minute boundary, with seconds changing independently; no full-board cycle every second.
- Mechanical Roll: restrained intermediate digit flips for major changes; settle on the actual latest value. Use a short seconds transition. For large changes, jump directly to current time or shorten the roll.
- Off: static faces, no animation work or click triggered by a disabled animation. Slow/Normal/Fast remain within a bounded display budget; all modes should be legible and accurate during slow drawing.

Render from current state, not from completed animation count. Coalesce obsolete frames, serialize display requests, skip intermediate frames under load. Sound is original short mono cues; no copyrighted recordings, no global volume writes, no queued catch-up clicks. Optional per-second sound separately enabled; quiet hours suppress all app sounds, including completion. Test physical audio with both displays and running sessions.

## Setup and controls

Use the native grouped schema in src/appmeta/settings.json. Appearance, Clock & date, Animation, Sound; add only genuinely useful settings. Timer duration editing belongs to the physical in-app controls, not text-entry setup. Persist timer/stopwatch snapshots separately using bounded, infrequent app-owned storage. The Bar owns native settings. Reread settings on useful boundaries and test actual user changes. No app writes to firmware settings, timezone or system sound controls.

The provisional wheel and button mappings in DECISIONS.md are a starting point for the physical review, not final catalog promises. Keep operation discoverable on both displays, provide a safe cancel and don't reset active sessions on mode switches. Include a hands-on test of slow/fast rotation, abrupt stop, reverse, OK and Start/Pause in all modes.

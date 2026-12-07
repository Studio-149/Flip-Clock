# Flip Clock — product and UX brief

This brief describes the approved 1.0.0 scope. See the [decision record](DECISIONS.md) for the reasoning and [validation](VALIDATION.md) for evidence.

## One visual language across three modes

Mechanical tiles have high-contrast numeral faces, a dark split hinge and restrained transitions. The device is a pixel display, not a physical flip mechanism. Use original artwork; no Vestaboard marks or copied product designs. Graphite Twin, Ivory Counter, and Night Station apply across all three modes. Face and motion style are independent. Rear grayscale treatment retains hierarchy and contrast rather than copying front colors.

Front 72x16: prioritize the time/duration. Four larger HH:MM or MM:SS cards where possible, six compact HH:MM:SS cards when needed. Clock's AM/PM must remain unambiguous in 12-hour mode; accommodate seconds and an optional numeric date by changing actual card size/spacing, not clipping glyphs. A date row can use a compact numeric font. When date is Rear only or Off, use more height for the time. Use 1 px margins where possible. Rear 160x80 (usable 148x80): larger current value, date and optional weekday/month in Clock, status and controls in Timer/Stopwatch. No dates in duration modes. Native layouts need visual proof for all combinations, including 12h + seconds + full date.

Clock follows actual device wall time, timezone and date. Show optional seconds default on. Support 12h/24h independently of date format. Date placement Off/Rear/Both and date formats in the checked-in schema; numeric format stays exact on rear and front if selected. Day/month names can be localized separately; implement small bounded lookup tables, not Intl. Use tested accented glyphs or disclose compact transliteration fallback. 12-hour noon/midnight and DST/offset changes must be correct.

Timer: choose presets/custom HH:MM:SS, start/pause/resume and re-arm/reset. Show READY, RUNNING, PAUSED or DONE without obscuring remaining time. Zero duration cannot start. Completion is latched once per run; announce it in any active mode without resetting stopwatch or changing the user's selected view permanently. Stopwatch: simple elapsed timer; start/pause/resume, reset only when paused/stopped. Duration seconds are always visible. A timer set for at least an hour keeps six digits down to zero; shorter timers use MM:SS. Stopwatch adds hours when elapsed time reaches one hour. Duration displays do not adopt AM/PM or date settings. Both sessions independent, remembered across mode switches and relaunched into Clock. Bound duration counters and avoid accidental reset.

## Animation and sound

- Changed cards: only the changing cards flip at major boundaries.
- Full board: all hour/minute cards flip at major boundaries.
- Off: static faces; optional seconds ticks remain independently governed by Sound settings.
- Ordinary second ticks settle directly in all modes; they do not play a full flip animation. Mechanical Roll is deferred and not selectable in 1.0.0. Slow, Normal, and Fast apply when motion is enabled.

Render from current state, not from completed animation count. Coalesce obsolete frames, serialize display requests, skip intermediate frames under load. Sound is original short mono cues; no copyrighted recordings, no global volume writes, no queued catch-up clicks. Optional per-second sound separately enabled; quiet hours suppress all app sounds, including completion. Test physical audio with both displays and running sessions.

## Setup and controls

Use the native grouped schema in src/appmeta/settings.json. Appearance, Clock & date, Animation, Sound; add only genuinely useful settings. Timer duration editing belongs to the physical in-app controls, not text-entry setup. Persist timer/stopwatch snapshots separately using bounded, infrequent app-owned storage. The Bar owns native settings. Reread settings on useful boundaries and test actual user changes. No app writes to firmware settings, timezone or system sound controls.

The wheel switches modes. Start/Pause controls only the selected timing mode. OK opens the face picker in Clock, duration options in Timer, or resets a paused/stopped Stopwatch. Back cancels editing or exits the app. In the custom duration editor, Back moves one field left and cancels without saving from Hours. The front shows mode and state; the rear shows the next useful control.

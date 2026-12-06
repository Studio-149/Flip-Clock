# Flip Clock 0.1.0 development validation

The first product implementation is checked in. CI checks the clean build, original assets, grouped schema and focused pure clock/timing/render models. The separate official emulator workflow exercises actual device time, native controls, timer and stopwatch independence, persisted state and grouped settings. See workflow results; no product checks are marked passed until observed. Physical hardware and user control approval remain separate.

## Before release

- [ ] Verify device clock and timezone behavior, timestamp parser, DST, manual/NTP correction and correct date rollover/leap day. 12h AM/PM noon/midnight; all numeric date formats and six proposed day/month languages. Clock seconds optional; date placement Off/Rear/Both; no duration-mode date.
- [ ] Timer presets + custom HH:MM:SS, valid nonzero duration, adaptive layout at one hour, run/pause/resume/reset/re-arm, exact zero and one completion. Stopwatch start/pause/reset, limit and independent running state. Mode switching does not affect either. Launch always Clock; validated persistence and corrupted data recovery; no background alarm claim.
- [ ] Each theme and animation style including Off; each speed; stable digit layout, slow/missed frame handling, skipped stale rolls, correct value after animation, seconds and rapid consecutive boundaries. Inspect native front/rear pixel captures; do not treat concept images as evidence.
- [ ] Physical controls: wheel one step, fast turn, stop/reverse; timer editor selection/cancel and reset safeguards, Start/Pause selected mode, Stopwatch reset only when paused/stopped, theme picker and Back behavior. Confirm with user; revise mapping if needed.
- [ ] Optional audio off by default, quiet hours cross midnight, per-second option, single completion sound/alert while another mode is active, silent mode, no queued sounds, no system volume mutation. Measure real device feel.
- [ ] Native settings grouped, correct defaults, actual changes apply, no accidental settings reset or app-owned snapshot loss. Use one listener, bounded storage, one draw in flight and clean exit.
- [ ] Rebuild from clean lock, focused model tests, stock emulator checks, sustained hardware run and user playtest. Original native icons, native synthetic/controlled screenshots, package limits, bundled licenses and current catalog preflight. Record version/SHA and exact results; no submission without authorization.

The prior concept photographs are illustrations only. Launcher icon PNGs are exact native dimensions; visual acceptance on hardware is still pending.

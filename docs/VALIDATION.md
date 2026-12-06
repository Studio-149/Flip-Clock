# Flip Clock validation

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


## Observed verification, 6 December 2026

The first implementation at `dac193081ce1a2a1db267e307cfc61b97da6232f` passed [16 focused tests and clean build](https://github.com/Studio-149/Flip-Clock/actions/runs/47675444599) and [21 native emulator checks](https://github.com/Studio-149/Flip-Clock/actions/runs/47675444510). The intermediate rear-strip optimization (`5eabf1c`) passed focused tests but failed the native launch/time display check. The optimization was reverted; its failure cause was not established. Do not describe that experiment as a successful performance improvement.

The current tested development source is [`30bb501c9c0b3d945d879577f91859cbcca0a0eb`](https://github.com/Studio-149/Flip-Clock/commit/30bb501c9c0b3d945d879577f91859cbcca0a0eb). Runtime renderer is restored to the first passing implementation, with added native motion checks and failure diagnostics.

| Verification | Observed outcome |
| --- | --- |
| Locked install, typecheck, unit tests, package build | [PASS — 16 focused tests](https://github.com/Studio-149/Flip-Clock/actions/runs/47675893754) |
| Official stock firmware 1.5.1 / API 27.16.0 | [PASS — 24 native checks](https://github.com/Studio-149/Flip-Clock/actions/runs/47675893843) |
| Actual native PNGs and report | [Artifact](https://github.com/Studio-149/Flip-Clock/actions/runs/47675893843/artifacts/15997764256) |
| Physical BUSY Bar | Not run in this implementation session |
| Catalog preflight / submission | Not run / not filed |

Native checks exercise actual device wall time, wheel navigation, preset and custom 10-second timer, independent stopwatch, completion overlay and return, pause/reset, localized 12-hour seconds/date layout, all three themes via settings, reopen into Clock, running stopwatch restoration, compressed seconds flip frame, Off mode and actual launcher exit. Most interaction checks use Off for deterministic pixel comparison. Pure model tests cover all animation styles, midnight/noon, leap date, DST offset boundaries, nine date formats, six compact language labels, quiet hours, independent timing, corrupted state and pixel dimensions. Only a classic seconds transition is directly checked as native animation; the full-board and roll animation feel, real speaker timing, all physical layouts, native settings editing and calibrated timekeeping remain hardware/playtest work.

Known tradeoffs: the compact labels transliterate accents; the temporary theme picker doesn't change native Setup; the renderer coalesces frames and falls back to static when draws are slow. Device wall-time offset is resynchronized about every 15 seconds. Durations use observed Date.now differences (no verified monotonic device API); negative or >5-minute jumps are ignored while running, smaller forward corrections may affect elapsed timing. Reopening derives elapsed from saved and current UTC anchors, and pauses uncertain sessions. No background alarm guarantee. No external service or live household hardware was modified.

## 0.1.1 physical playtest, 6 December 2026

A clean PiCodex build passed 17 focused checks and 28 stock native emulator checks (firmware 1.5.1/API 27.16.0). The additional native case runs the timer while the theme chooser is open: completion overlays the editor, one turn dismisses the overlay without changing the selected theme, and Back returns to the clock. Timer and stopwatch now use separate front-screen captions.

The physical Bar accepted the locally built 0.1.1 archive (SHA-256 `ea45c3b2c68d40afca82342ad766668f6e1fd868086b167eb86cc320269ac428`), preserving Flip Clock state during the update. The clock visibly ticked and the preset, independent Start/Pause, stopwatch reset and theme preview/cancel were exercised. No other app or native focus timer was modified. These were remote button/API checks, not a physical wheel-feel sign-off.

Remote button-to-confirmed-front observations were approximately 2.7–5.7 seconds in this session, including input and screen-read latency; the first observed clock tick took about 5.1 seconds. These are not measurements of individual draw calls or hands-on button latency. Do not claim performance is fixed or the app is ready for Catalog review.

## 0.1.2 seconds cadence repair, 6 December 2026

A physical 26-second capture of 0.1.1 contained just nine distinct front frames. A two-section bitmap redraw and changing to direct device requests did not resolve the delay on their own. 0.1.2 keeps front flip cards for larger changes, uses lightweight native digits on the rear, and gives ordinary seconds a single, complete frame instead of multiple intermediate frames. No global setting changed.

The exact development archive (`e1be2065b814d7abbbedd52698d05366476b742fb4bdc3744858775c8aff428c`) showed 35 consecutive seconds on the physical front with no skipped values, including a minute rollover. The same candidate passed the stock native test for ten consecutive pixel-exact rendered seconds with animation enabled. Timer, stopwatch and control flow are covered separately. This does not claim hands-on wheel feel, audio or release sign-off.

## 0.1.3 bottom-up Clock playtest, 6 December 2026

The final trial archive (SHA-256 `cb2a12dcd3e92af28273a7640bef60e06c6239d0bf555fc20136d623f6fae02d`, 44,503 bytes) passed type checking, 20 focused tests, the package build and 31 stock emulator checks. The disposable emulator's controlled 09:59:59 → 10:00:00 run captured the bottom-up leaf, the seconds already at :00, and the final settled face. The firmware and clock on the physical Bar were not altered.

A per-second firmware-asset trial was rolled back after a stall. A later minute-only trial with the original whole-second wall-time anchor still omitted one displayed second during a rollover. The final candidate reads the device's millisecond RTC for the Clock display, using the existing HTTP response for the timezone offset. It no longer reanchors the visible seconds at HTTP receipt. Timer/Stopwatch anchoring and saved-state handling are unchanged. The late-reply replay is covered by a focused test; the precise cause of the earlier hardware omission is not proven.

On the physical Bar the final archive showed 126 consecutive displayed values over 125 seconds (125 one-second steps, zero skips or repeats out of order). Both minute rollovers showed a pixel-exact bottom-up intermediate frame with seconds already at :00. The longest observed gap was 1.233 s. Six matching wheel transitions had median 632 ms and maximum 959 ms, versus 715 ms median and 941 ms maximum in the immediately preceding 0.1.2 baseline. These figures are remote input-to-confirmed-front observations, not hands-on latency. The update preserved the saved timing data and unrelated apps. The Bar was left in Clock mode; there was no Catalog submission.

## 0.1.4 Graphite Twin playtest

The installed archive (`5fb4a884edd6e4e07cf26ed508ebd075d519c8136307dd4088cbbfb7deafa2ce`) passed typecheck, 21 focused tests, the package build and 35 stock emulator checks. The controlled 01:48 → 01:49 emulator rollover matched the paired-minute intermediate frame and the settled face. The front stayed still during seconds changes on the rear. A physical Bar playtest captured a matching paired flip at a natural rollover and its settled front; a separate twelve-second sample saw 13 distinct rear frames, with up to 1.061 s between changes. Timer and Stopwatch remained selectable. Existing timing data, persistent settings and the other installed apps were left unchanged. This is a face playtest, not a submission or release sign-off.

## 0.1.5 Graphite typography and hardware review

The exact archive (`3b4d78f78180e2ada8c87774b23f0e6932e3a2f6240d4e869914e1b09138d025`) passed typecheck, package build, 23 focused tests and 35 stock emulator checks. Tests prove distinct settled pixel output for all 1,440 minutes in each display format and explicitly check the visible crossbar of the 4. The Bar showed the full paired minute leaf lift and the final face about 0.42 s apart in a natural rollover. The rear changed 13 times in 12 s (longest observed gap 1.114 s), and the remote Timer/Stopwatch transitions took 591/584 ms. Native front and rear captures were reviewed, including typography, the full leaf edge and the separation between time, seconds and date. The app retained timing data, defaults and unrelated apps. This is a hardware-tested visual development candidate, not a catalog submission.

## 0.1.6 six-face playtest

The exact development archive (`0f23d0fc32e557777d4c5c9bd508243c9e3473114f1e083296133c99561a43c5`) passed typecheck, 26 focused checks, and package build. Those checks include all minute values in both formats for the new faces, 60 distinct front counter values in Ivory, the stationary Night Station front, and the 0/8 and 4 seam regressions for the original cards.

On the physical Bar, all six wheel previews matched the exact native pixel output. Ivory displayed 13 consecutive seconds steps without a skip; Night Station's rear seconds advanced while the front stayed still. Timer and Stopwatch remained selectable (observed 577 ms and 559 ms to the matching front screens). Graphite Twin was left open, with the user's persistent default, saved timing data and unrelated apps unchanged. The gallery is generated from the same renderer but uses illustrative time and mode inputs. No Catalog submission was made.

The same archive passed 43 stock firmware 1.5.1 emulator checks. Both new faces were rendered, shown in their paired minute transition and settled correctly. Their differing front-seconds behavior was verified separately, including rear ticks in both. The native fixture sets only its disposable emulator's clock.

## 0.1.7 three faces and four front layouts

The exact archive (`8cb6a5f8b98df8d9d3fe6c44b3818e27f69046f18530c0064c9bbd7ec8654e98`) passed typecheck, 28 focused tests, package build, and 45 stock emulator checks. Pixel tests verify all twelve face/layout combinations, independent front ticking, date ordering, and unchanged rear time. Native tests include the compact AM/PM layout with both front fields, a full-hour carry with front seconds, and all three face rollovers. The physical wheel preview matched all three faces and wrapped back to Graphite; entering Timer and Stopwatch took 579 ms and 563 ms in the remote input-to-front test. No physical Setup preferences were changed, timing data and unrelated apps were preserved, and Graphite Twin was left open. The matrix in the README is rendered by the app implementation using illustrative time and date.

## 0.1.8 unlabelled front readouts

The exact archive (`8d062ec5395138670fa5a08ff35cf260670bc73f55e07a2a817caae486afb9e6`) passed typecheck, 29 focused tests, the package build and 45 stock emulator checks. New pixel assertions cover the full height of the seconds-only digits, the short date by itself, and the separated rows with both. The three face previews matched on hardware; Timer and Stopwatch transitions took 582 and 596 ms in the remote input-to-front test. No settings, timing data or unrelated apps were changed. The front gallery shows the revised renderer; the original rear captions remain available.

## 0.1.9 readiness pass

The exact installed archive (`26620ecc595d382f2642804772f10c574682e0f501a091b8a54586eb5d536eac`) passed typecheck, 32 focused tests, the package build and 52 stock firmware 1.5.1 emulator checks. The native suite exercises starting, pausing, relaunching and independent modes; a countdown left running before exit showed completion after reopening past zero, then returned to the clock. The unit test verifies that storing the recovered timer prevents a repeat completion. On the physical Bar, all three previews matched, Clock Start help appeared and cleared, and Timer and Stopwatch navigation took 718/465 ms in the remote input-to-front test. No settings, timing data or unrelated apps were changed.

Native Catalog media and a manifest template are under [Catalog preparation](catalog/README.md). The gallery remains a repository presentation, not an uploaded Catalog screenshot. No PR was filed and no terms were accepted.

## 0.1.10 front date and paired-flip isolation

The exact archive (`ca22f605d5cc3c74401a569fc28f3f3505139962d76d69e3b9fe5cf2f6fccf3e`) passed typecheck, 34 focused checks and 59 stock emulator checks. All nine date formats produce distinct front pixels with and without seconds. The stock emulator changed a live front date from a two-digit year to a four-digit year, changed day/month order, and rendered ISO year first while seconds ran. Pixel checks compare actual face color sets, stationary regions, and the final settled output for both motion styles, all three faces and four layouts, across minute, hour and midnight carries.

On the physical Bar, current Setup had date and seconds on the front and DD.MM.YYYY selected. Natural minute rollovers on Graphite Twin, Ivory Counter, and Night Station matched the entire expected moving and settled frames, including the stationary auxiliary panel and palette. Time between the first matched intermediate and first accepted settled frame was 641/535/644 ms respectively. The physical clock and saved app settings were not changed. Timer and Stopwatch remained selectable (791/673 ms remote observations). Graphite Twin was left open.

A separate 25-second Graphite sample with both front details enabled showed 25 consecutive one-second changes with none skipped. Native Catalog captures were refreshed from the final exact build.

## 0.1.11 full-height timing faces and Bahnhof cue

The exact installed archive (`9044b60646a87de63b29cb582bd1f24ea14066c3ca49f93a79059b4a8e9731da`) passed typecheck, 42 focused tests and 71 stock firmware 1.5.1 emulator checks. The native hour timer showed 01:00:00 and kept all six digits below one hour. Re-arming a short timer restored four digits. The emulator played the exact 2.46-second chime with flip clicks enabled, stopped it after Back at 1.1 seconds, and did not replay it. A focused fixture separately covers completion competing with a pending click request.

The physical Bar matched the new Timer and Stopwatch badges and returned to Clock. Existing Setup values, the saved timing data and unrelated apps were unchanged. Sound behavior was measured with the emulator speaker; there was no acoustic measurement of the physical speaker. The Timer, completion and Stopwatch Catalog captures use the revised native faces. No Catalog submission was made.

## 0.1.12 display, controls and Setup polish

49 focused tests and 85 stock firmware 1.5.1 emulator checks passed. The native tests exercised re-positioning the retained rear digits when a six-digit timer is shortened, dense Ivory clock details, the themed preset picker, Back through duration fields, immediate clearing of Pause First, independent sessions, front seconds during the flip, and the original Bahnhof completion and cutoff. All 11 updated raw Catalog screenshots and the final package passed official local validators.

The first inline rear bitmap redesign exhausted the 128 KiB JavaScript heap in the custom timer editor. The retained static PNG design keeps the large digits without increasing the reservation. In the comparison prototype, reaching 99:59:59 required 193 real input detents; the rear reading matched the expected pixels. A 62.5-second active sample showed 63 distinct rear frames, with a 1.097-second maximum interval versus 1.092 seconds for the preceding native-text baseline. Its peak was 115.0 out of 128 KiB. No heap size was raised in the final package.

The final archive (`60e92d46467a4bf1bba2751551801e64d7cf662f36193f1ec56adbb9eeb43e46`) has exactly the tested runtime, manifest and assets; only the final Setup copy differs from the full-suite archive. The exact final archive was separately installed over 0.1.11 in the emulator and preserved every nondefault setting. No Catalog submission was made.

On the physical Bar, the final package launched into Clock, showed the expected Timer and Stopwatch screens twice each, and returned to Clock. The four Timer/Stopwatch transitions took 633–657 ms to a confirmed front screen. The front showed 38 consecutive one-second advances with no value skipped and a natural minute flip; the largest interval between matched settled frames was 1.599 seconds. Existing settings, saved timing data and unrelated apps were unchanged.

## 1.0.0 Catalog candidate

The locked dependency build reproduced every packaged file byte-for-byte. The exact installed package has SHA-256 `25dc6f0d4b4a227eb9ee54b0a9be5009c10c86575f20e53c9f85886fb4c1a97f`. Compared with the polished 0.1.12 archive, the embedded version is the only change to packaged files. Typecheck, 49 focused tests and 85 native checks passed on stock firmware 1.5.1/API 27.16.0. The native suite confirmed the 2.46-second Bahnhof cue and early dismissal; all 11 Catalog screenshots were refreshed from that exact build.

The home Bar upgraded to this package without losing settings or the running stopwatch. At existing sound settings, a one-minute countdown showed its completion at 60.8 seconds in the remote sampling test, and the owner confirmed hearing the chime. Subsequent physical checks paused the stopwatch, reset it to zero, and returned to Clock. No unrelated apps or global sound settings changed. The package and native assets passed local Catalog checks; no submission or publication was made.

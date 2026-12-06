import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { defaults, preferences } from "../src/preferences.ts";

const { fields, version } = JSON.parse(readFileSync(new URL("../src/appmeta/settings.json", import.meta.url), "utf8"));
const clock = fields.clock.fields;
const sound = fields.sound.fields;

test("Setup clarifies scope and dependencies without a settings migration", () => {
  assert.equal(version, 1);
  assert.deepEqual(Object.keys(fields), ["appearance", "clock", "animation", "sound"]);
  assert.equal(fields.appearance.fields.theme.label, "Face");
  assert.equal(clock.show_seconds.type, "boolean");
  assert.equal(clock.show_seconds.default, true);
  assert.equal(clock.seconds_placement.default, "rear");
  assert.deepEqual(clock.seconds_placement.options.map(({value})=>value), ["rear", "both"]);
  assert.match(clock.seconds_placement.description, /when Show clock seconds is on/);
  assert.match(clock.date_language.label, /^Rear:/);
  assert.deepEqual(clock.date_language.options.map(({value})=>value), ["en", "de", "tr", "fr", "es", "it"]);
  assert.match(sound.second_clicks.description, /Requires Flip clicks/);
  assert.match(sound.quiet_hours.description, /Equal times mute all day/);
});

test("saved Clock and Sound preferences retain independent selections", () => {
  const values = {
    appearance: {theme: "night"},
    clock: {show_seconds: false, seconds_placement: "both", date_placement: "both", time_format: "12h", date_format: "MM/DD/YY", date_language: "tr"},
    animation: {style: "off", speed: "slow"},
    sound: {clicks: false, second_clicks: true, quiet_hours: false, quiet_start: "23:00:00", quiet_end: "08:00:00"},
  };
  assert.deepEqual(preferences(values), {...defaults, theme: "night", seconds: false, secondsPlacement: "both", placement: "both",
    hour12: true, date: "MM/DD/YY", language: "tr", style: "off", speed: "slow",
    secondClicks: true, quiet: false, quietStart: 23*60, quietEnd: 8*60});
  assert.equal(preferences({...values, clock: {...values.clock, show_seconds: true}}).secondsPlacement, "both");
  assert.equal(preferences({...values, sound: {...values.sound, clicks: true}}).secondClicks, true);
});

import test from "node:test";
import assert from "node:assert/strict";
import {statSync} from "node:fs";
import {ClockAudio,cueDuration} from "../src/audio.ts";
const turn=()=>new Promise(r=>setImmediate(r));
function fixture(){
 let time=0,enabled=true,ack;
 const calls=[];
 const audio=new ClockAudio(()=>time,()=>enabled,
  name=>{calls.push(name);return new Promise(r=>{ack=r;});},
  async()=>{calls.push("stop");});
 return {calls,audio,ack:()=>ack(),advance:n=>{time+=n;audio.update();},mute:()=>{enabled=false;audio.update();}};
}
test("asset is exactly the tracked playback duration",()=>{
 assert.equal(statSync(new URL("../src/resources/sounds/done.snd",import.meta.url)).size,cueDuration.done*44100*2/1000);
});
test("completion follows an in-flight click once, wins over later clicks, and is stoppable after 1.1s",async()=>{
 const f=fixture();
 f.audio.click();f.audio.finish();f.audio.click();
 assert.deepEqual(f.calls,["flip"]);
 f.ack();await turn();f.advance(230);
 assert.deepEqual(f.calls,["flip","done"]);
 f.ack();await turn();f.advance(1100);f.audio.click();f.audio.silence();await turn();
 assert.deepEqual(f.calls,["flip","done","stop"]);
});
test("a completion waiting on a click is dropped if muted, never replayed",async()=>{
 const f=fixture();f.audio.click();f.audio.finish();f.mute();f.ack();await turn();f.advance(500);
 assert.deepEqual(f.calls,["flip","stop"]);
});
test("leaving while a play request is in flight stops it after acknowledgement",async()=>{
 const f=fixture();f.audio.finish();f.audio.silence();f.ack();await turn();
 assert.deepEqual(f.calls,["done","stop"]);
});

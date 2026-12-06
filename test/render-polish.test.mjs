import test from "node:test";
import assert from "node:assert/strict";
import {render} from "../src/display.ts";
import {faceNames,faceThemes} from "../src/preferences.ts";

const frame=digits=>({digits,phases:[],moving:false});
const base={mode:"Clock",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
const make=(patch,digits)=>render({...base,...patch,value:frame(digits)});
const at=(scene,id)=>scene.find(e=>e.id===id);
const rows=scene=>at(scene,"front").data.split("\n").slice(-16);

test("the densest Ivory clock has bright AM/PM markers, with seconds and full date intact",()=>{
 const option={theme:"ivory",frontDate:true,frontSeconds:true,date:"12/06/2026",day:"SUN 06 DEC"};
 const am=make({...option,period:"AM"},"12:59:58"),pm=make({...option,period:"PM"},"12:59:58");
 const part=(scene,x,w)=>rows(scene).map(r=>r.slice(x,x+w));
 assert.notDeepEqual(part(am,48,3),part(pm,48,3));
 for(const scene of [am,pm]){
  assert.ok(part(scene,48,3).join("").includes("E"),"AM/PM uses the light detail ink rather than the dark leaf ink");
  assert.ok(part(scene,52,19).join("").includes("E"),"date/seconds remain present");
  assert.equal(at(scene,"rear-seconds").text,"58");
 }
 assert.deepEqual(part(am,51,21),part(pm,51,21),"period does not touch the date/seconds well");
 assert.equal(at(pm,"rear-period").text,"PM");
});

test("Ivory's timing separators contrast on the dark cabinet",()=>{
 const image=rows(make({mode:"Timer",theme:"ivory",status:"RUNNING"},"99:59:59"));
 for(const x of [18,37])for(const y of [5,11])assert.equal(image[y][x],"E");
});

test("preset, custom and last keep full-height numbers in all three faces",()=>{
 for(const theme of faceThemes){
  const scene={mode:"Timer",theme,status:"READY"};
  const frames=[make(scene,"25:00"),...["preset","custom","last"].map(preset=>make({...scene,editor:"SELECTION",preset},"25:00"))];
  for(const image of frames.map(rows))assert.deepEqual(image.map(r=>r.slice(0,58)),rows(frames[0]).map(r=>r.slice(0,58)));
  assert.equal(new Set(frames.map(image=>rows(image).map(r=>r.slice(59)).join(""))).size,4);
 }
});

test("Pause First warns in the badge, keeps duration intact, and is explicit on the rear",()=>{
 const scene={mode:"Timer",theme:"graphite",status:"RUNNING",detail:"RUNNING",footer:"START PAUSE"};
 const before=make(scene,"18:45"),warn=make({...scene,feedback:"PAUSE FIRST"},"18:45");
 assert.deepEqual(rows(before).map(r=>r.slice(0,58)),rows(warn).map(r=>r.slice(0,58)));
 assert.notDeepEqual(rows(before),rows(warn));
 assert.equal(at(warn,"rear-detail").text,"PAUSE FIRST");
 assert.equal(at(warn,"rear-footer").text,"START PAUSE");
 for(const theme of faceThemes){
  const selection=make({theme,editor:faceNames[theme],detail:faceNames[theme],footer:"TURN / OK SELECT / BACK"},"22:45:59");
  assert.equal(at(selection,"rear-mode").text,faceNames[theme]);
  assert.equal(at(selection,"rear-detail").text.trim(),"");
 }
 const zero=make({mode:"Timer",theme:"ivory",editor:"SET SECONDS",field:2,day:"SET A NONZERO TIME",detail:"SET SECONDS"},"00:00:00");
 assert.equal(at(zero,"rear-detail").text,"SET A NONZERO TIME");
});

test("large rear assets fit at 99:59:59 and change only one glyph on an ordinary second",()=>{
 const scene={mode:"Timer",theme:"night",status:"RUNNING"};
 const first=make(scene,"99:59:59"),next=make(scene,"99:59:58");
 const glyphs=first.filter(e=>e.id.startsWith("rear-glyph-"));
 assert.deepEqual(glyphs.map(e=>e.path),["9","9","colon","5","9","colon","5","9"].map(c=>"images/rear-"+c+".png"));
 assert.ok(glyphs.every(e=>e.type==="image"&&e.x>=0&&e.x+(e.path.includes("colon")?9:19)<=148));
 assert.ok(first.filter(e=>e.display==="back").every(e=>e.type!=="xpmbitmap"));
 assert.deepEqual(first.filter(e=>e.id!=="rear-glyph-7").filter(e=>e.display==="back"),next.filter(e=>e.id!=="rear-glyph-7").filter(e=>e.display==="back"));
 const clock={theme:"night",period:"PM"};
 const compact=make(clock,"11:59:59"),ticking=make(clock,"11:59:58");
 assert.deepEqual(compact.filter(e=>e.id.startsWith("rear-glyph-")),ticking.filter(e=>e.id.startsWith("rear-glyph-")),"clock seconds have a separate inexpensive label");
 assert.ok(at(compact,"rear-seconds").x+15<=148);
});

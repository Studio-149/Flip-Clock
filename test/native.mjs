import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {setTimeout as wait} from "node:timers/promises";
import {pathToFileURL} from "node:url";
import {render} from "../src/display.ts";
import {rearGlyph} from "../src/graphite.ts";
import {Flipper} from "../src/flip.ts";
import {preferences} from "../src/preferences.ts";
import {parseTimestamp,localTime,clockText,dateText,dayMonth,durationText} from "../src/time.ts";
const emu=process.env.BUSY_EMULATOR_DIR;
assert.ok(emu,"Set BUSY_EMULATOR_DIR to an official emulator checkout");
const {startServer}=await import(pathToFileURL(join(emu,"packages/server/server.mjs")));
const {encodeScreenPng}=await import(pathToFileURL(join(emu,"packages/server/capture/png.mjs")));
const {barLog}=await import(pathToFileURL(join(emu,"packages/server/cli/system.mjs")));
const exec=promisify(execFile),id="dev.studio149.flipclock",archive=resolve("dist",id+".tgz");
const out=resolve(process.env.BUSY_TEST_OUT||".busy-test/native");
await mkdir(out,{recursive:true});
const data=await mkdtemp(join(tmpdir(),"flip-clock-native-")),checks=[];
let s;
const check=(condition,label)=>{assert.ok(condition,label);checks.push(label);console.log("PASS",label);};
const base={mode:"Clock",theme:"classic",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
function front(scene,value){
 const e=render({...base,...scene,value:typeof value==="string"?{digits:value,phases:[],moving:false}:value}).find(x=>x.id==="front");
 const lines=e.data.split("\n"),[w,h,n]=lines[1].split(" ").map(Number),colors=new Map();
 for(const row of lines.slice(2,2+n)){
  const [ch,,hex]=row.split(" ");
  colors.set(ch,Buffer.from([parseInt(hex.slice(5,7),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(1,3),16)]));
 }
 const result=Buffer.concat(lines.slice(2+n,2+n+h).flatMap(row=>Array.from(row).map(ch=>colors.get(ch))));
 assert.equal(result.length,w*h*3);return result;
}
const schema=JSON.parse(await readFile("src/appmeta/settings.json","utf8"));
let chosen={show_seconds:false,date_placement:"rear",style:"off"};
try{
 s=await startServer({dataDir:data,port:0,firmware:"1.5.1"});
 const req=async(path,method="GET",body)=>{
  const response=await fetch(s.url+path,{method,signal:AbortSignal.timeout(6000),...(body===undefined?{}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})});
  assert.ok(response.ok,method+" "+path+" "+response.status);return response;
 };
 const cli=(...a)=>exec(process.execPath,[resolve("node_modules/@busy-app/cli/dist/index.js"),...a,"--addr",new URL(s.url).host],{timeout:45000});
 const screen=async(d=0)=>Buffer.from(await(await req("/api/screen?display="+d)).text(),"base64");
 const shot=async n=>{for(const [i,d] of ["front","back"].entries())await writeFile(join(out,n+"-"+d+".png"),encodeScreenPng(d,await screen(i)));};
 async function key(k,n=1){for(let i=0;i<n;i++){await req("/api/input?key="+k,"POST");await wait(190);}await wait(250);}
 async function until(fn,ms=12000){const t=Date.now()+ms;while(Date.now()<t){if(await fn())return true;await wait(100);}return false;}
 async function setting(values){
  chosen={...chosen,...values};
  const u="/api/apps/settings?app_id="+id,v=await(await req(u)).json();
  const apply=(fields,current)=>Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.type==="group"?apply(f.fields,current[k]??{}):chosen[k]??current[k]??f.default]));
  const merged=apply(schema.fields,v.values??{});
  await req(u,"PUT",{version:v.version,values:merged});
  return preferences(merged);
 }
 async function clockMatches(p){
  const stamp=await(await req("/api/time")).json(),sample=parseTimestamp(stamp.timestamp);
  assert.ok(sample,"stock device timestamp: "+stamp.timestamp);
  const img=await screen();
  for(let dt=-3000;dt<=3000;dt+=1000){
   const d=localTime(sample.epoch+dt,sample.offset),t=clockText(d,p);
   const date=p.placement==="off"?"":dateText(d,p.date);
   if(img.equals(front({theme:p.theme,period:t.period,date,day:dayMonth(d,p.language),frontSeconds:p.seconds&&p.secondsPlacement==="both",frontDate:p.placement==="both"},t.value)))return true;
  }
  return false;
 }
 const durationMatch=async(mode,status,values,theme=p.theme)=>{
  const img=await screen();return values.some(v=>img.equals(front({mode,status,theme},v)));
 };
 const rearTimingMatches=async(mode,status,value)=>{
  const raw=await screen(1),threshold=raw.every(x=>x<=15)?8:135,lit=i=>raw.length===6400?((raw[i>>1]>>(i&1?4:0))&15)>8:raw[i]>threshold;
  const target=new Set(),tiles=render({...base,mode,status,theme:p.theme,value:{digits:value,phases:[],moving:false}}).filter(e=>e.id.startsWith("rear-glyph-"));
  if(!tiles.length)return false;
  for(let i=0;i<tiles.length;i++){
   const tile=tiles[i],c=value[i]??" ";
   const lines=rearGlyph(c,c===":"?9:c===" "?1:19).split("\n"),[w,h,n]=lines[1].split(" ").map(Number);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(lines[2+n+y][x]===lines[3][0])target.add((tile.y+y)*160+tile.x+x);
  }
  for(let y=22;y<50;y++)for(let x=0;x<148;x++){const i=y*160+x;if(lit(i)!==target.has(i))return false;}
  return target.size>0;
 };
 const launcher=async()=>(await(await req("/_emu/state")).json()).running;
 check((await(await req("/api/version")).json()).api_semver==="27.16.0","stock firmware/API");
 await cli("app","install",archive);
 let p=await setting({});
 await cli("app","run",id);
 check(await until(()=>clockMatches(p)),"launch uses actual device wall time");
 await shot("01-classic-clock");
 await key("up");
 check(await until(()=>durationMatch("Timer","READY",["25:00"])),"wheel selects timer");
 await shot("02-timer-ready");
 await key("ok");
 check(await until(async()=>(await screen()).equals(front({mode:"Timer",theme:p.theme,status:"READY",editor:"PRESET",preset:"preset"},"25:00"))),"preset selection uses the chosen timing face");
 await shot("02a-timer-preset");
 await key("down",4);await key("ok");
 check(await until(()=>durationMatch("Timer","READY",["01:00"])),"timer preset selected");
 await key("ok");await key("down",2);await key("ok");
 await key("down");
 check(await until(async()=>(await screen()).equals(front({mode:"Timer",theme:p.theme,status:"READY",editor:"SET HOURS",field:0},"00:01:00"))),"one backwards hours detent stays at zero");
 await shot("02b-edit-hours");
 await key("ok");await key("down");await key("ok");await key("up",10);await key("ok");
 check(await until(async()=>(await screen()).equals(front({mode:"Timer",theme:p.theme,status:"READY",editor:"REVIEW TIMER",field:3},"00:00:10"))),"custom duration shows a review before saving");
 await key("back");
 check(await until(async()=>(await screen()).equals(front({mode:"Timer",theme:p.theme,status:"READY",editor:"SET SECONDS",field:2},"00:00:10"))),"Back from review edits seconds without saving");
 await key("back");
 check(await until(async()=>(await screen()).equals(front({mode:"Timer",theme:p.theme,status:"READY",editor:"SET MINUTES",field:1},"00:00:10"))),"Back from seconds returns to minutes without resetting the draft");
 await key("ok");
 await key("ok");await key("ok");
 check(await until(()=>durationMatch("Timer","READY",["00:10"])),"custom hours/minutes/seconds accepted");
 await key("start");
 check(await until(()=>durationMatch("Timer","RUNNING",Array.from({length:10},(_,i)=>durationText((i+1)*1000)))),"Start runs timer");
 await key("up");
 check(await until(()=>durationMatch("Stopwatch","READY",["00:00"])),"wheel selects stopwatch without stopping timer");
 await key("start");
 check(await until(()=>durationMatch("Stopwatch","RUNNING",Array.from({length:16},(_,i)=>durationText(i*1000)))),"stopwatch starts independently");
 await shot("03-stopwatch-running");
 check(await until(()=>durationMatch("Timer","DONE",["00:00"]),16000),"timer completion visible from stopwatch");
 await shot("04-timer-done");
 check(await until(()=>durationMatch("Stopwatch","RUNNING",Array.from({length:35},(_,i)=>durationText(i*1000)))),"completion returns to still running stopwatch");
 await key("start");
 check(await until(()=>durationMatch("Stopwatch","PAUSED",Array.from({length:40},(_,i)=>durationText(i*1000)))),"stopwatch pauses");
 const paused=await screen();await wait(1300);check((await screen()).equals(paused),"paused stopwatch stable");
 await key("ok");
 check(await until(()=>durationMatch("Stopwatch","READY",["00:00"])),"OK resets paused stopwatch");
 await key("up");
 check(await until(()=>clockMatches(p)),"wheel wraps to clock");
 // A timer may finish while another view is editing. Dismissing its overlay
 // must neither select a theme nor replay the dismissing detent.
 await key("up");await key("start");await key("down");await key("ok");
 const classicPreview=async()=>{
  const stamp=await(await req("/api/time")).json(),sample=parseTimestamp(stamp.timestamp),img=await screen();
  for(let dt=-3000;dt<=3000;dt+=1000){
   const t=clockText(localTime(sample.epoch+dt,sample.offset),p);
   if(img.equals(front({editor:"GRAPHITE TWIN",theme:"graphite",period:t.period},t.value)))return true;
  }
  return false;
 };
 check(await until(classicPreview),"theme editor opens while timer runs");
 check(await until(()=>durationMatch("Timer","DONE",["00:00"]),16000),"timer completion overlays the theme editor");
 await key("up");
 check(await until(classicPreview),"wheel dismisses completion without changing or losing theme preview");
 await key("back");check(await until(()=>clockMatches(p)),"returns to Clock after cancelling preserved theme editor");
 p=await setting({theme:"night",show_seconds:true,seconds_placement:"both",time_format:"12h",date_placement:"both",date_format:"MM/DD/YY",date_language:"tr"});
 check(await until(()=>clockMatches(p),14000),"grouped settings apply 12h, seconds, date and Night Station");
 await shot("05-station-localized");
 p=await setting({theme:"ivory",time_format:"24h",date_placement:"rear",show_seconds:false,date_format:"YYYY-MM-DD",date_language:"de"});
 check(await until(()=>clockMatches(p),14000),"Ivory theme and independent date format apply");
 await shot("06-color-clock");
 await key("down");await key("start");
 check(await until(()=>durationMatch("Stopwatch","RUNNING",Array.from({length:10},(_,i)=>durationText(i*1000)))),"stopwatch restarts");
 await key("back");check(await until(async()=>await launcher()===null),"Back exits while timing is active");
 await wait(1600);await cli("app","run",id);
 check(await until(()=>clockMatches(p)),"relaunch always starts in Clock");
 await key("down");
 check(await until(()=>durationMatch("Stopwatch","RUNNING",Array.from({length:30},(_,i)=>durationText((i+1)*1000)))),"running stopwatch survives relaunch");
 await key("start");await key("ok");
 await key("up");check(await until(()=>clockMatches(p)),"return to clock for motion test");
 // Read the actual seconds from pixel-exact stationary clock frames.
 // The animation preference must not take away the one-second cadence.
 p=await setting({show_seconds:true,seconds_placement:"both",style:"changed",speed:"normal"});
 const stamp=await(await req("/api/time")).json(),sample=parseTimestamp(stamp.timestamp);
 const frames=new Map();
 for(let offset=-4;offset<=30;offset++){
  const d=localTime(sample.epoch+offset*1000,sample.offset),stamp=clockText(d,p);
  frames.set(front({theme:p.theme,period:stamp.period,frontSeconds:true},stamp.value).toString("base64"),offset);
 }
 let prior=null,streak=0;
 check(await until(async()=>{
  const shown=frames.get((await screen()).toString("base64"));
  if(shown===undefined||shown===prior)return false;
  streak=prior!==null&&shown===prior+1?streak+1:1;
  prior=shown;return streak>=10;
 },27000),"ten consecutive rendered seconds with animation enabled");
 await shot("07-clock-seconds");
 p=await setting({style:"off"});
 check(await until(()=>clockMatches(p),14000),"animation Off restores static clock face");
 await key("back");check(await until(async()=>await launcher()===null),"final Back terminates native app");
 // The disposable emulator is the only clock set here. Exercise a four-card hour
 // carry without waiting an hour or touching the physical Bar's time settings.
 p=await setting({theme:"graphite",show_seconds:true,seconds_placement:"both",style:"changed",speed:"normal",time_format:"24h",date_placement:"rear"});
 const currentTimestamp=(await(await req("/api/time")).json()).timestamp;
 const currentOffset=/(Z|[+-]\d{2}(?::?\d{2})?)$/.exec(currentTimestamp)?.[0];
 assert.ok(currentOffset,"emulator provides a timezone offset");
 await req("/api/time/timestamp?timestamp="+encodeURIComponent("2026-12-06T09:59:51"+currentOffset),"POST");
 await cli("app","run",id);
 const h=new Flipper(),hingeKey="Clock|graphite|changed|normal|seconds";
 h.update("09:59:59",hingeKey,"changed","normal",0,true);h.update("10:00:00",hingeKey,"changed","normal",1000,true);
 const carried={theme:"graphite",frontSeconds:true};
 const phases=[front(carried,h.frame(1080)),front(carried,h.frame(1250))];
 let sawHinge=false,sawFinal=false;
 const by=Date.now()+15500;
 while(Date.now()<by){
  const img=await screen();
  if(phases.some(phase=>phase.equals(img))){
   if(!sawHinge)await writeFile(join(out,"08-hour-flap-front.png"),encodeScreenPng("front",img));
   sawHinge=true;
  }
  if(img.equals(front(carried,"10:00:00"))||img.equals(front(carried,"10:00:01"))){sawFinal=true;if(sawHinge)break;}
  await wait(32);
 }
 check(sawHinge,"hour rollover shows original bottom-up leaf with seconds already at :00");
 check(sawFinal,"hour rollover lands cleanly on 10:00 without a stale flap");
 await key("back");check(await until(async()=>await launcher()===null),"hour rollover fixture exits to launcher");
 // Test the optional face and its paired leaf on the disposable device only.
 p=await setting({theme:"graphite",seconds_placement:"rear"});
 await req("/api/time/timestamp?timestamp="+encodeURIComponent("2026-12-06T01:48:51"+currentOffset),"POST");
 await cli("app","run",id);
 const graphite={theme:"graphite"};
 check(await until(async()=>(await screen()).equals(front(graphite,"01:48:59")),6500),"Graphite Twin draws its paired cards with no front seconds");
 const g=new Flipper(),gkey="Clock|graphite|changed|normal|seconds";
 g.update("01:48:59",gkey,"changed","normal",0,true);g.update("01:49:00",gkey,"changed","normal",1000,true);
 const graphitePhases=[front(graphite,g.frame(1080)),front(graphite,g.frame(1250))];
 let graphiteFlap=false,graphiteSettled=false;
 const graphiteBy=Date.now()+8500;
 while(Date.now()<graphiteBy){
  const img=await screen();
  if(graphitePhases.some(phase=>phase.equals(img))){
   if(!graphiteFlap)await writeFile(join(out,"09-graphite-paired-flap-front.png"),encodeScreenPng("front",img));
   graphiteFlap=true;
  }
  if(img.equals(front(graphite,"01:49:00"))){graphiteSettled=true;if(graphiteFlap)break;}
  await wait(32);
 }
 check(graphiteFlap&&graphiteSettled,"48 to 49 flips one shared minute card and settles");
 const rearBefore=await screen(1);const frontBefore=await screen();await wait(1250);
 check(!(await screen(1)).equals(rearBefore)&&(await screen()).equals(frontBefore),"seconds continue on the rear while the Graphite front stays still");
 await shot("10-graphite-clock");
 await key("back");check(await until(async()=>await launcher()===null),"Graphite preview exits to launcher");
 // Both added faces use the same proven clock/timing core. Verify their actual
 // native paired rollover and, for Ivory only, a changing front seconds window.
 for(const theme of ["ivory","night"]){
  const face={theme,frontSeconds:theme==="ivory"};p=await setting({theme,show_seconds:true,seconds_placement:theme==="ivory"?"both":"rear"});
  await req("/api/time/timestamp?timestamp="+encodeURIComponent("2026-12-06T01:48:51"+currentOffset),"POST");
  await cli("app","run",id);
  check(await until(()=>clockMatches(p),6500),theme+" native settled face");
  const pair=new Flipper(),pairKey="Clock|"+theme+"|changed|normal|seconds";
  pair.update("01:48:59",pairKey,"changed","normal",0,true);pair.update("01:49:00",pairKey,"changed","normal",1000,true);
  const shapes=[front(face,pair.frame(1080)),front(face,pair.frame(1250))];
  let sawPair=false,landed=false;
  const end=Date.now()+9500;
  while(Date.now()<end){
   const img=await screen();
   if(shapes.some(shape=>shape.equals(img)))sawPair=true;
   if(img.equals(front(face,"01:49:00"))||img.equals(front(face,"01:49:01"))){landed=true;if(sawPair)break;}
   await wait(32);
  }
  check(sawPair&&landed,theme+" paired minute flap and exact landing");
  const before=await screen(),back=await screen(1); await wait(1250);
  check((!(await screen()).equals(before))===(theme==="ivory")&&!(await screen(1)).equals(back),theme+" correct independent seconds placement");
  await shot("11-"+theme);
  await key("back");check(await until(async()=>await launcher()===null),theme+" exits to launcher");
 }
 // The full four-layout matrix is covered by pixel tests. Check the densest
 // real native face under 12h period markers and both auxiliary fields.
 p=await setting({theme:"graphite",show_seconds:true,seconds_placement:"both",time_format:"12h",date_placement:"both",date_format:"MM/DD/YY"});
 await cli("app","run",id);
 check(await until(()=>clockMatches(p),6500),"all front fields plus AM/PM fit on the native display");
 await shot("12-clock-all-fields");
 p=await setting({theme:"ivory"});
 check(await until(()=>clockMatches(p),12000),"dense Ivory clock preserves the 12-hour marker with seconds and full date");
 await shot("12a-ivory-period");
 p=await setting({theme:"graphite"});
 check(await until(()=>clockMatches(p),12000),"restored Graphite after Ivory inspection");
 await key("back");check(await until(async()=>await launcher()===null),"three-face fixture returns to launcher");
 // Use ordinary controls for the offline finish. Advance only the disposable
 // emulator's RTC after Back really exits, to avoid flaky wall-time sleeps.
 await cli("app","run",id);
 check(await until(()=>clockMatches(p),6500),"reopen before countdown persistence check");
 await key("up");
 check(await until(()=>durationMatch("Timer","DONE",["00:00"])),"previous countdown state is retained");
 await key("start");
 check(await until(()=>durationMatch("Timer","RUNNING",Array.from({length:10},(_,i)=>durationText((i+1)*1000)))),"Start re-arms a finished countdown");
 await key("back");check(await until(async()=>await launcher()===null),"exit an actively running countdown");
 const closed=parseTimestamp((await(await req("/api/time")).json()).timestamp);
 assert.ok(closed);
 const future=new Date(closed.epoch+25000).toISOString().replace(/\.\d+Z$/,"Z");
 await req("/api/time/timestamp?timestamp="+encodeURIComponent(future),"POST");
 await cli("app","run",id);
 check(await until(()=>durationMatch("Timer","DONE",["00:00"]),7500),"expired timer shows completion on reopening");
 check(await until(()=>clockMatches(p),12000),"expired timer then returns to native Clock");
 await key("back");check(await until(async()=>await launcher()===null),"completion fixture exits");
 // Probe the specific regression with seconds running. Compare only date rows,
 // so a ticking seconds digit cannot falsely satisfy the pixel-diff assertion.
 p=await setting({theme:"graphite",show_seconds:true,seconds_placement:"both",date_placement:"both",time_format:"24h",date_format:"DD/MM/YY"});
 await cli("app","run",id);
 check(await until(()=>clockMatches(p),6500),"front date renders two-digit year with running seconds");
 const tile=(img,y,h)=>Buffer.concat(Array.from({length:h},(_,i)=>img.subarray(((i+y)*72+52)*3,((i+y)*72+71)*3)));
 const short=tile(await screen(),11,4);
 p=await setting({date_format:"DD/MM/YYYY"});
 check(await until(()=>clockMatches(p),12000),"live format change to four-digit year reaches front");
 const long=await screen();
 check(!tile(long,11,4).equals(short),"front year pixels actually change with the format control");
 p=await setting({date_format:"MM/DD/YYYY"});
 check(await until(()=>clockMatches(p),12000),"live month-first format reaches the front");
 check(!tile(await screen(),6,4).equals(tile(long,6,4)),"day and month visibly swap in the front date row");
 p=await setting({date_format:"YYYY-MM-DD"});
 check(await until(()=>clockMatches(p),12000),"front ISO date retains its year-first order with seconds");
 await shot("13-iso-date");
 await key("back");check(await until(async()=>await launcher()===null),"date-format fixture exits");
 // Test the exact final asset with the emulator speaker, not a JS-only mock.
 const audioAbort=new AbortController(),events=[];
 const audioStream=await fetch(s.url+"/_emu/events",{signal:audioAbort.signal});
 assert.ok(audioStream.ok);
 const audioReader=(async()=>{
  let tail="";const dec=new TextDecoder();
  for await(const part of audioStream.body){
   tail+=dec.decode(part,{stream:true});
   const records=tail.split("\n\n");tail=records.pop();
   for(const record of records)if(record.startsWith("event: audio\n")){
    const payload=record.split("\n").find(x=>x.startsWith("data: "));
    if(payload)events.push({...JSON.parse(payload.slice(6)),at:Date.now()});
   }
  }
 })().catch(e=>{if(!audioAbort.signal.aborted)throw e;});
 try{
  p=await setting({style:"off",completion:true,clicks:true,second_clicks:true,quiet_hours:false});
  await cli("app","run",id);
  check(await until(()=>clockMatches(p),6500),"launch for long countdown and sound");
  await key("up");await key("ok");await key("down");await key("ok");
  check(await until(()=>durationMatch("Timer","READY",["01:00:00"])),"one-hour preset uses six native digits");
  check(await until(()=>rearTimingMatches("Timer","READY","01:00:00"),2000),"long timer rear has all six native glyphs at exact positions");
  await shot("14-timer-hour");
  await key("start");
  check(await until(()=>durationMatch("Timer","RUNNING",["00:59:59","00:59:58","00:59:57"]),4500),"first seconds below an hour retain all six digits");
  await shot("15-timer-below-hour");
  await key("start");await key("ok");await key("up");await key("ok");
  await key("down");await key("ok");await key("ok");await key("up",10);await key("ok");await key("ok");
  check(await until(()=>durationMatch("Timer","READY",["00:10"])),"short timer returns to four digits");
  check(await until(()=>rearTimingMatches("Timer","READY","00:10"),2000),"shortening the timer moves retained rear digits without ghosts");
  // Start the ten-second timer then watch the clock, where second clicks remain enabled.
  events.length=0;await key("start");await key("down");
  check(await until(()=>events.some(e=>e.action==="play"&&e.seconds<.1),6000),"native flip clicks play during countdown");
  check(await until(()=>events.some(e=>e.action==="play"&&Math.abs(e.seconds-2.46)<.005),12000),"native Bahnhof chime starts with clicks enabled");
  const started=events.find(e=>e.action==="play"&&e.seconds>2);
  await wait(Math.max(0,1150-(Date.now()-started.at)));
  await req("/api/input?key=back","POST");
  check(await until(()=>events.some(e=>e.action==="stop"&&e.at>started.at),750),"Back stops active long chime after 1.1 seconds");
  const stopped=events.find(e=>e.action==="stop"&&e.at>started.at);
  check(stopped.at-started.at<2100&&events.filter(e=>e.action==="play"&&e.seconds>2).length===1,"chime stops early and is not replayed");
  await key("back");check(await until(async()=>await launcher()===null),"audio fixture exits");
 }finally{audioAbort.abort();await audioReader;}
 // Test front rejection, immediate rear notice clearing and a clean mode change.
 await cli("app","run",id);
 check(await until(()=>clockMatches(p),6500),"launch for scoped control notices");
 await key("up");await key("start");await key("ok");
 const feedbackCandidates=Array.from({length:10},(_,i)=>front({mode:"Timer",theme:p.theme,status:"RUNNING",feedback:"PAUSE FIRST"},durationText((i+1)*1000)));
 check(await until(async()=>{const img=await screen();return feedbackCandidates.some(v=>img.equals(v));},1500),"running Timer refuses OK with visible front feedback");
 await shot("16-timer-pause-first");
 const rejected=(await screen(1));
 await key("start");
 check(await until(()=>durationMatch("Timer","PAUSED",Array.from({length:10},(_,i)=>durationText((i+1)*1000))),2000),"successful pause clears the front warning immediately");
 await shot("17-timer-paused");
 check(!(await screen(1)).equals(rejected),"paused Timer replaces the rear warning and instruction");
 await key("up");await key("start");await key("ok");
 check(await until(async()=>{const img=await screen();return Array.from({length:8},(_,i)=>front({mode:"Stopwatch",theme:p.theme,status:"RUNNING",feedback:"PAUSE FIRST"},durationText(i*1000))).some(v=>img.equals(v));},1500),"running Stopwatch gives the same front feedback");
 await key("start");await key("ok");
 check(await until(()=>durationMatch("Stopwatch","READY",["00:00"]),3000),"Stopwatch can pause and reset without stale front warning");
 await key("up");check(await until(()=>clockMatches(p),6500),"changing modes does not retain timing feedback");
 await key("back");check(await until(async()=>await launcher()===null),"polish fixture exits");
 await writeFile(join(out,"report.json"),JSON.stringify({firmware:"1.5.1",checks,packageBytes:(await readFile(archive)).length,fixture:"stock device time and controlled local settings"},null,2)+"\n");
}catch(e){
 if(s){
  try{
   const response=await fetch(s.url+"/api/screen?display=0");
   const png=encodeScreenPng("front",Buffer.from(await response.text(),"base64"));
   await writeFile(join(out,"failure-front.png"),png);
   console.log("Failure front PNG (base64)",png.toString("base64"));
   const log=await barLog(s.port);
   await writeFile(join(out,"failure-log.json"),JSON.stringify(log,null,2));
   console.log("Failure log",JSON.stringify(log).slice(-6000));
  }catch(err){console.error("Diagnostic capture failed",String(err));}
 }
 throw e;
}finally{await s?.stop();await rm(data,{recursive:true,force:true});}

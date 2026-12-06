import test from "node:test";
import assert from "node:assert/strict";
import {defaults,preferences,quietAt,dateFormats,faceThemes} from "../src/preferences.ts";
import {parseTimestamp,localTime,clockText,dateText,frontDateRows,dayMonth,durationText,ElapsedClock,WallClock} from "../src/time.ts";
import {fresh,valueAt,toggle,setDuration,resetWatch,tick,snapshot,restore,MAX_MS,adjustDurationPart} from "../src/timing.ts";
import {Flipper} from "../src/flip.ts";
import {render,cardLayout} from "../src/display.ts";

test("device ISO timestamp is parsed with an explicit UTC offset",()=>{
 const a=parseTimestamp("2026-12-06T01:49:38+01:00");
 assert.equal(a.epoch,Date.UTC(2026,11,6,0,49,38));assert.equal(a.offset,60);
 assert.deepEqual(parseTimestamp("2026-12-06T00:49:38Z"),{epoch:a.epoch,offset:0});
 assert.equal(parseTimestamp("2026-12-06T04:49:38+0400").epoch,a.epoch);
 assert.equal(parseTimestamp("2026-12-05T19:49:38-05").epoch,a.epoch);
 assert.equal(parseTimestamp("2028-02-29T00:00:00Z").epoch,Date.UTC(2028,1,29));
 for(const bad of ["2026-02-29T12:00:00Z","2026-04-31T12:00:00Z","2026-12-06T24:00:00Z","2026-12-06T01:49:38","2026-12-06T01:49:60Z","2026-12-06T01:49:38+01:60",null])assert.equal(parseTimestamp(bad),null);
});
test("local wall clock correct around midnight, leap day and offset changes",()=>{
 const a=parseTimestamp("2028-02-28T23:59:59+01:00"),d=localTime(a.epoch+1000,a.offset);
 assert.deepEqual(d,{year:2028,month:2,day:29,weekday:2,hour:0,minute:0,second:0});
 const first=parseTimestamp("2026-03-29T01:59:59+01:00"),next=parseTimestamp("2026-03-29T03:00:00+02:00");
 assert.equal(next.epoch-first.epoch,1000);
 const fall=parseTimestamp("2026-10-25T02:59:59+02:00"),second=parseTimestamp("2026-10-25T02:00:00+01:00");
 assert.equal(second.epoch-fall.epoch,1000);
});
test("12h midnight/noon, 24h and optional seconds",()=>{
 const d=localTime(Date.UTC(2026,11,6,0,49,38),0),p={...defaults,hour12:true};
 assert.deepEqual(clockText(d,p),{value:"12:49:38",period:"AM"});
 assert.deepEqual(clockText({...d,hour:12},p),{value:"12:49:38",period:"PM"});
 assert.deepEqual(clockText({...d,hour:17},{...p,seconds:false}),{value:"05:49",period:"PM"});
 assert.deepEqual(clockText({...d,hour:17},defaults),{value:"17:49:38",period:""});
});
test("all numeric date formats and six localized label sets",()=>{
 const d=localTime(Date.UTC(2026,11,6,1,49),0);
 const expected=["06.12.2026","06/12/2026","12/06/2026","12/06/26","06/12/26","2026-12-06","06 12 2026","12 06 2026","12 06 26"];
 assert.deepEqual(dateFormats.map(f=>dateText(d,f)),expected);
 assert.deepEqual(["en","de","tr","fr","es","it"].map(lang=>dayMonth(d,lang)),["SUN 06 DEC","SO 06 DEZ","PAZ 06 ARA","DIM 06 DEC","DOM 06 DIC","DOM 06 DIC"]);
});
test("native grouped settings, independent localization and fail-safe quiet hours",()=>{
 const p=preferences({appearance:{theme:"color"},clock:{time_format:"12h",show_seconds:false,date_placement:"both",date_format:"MM/DD/YY",date_language:"tr"},animation:{style:"roll",speed:"fast"},sound:{clicks:true,quiet_start:"22:00:00",quiet_end:"07:00:00"}});
 assert.equal(p.theme,"ivory");assert.equal(p.style,"changed");assert.equal(p.date,"MM/DD/YY");assert.equal(p.language,"tr");
 assert.equal(p.seconds,false);assert.equal(p.hour12,true);assert.equal(p.placement,"both");
 assert.equal(quietAt(p,21*60),false);assert.equal(quietAt(p,22*60),true);assert.equal(quietAt(p,60),true);assert.equal(quietAt(p,7*60),false);
 assert.equal(quietAt(p,null),true);assert.equal(quietAt({...p,quietStart:0,quietEnd:0},120),true);
 assert.equal(quietAt({...p,quiet:false},null),false);
 assert.deepEqual(preferences({}),defaults);
});
test("elapsed anchor skips negative and large discontinuities; wall offset updates separately",()=>{
 const e=new ElapsedClock();
 assert.equal(e.advance(10000),0);assert.equal(e.advance(11000),1000);assert.equal(e.advance(100),1000);
 assert.equal(e.advance(200),1100);assert.equal(e.advance(9999999),1100);
 const w=new WallClock();assert.equal(w.now(e.value),null);
 w.sync({epoch:100000,offset:60},e.value);assert.equal(w.now(e.value+2300),102300);
 w.sync({epoch:102000,offset:120},e.value+2300);assert.equal(w.now(e.value+3300),103000);
});
test("adaptive duration with correct rounding near zero and one hour",()=>{
 assert.equal(durationText(0,true),"00:00");assert.equal(durationText(1,true),"00:01");assert.equal(durationText(1),"00:00");
 assert.equal(durationText(3599000),"59:59");assert.equal(durationText(3599999,true),"01:00:00");assert.equal(durationText(3600000),"01:00:00");
 assert.equal(durationText(MAX_MS),"99:59:59");
});
test("independent timer and stopwatch pause/resume and one completion",()=>{
 const t=fresh();assert.equal(setDuration(t,5000,0),true);
 t.timer=toggle(t.timer,0,true,t.duration);t.watch=toggle(t.watch,1000,false);
 assert.equal(valueAt(t.timer,2000,true),3000);assert.equal(valueAt(t.watch,2000,false),1000);
 t.timer=toggle(t.timer,2000,true,t.duration);assert.equal(valueAt(t.timer,10000,true),3000);
 assert.equal(valueAt(t.watch,10000,false),9000);
 t.timer=toggle(t.timer,10000,true,t.duration);assert.equal(tick(t,13000).timerDone,true);
 assert.equal(tick(t,14000).timerDone,false);assert.equal(valueAt(t.watch,14000,false),13000);
 assert.equal(resetWatch(t,14000),false);
 t.watch=toggle(t.watch,14000,false);assert.equal(resetWatch(t,14000),true);
 assert.equal(t.watch.value,0);assert.equal(t.timer.state,"done");
 t.timer=toggle(t.timer,15000,true,t.duration);assert.equal(t.timer.value,5000);
});
test("duration editor rejects invalid values and running reset; stopwatch limit",()=>{
 const t=fresh();for(const n of [0,-1,NaN,MAX_MS+1])assert.equal(setDuration(t,n,0),false);
 t.timer=toggle(t.timer,0,true,t.duration);assert.equal(setDuration(t,1000,0),false);
 t.watch={state:"running",value:MAX_MS-100,anchor:0};assert.equal(tick(t,200).watchDone,true);
 assert.equal(t.watch.value,MAX_MS);assert.equal(tick(t,300).watchDone,false);
});
test("saved running sessions independently restore using UTC elapsed time",()=>{
 const t=fresh();setDuration(t,5000,0);t.timer=toggle(t.timer,0,true,t.duration);t.watch=toggle(t.watch,0,false);
 const s=snapshot(t,1000,Date.UTC(2026,11,6,1));
 const r=restore(s,0,s.epoch+10000);
 assert.equal(r.completed,true);assert.equal(r.timings.timer.state,"done");assert.equal(r.timings.watch.value,11000);
 assert.equal(restore(s,0,s.epoch-1000).timings.timer.state,"paused");
 assert.equal(restore(s,0,null).uncertain,true);
 assert.equal(restore({...s,version:2},0,s.epoch).timings.timer.state,"ready");
 assert.equal(restore({...s,watch:{state:"ready",value:500}},0,s.epoch).timings.watch.value,0);
});
test("paused timer state stays paused across arbitrarily long closure",()=>{
 const t=fresh();t.timer=toggle(t.timer,0,true,t.duration);t.timer=toggle(t.timer,3000,true,t.duration);
 const s=snapshot(t,5000,100000000);
 const r=restore(s,0,s.epoch+86400000);
 assert.equal(r.timings.timer.value,t.duration-3000);assert.equal(r.timings.timer.state,"paused");
});
test("changed-digit, full board, roll and off settle to latest value",()=>{
 for(const style of ["changed","board","roll","off"]){
  const f=new Flipper(),key="Clock|seconds";
  f.update("17:49:59",key,style,"normal",0);
  assert.equal(f.update("17:50:00",key,style,"normal",1000),true);
  const a=f.frame(1080);
  assert.equal(a.moving,style!=="off");
  if(style==="changed")assert.equal(a.phases[0],0);
  if(style==="board")assert.ok(a.phases[0]>0);
  assert.equal(f.frame(1900).digits,"17:50:00");
  f.update("17:50:01",key,style,"normal",2000);assert.equal(f.frame(2010).digits,"17:50:01");
  f.update("17:50:09",key,style,"normal",2200);assert.equal(f.frame(3000).digits,"17:50:09");
 }
});
test("six-digit clock with AM/PM and full date stays within exact native pixel budget",()=>{
 const base={mode:"Clock",value:{digits:"01:49:38",phases:[0,0,0,0,0,0,0,0],moving:false},theme:"classic",period:"AM",date:"12/06/2026",day:"SUN 06 DEC",frontDate:true,status:"",detail:"",footer:"TURN MODE",other:""};
 for(const theme of ["classic","station","color"]){
  for(const period of ["","AM","PM"]){
   const elements=render({...base,theme,period});
   const bitmap=elements.find(x=>x.id==="front");
   assert.equal(bitmap.type,"xpmbitmap");
   const l=bitmap.data.split("\n"),[width,height,count]=l[1].split(" ").map(Number);
   assert.deepEqual([width,height],[72,16]);assert.equal(l.length,2+count+16);assert.ok(l.slice(2+count).every(r=>r.length===72));
   const rear=elements.find(x=>x.id==="rear-cards");
   assert.equal(rear.type,"text");assert.equal(rear.display,"back");
   assert.equal(rear.text,base.value.digits+(period?" "+period:""));
   assert.ok(rear.x>=0&&rear.x+rear.text.length*11<148);
   assert.ok(elements.filter(x=>x.display==="back").every(x=>x.type!=="xpmbitmap"));
   const layout=cardLayout(base.value.digits,72,!!period);assert.ok(layout.start+layout.actual<=72);
  }
 }
 const a=render({...base,mode:"Timer",period:"",date:"",day:"",frontDate:false,value:{digits:"25:00",phases:[],moving:false},status:"READY",detail:"TIMER READY"});
 assert.ok(a.every(x=>x.type!=="text"||!x.text.includes("2026")));
});

test("front mode captions disambiguate equal durations without the rear display",async()=>{
 const {frontLabel}=await import("../src/display.ts");
 const t={mode:"Timer",status:"RUNNING"};
 assert.equal(frontLabel(t),"TIMER RUN");
 assert.equal(frontLabel({...t,mode:"Stopwatch"}),"WATCH RUN");
 assert.equal(frontLabel({...t,status:"PAUSED"}),"TIMER PAUSED");
 assert.equal(frontLabel({...t,status:"DONE"}),"TIMER DONE");
 assert.equal(frontLabel({...t,detail:"PAUSE FIRST"}),"PAUSE FIRST");
 assert.equal(frontLabel({...t,editor:"SET SECONDS"}),"SET SECONDS");
 assert.equal(frontLabel({...t,mode:"Clock",frontDate:true,date:"06.12.2026"}),"06.12.2026");
 assert.equal(frontLabel({...t,mode:"Clock",frontDate:true,status:"TIME CHECK",date:"06.12.2026"}),"TIME CHECK");
});

test("clock minute and hour flap exposes the new bottom while seconds snap",()=>{
 const f=new Flipper(),key="Clock|classic|changed|normal|seconds";
 f.update("09:59:59",key,"changed","normal",0,true);
 assert.equal(f.update("10:00:00",key,"changed","normal",1000,true),true);
 const opened=f.frame(1080);
 assert.equal(opened.digits,"10:00:00");assert.equal(opened.from,"09:59:59");
 assert.deepEqual(opened.phases,[5,5,0,5,5,0,0,0]);
 assert.deepEqual(f.frame(1250).phases,[6,6,0,6,6,0,0,0]);
 assert.deepEqual(f.frame(1420).phases,[0,0,0,0,0,0,0,0]);
 const rows=value=>{const e=render({mode:"Clock",value,theme:"classic",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""})[0];return e.data.split("\n").slice(-16);};
 const a=rows(opened),old=rows({digits:"09:59:59",phases:[],moving:false}),end=rows(f.frame(1420));
 for(let y=0;y<16;y++)assert.equal(a[y].slice(48),end[y].slice(48),"seconds are pixel-exact through the flap");
 for(let y=1;y<8;y++)assert.equal(a[y].slice(1,46),old[y].slice(1,46),"top is old at the hinge");
 for(let y=10;y<15;y++)assert.equal(a[y].slice(1,46),end[y].slice(1,46),"bottom is new at the hinge");
 f.update("10:00:01",key,"off","normal",2000,true);
 assert.equal(f.frame(2000).moving,false);
});

test("board and roll styles never animate the seconds at a clock boundary",()=>{
 for(const style of ["changed","board","roll"]){
  const model=new Flipper(),key="Clock|"+style+"|seconds";
  model.update("12:09:59",key,style,"normal",0,true);
  model.update("12:10:00",key,style,"normal",1000,true);
  for(const ms of [1000,1120,1260,1419]){
   const f=model.frame(ms);
   assert.equal(f.digits.slice(-2),"00");assert.deepEqual(f.phases.slice(-2),[0,0]);
  }
 }
});

test("late whole-second HTTP replies do not rewind the millisecond clock face",()=>{
 const c=new WallClock();
 c.sync({epoch:100000,offset:60},0);
 assert.equal(c.clockLocal(115120).second,55);
 c.sync({epoch:114000,offset:60},15070);
 assert.equal(c.clockLocal(115120).second,55);
 assert.equal(c.clockLocal(116030).second,56);
 const initial=c.clockLocal(116030);
 c.sync({epoch:116000,offset:120},15980);
 assert.equal(c.clockLocal(116030).hour,(initial.hour+1)%24);
});

test("Graphite flips both digits of the changing pair, leaving hours still and seconds on rear",()=>{
 const f=new Flipper(),key="Clock|graphite|changed|normal|seconds";
 f.update("01:48:59",key,"changed","normal",0,true);f.update("01:49:00",key,"changed","normal",1000,true);
 const scene={mode:"Clock",theme:"graphite",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
 const frame=render({...scene,value:f.frame(1260)});
 const part=(element,x,w)=>element.data.split("\n").slice(-16).map(s=>s.slice(x,x+w));
 const settled=render({...scene,value:f.frame(1500)});
 assert.deepEqual(part(frame[0],4,31),part(settled[0],4,31));
 assert.notDeepEqual(part(frame[0],42,8),part(settled[0],42,8),"the unchanged 4 folds with the 9");
 assert.deepEqual(frame.filter(e=>e.id.startsWith("rear-glyph-")).slice(0,5).map(e=>e.path),["0","1","colon","4","9"].map(c=>"images/rear-"+c+".png"));
 assert.equal(frame.find(e=>e.id==="rear-seconds").text,"00");
 assert.equal(frame.find(e=>e.id==="rear-seconds-label").text,"SEC");
 assert.equal(settled[0].data,render({...scene,value:{digits:"01:49:28",phases:[],moving:false}})[0].data);
});

test("the painted Graphite face uniquely identifies every minute in both time formats",()=>{
 const scene={mode:"Clock",theme:"graphite",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
 for(const hour12 of [false,true]){
  const seen=new Map();
  for(let m=0;m<1440;m++){
   const h=Math.floor(m/60),hh=hour12?(h%12||12):h;
   const digits=String(hh).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
   const period=hour12?(h>=12?"PM":"AM"):"";
   const key=render({...scene,period,value:{digits,phases:[],moving:false}})[0].data;
   assert.ok(!seen.has(key),digits+" "+period+" collides with "+seen.get(key));
   seen.set(key,digits+" "+period);
  }
  assert.equal(seen.size,1440);
 }
});

test("the 4 shows its entire crossbar one pixel above the hinge",()=>{
 const value={digits:"04:44:00",phases:[],moving:false};
 const scene={mode:"Clock",theme:"graphite",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
 const rows=render({...scene,value})[0].data.split("\n").slice(-16);
 for(const x of [22,43,56])assert.equal(rows[7].slice(x,x+7),"6666666");
});

test("Ivory's 60 direct readings are distinct; Night Station keeps a quiet front",()=>{
 const scene={mode:"Clock",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
 for(const [theme,total] of [["ivory",60],["night",1]]){
  const outputs=new Set();
  for(let second=0;second<60;second++){
   const digits="01:49:"+String(second).padStart(2,"0");
   const e=render({...scene,theme,frontSeconds:theme==="ivory",value:{digits,phases:[],moving:false}});
   outputs.add(e[0].data);
   assert.equal(e.find(x=>x.id==="rear-seconds").text,digits.slice(-2));
  }
  assert.equal(outputs.size,total);
 }
});

test("Ivory and Night remain unique through all minute readings in 12h and 24h",()=>{
 for(const theme of ["ivory","night"])for(const hour12 of [false,true])for(const showSeconds of [false,true]){
  const outs=new Set();
  for(let m=0;m<1440;m++){
   const h=Math.floor(m/60),hh=hour12?(h%12||12):h;
   const digits=String(hh).padStart(2,"0")+":"+String(m%60).padStart(2,"0")+(showSeconds?":07":"");
   const s={mode:"Clock",theme,period:hour12?(h>=12?"PM":"AM"):"",date:"",day:"",frontDate:false,frontSeconds:showSeconds,status:"",detail:"",footer:"",other:"",value:{digits,phases:[],moving:false}};
   const out=render(s)[0].data;assert.ok(!outs.has(out),theme+" "+digits+" "+s.period);outs.add(out);
  }
  assert.equal(outs.size,1440);
 }
});

test("the Classic full and compact card heights distinguish 0 from 8 and show the 4 crossbar",()=>{
 for(const mode of ["Clock","Timer","Stopwatch"]){
  const scene={mode,theme:"classic",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"",other:""};
  const draw=digits=>render({...scene,value:{digits,phases:[],moving:false}})[0].data;
  assert.notEqual(draw("00:00"),draw("08:08"));
  const four=draw("04:44").split("\n").slice(-16);
  assert.ok(four.slice(0,mode==="Clock"?8:5).some(row=>row.includes(mode==="Clock"?"3333333":"333333")));
 }
});

test("exactly three selectable themes; prior choices map without needing stored edits",()=>{
 assert.deepEqual(faceThemes,["graphite","ivory","night"]);
 for(const [prior,next] of [["classic","graphite"],["station","night"],["color","ivory"]])
  assert.equal(preferences({appearance:{theme:prior}}).theme,next);
 assert.equal(preferences({clock:{seconds_placement:"both"}}).secondsPlacement,"both");
 assert.equal(defaults.secondsPlacement,"rear");
});

test("each face renders all four independent front layouts without touching rear time",()=>{
 const value={digits:"01:49:07",phases:[],moving:false},later={...value,digits:"01:49:08"};
 const d=localTime(Date.UTC(2026,11,6,1,49),0);
 assert.deepEqual(frontDateRows(dateText(d,"DD.MM.YYYY")),["06.12","2026"]);
 assert.deepEqual(frontDateRows(dateText(d,"MM/DD/YY")),["12/06","26"]);
 assert.deepEqual(frontDateRows(dateText(d,"YYYY-MM-DD")),["2026","12-06"]);
 const base={mode:"Clock",period:"AM",date:"06.12.2026",day:"SUN 06 DEC",status:"",detail:"",footer:"",other:""};
 for(const theme of faceThemes){
  const shapes=new Set();
  for(const frontSeconds of [false,true])for(const frontDate of [false,true]){
   const s={...base,theme,frontSeconds,frontDate,value};
   const a=render(s),b=render({...s,value:later});
   assert.equal(a[0].data!==b[0].data,frontSeconds,theme+" front ticking only by choice");
   assert.equal(a.find(e=>e.id==="rear-seconds").text,"07");
   assert.equal(a.find(e=>e.id==="rear-detail").text,"06.12.2026  SUN");
   assert.equal(a[0].data.split("\n").slice(-16).every(l=>l.length===72),true);
   shapes.add(a[0].data);
  }
  assert.equal(shapes.size,4);
 }
});

test("front details render as unlabelled numerals, with taller seconds if alone",()=>{
 const value={digits:"01:49:07",phases:[],moving:false};
 const s={mode:"Clock",period:"",date:"06.12.2026",day:"",status:"",detail:"",footer:"",other:"",value};
 for(const theme of faceThemes){
  const front=(frontSeconds,frontDate)=>render({...s,theme,frontSeconds,frontDate})[0].data.split("\n").slice(-16);
  const ink=theme==="ivory"?"E":"7";
  const digits=front(true,false);
  const date=front(false,true);
  const both=front(true,true);
  const rows=(bitmap)=>bitmap.map((line,y)=>line.slice(52,71).includes(ink)?y:-1).filter(y=>y!==-1);
  assert.deepEqual(rows(digits),[3,4,5,6,7,8,9,10,11,12]);
  assert.deepEqual(rows(date),[2,3,4,5,6,9,10,11,12,13]);
  assert.deepEqual(rows(both),[1,2,3,4,6,7,8,9,11,12,13,14]);
  for(const bitmap of [digits,date,both])assert.ok(bitmap.every(row=>row.length===72));
 }
});

test("unknown saved wall time pauses active timers rather than counting down since 1970",()=>{
 const t=fresh();t.timer=toggle(t.timer,0,true,t.duration);t.watch=toggle(t.watch,0,false);
 const broken=snapshot(t,2400,0);
 const d=restore(broken,3000,Date.UTC(2026,11,6));
 assert.equal(d.timings.timer.state,"paused");assert.equal(d.timings.watch.state,"paused");
 assert.equal(d.uncertain,true);assert.equal(d.completed,false);
});

test("instrument rear preserves contextual help instead of hiding feedback",()=>{
 const e=render({mode:"Clock",theme:"graphite",period:"",date:"",day:"",frontDate:false,status:"",detail:"",footer:"TURN FOR TIMER",other:"",value:{digits:"01:49:07",phases:[],moving:false}});
 assert.equal(e.find(x=>x.id==="rear-footer").text,"TURN FOR TIMER");
});

test("an offline completion is reported once after storing the recovered timer",()=>{
 const t=fresh(),epoch=Date.UTC(2026,11,6,9,0);
 setDuration(t,10000,0);t.timer=toggle(t.timer,0,true,t.duration);
 const before=snapshot(t,1000,epoch);
 const expired=restore(before,100,epoch+15000);
 assert.ok(expired.completed);assert.deepEqual(expired.timings.timer,{state:"done",value:0,anchor:100});
 const next=restore(snapshot(expired.timings,200,epoch+15100),100,epoch+25000);
 assert.equal(next.timings.timer.state,"done");assert.equal(next.completed,false);
});

test("every supported date format produces different native front pixels, with or without seconds",()=>{
 const d=localTime(Date.UTC(2026,11,6,1,49),0);
 const value={digits:"01:49:07",phases:[],moving:false};
 for(const theme of faceThemes)for(const frontSeconds of [false,true]){
  const images=new Set();
  for(const format of dateFormats){
   const date=dateText(d,format),rows=frontDateRows(date);
   assert.ok(rows);
   // No digits are removed when a separator adjacent to the year becomes a line break.
   assert.equal(rows.join("").replace(/\D/g,""),date.replace(/\D/g,""));
   const s={mode:"Clock",period:"",date,day:"",status:"",detail:"",footer:"",other:"",value,theme,frontSeconds,frontDate:true};
   const img=render(s)[0].data;
   assert.ok(!images.has(img),theme+" "+format+" collides with another formatted date");
   images.add(img);
  }
  assert.equal(images.size,dateFormats.length);
 }
});

test("every supported Clock face preserves its fixed regions and face colors during paired flips",()=>{
 const view={mode:"Clock",period:"",date:"06.12.2026",day:"",status:"",detail:"",footer:"",other:""};
 const rows=(s,value)=>render({...s,value})[0].data.split("\n").slice(-16);
 const stable=digits=>({digits,phases:[],moving:false});
 const region=(pixels,pick)=>pixels.map(row=>[...row].filter((_,x)=>pick(x)).join(""));
 for(const theme of faceThemes)for(const style of ["changed","board"])for(const frontSeconds of [false,true])for(const frontDate of [false,true]){
  const scene={...view,theme,frontSeconds,frontDate},compact=frontSeconds||frontDate;
  for(const [old,next] of [["01:48:59","01:49:00"],["09:59:59","10:00:00"],["23:59:59","00:00:00"]]){
   const f=new Flipper(),key="Clock|"+theme+"|"+style+"|normal|seconds";
   f.update(old,key,style,"normal",0,true);f.update(next,key,style,"normal",1000,true);
   const still=rows(scene,stable(next)),oldStill=rows(scene,stable(old));
   const used=new Set([...still.join(""),...oldStill.join("")]);
   const fixed=x=>compact?x>=51||x===24:x===36||x>=69;
   for(const at of [1040,1250]){
    const moving=rows(scene,f.frame(at));
    assert.deepEqual(region(moving,fixed),region(still,fixed),theme+" fixed regions at "+at);
    assert.ok([...moving.join("")].every(c=>used.has(c)),theme+" flashes a new color");
    if(style==="changed"&&old.slice(0,2)===next.slice(0,2)){
     assert.deepEqual(region(moving,x=>x<(compact?24:35)),region(still,x=>x<(compact?24:35)),theme+" stationary hours moved");
    }
   }
   assert.deepEqual(rows(scene,f.frame(1500)),still,theme+" settled frame contains remnants");
  }
 }
});

test("duration fields stop at the ends instead of wrapping to 99 hours",()=>{
 assert.equal(adjustDurationPart(0,0,-1),0);
 assert.equal(adjustDurationPart(99,0,1),99);
 assert.equal(adjustDurationPart(0,1,-29),0);
 assert.equal(adjustDurationPart(58,2,12),59);
 assert.equal(adjustDurationPart(25,1,-2),23);
});

test("timing faces keep the same full-height numbers across ready, run, pause and done",()=>{
 const value={digits:"07:42",phases:[],moving:false}, states=["READY","RUNNING","PAUSED","DONE"];
 for(const theme of faceThemes)for(const mode of ["Timer","Stopwatch"]){
  const frames=states.map(status=>render({mode,theme,period:"",date:"",day:"",frontDate:false,status,detail:"",footer:"",other:"",value})[0].data.split("\n").slice(-16));
  const digits=frames.map(p=>p.map(row=>row.slice(0,58)).join(""));
  assert.equal(new Set(digits).size,1);
  assert.equal(new Set(frames.map(p=>p.map(row=>row.slice(59)).join(""))).size,4);
  assert.ok(frames.every(p=>p.length===16&&p.every(row=>row.length===72)));
 }
});

test("long countdown stays six digits through the hour boundary and zero",()=>{
 assert.equal(durationText(359999000,true,true),"99:59:59");
 assert.equal(durationText(3600000,true,true),"01:00:00");
 assert.equal(durationText(3599000,true,true),"00:59:59");
 assert.equal(durationText(0,true,true),"00:00:00");
 assert.equal(durationText(3599000),"59:59");
 assert.equal(durationText(3600000),"01:00:00");
});

test("all ten numerals remain distinct in each narrow six-digit slot",()=>{
 for(const theme of faceThemes){
  const frames=Array.from({length:10},(_,i)=>{
   const pair=String(i).repeat(2);
   return render({mode:"Timer",theme,period:"",date:"",day:"",frontDate:false,status:"RUNNING",detail:"",footer:"",other:"",value:{digits:[pair,pair,pair].join(":"),phases:[],moving:false}})[0].data.split("\n").slice(-16);
  });
  for(const x of [3,10,22,29,41,48]){
   assert.equal(new Set(frames.map(rows=>rows.map(r=>r.slice(x,x+6)).join(""))).size,10);
  }
 }
});

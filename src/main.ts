import {device} from "@shared/device";
import manifest from "./appmeta/manifest.json";
import {defaults,preferences,quietAt,faceThemes,faceNames,isInstrumentTheme} from "./preferences.ts";
import type {Preferences,Theme} from "./preferences.ts";
import {ElapsedClock,WallClock,parseTimestamp,clockText,dateText,shortDateText,dayMonth,durationText} from "./time.ts";
import {fresh,valueAt,toggle,setDuration,resetWatch,tick,snapshot,restore,presets} from "./timing.ts";
import {Flipper} from "./flip.ts";
import {render} from "./display.ts";
import type {Mode,Scene} from "./display.ts";
const modes:Mode[]=["Clock","Timer","Stopwatch"],themes=faceThemes;
const stateKey="timing-v1";
const cycle=(n:number,d:number,total:number)=>((n+d)%total+total)%total;
type Editor={kind:"theme";index:number}|{kind:"preset";index:number}|{kind:"custom";field:number;parts:number[]};
function main():void{
 const elapsed=new ElapsedClock(),wall=new WallClock(),flip=new Flipper();
 let p:Preferences={...defaults},themeOverride:Theme|undefined;
 let timing=fresh(),mode:Mode="Clock",edit:Editor|undefined;
 let running=true,loaded=false,busy=false,nextTime=0,nextSettings=0,wallReadOk=false;
 let notice="",noticeUntil=0,doneUntil=0,audioBusy=false,audioUntil=0,audioGeneration=0;
 let drawing=false,pending=false,lastScene="",ack:Record<string,string>={},retryAt=0,drawMs=0;
 let rawSaved:unknown;
 try{const raw=localStorage.getItem(stateKey);rawSaved=raw?JSON.parse(raw):null;}catch{rawSaved=null;}
 const now=()=>elapsed.advance(Date.now());
 const inform=(s:string,n:number)=>{notice=s;noticeUntil=n+2400;};
 function save(n:number){
  if(!loaded)return;
  try{localStorage.setItem(stateKey,JSON.stringify(snapshot(timing,n,wall.now(n)??0)));}catch{inform("SAVE FAILED",n);}
 }
 function allowed(n:number){const d=wall.local(n);return !quietAt(p,d?d.hour*60+d.minute:null);}
 function silence(){
  audioGeneration++;
  if(audioBusy||Date.now()<audioUntil)void device.AudioStop({timeout:500}).catch(()=>undefined);
  audioUntil=0;
 }
 function cue(name:"flip"|"done",n:number){
  if(!running||audioBusy||!allowed(n))return;
  const gen=audioGeneration;audioBusy=true;audioUntil=Date.now()+(name==="done"?900:200);
  void device.AudioPlay({application_name:manifest.id,path:"sounds/"+name+".snd"},{timeout:500}).then(()=>{audioBusy=false;if(!running||gen!==audioGeneration||!allowed(now()))silence();},()=>{audioBusy=false;});
 }
 function load(n:number,epoch:number|null){
  if(loaded)return;
  const restored=restore(rawSaved,n,epoch);timing=restored.timings;rawSaved=null;loaded=true;
  if(restored.completed)inform("TIMER FINISHED",n);
  if(restored.uncertain)inform("RESTORE PAUSED",n);
  // Record the recovered state so the same offline completion isn't repeated.
  if(restored.completed||restored.uncertain)save(n);
 }
 async function poll(){
  if(!running||busy)return;
  const n=now(),work=n>=nextTime?"time":n>=nextSettings?"settings":null;
  if(!work)return;busy=true;
  try{
   if(work==="time"){
    nextTime=n+15000;
    const r=await fetch("http://"+__BUSY_ADDR__+"/api/time",{method:"GET"});
    if(!r.ok)throw Error("time");
    const v=await r.json() as {timestamp?:unknown},sample=parseTimestamp(v.timestamp);
    if(!sample)throw Error("time");
    if(!running)return;
    const at=now();wall.sync(sample,at);wallReadOk=true;load(at,sample.epoch);
   }else{
    nextSettings=n+5000;
    const r=await device.AppsSettingsGet({app_id:manifest.id},{timeout:1600});
    if(!running)return;
    const next=preferences(r.values);
    if(next.theme!==p.theme)themeOverride=undefined;
    if(JSON.stringify(next)!==JSON.stringify(p)){
     const prior=p;p=next;flip.reset();
     if((prior.clicks&&!p.clicks)||(prior.completion&&!p.completion)||!allowed(now()))silence();
    }
   }
  }catch{
   if(running&&work==="time"){const at=now();wallReadOk=false;nextTime=at+3000;load(at,null);}
  }finally{busy=false;if(running)paint();}
 }
 function changeMode(delta:number){mode=modes[cycle(modes.indexOf(mode),delta,modes.length)];edit=undefined;flip.reset();}
 const durationValue=(parts:number[])=>parts[0]*3600+parts[1]*60+parts[2];
 function rearm(ms:number,n:number){
  if(setDuration(timing,ms,n)){save(n);edit=undefined;flip.reset();}
  else inform("PAUSE FIRST",n);
 }
 function processDone(n:number){
  if(!loaded)return;
  const done=tick(timing,n);
  if(done.timerDone){save(n);doneUntil=n+3500;flip.reset();if(p.completion)cue("done",n);}
  if(done.watchDone){save(n);inform("WATCH LIMIT",n);}
 }
 function makeScene(n:number):Scene{
  const current=doneUntil>n?"Timer":mode;
  // Clock cadence comes from the device's millisecond RTC, not HTTP receipt timing.
  // HTTP still supplies the local offset; duration restoration keeps its existing anchor.
  const d=current==="Clock"?(wall.clockLocal(Date.now())??wall.local(n)):wall.local(n);
  let theme=themeOverride??p.theme,value="--:--",period="",date="",shortDate="",day="",status="",detail="",footer="",editor="",field:number|undefined;
  const timer=valueAt(timing.timer,n,true),watch=valueAt(timing.watch,n,false);
  const other=[timing.timer.state==="running"&&current!=="Timer"?"T RUN":"",timing.watch.state==="running"&&current!=="Stopwatch"?"S RUN":""].filter(Boolean).join(" ");
  let hasSeconds=true;
  if(current==="Clock"){
   hasSeconds=p.seconds;
   if(d){
    const t=clockText(d,p);value=t.value;period=t.period;
    if(p.placement!=="off"){date=dateText(d,p.date);shortDate=shortDateText(d,p.date);day=dayMonth(d,p.language);}
   }else value=p.seconds?"--:--:--":"--:--";
   status=wallReadOk?"":d?"TIME CHECK":"SYNC TIME";
   detail=status||date;footer="TURN MODE / OK THEME";
  }else if(current==="Timer"){
   value=durationText(timer,true);status=timing.timer.state.toUpperCase();detail="TIMER "+status;footer="START/PAUSE / OK SET";
  }else{
   value=durationText(watch);status=timing.watch.state.toUpperCase();detail="STOPWATCH "+status;footer=timing.watch.state==="running"?"START PAUSE":"START / OK RESET";
  }
  if(doneUntil>n){value="00:00";status="DONE";detail="TIMER COMPLETE";footer="RETURNING TO VIEW";}
  if(edit?.kind==="theme"&&doneUntil<=n){
   theme=themes[edit.index];editor=faceNames[theme];detail="TEMP THEME PREVIEW";day="OK SELECT / BACK";footer="TURN THEME";
  }else if(edit?.kind==="preset"&&doneUntil<=n){
   const sec=presets[edit.index];value=durationText(sec===undefined?timing.duration:sec*1000,true);
   editor=edit.index===presets.length?"CUSTOM":edit.index===presets.length+1?"RE-ARM":"PRESET "+String(edit.index+1);
   detail=editor;day="TURN / OK SELECT";footer="BACK CANCEL";
  }else if(edit?.kind==="custom"&&doneUntil<=n){
   const sec=durationValue(edit.parts);value=edit.parts.map(x=>String(x).padStart(2,"0")).join(":");
   editor=["SET HOURS","SET MINUTES","SET SECONDS"][edit.field];field=edit.field;
   detail=editor;day=sec===0?"NONZERO REQUIRED":"TURN VALUE / OK NEXT";footer="BACK CANCEL";
  }
  if(noticeUntil>n&&!edit){if(current==="Clock")footer=notice;else detail=notice;}
  if(!loaded){value=p.seconds?"--:--:--":"--:--";status="SYNC TIME";detail="RESTORING STATE";footer="PLEASE WAIT";}
  const style=edit||drawMs>(current==="Clock"?520:380)?"off":current==="Clock"&&isInstrumentTheme(theme)&&p.style==="roll"?"changed":p.style;
  const key=current+"|"+theme+"|"+style+"|"+p.speed+"|"+(hasSeconds?"seconds":"minutes")+"|"+(edit?.kind??"")+"|"+value.length+"|"+(doneUntil>n?"done":"normal");
  const changed=flip.identity===key&&flip.targetValue!==""&&flip.targetValue!==value;
  // Showing each new second outranks decorative intermediate frames.
  const secondOnly=hasSeconds&&flip.targetValue!==""&&flip.targetValue.slice(0,-2)===value.slice(0,-2);
  const major=flip.update(value,key,secondOnly?"off":style,p.speed,n,current==="Clock");
  if(!edit&&changed&&style!=="off"&&p.clicks&&(major||p.secondClicks)&&doneUntil<=n)cue("flip",n);
  return {mode:current,value:flip.frame(n),theme,period,date,day,shortDate,frontSeconds:current==="Clock"&&p.seconds&&p.secondsPlacement==="both",frontDate:current==="Clock"&&p.placement==="both",status,detail,footer,other,editor,field};
 }
 function paint(){
  if(!running)return;
  if(drawing){pending=true;return;}
  if(Date.now()<retryAt)return;
  const scene=makeScene(now()),fingerprint=JSON.stringify(scene);
  if(fingerprint===lastScene)return;
  const elements=render(scene),next:Record<string,string>={};
  const changed=elements.filter(el=>{const s=el.type==="xpmbitmap"?el.data:JSON.stringify(el);next[el.id]=s;return ack[el.id]!==s;});
  if(!changed.length){lastScene=fingerprint;return;}
  drawing=true;pending=false;const start=Date.now();
  void fetch("http://"+__BUSY_ADDR__+"/api/display/draw",{
   method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({application_name:manifest.id,priority:50,elements:changed})
  }).then(r=>{if(!r.ok)throw Error("draw");}).then(()=>{
   ack=next;lastScene=fingerprint;
   const took=Math.max(0,Date.now()-start);drawMs=drawMs?drawMs*0.65+took*0.35:took;
  },()=>{ack={};lastScene="";retryAt=Date.now()+350;}).then(()=>{drawing=false;if(pending&&running)paint();});
 }
 function handle(event:BusyInputEvent){
  if(!running)return;
  const n=now();if(!loaded&&!(event.key==="back"&&event.action==="short"))return;
  processDone(n);
  if(doneUntil>n&&(event.key==="encoder"||event.action==="short")){doneUntil=0;flip.reset();paint();return;}
  if(event.key==="encoder"){
   if(edit?.kind==="theme")edit.index=cycle(edit.index,event.delta,themes.length);
   else if(edit?.kind==="preset")edit.index=cycle(edit.index,event.delta,presets.length+2);
   else if(edit?.kind==="custom"){const i=edit.field;edit.parts[i]=cycle(edit.parts[i],event.delta,i===0?100:60);}
   else changeMode(event.delta);
   paint();return;
  }
  if(event.action!=="short")return;
  if(event.key==="back"){
   if(edit){edit=undefined;flip.reset();paint();return;}
   save(n);running=false;clearInterval(timer);silence();setTimeout(unbind,0);return;
  }
  if(event.key==="start"){
   if(!edit){
    if(mode==="Timer"){timing.timer=toggle(timing.timer,n,true,timing.duration);save(n);}
    else if(mode==="Stopwatch"){timing.watch=toggle(timing.watch,n,false);save(n);}
    else inform("TURN FOR TIMER",n);
   }
  }else if(event.key==="ok"){
   if(edit?.kind==="theme"){themeOverride=themes[edit.index];edit=undefined;flip.reset();}
   else if(edit?.kind==="preset"){
    if(edit.index===presets.length){
     const nSec=Math.round(timing.duration/1000);edit={kind:"custom",field:0,parts:[Math.floor(nSec/3600),Math.floor(nSec/60)%60,nSec%60]};
    }else rearm(edit.index===presets.length+1?timing.duration:presets[edit.index]*1000,n);
   }else if(edit?.kind==="custom"){
    if(edit.field<2)edit.field++;
    else if(durationValue(edit.parts)>0)rearm(durationValue(edit.parts)*1000,n);
    else inform("NONZERO REQUIRED",n);
   }else if(mode==="Clock"){edit={kind:"theme",index:themes.indexOf(themeOverride??p.theme)};}
   else if(mode==="Timer"){
    if(timing.timer.state==="running")inform("PAUSE FIRST",n);
    else{const i=presets.indexOf(Math.round(timing.duration/1000));edit={kind:"preset",index:i<0?presets.length:i};}
   }else if(resetWatch(timing,n))save(n);else inform("PAUSE FIRST",n);
  }
  paint();
 }
 const unbind=listen("input",handle);
 const timer=setInterval(()=>{const n=now();processDone(n);void poll();paint();},100);
 paint();void poll();
}
main();

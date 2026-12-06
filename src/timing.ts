export const MAX_MS=359999000;
export const presets=[60,300,600,900,1500,1800,3600];
export type RunState="ready"|"running"|"paused"|"done";
export type Session={state:RunState;value:number;anchor:number};
export type Timings={timer:Session;watch:Session;duration:number};
export function fresh():Timings{return {timer:{state:"ready",value:1500000,anchor:0},watch:{state:"ready",value:0,anchor:0},duration:1500000};}
const bound=(n:number)=>Math.max(0,Math.min(MAX_MS,n));
export function valueAt(s:Session,now:number,countdown:boolean):number{
 return bound(s.value+(s.state==="running"?(countdown?-1:1)*Math.max(0,now-s.anchor):0));
}
export function toggle(s:Session,now:number,countdown:boolean,duration=0):Session{
 if(s.state==="running"){
  const value=valueAt(s,now,countdown);
  return {state:countdown&&value===0?"done":!countdown&&value===MAX_MS?"done":"paused",value,anchor:now};
 }
 const value=s.state==="done"?(countdown?bound(duration):0):s.value;
 if(countdown&&value===0||!countdown&&value===MAX_MS)return s;
 return {state:"running",value,anchor:now};
}
export function setDuration(t:Timings,ms:number,now:number):boolean{
 if(t.timer.state==="running"||!Number.isFinite(ms)||ms<1000||ms>MAX_MS)return false;
 t.duration=Math.floor(ms/1000)*1000;t.timer={state:"ready",value:t.duration,anchor:now};return true;
}
export function resetWatch(t:Timings,now:number):boolean{
 if(t.watch.state==="running")return false;
 t.watch={state:"ready",value:0,anchor:now};return true;
}
export function tick(t:Timings,now:number):{timerDone:boolean;watchDone:boolean}{
 const timerDone=t.timer.state==="running"&&valueAt(t.timer,now,true)===0;
 const watchDone=t.watch.state==="running"&&valueAt(t.watch,now,false)===MAX_MS;
 if(timerDone)t.timer={state:"done",value:0,anchor:now};
 if(watchDone)t.watch={state:"done",value:MAX_MS,anchor:now};
 return {timerDone,watchDone};
}
export type Snapshot={version:1;epoch:number;duration:number;timer:{state:RunState;value:number};watch:{state:RunState;value:number}};
export function snapshot(t:Timings,now:number,epoch:number):Snapshot{
 return {version:1,epoch,duration:t.duration,timer:{state:t.timer.state,value:valueAt(t.timer,now,true)},watch:{state:t.watch.state,value:valueAt(t.watch,now,false)}};
}
function validNumber(x:unknown,min:number,max:number):x is number{return typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max;}
function validSession(x:unknown):x is Snapshot["timer"]{
 if(!x||typeof x!=="object")return false;
 const s=x as Snapshot["timer"];return ["ready","running","paused","done"].includes(s.state)&&validNumber(s.value,0,MAX_MS);
}
export function restore(raw:unknown,now:number,epoch:number|null):{timings:Timings;completed:boolean;uncertain:boolean}{
 const fallback={timings:fresh(),completed:false,uncertain:false};
 if(!raw||typeof raw!=="object")return fallback;
 const s=raw as Snapshot;
 if(s.version!==1||!validNumber(s.epoch,0,4102444800000)||!validNumber(s.duration,1000,MAX_MS)||!validSession(s.timer)||!validSession(s.watch))return fallback;
 if((s.timer.state==="done"&&s.timer.value!==0)||(s.watch.state==="ready"&&s.watch.value!==0)||(s.watch.state==="done"&&s.watch.value!==MAX_MS)||(s.timer.state==="ready"&&s.timer.value!==s.duration))return fallback;
 // Unknown/backwards time is not evidence that a session elapsed.
 const delta=epoch===null||s.epoch===0?NaN:epoch-s.epoch,usable=Number.isFinite(delta)&&delta>=0&&delta<=366*86400000;
 const active=s.timer.state==="running"||s.watch.state==="running";
 function one(v:Snapshot["timer"],down:boolean):Session{
  if(v.state!=="running")return {state:v.state,value:v.value,anchor:now};
  if(!usable)return {state:"paused",value:v.value,anchor:now};
  const value=bound(v.value+(down?-delta:delta));
  return {state:down?value===0?"done":"running":value===MAX_MS?"done":"running",value,anchor:now};
 }
 const timer=one(s.timer,true),watch=one(s.watch,false);
 return {timings:{duration:s.duration,timer,watch},completed:s.timer.state==="running"&&timer.state==="done",uncertain:active&&!usable};
}

// An end stop is safer than jumping from zero to the maximum on one detent.
export function adjustDurationPart(value:number,field:number,delta:number):number{
 return Math.min(field===0?99:59,Math.max(0,value+delta));
}

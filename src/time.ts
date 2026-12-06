import type {DateFormat,Language,Preferences} from "./preferences.ts";
export const pad=(v:number)=>String(v).padStart(2,"0");
export type TimeSample={epoch:number;offset:number};
export type Local={year:number;month:number;day:number;weekday:number;hour:number;minute:number;second:number};
export function parseTimestamp(x:unknown):TimeSample|null{
 if(typeof x!=="string")return null;
 const m=/^(20\d\d)-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(Z|[+-]\d\d(?::?\d\d)?)$/.exec(x);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number);
 if(mo<1||mo>12||d<1||d>31||h>23||mi>59||s>59)return null;
 const v=Date.UTC(y,mo-1,d,h,mi,s),check=new Date(v);
 if(check.getUTCFullYear()!==y||check.getUTCMonth()!==mo-1||check.getUTCDate()!==d)return null;
 let offset=0;
 if(m[7]!=="Z"){
  const t=m[7].slice(1).replace(":",""),hh=Number(t.slice(0,2)),mm=t.length>2?Number(t.slice(2)):0;
  if(hh>23||mm>59)return null;
  offset=(hh*60+mm)*(m[7][0]==="-"?-1:1);
 }
 return {epoch:v-offset*60000,offset};
}
export function localTime(epoch:number,offset:number):Local{
 const d=new Date(epoch+offset*60000);
 return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),weekday:d.getUTCDay(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds()};
}
// Native timer wake-ups are periodic hints. Accept observed time elapsed,
// not the number of callback invocations. Ignore negative/large discontinuities.
export class ElapsedClock {
 value=0;
 private previous:number|null=null;
 advance(now:number):number{
  if(!Number.isFinite(now))return this.value;
  if(this.previous!==null){const delta=now-this.previous;if(delta>=0&&delta<=300000)this.value+=delta;}
  this.previous=now;return this.value;
 }
}
export class WallClock {
 private sample:TimeSample|null=null;
 private anchor=0;
 clockLocal(deviceEpochMs:number):Local|null{
  return this.sample===null||!Number.isFinite(deviceEpochMs)?null:localTime(deviceEpochMs,this.sample.offset);
 }
 sync(sample:TimeSample,elapsed:number){this.sample=sample;this.anchor=elapsed;}
 now(elapsed:number):number|null{return this.sample===null?null:this.sample.epoch+Math.max(0,elapsed-this.anchor);}
 local(elapsed:number):Local|null{const n=this.now(elapsed);return n===null||!this.sample?null:localTime(n,this.sample.offset);}
}
export function clockText(d:Local,p:Preferences):{value:string;period:string}{
 return {value:pad(p.hour12?d.hour%12||12:d.hour)+":"+pad(d.minute)+(p.seconds?":"+pad(d.second):""),period:p.hour12?(d.hour<12?"AM":"PM"):""};
}
export function dateText(d:Local,format:DateFormat):string{
 return format.replace(/YYYY|YY|DD|MM/g,t=>t==="YYYY"?String(d.year):t==="YY"?pad(d.year%100):t==="DD"?pad(d.day):pad(d.month));
}
// Compact, deliberately ASCII labels for the native pixel font.
const names:Record<Language,{days:string[];months:string[]}>={
 en:{days:["SUN","MON","TUE","WED","THU","FRI","SAT"],months:["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]},
 de:{days:["SO","MO","DI","MI","DO","FR","SA"],months:["JAN","FEB","MAER","APR","MAI","JUN","JUL","AUG","SEP","OKT","NOV","DEZ"]},
 tr:{days:["PAZ","PZT","SAL","CAR","PER","CUM","CMT"],months:["OCA","SUB","MAR","NIS","MAY","HAZ","TEM","AGU","EYL","EKI","KAS","ARA"]},
 fr:{days:["DIM","LUN","MAR","MER","JEU","VEN","SAM"],months:["JAN","FEV","MAR","AVR","MAI","JUN","JUL","AOU","SEP","OCT","NOV","DEC"]},
 es:{days:["DOM","LUN","MAR","MIE","JUE","VIE","SAB"],months:["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"]},
 it:{days:["DOM","LUN","MAR","MER","GIO","VEN","SAB"],months:["GEN","FEB","MAR","APR","MAG","GIU","LUG","AGO","SET","OTT","NOV","DIC"]}
};
export function dayMonth(d:Local,lang:Language):string{return names[lang].days[d.weekday]+" "+pad(d.day)+" "+names[lang].months[d.month-1];}
export function durationText(ms:number,remaining=false,forceHours=false):string{
 const n=Math.max(0,Math.min(359999,remaining?Math.ceil(ms/1000):Math.floor(ms/1000)));
 const mm=pad(Math.floor(n/60)%60),ss=pad(n%60);
 return (n>=3600||forceHours)?pad(Math.floor(n/3600))+":"+mm+":"+ss:mm+":"+ss;
}

// A line break replaces the separator before/after the year. Keep the chosen
// field order and the separator between day and month on the two native rows.
export function frontDateRows(date:string):[string,string]|null{
 const m=/^(\d{2}|\d{4})([.\/ -])(\d{2})\2(\d{2}|\d{4})$/.exec(date);
 if(!m)return null;
 const [,a,sep,b,c]=m;
 return a.length===4?[a,b+sep+c]:[a+sep+b,c];
}

import type {Style,Speed} from "./preferences.ts";
export type FlipFrame={digits:string;phases:number[];moving:boolean;from?:string};
export class Flipper{
 private previous="";
 private target="";
 private begin=0;
 private span=0;
 private mask:boolean[]=[];
 private style:Style="off";
 private lastKey="";
 private minor=false;
 private clockHinge=false;
 get targetValue(){return this.target;}
 get identity(){return this.lastKey;}
 reset(){this.previous=this.target=this.lastKey="";this.span=0;this.mask=[];}
 update(value:string,key:string,style:Style,speed:Speed,now:number,clockFace=false):boolean{
  const freshKey=this.lastKey!==key;
  if(freshKey||!this.target||this.target.length!==value.length){
   this.previous=this.target=value;this.lastKey=key;this.span=0;this.mask=[];this.style=style;return false;
  }
  if(value===this.target)return false;
  const old=this.target;this.previous=old;this.target=value;this.begin=now;this.style=style;
  const digitIndices=Array.from(value).flatMap((c,i)=>/\d/.test(c)?[i]:[]);
  const lastTwo=digitIndices.slice(-2);
  // A value with seconds has a major boundary when the prefix changes.
  // HH:MM Clock (seconds off) treats all digits as major.
  const hasSeconds=key.includes("|seconds");
  const secondsOnly=hasSeconds&&value.slice(0,lastTwo[0])===old.slice(0,lastTwo[0]);
  const major=!secondsOnly;this.minor=secondsOnly;
  this.clockHinge=clockFace&&major&&(style==="changed"||style==="board");
  this.mask=Array.from(value).map((c,i)=>/\d/.test(c)&&!(clockFace&&hasSeconds&&lastTwo.includes(i))&&(c!==old[i]||(style==="board"&&major&&(!hasSeconds||!lastTwo.includes(i)))));
  const speeds={slow:620,normal:420,fast:260};
  this.span=style==="off"?0:secondsOnly?Math.min(240,speeds[speed]):speeds[speed];
  return major;
 }
 frame(now:number):FlipFrame{
  const q=this.span?Math.max(0,Math.min(1,(now-this.begin)/this.span)):1;
  if(q>=1)return {digits:this.target,phases:Array.from(this.target,()=>0),moving:false};
  if(this.clockHinge)return {digits:this.target,from:this.previous,phases:this.mask.map(change=>change?(q<0.44?5:6):0),moving:true};
  const chars=Array.from(this.target),phases=chars.map((_,i)=>this.mask[i]?q<0.24?1:q<0.50?2:q<0.76?3:4:0);
  for(let i=0;i<chars.length;i++)if(this.mask[i]){
   if(this.style==="roll"&&q<0.76&&this.previous[i]!==this.target[i]&&this.span>240)chars[i]=String((Number(this.previous[i])+Math.floor(q*5)+1)%10);
   else if(q<0.5&&!this.minor)chars[i]=this.previous[i];
  }
  return {digits:chars.join(""),phases,moving:true};
 }
}

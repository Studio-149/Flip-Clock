import type {Style,Speed} from "./preferences.ts";
export type FlipFrame={digits:string;phases:number[];moving:boolean;from?:string};
export class Flipper{
 private previous="";
 private target="";
 private begin=0;
 private span=0;
 private mask:boolean[]=[];
 private lastKey="";
 get targetValue(){return this.target;}
 get identity(){return this.lastKey;}
 reset(){this.previous=this.target=this.lastKey="";this.span=0;this.mask=[];}
 update(value:string,key:string,style:Style,speed:Speed,now:number):boolean{
  const freshKey=this.lastKey!==key;
  if(freshKey||!this.target||this.target.length!==value.length){
   this.previous=this.target=value;this.lastKey=key;this.span=0;this.mask=[];return false;
  }
  if(value===this.target)return false;
  const old=this.target;this.previous=old;this.target=value;this.begin=now;
  const digitIndices=Array.from(value).flatMap((c,i)=>/\d/.test(c)?[i]:[]);
  const lastTwo=digitIndices.slice(-2);
  // A value with seconds has a major boundary when the prefix changes.
  // HH:MM Clock (seconds off) treats all digits as major.
  const hasSeconds=key.includes("|seconds");
  const secondsOnly=hasSeconds&&value.slice(0,lastTwo[0])===old.slice(0,lastTwo[0]);
  const major=!secondsOnly;
  this.mask=Array.from(value).map((c,i)=>/\d/.test(c)&&!(hasSeconds&&lastTwo.includes(i))&&(c!==old[i]||style==="board"));
  const speeds={slow:620,normal:420,fast:260};
  this.span=style==="off"||!major?0:speeds[speed];
  return major;
 }
 frame(now:number):FlipFrame{
  const q=this.span?Math.max(0,Math.min(1,(now-this.begin)/this.span)):1;
  if(q>=1)return {digits:this.target,phases:Array.from(this.target,()=>0),moving:false};
  return {digits:this.target,from:this.previous,phases:this.mask.map(change=>change?(q<0.44?5:6):0),moving:true};
 }
}

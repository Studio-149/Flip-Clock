import {Bitmap} from "./pixels.ts";
import type {InstrumentTheme} from "./preferences.ts";
import {frontDateRows} from "./time.ts";
import type {FlipFrame} from "./flip.ts";

// Drawn at the actual seven-pixel width. Tabular figures with rounded shoulders,
// a real leg on the 4, and no seven-segment or scaled-font artifacts.
const type:Record<string,string[]>={
 "0":["0011100","0110110","1100011","1100011","1100011","1100011","1100011","1100011","1100011","0110110","0011100"],
 "1":["0001100","0011100","0111100","0001100","0001100","0001100","0001100","0001100","0001100","0001100","0111110"],
 "2":["0111100","1100110","0000011","0000011","0000110","0001100","0011000","0110000","1100000","1100000","1111111"],
 "3":["0111110","1100011","0000011","0000110","0011100","0000110","0000011","0000011","0000011","1100011","0111110"],
 "4":["0000110","0001110","0011110","0110110","0110110","1111111","1111111","0000110","0000110","0000110","0000110"],
 "5":["1111110","1100000","1100000","1100000","1111100","0000110","0000011","0000011","0000011","1100011","0111110"],
 "6":["0011110","0110000","1100000","1100000","1111100","1100110","1100011","1100011","1100011","0110110","0011100"],
 "7":["1111111","0000011","0000110","0000110","0001100","0001100","0011000","0011000","0110000","0110000","0110000"],
 "8":["0111110","1100011","1100011","1100011","0110110","0011100","0110110","1100011","1100011","1100011","0111110"],
 "9":["0011100","0110110","1100011","1100011","1100011","0110011","0011111","0000011","0000011","0000110","0111100"]
};
// Cabinet, bearing, upper leaf, lower leaf, top edge, lower lip,
// printed top, printed bottom, seam, moving face, its edge and its shaded ink.
export const graphiteColors=[
 "#050708","#514A3C","#373B39","#292D2C","#51554D","#1A1D1D",
 "#F1E5C8","#DDD0B3","#101312","#5C5B4D","#939079","#DCCA9F"
];
export const instrumentColors:Record<InstrumentTheme,string[]> = {
 graphite:graphiteColors,
 ivory:["#090A09","#7F7059","#B8AA90","#A19175","#CEC2AC","#70634E",
        "#24241F","#272620","#625743","#CDC1A7","#E8DABB","#2E2B23",
        "#1B1C19","#5E5B4D","#D6C6A7"],
 night:["#05090A","#526E6D","#263B3D","#1C2C2F","#425C5C","#122023",
        "#EBE5CD","#C9D2C0","#0D1718","#3A5654","#7C9B89","#DCE1C6"]
};
const seam=8;
export type DurationFace={mode:"Timer"|"Stopwatch";state:string;field?:number;preset?:"preset"|"custom"|"last";feedback?:string};
// Reuse the same original tabular face on the rear. Cached opaque tiles send only
// the changed glyph(s) on a tick, instead of a 140 × 30 bitmap per redraw.
const rearGlyphs:Record<string,string>={};
export function rearGlyph(c:string,size:number):string{
 const key=c+size,cached=rearGlyphs[key];if(cached)return cached;
 const b=new Bitmap(size,28);
 const rows=type[c];
 if(rows){
  for(let y=0;y<11;y++)for(let x=0;x<7;x++)if(rows[y][x]==="1"){
   // Scale to 17 × 26; floor both edges to avoid cracks in the rounded shoulders.
   const l=1+Math.floor(x*17/7),t=1+Math.floor(y*26/11);
   b.rect(l,t,1+Math.floor((x+1)*17/7)-l,1+Math.floor((y+1)*26/11)-t,1);
  }
 }else if(c===":"){
  b.rect(3,8,3,3,1);b.rect(3,18,3,3,1);
 }else if(c==="-")b.rect(4,13,11,2,1);
 const xpm=b.xpm(["#000000","#F1F1F1"]);rearGlyphs[key]=xpm;return xpm;
}
export function instrumentFace(frame:FlipFrame,period:string,theme:InstrumentTheme,showSeconds:boolean,date:string,duration?:DurationFace):Bitmap{
 const b=new Bitmap(72,16);
 const seconds=showSeconds?(frame.digits.split(":")[2]??""):"";
 const rows=frontDateRows(date),compact=!!(seconds||rows);
 const panel=(x:number,width:number)=>{
  const end=x+width-1;
  b.rect(x+1,1,width-2,7,2);
  b.rect(x+1,9,width-2,6,3);
  b.rect(x+2,1,width-4,1,4);
  b.rect(x+2,14,width-4,1,5);
  // Fixed end bearings: part of the cabinet, never part of moving artwork.
  b.rect(x,7,1,3,1);b.rect(end,7,1,3,1);
  b.rect(x,seam,width,1,8);
  b.rect(x,seam,1,1,1);b.rect(end,seam,1,1,1);

 };
 const pair=(x:number,begin:number,width:number,digitWidth=7,inset=compact?3:5,stride=compact?10:13)=>{
  const focus=duration?.field===begin/3,dimmed=duration?.field!==undefined&&duration.field<3&&!focus;
  if(theme!=="night")panel(x,width);
  const phase=frame.from&&frame.phases.slice(begin,begin+2).find(n=>n===5||n===6)||0;
  const line=(face:string,y:number,glyphY:number,ink:number)=>{
   const row=glyphY-2;
   if(row<0||row>=11||y===seam)return;
   for(let col=0;col<2;col++){
    const bits=type[face[begin+col]]?.[row]??(row===5?"1111111":"0000000");
    for(let i=0;i<digitWidth;i++)if(bits[Math.floor(i*7/digitWidth)]==="1")b.rect(x+inset+col*stride+i,y,1,1,dimmed?5:ink);
   }
  };
  const top=phase&&frame.from?frame.from:frame.digits;
  for(let y=2;y<seam;y++)line(top,y,y,6);
  for(let y=seam+1;y<=12;y++)line(frame.digits,y,y,7);

  if(phase===5&&frame.from){
   // The whole old leaf lifts, using its own material and ink, not a new accent color.
   b.rect(x+1,9,width-2,2,3);
   b.rect(x+1,10,width-2,1,5);
   line(frame.from,9,10,7);
  }else if(phase===6){
   // The new upper leaf opens above the same stationary hinge.
   const height=4;
   b.rect(x+1,seam-height,width-2,height,2);
   b.rect(x+1,seam-height,width-2,1,4);
   for(let y=1;y<height;y++)line(frame.digits,seam-height+y,2+Math.floor(y*6/height),6);
  }
  if(focus){
   b.rect(x+2,1,width-4,1,6);
   b.rect(x+2,14,width-4,1,7);
  }
 };
 if(duration){
  const long=frame.digits.length===8;
  if(theme==="night")panel(1,56);
  if(long){
   for(let i=0;i<3;i++)pair(1+i*19,i*3,17,6,2,7);
  }else{
   pair(1,0,26,7,4,11);pair(30,3,26,7,4,11);
  }
  for(const x of (long?[18,37]:[28])){
   const mark=theme==="ivory"?14:7;
   b.rect(x,5,1,1,mark);b.rect(x,11,1,1,mark);
  }
  const ink=theme==="ivory"?14:7,dim=theme==="ivory"?13:4;
  b.rect(59,0,13,16,dim);b.rect(60,1,11,14,theme==="ivory"?12:0);
  const title=duration.preset==="custom"?"CUS":duration.preset==="last"?"LST":
   duration.preset==="preset"?"SET":
   duration.field===undefined?(duration.mode==="Timer"?"T":"S"):["HR","MIN","SEC","OK"][duration.field];
  if(title)b.text(title,60+Math.floor((11-(title.length*4-1))/2),2,ink);
  const shape=duration.feedback==="PAUSE FIRST"?["00100","00100","00100","00000","00100"]:
   duration.preset?["10000","11000","11100","11000","10000"]:
   duration.field===3||duration.state==="DONE"?["00001","00001","10010","01100","01000"]:
   duration.field!==undefined?["00100","01110","00000","01110","00100"]:
   duration.state==="RUNNING"?["11000","11110","11111","11110","11000"]:
   duration.state==="PAUSED"?["11011","11011","11011","11011","11011"]:
   ["00100","01010","10001","01010","00100"];
  for(let y=0;y<5;y++)for(let x=0;x<5;x++)if(shape[y][x]==="1")b.rect(63+x,9+y,1,1,ink);
  return b;
 }
 if(theme==="night"){
  panel(1,compact?47:70);
  if(compact){pair(1,0,23);pair(25,3,23);}
  else{pair(4,0,29);pair(38,3,29);}
  if(!period){
   const x=compact?24:35;
   b.rect(x,5,1,1,4);b.rect(x,11,1,1,4);
  }
 }else if(compact){pair(1,0,23);pair(25,3,23);}
 else{pair(4,0,30);pair(38,3,30);}
 if(period){
  const x=compact?48:theme==="night"?34:68;
  const mark=theme==="ivory"?14:7;
  b.text(period[0],x,2,mark);b.text("M",x,9,mark);
 }

 if(compact){
  // Three four-pixel readout rows fit with separation when seconds are enabled.
  // With only the date, two rows use the normal five-pixel face.
  const ink=theme==="ivory"?14:7,dim=theme==="ivory"?13:4;
  b.rect(51,0,21,16,dim);
  b.rect(52,1,19,14,theme==="ivory"?12:0);
  const xFor=(s:string)=>52+Math.floor((19-(s.length*4-1))/2);
  if(seconds&&rows){
   b.micro(seconds,xFor(seconds),1,ink);
   b.rect(54,5,15,1,dim);
   b.micro(rows[0],xFor(rows[0]),6,ink);
   b.micro(rows[1],xFor(rows[1]),11,ink);
  }else if(seconds){
   b.text(seconds,55,3,ink,2);
  }else if(rows){
   b.text(rows[0],xFor(rows[0]),2,ink);
   b.text(rows[1],xFor(rows[1]),9,ink);
  }
 }
 return b;
}

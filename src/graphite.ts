import {Bitmap} from "./pixels.ts";
import type {InstrumentTheme} from "./preferences.ts";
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
const counter:Record<string,string[]> = {
 "0":["111","101","101","101","111"], "1":["010","110","010","010","111"],
 "2":["111","001","111","100","111"], "3":["111","001","111","001","111"],
 "4":["101","101","111","001","001"], "5":["111","100","111","001","111"],
 "6":["111","100","111","101","111"], "7":["111","001","010","010","010"],
 "8":["111","101","111","101","111"], "9":["111","101","111","001","111"]
};


export function instrumentFace(frame:FlipFrame,period:string,theme:InstrumentTheme):Bitmap{
 const b=new Bitmap(72,16);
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
 const pair=(x:number,begin:number,width:number)=>{
  if(theme!=="night")panel(x,width);
  const phase=frame.from&&frame.phases.slice(begin,begin+2).find(n=>n===5||n===6)||0;
  const line=(face:string,y:number,glyphY:number,ink:number)=>{
   const row=glyphY-2;
   if(row<0||row>=11||y===seam)return;
   for(let col=0;col<2;col++){
    const bits=type[face[begin+col]]?.[row]??(row===5?"1111111":"0000000");
    for(let i=0;i<7;i++)if(bits[i]==="1")b.rect(x+(theme==="ivory"?4:5)+col*(theme==="ivory"?10:13)+i,y,1,1,ink);
   }
  };
  const top=phase&&frame.from?frame.from:frame.digits;
  for(let y=2;y<seam;y++)line(top,y,y,6);
  for(let y=seam+1;y<=12;y++)line(frame.digits,y,y,7);

  if(phase===5&&frame.from){
   // Lift the whole old lower leaf. The lit leading edge is continuous across both figures.
   b.rect(x+1,9,width-2,2,9);
   b.rect(x+1,10,width-2,1,10);
   line(frame.from,9,10,11);
  }else if(phase===6){
   // The new upper leaf opens above the same stationary hinge.
   const height=4;
   b.rect(x+1,seam-height,width-2,height,9);
   b.rect(x+1,seam-height,width-2,1,10);
   for(let y=1;y<height;y++)line(frame.digits,seam-height+y,2+Math.floor(y*6/height),11);
  }
 };
 if(theme==="night"){
  panel(1,70);
  pair(4,0,29);pair(38,3,29);
  if(!period){b.rect(35,5,1,1,4);b.rect(35,11,1,1,4);}
 }else if(theme==="ivory"){
  const sec=frame.digits.split(":")[2];
  const pad=sec?0:5;
  pair(1+pad,0,25);pair(29+(sec?0:13),3,25);
  if(sec){
   b.rect(57,4,14,9,13);b.rect(58,5,12,7,12);
   for(let j=0;j<2;j++){
    const rows=counter[sec[j]];
    if(rows)for(let y=0;y<5;y++)for(let i=0;i<3;i++)if(rows[y][i]==="1")b.rect(60+j*4+i,6+y,1,1,14);
   }
  }
 }else{
  pair(4,0,30);pair(38,3,30);
 }
 if(period){
  if(theme==="ivory"){if(frame.digits.split(":")[2]){b.text(period[0],59,0,14);b.text("M",63,0,14);}else{b.text(period[0],33,2,14);b.text("M",33,9,14);}}
  else if(theme==="night"){b.text(period[0],34,0,7);b.text("M",34,10,7);}
  else{b.text(period[0],69,2,7);b.text("M",69,9,7);}
 }
 return b;
}

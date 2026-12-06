import {Bitmap} from "./pixels.ts";
import type {FlipFrame} from "./flip.ts";

const glyph:Record<string,string[]>={"0": ["01110", "11011", "11011", "11011", "11011", "11011", "11011", "11011", "11011", "11011", "01110"], "1": ["00110", "01110", "10110", "00110", "00110", "00110", "00110", "00110", "00110", "00110", "11111"], "2": ["01110", "11011", "00011", "00011", "00110", "01100", "11000", "11000", "11000", "11000", "11111"], "3": ["11110", "00011", "00011", "00011", "00110", "01110", "00011", "00011", "00011", "00011", "11110"], "4": ["00011", "00111", "00111", "01111", "01111", "11011", "11011", "11111", "00011", "00011", "00011"], "5": ["11111", "11000", "11000", "11000", "11110", "00011", "00011", "00011", "00011", "11011", "01110"], "6": ["00111", "01100", "11000", "11000", "11110", "11011", "11011", "11011", "11011", "11011", "01110"], "7": ["11111", "00011", "00011", "00110", "00110", "01100", "01100", "01100", "11000", "11000", "11000"], "8": ["01110", "11011", "11011", "11011", "11011", "01110", "11011", "11011", "11011", "11011", "01110"], "9": ["01110", "11011", "11011", "11011", "11011", "01111", "00011", "00011", "00011", "00110", "11100"]};
export const graphiteColors=["#060708","#454640","#292C2B","#EEE0BC","#D4C5A3","#636258","#1A1D1D","#08090A","#78766A","#222522"];
const split=8;

export function graphiteFace(frame:FlipFrame,period:string):Bitmap{
 const b=new Bitmap(72,16);
 const pair=(x:number,begin:number)=>{
  const w=31, end=x+w-1;
  b.rect(x+1,0,w-2,16,6);b.rect(x,2,w,12,6);
  b.rect(x+1,1,w-2,7,1);b.rect(x+1,9,w-2,6,2);
  b.rect(x+2,1,w-4,1,5);b.rect(x+2,14,w-4,1,9);
  const phase=frame.from&&frame.phases.slice(begin,begin+2).find(n=>n===5||n===6)||0;
  const line=(face:string,screenY:number,sourceY:number,ink:number)=>{
   const row=sourceY-3;
   if(row<0||row>=11||screenY===split)return;
   for(let col=0;col<2;col++){
    const bits=glyph[face[begin+col]]?.[row]??(row===5?"11111":"00000");
    for(let i=0;i<8;i++)if(bits[Math.floor(i*5/8)]==="1")b.rect(x+5+col*13+i,screenY,1,1,ink);
   }
  };
  const top=phase&&frame.from?frame.from:frame.digits;
  for(let y=3;y<split;y++)line(top,y,y,3);
  for(let y=split+1;y<=13;y++)line(frame.digits,y,y,4);
  if(phase===5&&frame.from){
   b.rect(x+1,9,w-2,1,2);
   line(frame.from,9,13,4);
  }else if(phase===6){
   const keep=4;
   b.rect(x+1,split-keep,w-2,keep,1);
   for(let y=0;y<keep;y++)line(frame.digits,split-keep+y,1+Math.floor(y*7/keep),3);
  }
  b.rect(x,split,w,1,7);b.rect(x,split,1,1,8);b.rect(end,split,1,1,8);
 };
 pair(4,0);pair(37,3);
 if(period){b.text(period[0],69,2,4);b.text("M",69,9,4);}
 return b;
}

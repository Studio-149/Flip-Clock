import {Bitmap} from "./pixels.ts";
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
const seam=8;

export function graphiteFace(frame:FlipFrame,period:string):Bitmap{
 const b=new Bitmap(72,16);
 const pair=(x:number,begin:number)=>{
  const width=30,end=x+width-1;
  b.rect(x+1,1,width-2,7,2);
  b.rect(x+1,9,width-2,6,3);
  b.rect(x+2,1,width-4,1,4);
  b.rect(x+2,14,width-4,1,5);
  // Fixed end bearings: part of the cabinet, never part of moving artwork.
  b.rect(x,7,1,3,1);b.rect(end,7,1,3,1);
  b.rect(x,seam,width,1,8);
  b.rect(x,seam,1,1,1);b.rect(end,seam,1,1,1);

  const phase=frame.from&&frame.phases.slice(begin,begin+2).find(n=>n===5||n===6)||0;
  const line=(face:string,y:number,glyphY:number,ink:number)=>{
   const row=glyphY-2;
   if(row<0||row>=11||y===seam)return;
   for(let col=0;col<2;col++){
    const bits=type[face[begin+col]]?.[row]??(row===5?"1111111":"0000000");
    for(let i=0;i<7;i++)if(bits[i]==="1")b.rect(x+5+col*13+i,y,1,1,ink);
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
 pair(4,0);pair(38,3);
 if(period){b.text(period[0],69,2,7);b.text("M",69,9,7);}
 return b;
}

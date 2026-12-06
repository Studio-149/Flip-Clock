// Original 5x7 digits and 3x5 compact Latin labels. No external font assets.
const numerals:Record<string,string[]>={
 "0":["01110","11011","11011","11011","11011","11011","01110"],
 "1":["00100","01100","00100","00100","00100","00100","01110"],
 "2":["01110","11011","00011","00110","01100","11000","11111"],
 "3":["11110","00011","00011","01110","00011","00011","11110"],
 "4":["11011","11011","11111","11111","00011","00011","00011"],
 "5":["11111","11000","11000","11110","00011","00011","11110"],
 "6":["01110","11000","11000","11110","11011","11011","01110"],
 "7":["11111","00011","00011","00110","00110","01100","01100"],
 "8":["01110","11011","11111","01110","11111","11011","01110"],
 "9":["01110","11011","11011","01111","00011","00011","01110"],
 "-":["00000","00000","00000","11111","00000","00000","00000"]
};
const mini:Record<string,string>={
 A:"25755",B:"65656",C:"34443",D:"65556",E:"74647",F:"74644",G:"34753",H:"55755",I:"72227",J:"11153",K:"55655",L:"44447",M:"77555",N:"57775",O:"25552",P:"65644",Q:"25573",R:"65655",S:"34216",T:"72222",U:"55557",V:"55552",W:"55577",X:"55255",Y:"55222",Z:"71247",
 "0":"75557","1":"26227","2":"71247","3":"71217","4":"55711","5":"74617","6":"74657","7":"71111","8":"75757","9":"75717",
 " ":"00000","-":"00700",".":"00002",":":"02020","/":"11244","?":"71202","!":"22202","+":"02720",">":"42124","<":"12421"
};
// Compact native readout figures. The 4-pixel height leaves a row between date groups.
const compactDigits:Record<string,string[]> = {
 "0":["111","101","101","111"], "1":["010","110","010","111"],
 "2":["110","001","010","111"], "3":["110","001","011","110"],
 "4":["101","101","111","001"], "5":["111","100","011","110"],
 "6":["011","110","101","111"], "7":["111","001","010","010"],
 "8":["111","101","111","111"], "9":["111","101","111","001"],
 ".":["000","000","000","010"], "-":["000","000","111","000"],
 "/":["001","001","010","100"], " ":["000","000","000","000"],
};
export type Palette=string[];
const symbols="0123456789ABCDEF";
export class Bitmap{
 width:number;height:number;private data:Uint8Array;
 constructor(w:number,h:number){this.width=w;this.height=h;this.data=new Uint8Array(w*h);}
 rect(x:number,y:number,w:number,h:number,c:number){
  for(let yy=Math.max(0,y);yy<Math.min(this.height,y+h);yy++)for(let xx=Math.max(0,x);xx<Math.min(this.width,x+w);xx++)this.data[yy*this.width+xx]=c;
 }
 text(text:string,x:number,y:number,c:number,scale=1){
  for(let n=0;n<text.length;n++){
   const glyph=mini[text[n]]??mini["?"];
   for(let yy=0;yy<5;yy++)for(let xx=0;xx<3;xx++)if(Number(glyph[yy])&(1<<(2-xx)))this.rect(x+(n*4+xx)*scale,y+yy*scale,scale,scale,c);
  }
 }
 micro(text:string,x:number,y:number,ink:number){
  for(let n=0;n<text.length;n++){
   const rows=compactDigits[text[n]]??compactDigits[" "];
   for(let yy=0;yy<4;yy++)for(let xx=0;xx<3;xx++)if(rows[yy][xx]==="1")this.rect(x+n*4+xx,y+yy,1,1,ink);
  }
 }
 // A digit face is drawn from separately transformed upper/lower halves.
 // At rest the one-pixel hinge interrupts the card, not the digit's legibility.
 card(digit:string,x:number,y:number,w:number,h:number,phase:number,secondary:boolean){
  const upper=secondary?5:1,lower=secondary?6:2,mid=Math.floor(h/2);
  this.rect(x,y,w,h,7);this.rect(x+1,y+1,w-2,mid-1,upper);
  this.rect(x+1,y+mid,w-2,h-mid-1,lower);
  // Visible compressed flap near hinge; no subpixel fake resolution.
  if(phase===1||phase===2){
   const keep=phase===1?Math.max(1,Math.floor(mid*0.66)):1;
   this.rect(x+1,y+1,w-2,mid-1,8);
   this.rect(x+1,y+mid-keep,w-2,keep,upper);
  }else if(phase===3||phase===4){
   const keep=phase===3?1:Math.max(1,Math.floor((h-mid)*0.66));
   this.rect(x+1,y+mid,w-2,h-mid-1,8);
   this.rect(x+1,y+mid,w-2,keep,lower);
  }
  const glyph=numerals[digit]??numerals["-"],gh=h-2,gw=Math.min(w-2,Math.max(3,Math.floor(gh*0.76))),gx=x+Math.floor((w-gw)/2),gy=y+1;
  for(let yy=0;yy<gh;yy++){
   let rowY=gy+yy;
   if(rowY<y+mid&&(phase===1||phase===2)){
    const factor=phase===1?0.66:0.18;rowY=y+mid-1-Math.floor((y+mid-1-rowY)*factor);
   }else if(rowY>=y+mid&&(phase===3||phase===4)){
    const factor=phase===3?0.18:0.66;rowY=y+mid+Math.floor((rowY-y-mid)*factor);
   }
   for(let xx=0;xx<gw;xx++)if(glyph[Math.floor(yy*7/gh)][Math.floor(xx*5/gw)]==="1")this.rect(gx+xx,rowY,1,1,3);
  }
  this.rect(x,y+mid,w,1,7);
  this.rect(x,y+mid,1,1,4);this.rect(x+w-1,y+mid,1,1,4);
 }
 // An upward split flap composes two faces around a fixed center seam.
 // At the hinge the old top stays visible and the new bottom is already exposed.
 hinge(from:string,to:string,x:number,y:number,w:number,h:number,phase:number,secondary:boolean){
  if(phase!==5&&phase!==6){this.card(to,x,y,w,h,0,secondary);return;}
  const mid=Math.floor(h/2), upper=secondary?5:1, lower=secondary?6:2;
  const gh=h-2,gw=Math.min(w-2,Math.max(3,Math.floor(gh*0.76))),gx=x+Math.floor((w-gw)/2);
  const old=numerals[from]??numerals["-"], next=numerals[to]??numerals["-"];
  const glyphRow=(glyph:string[],row:number,at:number,color:number)=>{
   const bits=glyph[Math.floor((row-1)*7/gh)];
   for(let xx=0;xx<gw;xx++)if(bits[Math.floor(xx*5/gw)]==="1")this.rect(gx+xx,y+at,1,1,color);
  };
  this.rect(x,y,w,h,7);
  this.rect(x+1,y+1,w-2,mid-1,upper);
  this.rect(x+1,y+mid+1,w-2,h-mid-2,lower);
  for(let r=1;r<mid;r++)glyphRow(old,r,r,3);
  for(let r=mid+1;r<h-1;r++)glyphRow(next,r,r,3);
  if(phase===5){
   this.rect(x+1,y+mid+1,w-2,1,lower);
   glyphRow(old,h-2,mid+1,3);
  }else if(phase===6){
   const keep=Math.max(1,Math.floor((mid-1)*0.63));
   this.rect(x+1,y+mid-keep,w-2,keep,upper);
   for(let r=0;r<keep;r++)glyphRow(next,1+Math.floor(r*(mid-1)/keep),mid-keep+r,3);
  }
  this.rect(x,y+mid,w,1,7);
  this.rect(x,y+mid,1,1,4);this.rect(x+w-1,y+mid,1,1,4);
 }
 xpm(palette:Palette):string{
  const rows:string[]=[];
  for(let y=0;y<this.height;y++){let s="";for(let x=0;x<this.width;x++)s+=symbols[this.data[y*this.width+x]];rows.push(s);}
  return ["! XPM2",this.width+" "+this.height+" "+palette.length+" 1",...palette.map((c,i)=>symbols[i]+" c "+c),...rows].join("\n");
 }
}
export const textWidth=(s:string)=>Math.max(0,s.length*4-1);
export function fit(s:string,width:number):string{return s.slice(0,Math.max(0,Math.floor((width+1)/4)));}

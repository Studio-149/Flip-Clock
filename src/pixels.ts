// Compact Latin labels and numeric readout glyphs. No external font assets.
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
 xpm(palette:Palette):string{
  const rows:string[]=[];
  for(let y=0;y<this.height;y++){let s="";for(let x=0;x<this.width;x++)s+=symbols[this.data[y*this.width+x]];rows.push(s);}
  return ["! XPM2",this.width+" "+this.height+" "+palette.length+" 1",...palette.map((c,i)=>symbols[i]+" c "+c),...rows].join("\n");
 }
}
export const textWidth=(s:string)=>Math.max(0,s.length*4-1);

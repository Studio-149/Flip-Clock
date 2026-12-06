import type {device} from "@shared/device";
import {faceNames,isInstrumentTheme} from "./preferences.ts";
import type {Theme,InstrumentTheme} from "./preferences.ts";
import type {FlipFrame} from "./flip.ts";
import {Bitmap,fit,textWidth} from "./pixels.ts";
import {instrumentFace,instrumentColors} from "./graphite.ts";
export type Mode="Clock"|"Timer"|"Stopwatch";
export type Scene={mode:Mode;value:FlipFrame;theme:Theme;period:string;date:string;day:string;frontSeconds?:boolean;frontDate:boolean;status:string;detail:string;footer:string;other:string;editor?:string;field?:number;feedback?:string;preset?:"preset"|"custom"|"last"};
export type Elements=Parameters<typeof device.DisplayDraw>[0]["elements"];
const colors:Record<Exclude<Theme,InstrumentTheme>,string[]>={
 classic:["#000000","#393A3D","#28292C","#F6E3BF","#D4A45B","#393A3D","#28292C","#141519","#17191C"],
 station:["#000000","#352410","#281C0C","#FFB633","#B97922","#352410","#281C0C","#110B05","#1B1005"],
 color:["#000000","#245357","#183F45","#F6E3BF","#EAB052","#76501E","#513411","#12252B","#142F32"]
};
export function cardLayout(value:string,width:number,period:boolean){
 const count=value.replace(/:/g,"").length,seps=value.length-count,reserve=period?8:0,smallGaps=count-1-seps;
 const tile=Math.max(4,Math.min(width>=120?31:17,Math.floor((width-2-reserve-seps*3-smallGaps)/Math.max(1,count))));
 const actual=count*tile+seps*3+smallGaps+reserve;
 return {tile,start:Math.max(1,Math.floor((width-actual)/2)),count,actual,reserve};
}
function drawCards(b:Bitmap,frame:FlipFrame,period:string,height:number){
 const value=frame.digits,{tile,start}=cardLayout(value,b.width,!!period);
 let x=start,digit=0;
 for(let i=0;i<value.length;i++){
  const c=value[i];
  if(c===":"){
   b.rect(x+1,Math.max(1,Math.floor(height/3)),1,1,3);
   b.rect(x+1,Math.min(height-2,Math.floor(height*2/3)),1,1,3);
   x+=3;continue;
  }
  const phase=frame.phases[i]??0,secondary=Math.floor(digit/2)%2===1;
  if(frame.from&&(phase===5||phase===6))b.hinge(frame.from[i],c,x,0,tile,height,phase,secondary);
  else b.card(c,x,0,tile,height,phase,secondary);
  digit++;x+=tile;
  if(i+1<value.length&&value[i+1]!==":")x++;
 }
 if(period)b.text(period,Math.min(b.width-7,x+1),Math.max(0,height-5),3);
}
export function frontLabel(s:Scene):string{
 if(s.editor)return s.editor;
 if(s.status==="SYNC TIME"||s.status==="TIME CHECK")return s.status;
 if(s.mode==="Clock")return s.frontDate?s.date:"";
 if(s.feedback==="PAUSE FIRST"||s.detail==="PAUSE FIRST")return "PAUSE FIRST";
 const mode=s.mode==="Timer"?"TIMER":"WATCH";
 if(s.status==="RUNNING")return mode+" RUN";
 if(s.status==="PAUSED")return mode+" PAUSED";
 if(s.status==="DONE")return mode+" DONE";
 return mode;
}
export function render(s:Scene):Elements{
 const rich=isInstrumentTheme(s.theme)&&s.mode==="Clock"&&!s.status&&(!s.editor||s.editor===faceNames[s.theme])?s.theme:null;
 const duration=isInstrumentTheme(s.theme)&&s.mode!=="Clock"&&/^\d{2}:\d{2}(?::\d{2})?$/.test(s.value.digits)&&(!s.editor||s.field!==undefined||s.preset)?s.theme:null;
 const face=rich??duration;
 const front=rich?instrumentFace(s.value,s.period,rich,!!s.frontSeconds,s.frontDate?s.date:""):
  duration&&s.mode!=="Clock"?instrumentFace(s.value,"",duration,false,"",{mode:s.mode,state:s.status,field:s.field,preset:s.preset,feedback:s.feedback??s.detail}):new Bitmap(72,16);
 const bottom=frontLabel(s);
 const h=bottom?10:16;
 if(!face)drawCards(front,s.value,s.period,h);
 if(bottom&&!face){
  const v=fit(bottom,70);front.text(v,Math.max(1,Math.floor((72-textWidth(v))/2)),11,s.status==="DONE"?3:4);
 }
 const white="#FFFFFFFF",greyColor="#B8B8B8FF";
 const line=(id:string,text:string,y:number,align:"top_left"|"top_right"="top_left",x=3)=>({type:"text" as const,id,display:"back" as const,text:text.slice(0,32)||" ",font:"small" as const,x,y,align,color:greyColor,z_index:2});
 const lineAt=(id:string,text:string,y:number,align:"top_left"|"top_right"|"top_mid"="top_left",x=3,font:"small"|"bold"|"extra_large"="small",color=greyColor)=>
  ({...line(id,text,y),align,x,font,color});
 const headerWhite="#FFFFFFFF", emphasis="#E6E6E6FF", rule="#343434FF";
 const elements:Elements=[
  {type:"xpmbitmap",id:"front",x:0,y:0,data:front.xpm(face?instrumentColors[face]:colors[isInstrumentTheme(s.theme)?"classic":s.theme]),z_index:0},
  {type:"rectangle",id:"rear-bg",display:"back",x:0,y:0,width:148,height:80,fill:"solid",fill_colors:["#000000FF"],border_width:0,z_index:0}
 ];
 if(!isInstrumentTheme(s.theme)){
  elements.push(
   {...line("rear-cards",s.value.digits+(s.period?" "+s.period:""),19),font:"large",x:4,color:white},
   lineAt("rear-mode",s.mode.toUpperCase(),2,"top_left",3,"bold",headerWhite),
   line("rear-other",s.other,3,"top_right",144),
   line("rear-detail",s.detail||s.date,50),line("rear-day",s.day||s.status,60),line("rear-footer",s.footer,70)
  );
  return elements;
 }
 const picker=s.mode==="Clock"&&s.editor===faceNames[s.theme];
 const clock=s.mode==="Clock";
 const reading=clock?s.value.digits.slice(0,5):s.value.digits;
 const rearSeconds=clock?s.value.digits.split(":")[2]??"":"";
 const side=clock&&(!!s.period||!!rearSeconds);
 const widths=Array.from(reading,c=>c===":"?9:19);
 const mainWidth=widths.reduce((sum,w)=>sum+w,0)+Math.max(0,reading.length-1)*2;
 const groupWidth=mainWidth+(side?34:0);
 let x=Math.floor((148-groupWidth)/2);
 for(let i=0;i<8;i++){
  const w=widths[i]??1,visible=i<reading.length,c=reading[i]??" ";
  const asset=c===":"?"colon":c==="-"?"dash":c===" "?"blank":c;
  elements.push({type:"image",id:"rear-glyph-"+i,display:"back",x:visible?x:0,y:22,path:"images/rear-"+asset+".png",z_index:1});
  if(visible)x+=w+2;
 }
 const sideCenter=x+15;
 const weekday=s.day.split(" ")[0];
 const status=clock?(picker?"":s.status||((s.detail||s.date)+(weekday?"  "+weekday:"")).trim()):
  s.feedback||s.day||s.detail||s.status;
 const action=s.footer.replace("TURN / OK NEXT / BACK CANCEL","TURN / OK NEXT / BACK OUT");
 elements.push(
  lineAt("rear-mode",picker?faceNames[s.theme]:s.mode.toUpperCase(),2,"top_left",3,"bold",headerWhite),
  line("rear-other",picker?"":s.other,3,"top_right",144),
  lineAt("rear-seconds",rearSeconds,rearSeconds&&s.period?25:29,"top_mid",sideCenter,"extra_large",emphasis),
  lineAt("rear-seconds-label",rearSeconds?"SEC":"",rearSeconds&&s.period?40:45,"top_mid",sideCenter,"small"),
  lineAt("rear-period",clock?s.period:"",rearSeconds?15:32,"top_mid",sideCenter,rearSeconds?"small":"bold",emphasis),
  {type:"rectangle",id:"rear-rule",display:"back",x:6,y:55,width:136,height:1,fill:"solid",fill_colors:[rule],border_width:0,z_index:1},
  lineAt("rear-detail",status,59,"top_left",6,s.feedback?"bold":"small",s.feedback?headerWhite:greyColor),
  lineAt("rear-footer",action,70,"top_left",6)
 );
 return elements;
}

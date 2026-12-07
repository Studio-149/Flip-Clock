import type {device} from "@shared/device";
import {faceNames} from "./preferences.ts";
import type {Theme} from "./preferences.ts";
import type {FlipFrame} from "./flip.ts";
import {Bitmap,textWidth} from "./pixels.ts";
import {instrumentFace,instrumentColors} from "./graphite.ts";
export type Mode="Clock"|"Timer"|"Stopwatch";
export type Scene={mode:Mode;value:FlipFrame;theme:Theme;period:string;date:string;day:string;frontSeconds?:boolean;frontDate:boolean;status:string;detail:string;footer:string;other:string;editor?:string;field?:number;feedback?:string;preset?:"preset"|"custom"|"last"};
export type Elements=Parameters<typeof device.DisplayDraw>[0]["elements"];
function clockStatus(value:string,period:string,status:string,theme:Theme):Bitmap{
 const b=new Bitmap(72,16),ink=theme==="ivory"?14:7;
 const center=(text:string,y:number)=>b.text(text,Math.floor((72-textWidth(text))/2),y,ink);
 center(status,2);
 center(value+(period?" "+period:""),9);
 return b;
}
export function render(s:Scene):Elements{
 const clock=s.mode==="Clock";
 const front=s.mode==="Clock"&&s.status?clockStatus(s.value.digits,s.period,s.status,s.theme):
  s.mode==="Clock"?instrumentFace(s.value,s.period,s.theme,!!s.frontSeconds,s.frontDate?s.date:""):
  instrumentFace(s.value,"",s.theme,false,"",{mode:s.mode,state:s.status,field:s.field,preset:s.preset,feedback:s.feedback??s.detail});
 const greyColor="#B8B8B8FF";
 const line=(id:string,text:string,y:number,align:"top_left"|"top_right"="top_left",x=3)=>({type:"text" as const,id,display:"back" as const,text:text.slice(0,32)||" ",font:"small" as const,x,y,align,color:greyColor,z_index:2});
 const lineAt=(id:string,text:string,y:number,align:"top_left"|"top_right"|"top_mid"="top_left",x=3,font:"small"|"bold"|"extra_large"="small",color=greyColor)=>
  ({...line(id,text,y),align,x,font,color});
 const headerWhite="#FFFFFFFF", emphasis="#E6E6E6FF", rule="#343434FF";
 const elements:Elements=[
  {type:"xpmbitmap",id:"front",x:0,y:0,data:front.xpm(instrumentColors[s.theme]),z_index:0},
  {type:"rectangle",id:"rear-bg",display:"back",x:0,y:0,width:148,height:80,fill:"solid",fill_colors:["#000000FF"],border_width:0,z_index:0}
 ];
 const picker=clock&&s.editor===faceNames[s.theme];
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

import {device} from "@shared/device";
import manifest from "./appmeta/manifest.json";

// Preparation probe, not the clock implementation. Fixed sample time is intentional.
function main():void{
 let stopped=false,drawing=false,pending=false,alternate=false;
 function draw():void{
  if(stopped)return;
  if(drawing){pending=true;return;}
  drawing=true;pending=false;
  const settled=():void=>{drawing=false;if(!stopped&&pending)draw();};
  void device.DisplayDraw({application_name:manifest.id,priority:50,elements:[
   {type:"rectangle",id:"front-bg",x:0,y:0,width:72,height:16,fill:"solid",fill_colors:["#000000FF"],border_width:0,z_index:0},
   {type:"text",id:"front-text",text:alternate?"01:49":"FLIP CLOCK",font:alternate?"bold":"small",x:36,y:8,align:"center",color:"#F5DFC1FF",z_index:1},
   {type:"rectangle",id:"rear-bg",display:"back",x:0,y:0,width:148,height:80,fill:"solid",fill_colors:["#000000FF"],border_width:0,z_index:0},
   {type:"text",id:"rear-head",display:"back",text:"FLIP CLOCK",font:"bold",x:3,y:3,align:"top_left",color:"#FFFFFFFF",z_index:1},
   {type:"text",id:"rear-state",display:"back",text:alternate?"01:49  /  SAMPLE":"DEVELOPMENT PROBE",font:"small",x:3,y:24,align:"top_left",color:"#FFFFFFFF",z_index:1},
   {type:"text",id:"rear-note",display:"back",text:"NOT A LIVE CLOCK",font:"small",x:3,y:40,align:"top_left",color:"#B8B8B8FF",z_index:1},
   {type:"text",id:"rear-help",display:"back",text:"OK TEST / BACK EXIT",font:"small",x:3,y:66,align:"top_left",color:"#B8B8B8FF",z_index:1}
  ]},{timeout:1600}).then(settled,()=>{console.error("Flip Clock probe draw failed");settled();});
 }
 const unbind=listen("input",event=>{
  if(stopped||event.action!=="short")return;
  if(event.key==="ok"){alternate=!alternate;draw();}
  else if(event.key==="back"){stopped=true;pending=false;setTimeout(unbind,0);}
 });
 draw();
}
main();

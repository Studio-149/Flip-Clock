// Original quiet mechanical tick and two-tone completion, raw 44.1 kHz PCM16 mono.
import {mkdirSync,writeFileSync} from "node:fs";
function pcm(duration,fn){const data=new Uint8Array(Math.round(duration*44100)*2);for(let i=0;i<data.length/2;i++){const n=Math.round(Math.max(-1,Math.min(1,fn(i/44100)))*32767);data[i*2]=n&255;data[i*2+1]=n>>8&255;}return data;}
const tick=t=>.15*Math.sin(2*Math.PI*180*t)*Math.exp(-t*82)+.07*Math.sin(2*Math.PI*1290*t)*Math.exp(-t*120);
const done=t=>{const q=t<.14?t:t-.14,env=Math.min(1,q/.008,Math.max(0,.14-q)/.03);return .17*env*Math.sin(2*Math.PI*(t<.14?523.25:783.99)*q);};
const dir="src/resources/sounds";
mkdirSync(dir,{recursive:true});
writeFileSync(dir+"/flip.snd",pcm(.07,tick));
writeFileSync(dir+"/done.snd",pcm(.28,done));

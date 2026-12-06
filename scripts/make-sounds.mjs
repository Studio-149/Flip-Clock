// Original mechanical click and Bahnhof-inspired completion, raw 44.1 kHz PCM16 mono.
import {mkdirSync,writeFileSync} from "node:fs";
import {cueDuration} from "../src/audio.ts";
const rate=44100,tau=2*Math.PI;
function pcm(milliseconds,fn,peakLevel){
 const values=Float64Array.from({length:Math.round(milliseconds*rate/1000)},(_,i)=>fn(i/rate));
 let peak=0;for(const value of values)peak=Math.max(peak,Math.abs(value));
 const gain=peakLevel===undefined?1:peakLevel/peak,data=Buffer.alloc(values.length*2);
 for(let i=0;i<values.length;i++)data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,values[i]*gain))*32767),i*2);
 return data;
}
const click=t=>.15*Math.sin(tau*180*t)*Math.exp(-t*82)+.07*Math.sin(tau*1290*t)*Math.exp(-t*120);
// Original descending four-note announcement, with a round, softly held last tone.
const notes=[[659.255,.08,.54,.88],[523.251,.40,.52,.73],[587.330,.77,.58,.82],[391.995,1.17,1.18,.81]];
const harmonics=[[1,.68,2],[2,.26,3.8],[3,.085,6.3],[4.01,.026,10],[5,.014,14]];
const station=t=>notes.reduce((sum,[hz,start,span,gain])=>{
 const q=t-start;if(q<0||q>=span)return sum;
 const env=Math.min(1,q/.035)*Math.min(1,(span-q)/.125);
 return sum+gain*env*harmonics.reduce((v,[mult,amp,decay])=>v+amp*Math.exp(-q*decay)*Math.sin(tau*hz*mult*q),0);
},0);
const dir="src/resources/sounds";
mkdirSync(dir,{recursive:true});
writeFileSync(dir+"/flip.snd",pcm(cueDuration.flip,click));
writeFileSync(dir+"/done.snd",pcm(cueDuration.done,station,.18));

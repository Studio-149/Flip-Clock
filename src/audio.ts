// Serialize device audio calls; flip clicks can be skipped, a timer completion cannot.
type Cue="flip"|"done";
export const cueDuration={flip:70,done:2460} as const;
export class ClockAudio{
 private pending=false;
 private busy=false;
 private mustStop=false;
 private activeUntil=0;
 private time:()=>number;
 private canPlay:(cue:Cue)=>boolean;
 private play:(cue:Cue)=>Promise<unknown>;
 private stop:()=>Promise<unknown>;
 constructor(time:()=>number,canPlay:(cue:Cue)=>boolean,play:(cue:Cue)=>Promise<unknown>,stop:()=>Promise<unknown>){
  this.time=time;this.canPlay=canPlay;this.play=play;this.stop=stop;
 }
 click():void{
  if(!this.pending&&!this.busy&&this.time()>=this.activeUntil&&this.canPlay("flip"))this.start("flip");
 }
 finish():void{
  if(this.canPlay("done")){this.pending=true;this.update();}
 }
 update():void{
  if(this.pending&&!this.canPlay("done"))this.pending=false;
  if(this.pending&&!this.busy&&this.time()>=this.activeUntil){
   this.pending=false;this.start("done");
  }
 }
 silence():void{
  this.pending=false;
  if(this.busy||this.time()<this.activeUntil){this.mustStop=true;this.flushStop();}
 }
 private flushStop():void{
  if(this.busy||!this.mustStop)return;
  this.mustStop=false;this.busy=true;this.activeUntil=0;
  const settled=()=>{this.busy=false;this.mustStop=false;this.update();};
  void this.stop().then(settled,settled);
 }
 private start(cue:Cue):void{
  this.busy=true;
  const settled=(ok:boolean)=>{
   this.activeUntil=ok?this.time()+cueDuration[cue]+150:0;
   this.busy=false;
   if(!this.canPlay(cue))this.mustStop=true;
   this.flushStop();this.update();
  };
  void this.play(cue).then(()=>settled(true),()=>settled(false));
 }
}

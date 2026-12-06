export type Theme="classic"|"station"|"color"|"graphite"|"ivory"|"night";
export const faceThemes:Theme[]=["graphite","ivory","night"];
export const faceNames:Record<Theme,string>={classic:"CLASSIC",station:"STATION",color:"COLOR",graphite:"GRAPHITE TWIN",ivory:"IVORY COUNTER",night:"NIGHT STATION"};
export type InstrumentTheme="graphite"|"ivory"|"night";
export const isInstrumentTheme=(t:Theme):t is InstrumentTheme=>t==="graphite"||t==="ivory"||t==="night";
export type Style="changed"|"board"|"roll"|"off";
export type Speed="slow"|"normal"|"fast";
export type Placement="off"|"rear"|"both";
export type Language="en"|"de"|"tr"|"fr"|"es"|"it";
export const dateFormats=["DD.MM.YYYY","DD/MM/YYYY","MM/DD/YYYY","MM/DD/YY","DD/MM/YY","YYYY-MM-DD","DD MM YYYY","MM DD YYYY","MM DD YY"] as const;
export type DateFormat=typeof dateFormats[number];
export type Preferences={theme:Theme;style:Style;speed:Speed;hour12:boolean;seconds:boolean;secondsPlacement:"rear"|"both";placement:Placement;date:DateFormat;language:Language;clicks:boolean;secondClicks:boolean;completion:boolean;quiet:boolean;quietStart:number;quietEnd:number};
export const defaults:Preferences={theme:"graphite",style:"changed",speed:"normal",hour12:false,seconds:true,secondsPlacement:"rear",placement:"rear",date:"DD.MM.YYYY",language:"en",clicks:false,secondClicks:false,completion:false,quiet:true,quietStart:22*60,quietEnd:7*60};
const obj=(x:unknown):Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const pick=<T extends string>(x:unknown,options:readonly T[],d:T):T=>typeof x==="string"&&options.includes(x as T)?x as T:d;
const bool=(x:unknown,d:boolean)=>typeof x==="boolean"?x:d;
function minutes(x:unknown,d:number):number{
 if(typeof x!=="string")return d;
 const m=/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(x);
 return m?Number(m[1])*60+Number(m[2]):d;
}
export function preferences(raw:unknown):Preferences{
 const r=obj(raw),a=obj(r.appearance),c=obj(r.clock),an=obj(r.animation),s=obj(r.sound);
 return {theme:pick(a.theme,faceThemes,a.theme==="color"?"ivory":a.theme==="station"?"night":"graphite"),style:pick(an.style,["changed","board","roll","off"],"changed"),speed:pick(an.speed,["slow","normal","fast"],"normal"),
 hour12:c.time_format==="12h",seconds:bool(c.show_seconds,true),secondsPlacement:pick(c.seconds_placement,["rear","both"],"rear"),placement:pick(c.date_placement,["off","rear","both"],"rear"),date:pick(c.date_format,dateFormats,"DD.MM.YYYY"),language:pick(c.date_language,["en","de","tr","fr","es","it"],"en"),
 clicks:bool(s.clicks,false),secondClicks:bool(s.second_clicks,false),completion:bool(s.completion,false),quiet:bool(s.quiet_hours,true),quietStart:minutes(s.quiet_start,defaults.quietStart),quietEnd:minutes(s.quiet_end,defaults.quietEnd)};
}
export function quietAt(p:Preferences,localMinute:number|null):boolean{
 if(!p.quiet)return false;
 if(localMinute===null||p.quietStart===p.quietEnd)return true;
 return p.quietStart<p.quietEnd?localMinute>=p.quietStart&&localMinute<p.quietEnd:localMinute>=p.quietStart||localMinute<p.quietEnd;
}

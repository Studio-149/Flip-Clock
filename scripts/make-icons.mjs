// Original deterministic 01:49 native icons, no external artwork or dependencies.
import {mkdirSync,writeFileSync} from "node:fs";
import {dirname} from "node:path";
function ascii(s){return Uint8Array.from(Array.from(s,c=>c.charCodeAt(0)));}

function concat(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let o=0;for(const p of parts){a.set(p,o);o+=p.length;}return a;}

function u32(n){return Uint8Array.of(n>>>24,n>>>16&255,n>>>8&255,n&255);}

function crc(a){let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}

function block(type,data){const b=concat([ascii(type),data]);return concat([u32(data.length),b,u32(crc(b))]);}

function zstore(a){const out=[Uint8Array.of(0x78,0x01)];let s1=1,s2=0;for(const b of a){s1=(s1+b)%65521;s2=(s2+s1)%65521;}for(let i=0;i<a.length;i+=65535){const len=Math.min(65535,a.length-i),inv=65535-len;out.push(Uint8Array.of(i+len===a.length?1:0,len&255,len>>>8,inv&255,inv>>>8),a.subarray(i,i+len));}out.push(u32((s2<<16)|s1));return concat(out);}

function png(w,h,p){const data=new Uint8Array(h*(w*4+1));for(let y=0;y<h;y++)data.set(p.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);return concat([Uint8Array.of(137,80,78,71,13,10,26,10),block("IHDR",concat([u32(w),u32(h),Uint8Array.of(8,6,0,0,0)])),block("IDAT",zstore(data)),block("IEND",new Uint8Array())]);}

function pixels(rows,colors){if(rows.some(r=>r.length!==rows.length))throw Error("Non-square icon");return Uint8Array.from(rows.flatMap(row=>Array.from(row).flatMap(c=>{if(!colors[c])throw Error("Missing pixel "+c);return colors[c]})));}

function makeAssets(){
 // Stacked 01 / 49 is deliberate: four legible horizontal digits cannot fit the 8x8 launcher.
 const frontRows=["IIIDDIDT","IDI DIIDT".replace(" ",""),"IIIDDIDT","TTTADTTT","IDIDIIIT","IIIDIIIT","DDIDDDIT","TTTTTTTT"];
 const rearRows=["TIIIDD D DIT".replaceAll(" ","")]; // The larger icon uses original 3x5 numerals.
 const glyph={"0":["111","101","101","101","111"],"1":["010","110","010","010","111"],"4":["101","101","111","001","001"],"9":["111","101","111","001","111"]};
 const pair=(a,b)=>glyph[a].map((r,y)=>"T"+r.replaceAll("1","I").replaceAll("0","D")+"DDD"+glyph[b][y].replaceAll("1","I").replaceAll("0","D")+"T");
 rearRows.splice(0,1,...pair("0","1"),"TTTTTATTTTT",...pair("4","9"));
 const front=pixels(frontRows,{I:[248,226,181,255],D:[18,25,29,255],T:[41,100,103,255],A:[255,190,64,255]});
 const rear=pixels(rearRows,{I:[244,244,244,255],D:[22,22,22,255],T:[100,100,100,255],A:[190,190,190,255]});
 const w=176,h=96,preview=new Uint8Array(w*h*4);
 for(let i=0;i<w*h;i++)preview.set([11,14,20,255],i*4);
 function paste(src,n,x0,y0,scale){for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++)preview.set(src.subarray((y*n+x)*4,(y*n+x)*4+4),((y0+y*scale+dy)*w+x0+x*scale+dx)*4);}
 paste(front,8,12,16,8);paste(rear,11,94,15,6);
 return {"src/appmeta/icon_front_8x8.png":png(8,8,front),"src/appmeta/icon_back_11x11.png":png(11,11,rear),"docs/icon-preview.png":png(w,h,preview)};
}
for(const [path,data] of Object.entries(makeAssets())){mkdirSync(dirname(path),{recursive:true});writeFileSync(path,data);}

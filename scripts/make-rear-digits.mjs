import {mkdirSync,writeFileSync} from "node:fs";
import {deflateSync} from "node:zlib";
import {rearGlyph} from "../src/graphite.ts";
const dir=new URL("../src/resources/images/",import.meta.url);
mkdirSync(dir,{recursive:true});
const crc=buf=>{
 let c=0xffffffff;
 for(const b of buf){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
 return (c^0xffffffff)>>>0;
};
function chunk(tag,data){
 const b=Buffer.alloc(12+data.length);
 b.writeUInt32BE(data.length);b.write(tag,4);data.copy(b,8);
 b.writeUInt32BE(crc(b.subarray(4,b.length-4)),b.length-4);return b;
}
for(const c of "0123456789:- "){
 const key=c===":"?"colon":c==="-"?"dash":c===" "?"blank":c;
 const size=c===":"?9:c===" "?1:19;
 const xpm=rearGlyph(c,size).split("\n");
 const h=Number(xpm[1].split(" ")[1]),pixels=Buffer.alloc((size*3+1)*h);
 for(let y=0;y<h;y++)for(let x=0;x<size;x++)if(xpm[4+y][x]===xpm[3][0]){
  const offset=y*(size*3+1)+x*3+1;pixels.fill(241,offset,offset+3);
 }
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(size,0);hdr.writeUInt32BE(h,4);hdr[8]=8;hdr[9]=2;
 writeFileSync(new URL("rear-"+key+".png",dir),Buffer.concat([Buffer.from("89504e470d0a1a0a","hex"),
  chunk("IHDR",hdr),chunk("IDAT",deflateSync(pixels)),chunk("IEND",Buffer.alloc(0))]));
}

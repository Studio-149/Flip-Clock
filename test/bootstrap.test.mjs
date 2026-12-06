import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const pkg=json("package.json"), lock=json("package-lock.json"), m=json("src/appmeta/manifest.json"),s=json("src/appmeta/settings.json");
test("consistent independent native identity and locked dependencies",()=>{
 assert.equal(m.id,"dev.studio149.flipclock");assert.equal(m.name,"Flip Clock");assert.equal(m.api_version,"27.16.0");
 for(const p of [pkg,lock,lock.packages[""]]){assert.equal(p.name,m.id);assert.equal(p.version,m.version);}
 assert.deepEqual(lock.packages[""].dependencies,pkg.dependencies);assert.deepEqual(lock.packages[""].devDependencies,pkg.devDependencies);
});
test("grouped planned settings and independent format choices",()=>{
 const f=s.fields,c=f.clock.fields,a=f.animation.fields,so=f.sound.fields;
 assert.deepEqual(Object.keys(f),["appearance","clock","animation","sound"]);
 assert.equal(c.show_seconds.default,true);assert.equal(c.time_format.default,"24h");
 assert.deepEqual(c.time_format.options.map(x=>x.value),["24h","12h"]);
 assert.equal(c.date_placement.default,"rear");
 assert.ok(c.date_format.options.some(x=>x.value==="MM/DD/YY"));
 assert.equal(c.date_language.options.length,6);
 assert.deepEqual(f.appearance.fields.theme.options.map(x=>x.value),["classic","station","color","graphite","ivory","night"]);
 assert.deepEqual(a.style.options.map(x=>x.value),["changed","board","roll","off"]);
 for(const k of ["clicks","second_clicks","completion"])assert.equal(so[k].default,false);
});
test("native original launcher PNG dimensions, 8-bit RGBA",()=>{
 for(const [path,size] of [["src/appmeta/icon_front_8x8.png",8],["src/appmeta/icon_back_11x11.png",11]]){
  const b=read(path);
  assert.deepEqual([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);assert.equal(b[24],8);assert.equal(b[25],6);
 }
});

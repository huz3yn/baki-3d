const fs=require("fs");const G="./gba/";
const H=JSON.parse(fs.readFileSync(G+"heights.json"));const R=6378137,out=[];const kx=111320*Math.cos(40.3662*Math.PI/180);
for(const l of fs.readFileSync(G+"odbl.geojsonl","utf8").split("\n")){if(!l)continue;const f=JSON.parse(l);const r=(f.geometry.type=="Polygon"?f.geometry.coordinates[0]:f.geometry.coordinates[0][0]).map(([x,y])=>{const lon=x/R*180/Math.PI,lat=(2*Math.atan(Math.exp(y/R))-Math.PI/2)*180/Math.PI;return[+((lon-49.8352)*kx).toFixed(2),+((lat-40.3662)*111320).toFixed(2)]});
if(Math.hypot(r[0][0],r[0][1])>+(process.argv[3]||800))continue;const p=f.properties,k=String(p.source||"")+String(p.id||"")+String(p.region||"");out.push({src:p.source,id:p.id,h:H[k]?.[0]??null,v:H[k]?.[1]??null,ring:r.slice(0,-1)})}
fs.writeFileSync(process.argv[2],JSON.stringify(out));
const by={};out.forEach(o=>{by[o.src]=(by[o.src]||0)+1});console.log(out.length,by,"with h",out.filter(o=>o.h).length);
const near=out.filter(o=>Math.hypot(...o.ring[0])<260);console.log("inner",near.length,near.reduce((a,o)=>(a[o.src]=(a[o.src]||0)+1,a),{}));
console.log(out.filter(o=>/299418016|152190583|153876698|1311487140|152302601/.test(o.id)).map(o=>[o.id,o.h,o.v]));
const hs=near.map(o=>o.h||0).sort((a,b)=>a-b);console.log("h quantiles",[.05,.25,.5,.75,.95].map(q=>hs[Math.floor(q*hs.length)]));

// packs what the satellite and canopy sources say into data/satellite.json, data/canopy.json and data/coast.json
import fs from 'fs';const P=process.cwd().replaceAll('\\','/')+'/';
const A=JSON.parse(fs.readFileSync('s2aug.json')),O=JSON.parse(fs.readFileSync('s2oct.json')),T=JSON.parse(fs.readFileSync('tops.json'));
const b64=a=>Buffer.from(a).toString('base64'),n=400;const enc=q=>b64(Uint8Array.from(A[q],(v,i)=>Math.min(255,Math.round(Math.sqrt(Math.max(0,(v+O[q][i])/2)/6000)*255))));
const nd=S=>S.B08.map((v,i)=>(v-S.B04[i])/(v+S.B04[i]));const a=nd(A),o=nd(O);
fs.writeFileSync(P+'data/satellite.json',JSON.stringify({about:'Copernicus Sentinel-2 L2A, 22 Aug and 11 Oct 2026, 10 m. rgb = 255*sqrt(reflectance/0.6); ndvi = 255*max of the two dates',n,cell:10,x0:-2000,y1:2000,r:enc('B04'),g:enc('B03'),b:enc('B02'),ndvi:b64(Uint8Array.from(a,(v,i)=>Math.max(0,Math.min(255,Math.round(Math.max(v,o[i])*255)))))}));
fs.writeFileSync(P+'data/canopy.json',JSON.stringify(T.filter(t=>Math.hypot(t[0],t[1])<1960)));
const j=JSON.parse(fs.readFileSync('osm2.json')),xy=p=>[+((p.lon-49.8352)*84818).toFixed(1),+((p.lat-40.3662)*111320).toFixed(1)],W=i=>j.elements.find(e=>e.id===i).geometry.map(xy);
let c=[...W(1528395467),...W(1528410534).slice(1),...W(287035247).slice(1)];const s=c.findIndex(p=>p[0]===77||Math.abs(p[0]-161)<.6&&Math.abs(p[1]+1459)<.6);c=c.slice(s);const e=c.findIndex(p=>p[0]>1890);c=c.slice(0,e+1);c.unshift([170,-1708],[150,-1578]);c.push([2600,900]);
c=c.filter((p,i)=>!i||Math.hypot(p[0]-c[i-1][0],p[1]-c[i-1][1])>4);
const piers=j.elements.filter(e=>e.tags?.man_made==='pier').map(e=>e.geometry.map(xy).slice(0,-1)).filter(r=>r[0][1]>-1600);
const pick=(k,v)=>j.elements.filter(e=>e.type==='way'&&e.tags?.[k]&&v.test(e.tags[k])&&e.geometry?.length>3).map(e=>e.geometry.map(xy).slice(0,-1));
const trees=j.elements.filter(e=>e.type==='node'&&e.tags?.natural==='tree').map(xy);
fs.writeFileSync(P+'data/coast.json',JSON.stringify({about:'OpenStreetMap contributors, ODbL, state of '+j.osm3s.timestamp_osm_base,coast:c,piers,grass:pick('landuse',/^(grass|forest|village_green|flowerbed)$/),pitch:pick('leisure',/^pitch$/),building_site:pick('landuse',/^construction$/),parking:pick('amenity',/^parking$/),trees}));
console.log(c.length,JSON.stringify(c.slice(0,30)),c.slice(-3),piers.length,trees.length);
const parts=j.elements.filter(e=>e.tags?.['building:part']||e.tags?.['roof:shape']||e.tags?.['building:colour']);console.log(parts.map(e=>[e.id,xy(e.geometry[0]).map(Math.round),e.tags['building:part']||'b',e.tags['roof:shape']||'',e.tags['building:colour']||'',e.tags.height||e.tags['building:levels']||'',e.tags.name||''].join('|')).join('\n'));

// tree tops from the canopy height map, greenness and roof colours from Sentinel-2 (22 Aug and 11 Oct 2026)
import fs from 'fs';const P=process.cwd().replaceAll('\\','/')+'/';
const A=JSON.parse(fs.readFileSync('s2aug.json')),O=JSON.parse(fs.readFileSync('s2oct.json')),C=JSON.parse(fs.readFileSync('chm.json')),ch=fs.readFileSync('chm.bin'),city=JSON.parse(fs.readFileSync(P+'public/city.json'));
const sx=(C.b[0]-C.a[0])/(C.w-1),sy=(C.b[1]-C.a[1])/(C.h-1);const W=C.w,H=C.h;
// smooth 3x3, local maxima within a radius that grows with height
const sm=new Float32Array(W*H);for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;sm[k]=(ch[k]*4+(ch[k-1]+ch[k+1]+ch[k-W]+ch[k+W])*2+ch[k-W-1]+ch[k-W+1]+ch[k+W-1]+ch[k+W+1])/16}
const nd=(S,x,y)=>{const f=(x+2000)/10-.5,g=(2000-y)/10-.5,i=Math.floor(f),j=Math.floor(g),u=f-i,v=g-j;const q=(a,b)=>{a=Math.max(0,Math.min(399,a));b=Math.max(0,Math.min(399,b));const n=S.B08[b*400+a],r=S.B04[b*400+a];return (n-r)/(n+r)};return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
const T=[];for(let j=6;j<H-6;j++)for(let i=6;i<W-6;i++){const v=sm[j*W+i];if(v<2.6)continue;const r=v<6?2:v<11?3:4;let ok=true;for(let b=-r;b<=r&&ok;b++)for(let a=-r;a<=r;a++){if(!a&&!b||a*a+b*b>r*r+1)continue;const q=sm[(j+b)*W+i+a];if(q>v||q===v&&(b<0||!b&&a<0)){ok=false;break}}if(ok)T.push([+(C.a[0]+i*sx).toFixed(1),+(C.a[1]+j*sy).toFixed(1),+(v*1.06).toFixed(1)])}
console.log('tops',T.length,'r<1040',T.filter(t=>Math.hypot(t[0],t[1])<1040).length);
const hist={};for(const t of T)if(Math.hypot(t[0],t[1])<1040){const v=Math.max(nd(A,t[0],t[1]),nd(O,t[0],t[1]));hist[(Math.floor(v*20)/20).toFixed(2)]=(hist[(Math.floor(v*20)/20).toFixed(2)]||0)+1}console.log(Object.entries(hist).sort((a,b)=>a[0]-b[0]).join(' | '));
fs.writeFileSync('tops.json',JSON.stringify(T));
// roof colour: mean over pixels whose centre lies inside, weighted by distance from the edge
const inP=(x,y,r)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])k=!k}return k};
const RC=[];city.buildings.forEach((b,bi)=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of b.r){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}let w=0,c=[0,0,0,0];for(let j=Math.floor((2000-y1)/10)-0;j<=Math.floor((2000-y0)/10);j++)for(let i=Math.floor((x0+2000)/10);i<=Math.floor((x1+2000)/10);i++){if(i<0||j<0||i>399||j>399)continue;let n=0;for(let a=.5;a<4;a++)for(let e=.5;e<4;e++)if(inP(-2000+(i+a/4)*10,2000-(j+e/4)*10,b.r))n++;const f=n/16;if(f<.45)continue;const k=j*400+i,g=f**3;w+=g;['B04','B03','B02','B08'].forEach((q,z)=>c[z]+=g*(A[q][k]+O[q][k])/2)}if(w>.35){RC.push([bi,+w.toFixed(1),...c.map(v=>Math.round(v/w))])}});
console.log('roofs',RC.length,'of',city.buildings.length);fs.writeFileSync('roofs.json',JSON.stringify(RC));
const cls={};for(const [bi,w,r,g,b,n] of RC){const L=(r+g+b)/3,k=n/r>1.9?'veg':r/g>1.28&&r/b>1.6?'red':b/r>1.08?'blue/teal':g/r>1.06?'green':L>2300?'white':L>1500?'light':L>900?'mid':'dark';cls[k]=(cls[k]||0)+1}console.log(cls);

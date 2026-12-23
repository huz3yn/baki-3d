// DO NOT RERUN as it is: it finds buildings by their index in an old city.json (3292 buildings) and would attach facts to
// the wrong houses and drop later entries. data/facts-wikidata.json is the edited result; change that file by hand.
import fs from 'fs';const P=process.cwd().replaceAll('\\','/')+'/';
const L=JSON.parse(fs.readFileSync('list.json')),c=JSON.parse(fs.readFileSync(P+'public/city.json')),B=c.buildings;
// i: floors height colour ground-floor windows balconies extras
const R=`0 2 8.5 c8b48a plain arch 0
3 1 7 c9ad7c plain rect 0 st3
6 3 12 d6b26e arch mix .4
8 1 6 c2ab80 plain rect 0 st3
10 1 6 cdb486 plain rect 0 st3 dome
11 2 9.5 cbb896 arch arch .12
12 3 13.5 dcc58c arch mix .15 box.8 tw2.2,3
14 2 8.5 c9a977 plain rect 0 st3
16 1 6 d6bd88 plain arch 0 st3 dome
19 1 7 bda98a plain rect 0 st3
20 1 6 cbb283 plain rect 0 st3
22 3 12 e0cfa6 plain mix .1 pil
24 1 5 b8a486 plain rect 0 st3
25 4 17 cdb98f rust rect .6 pil
26 3 13 dcc89a plain rect .1
28 2 9 c6b596 plain arch 0 st3
29 3 14 dcd0b0 arch mix .15 box.55
30 2 8 bfa878 plain arch 0 pil
32 2 8.5 c0a070 plain rect 0
33 4 17 ccc0a4 shop mix .5 tw2.8,5
34 1 5 c8b48c plain rect 0 st3 dome
38 4 17 dcc68a shop mix .5
39 3 15 d2c4a0 shop rect 0 pil pier
40 4 19 dccba4 rust mix .4 mans gb7,4
43 3 15 b9ad92 rust rect .1 pil
44 4 16 cdb58c arch mix .3 gb8,6
45 2 11 b8a98a rust rect .2 mans gb4,3
47 5 22 cbb49a shop rect .5 st2
48 4 16 c9bfae plain mix .4 gb9,2.5
49 3 13 c4b08a shop mix .3 gb5,2
50 5 21 dfd0a6 rust rect .05 mans pil
51 3 17 e2d8c4 rust arch .2 pil tw3,4
52 4 20 b5a67c shop rect 0 pil
53 3 15 ece5d6 arch arch .25 plaster tw2.6,5
55 3 17 a89470 rust mix .7 pil tw3.4,6
56 3 12 f0e8da shop rect .3 plaster
57 3 13 cbb9a0 rust rect .6
58 1 6 c8bc8c plain arch 0
59 4 19 c5b39c arch arch .15 plaster pier
60 2 11 c9a98a rust mix .4
62 4 18 e0cf9c shop mix .35 gb8,3
64 3 13 d8b878 plain rect .3 box.3
65 2 12 e6ddc8 rust rect .3 red gb6,2.5
67 5 21 d9cfb8 shop rect .3 mans tw3.2,3
68 7 28 d9c29c plain rect .05 pil
69 2 9 c9a574 plain rect .3
70 4 17 9c8a70 plain mix .5
71 3 14 cfae72 rust rect .4 pil gb7,3.5
74 2 9.5 d8be88 plain mix .5 box.3
75 2 9 c8b588 rust arch .05 box.4
76 3 15 d8c49c shop mix .6
77 3 15 d3c08e arch mix .4 gb5,3
78 2 14 cdb384 plain arch .2 red pil
79 3 13 e4d3cd plain rect .15 plaster
80 0 0 b5a58a rust rect .1
81 2 10.5 a8997e rust rect .4 box.35
82 4 18 c9b78a shop rect .3 pil
83 1 6 cf9f80 plain arch 0
84 3 13 d8c6a0 plain rect .1 box.7
85 2 9.5 c0a080 rust arch .15
87 3 15 b8ad94 shop mix .8 pier
88 2 10 b0a48e rust arch .15
89 2 9 c4ad86 rust mix .2
90 3 16 c6b392 rust arch .15 gb4,5
91 2 8.5 c89a5c plain mix .4
93 3 12 bca78c rust rect .2
95 0 0 c98f52 rust rect .1
96 4 17 ddd3b4 plain rect 0 pil pier force
97 2 9 d8d4c4 plain rect .3
98 3 15 c9b68c shop mix .5 pil
101 4 15 b39a68 plain rect .6
103 4 19 cfc6b2 rust mix .15
104 2 9 b08a68 plain rect 0
105 0 0 d8d4cc plain rect 0 plaster
106 2 9.5 d8a860 rust arch .1
107 3 12 c0ae8c plain rect .3
108 1 8 b09070 plain arch 0
109 2 10 a5845e plain arch 0
110 3 13 ddd0b4 plain rect .4 box.3
111 2 9.5 dcc4a0 plain arch .25
112 0 0 b0aa9a shop mix .4
113 1 7 c4a184 plain arch 0
114 3 14 d9c48c arch mix .2 pil gb6,4
115 3 13 d9c9a4 rust rect .55
116 0 0 d0a468 rust rect 0
117 0 0 e6e2da plain rect 0 plaster pil
118 2 10 cdbb94 rust rect .4 pil gb3,1.6
119 0 0 b9ab94 rust mix .1
120 3 17 cbb68c rust mix .6 pil pier tw3.6,1
122 2 11 dcbc7c rust rect 0 pil
123 1 8 8f7f68 rust rect 0 pil gb6,3
124 3 12 cdb78e plain rect .2
125 1 6 d8c6a0 plain arch 0
126 3 14 c2a478 rust rect .5
127 2 10 dcc3a4 rust arch .3
128 5 21 d8c08c shop rect .6
130 0 0 b8b4a8 plain rect 0
131 6 24 6e6862 shop rect .4
133 4 18 c2bdb0 arch mix .4 tw2.8,6
134 5 22 8d8676 shop rect .4 pil plaster
135 3 24 cfa988 plain arch 0 pil force
138 3 14 d0b884 shop rect .35
139 2 11 a98c70 rust arch .3 mans
140 3 15 b39c6c rust mix .8 tw2.6,5
142 3 15 c0b49c shop rect .1
143 6 23 a5a09c shop mix .5 plaster mans
144 2 9.5 c19a5c rust rect .5
145 4 20 c8ccd0 plain rect 0 pil plaster
147 2 10 e0cfa0 plain rect 0
148 5 21 dcc890 rust rect .6 mans
150 0 0 e8e6e2 plain rect 0 pil plaster
152 1 5 c4ac84 plain rect 0 st3 dome
153 4 19 c3ad90 arch mix .35 gb5,2
154 6 26 e8a850 shop rect 0 pil plaster
155 4 19 b9a68c arch mix .35 gb5,2
156 3 18 c8a848 arch arch .1 pil opera
157 4 14 a69478 plain rect .6 box.3
158 3 13 9b8b74 plain rect .6
159 4 18 d8d0c0 rust mix .6 gb5,3
160 2 9 c9bcb4 plain arch 0 plaster
161 3 16 d3c7a4 plain rect 0
163 0 0 c89c64 plain rect 0 plaster
164 2 11 cfb67c shop rect .3 pil gb8,3
165 4 14 b8ac94 rust rect .5 box.4
166 5 22 c4a47c shop mix .4 red gb7,3
167 2 9.5 b89c80 rust rect .05 box.4
168 4 16 a39478 rust mix .7
169 4 18 c9b866 arch lunette .3 pil gb10,3
170 2 12 c8b898 plain rect 0 pil porch gb9,3.5
171 3 17 d8c88c shop mix .5 mans
172 0 0 ece4da plain rect 0 plaster pil
174 6 28 c9b898 rust rect .05 pil gb12,4
175 2 10 c0ab84 rust rect .35
176 0 0 e0963c plain arch 0 plaster pil
177 1 8 d4aa68 rust arch 0
100 1 9 c8ad7c plain arch 0 mosq:cdb78c,20
121 2 11 dcc6a0 plain arch 0 mosq:2e8f62,24
179 2 11 d0b07c plain arch 0 mosq:9fd0b8,26
86 1 7 c2a878 plain rect 0 mosq:c99a45,17
63 1 9 cdb583 plain arch 0 church
66 1 6 ece6da plain rect 0 mirvari`.split('\n').map(l=>l.split(' '));
const A=r=>{let s=0;r.forEach((p,i)=>{const q=r[(i+1)%r.length];s+=p[0]*q[1]-q[0]*p[1]});return Math.abs(s/2)};
const cars=c.roads.filter(r=>r.c&&r.k!=='service'),streets=c.roads.filter(r=>r.k!=='footway'&&r.k!=='path'&&r.k!=='steps'&&r.k!=='cycleway');
const D=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)};
const road=(x,y,rs=streets)=>{let m=1e9;for(const r of rs)for(let i=1;i<r.p.length;i++){const a=r.p[i-1];if(Math.abs(a[0]-x)>250||Math.abs(a[1]-y)>250)continue;m=Math.min(m,D(x,y,a,r.p[i]))}return m};
const corner=r=>{let best,m=1e9;r.forEach((p,i)=>{const a=r[(i+r.length-1)%r.length],b=r[(i+1)%r.length],z=(p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]);const l=Math.hypot(p[0]-a[0],p[1]-a[1])*Math.hypot(b[0]-p[0],b[1]-p[1]);if(z/l<.35)return;let d=1e9;for(const j of c.junctions)d=Math.min(d,Math.hypot(j[0]-p[0],j[1]-p[1]));if(d<m){m=d;best=p}});return best};
const front=r=>{let best,m=-1e9;r.forEach((a,i)=>{const b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<6)return;const q=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=road(...q),s=l-Math.min(60,d)*2.2;if(s>m){m=s;best=q}});return best};
const out=[],log=[];for(const q of R){const i=+q[0],w=L[i],b=B[w.bi],r=b.r,a=A(r);let lv=+q[1],h=+q[2],x=q.slice(7);const force=x.includes('force');
 if(h&&!force){const k=b.h/h;if(k>2.2&&b.h>20){log.push('skip '+i+' '+w.n+' '+b.h+'>'+h);continue}if(a>2500&&(k>1.35||k<.7)){log.push('colour only '+i+' '+w.n+' '+b.h+'/'+h);lv=h=0}}
 const f={at:r[0],n:w.n,...(lv?{lv,h}:{}),c:q[3],gf:q[4],win:q[5],...(+q[6]?{bal:+q[6]}:{}),q:w.id};
 for(const e of x){let m;if(e==='st3')f.style=3;else if(e==='st2')f.style=2;else if(e==='dome')f.dm=1;else if(e==='pil')f.pil=1;else if(e==='pier')f.pier=1;else if(e==='plaster')f.plaster=1;else if(e==='red')f.red=1;else if(e==='mans')f.roof='mansard';else if(m=e.match(/^box(.+)/))f.box=+m[1];else if(m=e.match(/^tw(.+),(.+)/)){const p=corner(r);if(p)f.tower=[[...p,+m[1],+m[2]]]}else if(m=e.match(/^gb(.+),(.+)/)){const p=front(r);if(p)f.gable=[[...p,+m[1],+m[2]]]}else if(e==='porch'){const p=front(r);if(p)f.portico=[p]}else if(m=e.match(/^mosq:(.+),(.+)/)){f.mosq=[m[1],+m[2],...(corner(r)||r[0])]}else if(e==='opera'){f.twin=front(r)}else if(e==='church'){f.church=1}else if(e==='mirvari')f.icon='mirvari'}
 if(f.style===undefined&&b.old)f.style=lv<2&&h<8?3:1;out.push(f);log.push([i,w.n.slice(0,30),b.l+'→'+(lv||'='),b.h+'→'+(h||'='),b.r[0]].join(' '))}
fs.writeFileSync(P+'data/facts-wikidata.json','[\n'+out.map(f=>' '+JSON.stringify(f)).join(',\n')+'\n]\n');console.log(out.length);console.log(log.filter(l=>/^skip|^colour/.test(l)).join('\n'));let ch=0;for(const f of out){const b=B.find(b=>b.r[0]===f.at);if(f.lv&&Math.abs(f.lv-b.l)>=1)ch++}console.log('floor corrections',ch,'mean height change',(out.filter(f=>f.h).reduce((s,f)=>s+Math.abs(f.h-B.find(b=>b.r[0]===f.at).h),0)/out.filter(f=>f.h).length).toFixed(1));
const o=out.find(f=>f.twin);console.log(o,B.find(b=>b.r[0]===o.at).r);

// The teaser's score: 60 s at 96 beats, 24 bars. Only what the city had: gut strings, double pipe, skin drum, bronze trumpet, men's voices.
// node score.mjs OUTDIR   → one stereo stem (float, 48 kHz) for each group
import {writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path';
const S=new URL('../../src/sound/',import.meta.url).href;
const {pluck,pipe,aulos,drum,brass,diatonic:D,chromatic:C}=await import(S+'music-voices.js');
const {chant,speaker}=await import(S+'speech.js');const {dice,buf,add,lp,hp,fade,speed}=await import(S+'dsp.js');
const sr=48000,N=Math.round(61.5*sr),B=.625,out=process.argv[2];mkdirSync(out,{recursive:true});
const stems={};const stem=n=>stems[n]??=[new Float32Array(N),new Float32Array(N)];
const put=(n,x,t,g=1,pan=0)=>{const s=stem(n),a=Math.sqrt(.5-pan/2)*1.414,b=Math.sqrt(.5+pan/2)*1.414;add(s[0],x,t*sr,g*a);add(s[1],x,t*sr,g*b)};
let k=0;const r0=dice('teaser');const R=()=>dice('teaser/'+(k++));
const at=(bar,beat=0)=>(bar*4+beat)*B;
const cache=new Map();
// strings: several takes of each note, never the same twice running
function str(f,hard,len){const key=[f.toFixed(2),Math.round(hard*8),len].join();const c=cache.get(key)??cache.set(key,{x:[],i:0}).get(key);if(c.x.length<3)c.x.push(pluck(sr,R(),f,{hard,len}));return c.x[c.i++%c.x.length]}
const lyre=(t,f,g=.6,{pan=.18,len=1.9,n='lyre'}={})=>put(n,str(f,Math.min(.95,.3+.6*g),len),t+(r0()-.5)*.010,g,pan+(r0()-.5)*.1);
const low=(t,f,g=.8)=>put('bass',str(f,.42,2.6),t,g,-.12);
const skins=[0,1,2,3].map(()=>drum(sr,R())),rims=[0,1,2,3].map(()=>drum(sr,R(),'rim'));let di=0;
const dum=(t,g=.8)=>put('drum',skins[di++%4],t+(r0()-.5)*.006,g,-.05),tek=(t,g=.5)=>put('rim',rims[di++%4],t+(r0()-.5)*.008,g,.3);
// the big drum of the theatre: the same skin, slower
const big=skins.map(x=>speed(x,.52));const boom=(t,g=1)=>{put('boom',big[di++%4],t,g,0);put('boom',speed(skins[di%4],.74),t+.004,g*.5,0)};
const men=Array.from({length:14},(_,i)=>speaker(dice('teaser/man'+i),'man'));
function choir(t,notes,g=1,{effort=.7,n=12,stem:s='choir'}={}){for(let i=0;i<n;i++){const deep=i%3,m=men[i%men.length],line=notes.map(([f,l,v,a=1,c=''])=>{const p=Array.isArray(f)?f[deep%f.length]:f;return [p*(1+(r0()-.5)*.006),l,v,a,c]});put(s,chant(sr,R(),m,line,{effort,wave:.007,slide:.09,late:r0()*.05}),t+(r0()-.5)*.05,g*(.7+.5*r0())/Math.sqrt(n),(i/(n-1)-.5)*1.3)}}
const {e,f,g,a,b,c,d,E}=D;

// ---- 0–10 s: the ground, the lines, the city rises ----
lyre(.0,e/2,.55,{len:3.2,pan:-.1});
for(const [t,p,v] of [[.625,e,.40],[1.25,b,.34],[2.5,a,.52],[3.125,d,.44],[3.4375,b,.40],[3.75,g,.44],[4.375,a,.50]])lyre(t,p,v,{len:3});
low(2.5,a/2,.5);low(5,e/2,.8);low(6.25,e/2,.7);low(7.5,a/2,.9);low(8.75,b/2,.95);
// the wave: eighths from 5, sixteenths from 7.5, always upward
const climb=[e,a,b,E,a,b,E,a*2, f,a,c,f*2,a,c,f*2,a*2];
for(let i=0;i<8;i++)lyre(5+i*B/2,climb[i],.34+.02*i,{pan:(i%2?.35:-.25)});
const climb2=[a,b,d,E,b,d,E,g*2,b,d,E,g*2,d,E,g*2,a*2];
for(let i=0;i<16;i++)lyre(7.5+i*B/4,climb2[i],.38+.028*i,{pan:(i%2?.4:-.3)});
for(let i=0;i<4;i++)dum(5+i*B*1,.28+.08*i);for(let i=0;i<8;i++)dum(7.5+i*B/2,.4+.05*i);for(let i=0;i<8;i++)tek(8.75+i*B/4,.25+.06*i);
choir(5,[[[a,a/1,e],2.5,'u',.35],[[b,g,e],1.25,'o',.6],[[d,b,g],1.27,'A',1]],.75,{effort:.62});

// ---- the ground figure of the lyre, a bar long ----
const figure={a:[a,E,b,a,d,b,g,b],e:[e,b,g,e,b,g,d,b],d:[g,d,b,g,E,d,b,d],f:[f,c,a,f,c,a,E,c]};
function run(bar,ch,g=.45,o={}){figure[ch].forEach((p,i)=>lyre(at(bar,i/2),p,g*(i%4?.78:1.1),{pan:i%2?.34:.02,...o}))}
function root(bar,p,g=.85,also=true){low(at(bar),p/2,g);if(also)low(at(bar,2.5),p/2,g*.62)}
const beatA=(bar,g=1)=>{dum(at(bar),.85*g);tek(at(bar,1),.42*g);dum(at(bar,1.5),.5*g);dum(at(bar,2),.7*g);tek(at(bar,3),.46*g);tek(at(bar,3.5),.3*g)};
const beatB=(bar,g=1)=>{for(let i=0;i<16;i++){const s=[1,0,.35,.4, .7,0,.45,0, .9,.3,.35,.5, .7,0,.5,.45][i];if(!s)continue;(i%4===0||i===10?dum:tek)(at(bar,i/4),s*.8*g)}};

// ---- 10–15 the temple ----
boom(10,1.05);choir(10,[[[a,e,a],2.3,'a',1],[[b,g,d],1.2,'o',.8],[[a,e,a],1.6,'a',.85]],.9,{effort:.8});
put('brass',brass(sr,R(),[[e*2,.55,.7],[a*2,2.0,1]],{bright:.9}),10,.42,.25);put('brass',brass(sr,R(),[[e,.55,.7],[a,2.0,1]],{bright:.8}),10,.38,-.25);
run(4,'a',.52);run(5,'d',.50);root(4,a);root(5,g);beatA(4,.95);beatA(5,.9);boom(12.5,.7);
// ---- 15–20 the maidens: thin, the pipe sings low ----
run(6,'e',.36);run(7,'a',.38);root(6,e,.7);root(7,a,.7);for(const t of [15,17.5])dum(t,.5);for(const t of [16.25,18.75])tek(t,.3);
put('pipe',aulos(sr,R(),[[e*2,1.25,.7],[g*2,.625,.75],[a*2,.625,.8],[b*2,1.25,.85],[a*2,.3125,.7],[g*2,.3125,.7],[a*2,.62,.75]],a),15.0,.30,-.3);
// ---- 20–25 the goddess ----
boom(20,.95);boom(22.5,.8);root(8,f*1,.9);root(9,g*1,.9);run(8,'f',.40);run(9,'d',.42);
choir(20,[[[c,a,f],2.5,'o',.9],[[d,b,g],2.3,'a',1]],.95,{effort:.72,n:14});for(const t of [21.25,23.75])dum(t,.5);
for(let i=0;i<4;i++)tek(23.75+i*B/2,.24+.05*i);
// ---- 25–27.5 the painted room: the lyre alone ----
low(25,a/2,.7);for(const [t,p,v] of [[25,a,.5],[25.3125,E,.38],[25.625,d,.42],[25.9375,b,.40],[26.25,g,.42],[26.5625,b,.36],[26.875,a,.46]])lyre(t,p,v,{len:2.6});
// ---- 27.5–35 the people ----
for(let i=0;i<4;i++)tek(26.875+i*B/4,.25+.09*i);
['a','d','e'].forEach((ch,i)=>{run(11+i,ch,.5);root(11+i,[a,g,e][i],.85);beatA(11+i,.95)});boom(27.5,.75);
// Lykos' five notes, bright, on the pipes
put('pipe',aulos(sr,R(),[[a*2,1.25,.85],[d*2,.625,1],[b*2,.625,.9],[g*2,1.25,.85],[a*2,2.5,.95],[b*2,.4,.8],[g*2,.85,.8]],[[a,2.5,.7],[g,2.5,.7],[e,2.5,.7]]),27.5,.40,-.22);
for(let i=0;i<5;i++)tek(at(13,3)+i*B/5,.25+.06*i);
// ---- 35–37.5 the ship: the sea theme, the stroke ----
root(14,a*1,.9,false);boom(35,.8);dum(36.25,.8);put('pipe',aulos(sr,R(),[[C.E,.85,.9],[C.b*2/2*1,.40,.8],[C.C,.40,.8],[C.b,.85,.9]].map(([p,l,v])=>[p*1,l,v]),a/1),35,.42,-.1);
put('brass',brass(sr,R(),[[e*2,1.1,.8]],{bright:.7}),36.25,.24,.35);run(14,'a',.34);
// ---- 37.5–40 Lykos: five notes, slowly gathering ----
run(15,'d',.36);root(15,g*1,.7);for(let i=0;i<4;i++)dum(at(15,i),.42+.1*i);for(let i=0;i<8;i++)tek(at(15,2)+i*B/4,.16+.055*i);
// ---- 40–52.5 the play ----
const P=[['a',a],['d',g],['a',a],['f',f],['e',e]];
P.forEach(([ch,rt],i)=>{const bar=16+i;run(bar,ch,.56);figure[ch].forEach((p,j)=>lyre(at(bar,j/2+.25),p*2,.24+.03*i,{pan:-.42,n:'high'}));root(bar,rt,1);beatB(bar,.86+.06*i);boom(at(bar),.75+.07*i);low(at(bar,1.5),rt/2,.5)});
put('pipe',aulos(sr,R(),[[a*2,.625,.9],[d*2,.3125,1],[b*2,.3125,.9],[g*2,.625,.9],[a*2,.625,.95],[b*2,.625,.9],[d*2,.625,1],[E*2,1.25,1],
 [E*2,.625,1],[d*2,.3125,.95],[b*2,.3125,.9],[d*2,.625,.95],[b*2,.625,.9],[a*2,.625,.9],[c*2,.625,.95],[a*2,.625,.9],[f*2,.625,.95],[g*2,.625,1],[b*2,.625,1],[d*2,.625,1],[E*2,.6,1]],
 [[a,2.5,.7],[g,2.5,.7],[a,2.5,.7],[f,2.5,.7],[e,2.5,.7]]),40,.40,-.2);
choir(45,[[[a,e,a],2.5,'a',.8],[[c,a,f],2.5,'A',.95],[[d,b,g],1.25,'o',1],[[E,b,e],1.2,'a',1.05]],.95,{effort:.85,n:14});
for(let i=0;i<8;i++)tek(at(20,2)+i*B/4,.35+.07*i);
// ---- 52.5–55 the court: nothing but a heart ----
boom(52.5,.9);dum(53.125,.32);dum(53.75,.5);dum(54.0,.30);
put('string',str(e/2,.3,3.2),53.75,.5,0);
// ---- 55–60 the name ----
boom(55,1.15);boom(55.012,.6);choir(55,[[[a,e,a],3.4,'a',1]],1.0,{effort:.8,n:14});
put('brass',brass(sr,R(),[[a*2,2.2,1]],{bright:.95}),55,.40,.25);put('brass',brass(sr,R(),[[a,2.2,1],[a,.4,.0]],{bright:.85}),55,.40,-.25);
low(55,a/2,1.05);for(const [t,p,v] of [[55,a,.7],[55.0,E,.5],[55.625,d,.52],[56.25,b,.50],[56.875,g,.52],[57.5,a,.60]])lyre(t,p,v,{len:3.2});
low(57.5,a/2,.7);dum(57.5,.45);for(const [t,p,v] of [[57.52,E,.36],[57.56,a*2,.3]])lyre(t,p,v,{len:3.2,pan:-.3});

function wav(ch){const n=ch[0].length,b=Buffer.alloc(44+n*8);b.write('RIFF',0);b.writeUInt32LE(36+n*8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*8,28);b.writeUInt16LE(8,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(n*8,40);for(let i=0;i<n;i++){b.writeFloatLE(ch[0][i],44+i*8);b.writeFloatLE(ch[1][i],48+i*8)}return b}
for(const [n,x] of Object.entries(stems))writeFileSync(join(out,n+'.wav'),wav(x));
console.log(Object.keys(stems).join(' '));

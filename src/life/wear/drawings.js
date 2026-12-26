// His clothes, drawn from the same numbers that dress him: the colour, the
// border, the cut and the mends come out of the catalogue and out of what the
// road has done since. By the hand of the wares on the stalls
// (works-art/wares.js), on the same field of 200 by 160.
// garment(id,{dust,wear,mends,salt,colour}) gives the svg as text.
import {slip} from '../works-art/slip.js';
import {T,S,shape,strokes,pen,dot,strap} from '../works-art/small.js';
import {s,l,ls,m,half,oval,many,E} from '../works-art/wares.js';
import {byId} from './catalogue.js';
const mix=(a,b,t)=>{let o=0;for(const k of [16,8,0])o|=Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t)<<k;return o};
export const hex=c=>'#'+(c>>>0).toString(16).padStart(6,'0').slice(-6);
const light=c=>(((c>>16)&255)*.3+((c>>8)&255)*.59+(c&255)*.11)/255;
const DUST=0xa89a80,GONE=0xb5a893;
/** The colour as it is now: a little of the road over it, and less of the vat in it. */
export const now=(c,q)=>mix(mix(c,GONE,(q.wear??0)*.16),DUST,(q.dust??0)*.34);
const under=c=>hex(mix(c,light(c)>.3?0x2a2018:0x0c0a08,light(c)>.3?.34:.42)),over=c=>hex(mix(c,0xffffff,.22));

const TUNIC=[[20,34,1],[46,22],[66,18,1],[82,28],[100,34],[118,28],[134,18,1],[154,22],[180,34,1],[178,62],[166,82,1],[150,76],[136,84],[146,112],[154,144,1],[126,140],[100,144],[74,140],[46,144,1],[54,112],[64,84],[50,76],[34,82,1],[22,62]];
const SACK=[[14,40,1],[42,26],[70,20,1],[84,29],[100,33],[116,29],[132,20,1],[158,26],[187,40,1],[185,70],[172,90,1],[152,82],[142,88],[150,114],[160,140,1],[130,143],[100,139],[70,144],[40,140,1],[50,112],[58,88],[48,82],[28,90,1],[15,70]];
const EXOMIS=[[40,30,1],[58,20],[74,17,1],[92,40],[118,64],[140,78,1],[142,92],[150,116],[156,143,1],[126,139],[100,143],[72,139],[44,143,1],[54,112],[62,86],[52,74],[38,78,1],[34,52]];
const folds=(g,c,sack)=>ls(g,[[[66,22],[72,50],[78,82]],[[84,32],[90,58],[92,84]],[[134,22],[128,50],[122,82]],[[116,32],[110,58],[108,84]],[[72,98],[66,120],[62,138]],[[86,98],[84,120],[84,138]],[[100,98],[100,138]],[[114,98],[116,120],[116,138]],[[128,98],[134,120],[138,138]]].filter((_,i)=>!sack||i%2===0||i>5),sack?3.2:2.5,c);
/** The band above a hem or along an edge, by its pattern. p: the line it follows, left to right. */
function band(g,p,w,b){
  const c=hex(b.colour),d=hex(b.second??b.colour);strap(g,p,w,c,T.line,1.3);const a=p[0],z=p.at(-1),at=t=>{const k=t*(p.length-1),i=Math.min(p.length-2,Math.floor(k)),f=k-i;return [p[i][0]+(p[i+1][0]-p[i][0])*f,p[i][1]+(p[i+1][1]-p[i][1])*f]},n=Math.max(3,Math.round(Math.hypot(z[0]-a[0],z[1]-a[1])/11));
  if(b.pattern==='lozenge')for(let i=0;i<n;i++){const [x,y]=at((i+.5)/n),r=w*.36;S(g,[[x-r*1.5,y,1],[x,y-r,1],[x+r*1.5,y,1],[x,y+r,1]],d,0)}
  else if(b.pattern==='wave')ls(g,[many(n*2+1,i=>{const [x,y]=at(i/(n*2));return [x,y+(i%2?-1:1)*w*.2]})],w*.24,d,.9,.9);
  else if(b.pattern==='line')l(g,many(7,i=>at(i/6)),w*.26,d,1,1);
}
/** A darn: threads over and under, in a colour that was nearly right. */
const darn=(g,x,y,c,r=9)=>{const k=hex(c);ls(g,many(4,i=>[[x-r,y-r+i*r*.62],[x+r,y-r+i*r*.62+2]]),2.2,k,.9,.9);ls(g,many(4,i=>[[x-r+i*r*.62,y-r-1],[x-r+i*r*.62+1,y+r-2]]),1.7,k,.8,.8)};
const patch=(g,p,c)=>{s(g,p,hex(c),2);const [a,b,d,e]=p;const seam=[[a,b],[b,d],[d,e],[e,a]];for(const [u,v] of seam)ls(g,many(4,i=>{const t=(i+.5)/4,x=u[0]+(v[0]-u[0])*t,y=u[1]+(v[1]-u[1])*t,L=Math.hypot(v[0]-u[0],v[1]-u[1]),nx=(v[1]-u[1])/L*3.6,ny=-(v[0]-u[0])/L*3.6;return [[x-nx,y-ny],[x+nx,y+ny]]}),1.7,T.slip,.9,.9)};
const frays=(g,y,c,x0,x1,n)=>ls(g,many(n,i=>{const x=x0+(x1-x0)*i/(n-1);return [[x,y-1],[x+(i%3-1)*2,y+6+i%2*3]]}),1.9,c,.9,.3);
const inside=(g,p,f)=>{g.save();g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();f();g.restore()};
/** Dust climbs from the hem. */
const dusty=(g,p,q,y)=>{const d=q.dust??0;if(d<.2)return;inside(g,p,()=>{g.save();g.globalAlpha=Math.min(.6,d*.75);for(let i=0;i<3;i++)S(g,[[0,y-(d*46+6)*(1-i*.3)+i%2*3],[60,y-(d*40+4)*(1-i*.3)],[120,y-(d*50+6)*(1-i*.3)],[200,y-(d*42+4)*(1-i*.3)],[200,170],[0,170]],hex(DUST),0);g.restore()})};
const salty=(g,q,y)=>{if((q.salt??0)<.2)return;g.save();g.globalAlpha=Math.min(.85,q.salt);l(g,[[48,y],[74,y-5],[100,y],[126,y-3],[152,y-1]],2.6,'#e8e2d2',.6,.4);g.restore()};

function tunic(g,k,q){
  const c=now(k.colour,q),sack=k.cut==='sack',ex=k.cut==='exomis',P=sack?SACK:ex?EXOMIS:TUNIC;
  m(g,P,hex(c),half(sack?122:126),{c:under(c),a:.45});
  if(ex)ls(g,[[[60,24],[70,54],[80,84]],[[72,24],[84,54],[92,84]],[[70,98],[64,120],[60,137]],[[86,98],[84,120],[82,137]],[[100,96],[101,138]],[[116,96],[118,120],[120,136]],[[130,94],[136,118],[140,137]]],2.6,under(c));else folds(g,under(c),sack);
  if(k.border&&!ex){const y=140-k.border.from*170;band(g,[[48.5,y+1],[74,y-3],[100,y+1],[126,y-3],[151.5,y+1]],6+k.border.width*150,k.border);band(g,[[24.5,62],[36,79]],6,{...k.border,pattern:'plain'});band(g,[[175.5,62],[164,79]],6,{...k.border,pattern:'plain'})}
  dusty(g,P,q,142);salty(g,q,sack?128:130);
  if(sack){patch(g,[[118,96,1],[141,93,1],[144,117,1],[121,120,1]],0x54402f);darn(g,62,40,0x94714c);frays(g,140,T.dark,44,156,9)}
  const more=(q.mends??0)-(k.mends??0);for(let i=0;i<Math.min(3,more);i++)darn(g,[132,74,112][i],[44,112,128][i],mix(k.colour,0x6a5a48,.35),7);
  if((q.wear??0)>.6&&!sack)frays(g,141,under(c),50,150,8);
}
function mantle(g,k,q){
  const c=now(k.colour,q);strap(g,[[12,18],[188,18]],7,T.wood,T.line,1.8);
  if(k.cut==='chlamys'){
    const P=[[34,16,1],[166,16,1],[176,60],[168,104,1],[140,122],[112,142],[92,146,1],[70,128],[36,110,1],[26,62]];m(g,P,hex(c),half(126),{c:under(c),a:.5});ls(g,[[[56,22],[50,66],[46,104]],[[80,22],[78,72],[74,122]],[[104,22],[106,78],[98,136]],[[130,22],[136,70],[132,118]],[[150,22],[158,62],[154,104]]],2.8,under(c));
    band(g,[[31,104],[68,122],[92,139]],8,k.border);band(g,[[92,139],[138,116],[170,98]],8,k.border);dusty(g,P,q,140);dot(g,136,30,9,T.line);dot(g,136,30,7,'#b0823a');dot(g,134,28,2.4,'#e6c986');return;
  }
  const P=[[36,16,1],[164,16,1],[169,70],[175,142,1],[136,136],[100,144],[64,136],[25,142,1],[31,70]];m(g,P,hex(c),half(128),{c:under(c),a:.5});
  ls(g,[[[56,22],[52,80],[46,126]],[[78,22],[78,76],[72,126]],[[100,22],[100,80],[100,132]],[[122,22],[122,76],[128,126]],[[144,22],[148,80],[154,128]]],k.gsm>500?3.6:2.8,under(c));
  if(k.border){const w=5+k.border.width*110;band(g,[[28.5,126],[64,120],[100,128],[136,120],[171.5,126]],w,k.border);l(g,[[40,24],[35,72],[31,118]],2.6,hex(k.border.colour),.9,.9);l(g,[[160,24],[165,72],[169,118]],2.6,hex(k.border.colour),.9,.9)}
  dusty(g,P,q,142);
  if(k.gsm>500){strap(g,[[36,30],[100,36],[164,30]],16,over(c),T.line,1.6);ls(g,many(9,i=>[[44+i*14,28+(i%2)*2],[46+i*14,38]]),1.9,under(c),.8,.4)}
  if((k.wear??0)>.6||(q.wear??0)>.6){frays(g,141,under(c),30,170,11);inside(g,P,()=>{g.save();g.globalAlpha=.5;S(g,[[112,50],[126,46],[134,58],[122,68],[110,62]],over(c),0);g.restore()})}
  const d=q.mends??0;for(let i=0;i<Math.min(3,d);i++)darn(g,[62,140,92][i],[70,92,56][i],mix(k.colour,0x9a8468,.5),8);
}
function belt(g,k,q){
  if(k.kind==='cord'){const c=hex(k.colour),o={w:9};for(const [r,t] of [[52,0],[41,3],[30,6]])ringed(g,96,76+t*.6,r,r*.56,o.w,c);strap(g,[[118,100],[138,112],[152,132],[146,146]],8,c,T.line,1.6);ls(g,many(6,i=>[[122+i*5.4,100+i*7],[130+i*4.6,101+i*7]]),1.8,T.lit,.8,.8);ls(g,[[[144,146],[138,154]],[[147,147],[146,156]],[[150,146],[154,154]]],2.4,c,.9,.4);return}
  const c=now(k.colour,q),w=k.kind==='woven'?20:16;ringed(g,96,72,58,33,w,hex(c));ringed(g,96,78,34,18,w*.8,under(c));
  strap(g,[[116,96],[134,112],[140,130],[136,150]],w,hex(c),T.line,1.8);
  if(k.kind==='woven'){for(let i=0;i<20;i++){const a=i/20*Math.PI*2,x=96+58*Math.cos(a),y=72+33*Math.sin(a);S(g,[[x-6,y,1],[x,y-4.6,1],[x+6,y,1],[x,y+4.6,1]],hex(k.second),0)}for(let i=0;i<4;i++){const x=124+i*4.6-(i>2?2:0),y=104+i*12;S(g,[[x-6,y,1],[x,y-4.6,1],[x+6,y,1],[x,y+4.6,1]],hex(k.second),0)}ls(g,many(5,i=>[[128+i*4,150],[126+i*4.4,158]]),2,hex(k.second),.9,.4)}
  else{s(g,[[104,84,1],[124,84,1],[128,98,1],[108,102,1]],under(c),2.4);ls(g,many(4,i=>[[134+i*.6,116+i*8],[138+i*.4,116+i*8]]),2.4,T.lit,.9,.9)}
}
const ringed=(g,x,y,a,b,w,c)=>{const p=many(29,i=>{const t=i/28*Math.PI*2-1.2;return [x+a*Math.cos(t),y+b*Math.sin(t)]});strap(g,p,w,c,T.line,1.8)};
const pair=(g,f,k=1)=>{for(const q of [-1,1]){g.save();g.translate(100+q*42,k<1?72:82);g.scale(q*k,k);g.rotate(.10);f();g.restore()}};
const SOLE=[[-6,-66],[-22,-50],[-24,-22],[-14,10],[-16,40],[-8,60],[6,62],[18,48],[20,14],[30,-16],[28,-46],[12,-64]];
function feet(g,k,q){
  if(k.kind==='bare')return pair(g,()=>{g.save();g.globalAlpha=.85;s(g,[[-8,-34],[-20,-14],[-14,14],[-12,42],[-2,58],[10,54],[14,36],[10,8],[22,-14],[20,-32]],T.clay,2.4);[[-16,-46,8],[-4,-54,6],[7,-54,5.4],[16,-49,4.8],[23,-41,4.4]].forEach(([x,y,r])=>oval(g,x,y,r,r*1.2,T.clay,2.2));g.restore()});
  if(k.kind==='boot')return [[70,1],[132,-1]].forEach(([x,z])=>{const c=now(k.colour,q);g.save();g.translate(x,0);g.scale(z,1);m(g,[[-20,18,1],[20,18,1],[21,60],[20,96],[24,122],[22,143,1],[-44,143,1],[-47,134],[-34,122],[-17,112],[-14,90],[-19,56]],hex(c),half(4),{c:under(c),a:.5});strap(g,[[-45,143],[23,143]],6,T.dark,T.line,1.4);ls(g,many(6,i=>[[-15+i*.5,30+i*12],[-4+i*.2,36+i*12],[-14+i*.5,42+i*12]]),2.6,hex(k.strap),.9,.9);strap(g,[[-21,22],[21,22]],8,over(c),T.line,1.6);g.restore()});
  const c=now(k.colour,q),r=hex(k.strap),R=(p,w=7)=>strap(g,p,w,r,T.line,1.7);
  pair(g,()=>{m(g,SOLE,hex(c),[[8,-90],[60,-90],[60,90],[10,90]],{c:under(c),a:.45});l(g,[[-14,-46],[-15,-20],[-7,10],[-8,42]],2.2,under(c),.6,.4);R([[-8,-46],[-2,-30],[4,-14]]);R([[-24,-24],[-8,-20],[4,-14],[18,-16],[30,-20]]);
    if(k.kind==='laced'){R([[-16,0],[4,-14],[20,2]],5);R([[-15,16],[2,0],[21,16]],5);R([[-15,32],[2,16],[19,30]],5);R([[4,-14],[3,8],[2,34]],5);R([[-15,38],[-24,58],[-6,74],[14,70],[24,56],[18,34]],5.4);R([[-6,74],[-20,84],[-30,74]],4);R([[14,70],[26,82],[36,72]],4)}
    else{R([[4,-14],[3,6],[2,24]]);R([[-15,30],[2,22],[19,26]]);R([[-15,40],[-20,58],[2,70],[24,56],[19,34]],6)}
    if((q.dust??0)>.3){g.save();g.globalAlpha=(q.dust-.2)*.7;S(g,[[-22,-50],[28,-46],[28,-16],[-22,-20]],hex(DUST),0);g.restore()}oval(g,4,-14,6,6,T.ochre,2.4)},k.kind==='laced'?.9:1);
}
function head(g,k,q){
  const c=now(k.colour,q);
  if(k.kind==='pilos'){m(g,[[44,132],[50,100],[70,56],[92,30],[100,24],[108,30],[132,58],[150,100],[156,132],[128,142],[100,145],[72,142]],hex(c),half(118),{c:under(c),a:.45});ls(g,[[[46,122],[74,132],[100,135],[128,132],[154,122]]],3,under(c),.8,.8);ls(g,many(9,i=>[[62+i*9,112-(i%3)*18],[65+i*9,106-(i%3)*18]]),2.2,under(c),.8,.5);return}
  if(k.kind==='petasos'){l(g,[[52,96],[70,132],[100,150],[130,132],[148,96]],3.4,T.dark,.9,.9);m(g,[[12,92],[34,78],[100,70],[166,78],[188,92],[164,108],[100,114],[36,108]],hex(c),[[-60,96],[260,96],[260,220],[-60,220]],{c:under(c),a:.5});m(g,[[62,86],[66,58],[84,42],[100,40],[118,42],[134,58],[138,86],[100,94]],hex(c),half(116),{c:under(c),a:.45});strap(g,[[62,85],[100,93],[138,85]],4,under(c),T.line,1);return}
  const leaf=(x,y,r,L,c)=>{g.save();g.translate(x,y);g.rotate(r);s(g,[[0,0,1],[L*.45,-L*.17],[L,0,1],[L*.45,L*.17]],c,2.2);g.restore()};
  l(g,many(25,i=>{const a=1.9+i/24*5.6;return [100+58*Math.cos(a),84+46*Math.sin(a)]}),5,T.dark,.9,.9);
  for(let i=0;i<22;i++){const a=1.95+i/22*5.5,x=100+58*Math.cos(a),y=84+46*Math.sin(a);leaf(x,y,a+1.57+(i%2?.6:-.6),30,i%3?hex(c):hex(mix(k.colour,0xb9c4a2,.55)))}for(let i=0;i<5;i++){const a=2.5+i*1.05;oval(g,100+50*Math.cos(a),84+38*Math.sin(a),4.4,5.4,'#4a4436',1.8)}
}
function staff(g,k){const c=hex(k.colour);g.save();g.translate(100,82);g.rotate(1.12);strap(g,[[0,-86],[2,-40],[-2,6],[1,50],[0,88]],9,c,T.line,2);s(g,[[-8,-92],[0,-100],[9,-92],[6,-80],[-6,-80]],c,2.4);ls(g,[[[1,-60],[2,-34]],[[-1,-8],[-1,22]],[[1,42],[0,70]]],2,under(k.colour),.8,.4);oval(g,3,-24,3.4,5,under(k.colour),0);oval(g,-2,34,3,4.4,under(k.colour),0);
  // The goat has tried it.
  if(k.bark)ls(g,[[[-6,-62],[0,-58]],[[-6,-53],[1,-49]],[[-6,-44],[0,-41]],[[6,-57],[2,-54]],[[6,-47],[2,-44]]],3,'#d9b884',.95,.1);g.restore()}
const how={tunic,mantle,belt,feet,head,hand:staff};
export function garment(id,q={}){
  const w=byId.get(id);if(!w)return '';const k=q.colour===undefined||!('colour' in w.make)?w.make:{...w.make,colour:q.colour};
  return slip(200,160,g=>how[w.place](g,k,{...k,...q}));
}

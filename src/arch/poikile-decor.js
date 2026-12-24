// Furniture of the three stoas on the north and west sides of the Agora.
// The floors stay packed clay, as excavated (Shear, Hesperia 40, 1971, and
// 53, 1984); what stands on them here is conjectural and small.
// Painted Stoa: pictures and shields, Paus. 1.15.1-4. The shields are built
// with the pictures in athens_monuments.js.
// Stoa of Zeus: people sat and talked there, Pl. Tht. 210d, Xen. Oec. 7.1.
// The paintings by Euphranor are later than 362 and are left out.
// Royal Stoa: the laws of Solon on wooden axones, turning beams in frames,
// Arist. Ath. Pol. 7.1, Plut. Sol. 25.1. The king archon heard charges of
// impiety and homicide here (Ath. Pol. 57); his table and seat are inferred.
import {Mesh} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {bowl,jug,lines,slab,tripod,write} from '../world/sanctuary-kit.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],marble=[.66,.63,.57],poros=[.52,.44,.31],lime=[.40,.385,.35],bronze=[.30,.19,.07],
  soot=[.024,.021,.019],ash=[.30,.285,.265],linen=[.56,.50,.38],red=[.33,.065,.038],blue=[.055,.12,.27],ochre=[.47,.29,.075],clay=[.46,.20,.093],white=[.64,.61,.54],straw=[.46,.36,.17];
const fy=.325;

// [kind, x, z from the rear wall face, width, depth, height, options]
export function stoaFittings(plan,D){
  const back=-D/2+.72,at=(kind,x,v,w,d,h,o={})=>({kind,x,z:back+v,w,d,h,...o});
  if(plan==='painted')return [
    at('bench',-13.2,.86,2.9,.46,.46,{stuff:marble}),at('bench',-5.6,.86,2.1,.46,.44,{stuff:poros}),at('bench',2.6,.86,3.3,.46,.47,{stuff:marble}),
    at('bench',9.1,.86,1.9,.42,.45,{stuff:wood}),at('bench',13.4,.86,2.7,.46,.46,{stuff:poros}),
    at('stele',-18.55,.62,.74,.42,1.9,{head:'ΣΥΜΜΑΧΙΑ'}),at('stele',18.5,.62,.84,.42,2.05,{head:'ΕΔΟΧΣΕΝ'}),
    at('tripod',-17.35,1.05,.62,.62,1.05),at('jars',17.25,.95,.95,.6,.7),at('lamps',7.0,1.05,.5,.5,1.5),
  ];
  if(plan==='zeus')return [
    at('bench',-10.4,.86,3.0,.46,.46,{stuff:marble}),at('bench',-6.2,.86,1.9,.42,.45,{stuff:wood}),at('bench',-1.7,.86,2.4,.46,.46,{stuff:marble,game:true}),
    at('bench',3.3,.86,3.2,.46,.47,{stuff:poros,cloak:true}),at('bench',8.6,.86,2.3,.46,.46,{stuff:marble}),
    at('stool',-2.3,1.95,.42,.36,.44),at('stool',-.9,2.15,.42,.36,.44),at('stool',4.4,2.0,.42,.36,.44),
    at('stele',-14.2,.62,.78,.42,1.95,{head:'ΘΕΟΙ'}),at('stele',-13.1,.62,.62,.42,1.55,{head:'ΣΥΝΘΕΚΑΙ'}),at('board',12.7,.42,2.2,.4,1.95),
    at('jars',10.9,.85,.95,.6,.7),at('lamps',-8.1,1.05,.5,.5,1.5),
  ];
  return [
    at('axones',-5.0,1.62,1.75,.62,2.0,{text:'ΑΧΣΟΝΙ'}),at('axones',-2.75,1.62,1.75,.62,2.0,{text:'ΑΧΣΟΝΙΙ'}),
    at('table',1.55,2.15,1.5,.7,.76),at('seat',1.55,1.42,.62,.58,1.0),at('chest',2.9,1.62,.95,.55,.55),at('lamps',.15,1.62,.5,.5,1.5),at('tripod',6.05,1.72,.62,.62,1.05),
  ];
}

const build={
  bench(k,{x,z,w,d,h,stuff,game,cloak}){
    const timber=stuff===wood;
    k.box(w,timber?.06:.10,d,timber?pale:stuff,[x,fy+h-(timber?.03:.05),z]);
    if(!timber)k.box(w-.05,.028,d-.05,stuff,[x,fy+h-.113,z]);
    const n=w>2.6?3:2;for(let i=0;i<n;i++){const u=x+(i/(n-1)-.5)*(w-.44);
      if(timber){for(const s of [-1,1])k.box(.075,h-.06,.075,wood,[u,fy+(h-.06)/2,z+s*(d/2-.06)]);k.box(.05,.07,d-.1,wood,[u,fy+.15,z])}
      else{k.box(.26,h-.16,d-.10,stuff,[u,fy+(h-.13)/2,z]);k.box(.32,.07,d-.04,stuff,[u,fy+.035,z])}}
    // Five lines and pebbles, the game the potters liked to paint.
    if(game){for(let i=0;i<5;i++)k.box(.34,.003,.006,red,[x+.35,fy+h+.002,z-.12+.06*i]);for(let i=0;i<9;i++)k.ball(.011,i%2?soot:white,[x+.35+(i%2?.15:-.15)+.01*(i%3),fy+h+.006,z-.12+.06*(i%5)],[1.1,.6,1],[],1)}
    if(cloak){k.as('cloth',()=>{k.box(.42,.075,.30,ochre,[x-.9,fy+h+.037,z],[0,.2,0]);k.box(.40,.05,.27,[.41,.24,.06],[x-.91,fy+h+.095,z+.005],[0,.26,0]);k.box(.40,.30,.03,ochre,[x-.9,fy+h-.12,z+d/2+.012],[.08,.2,0])});k.rod([x+1.25,fy,z+d/2+.06],[x+1.15,fy+1.32,z-.38],.013,pale,7)}
  },
  stool(k,{x,z,w,d,h}){k.box(w,.05,d,pale,[x,fy+h-.025,z]);for(const s of [-1,1])for(const e of [-1,1])k.rod([x+s*(w/2-.02),fy,z+e*(d/2-.02)],[x+s*(w/2-.07),fy+h-.04,z+e*(d/2-.06)],.02,wood,7);k.box(w-.1,.03,.03,wood,[x,fy+.16,z])},
  stele(k,{x,z,w,h,head}){slab(at(k),w-.2,h-.2,.13,[x,z],{head,taper:.02})},
  tripod(k,{x,z,h}){tripod(k,x,z,h,fy);k.as('ash',()=>{for(let i=0;i<13;i++){const r=.13*Math.sqrt(i/13)*h;k.ball(.03,i%3?soot:ash,[x+r*Math.cos(i*2.4),fy+h*.775,z+r*Math.sin(i*2.4)],[1.3,.7,1],[i,i,0],0)}})},
  jars(k,{x,z}){k.box(.95,.07,.5,wood,[x,fy+.035,z]);jug(k,x-.28,fy+.07,z,.50,clay);jug(k,x+.12,fy+.07,z-.05,.42,[.52,.36,.20]);bowl(k,x+.36,fy+.07,z+.1,.085,soot);bowl(k,x+.36,fy+.105,z+.1,.08,clay)},
  lamps(k,{x,z,h}){for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.4;k.rod([x,fy+.17,z],[x+.21*Math.cos(a),fy,z+.21*Math.sin(a)],.014,bronze,7)}k.rod([x,fy+.15,z],[x,fy+h,z],.016,bronze,9);k.turn([[.02,0],[.14,.012],[.145,.025],[0,.022]],bronze,[x,fy+h,z],[],20);
    for(const s of [-1,1]){k.turn([[0,0],[.04,0],[.052,.018],[.044,.032],[.018,.034]],soot,[x+s*.06,fy+h+.024,z],[],14);k.box(.04,.016,.026,soot,[x+s*.115,fy+h+.044,z])}},
  // Whitened boards with notices, in two uprights.
  board(k,{x,z,w,h}){for(const s of [-1,1]){k.box(.09,h,.09,wood,[x+s*(w/2-.05),fy+h/2,z]);k.box(.16,.09,.44,wood,[x+s*(w/2-.05),fy+.045,z])}for(const y of [.72,1.86])k.box(w,.07,.07,wood,[x,fy+y,z]);
    for(let i=0;i<3;i++){const u=x+(i-1)*.64;const host=k.as('coat',()=>k.box(.60,1.02,.03,white,[u,fy+1.29,z+.03]));write(k,['ΝΟΜΟΣ','ΔΙΚΑΙ','ΤΡΙΕΡΕΣ'][i],[u,fy+1.72,z+.049],{size:.05});lines(k,.52,.76,[u,fy+1.61,z+.0465],.034,1,{host})}},
  // Three squared beams that turn on their pins in one frame.
  axones(k,{x,z,w,h,text}){
    for(const s of [-1,1]){k.box(.13,h,.15,wood,[x+s*(w/2-.065),fy+h/2,z]);k.box(.20,.12,.62,wood,[x+s*(w/2-.065),fy+.06,z]);k.rod([x+s*(w/2-.065),fy+.12,z+.27],[x+s*(w/2-.065),fy+.62,z+.06],.03,wood,7)}
    k.box(w+.10,.12,.19,wood,[x,fy+h-.04,z]);k.box(w,.09,.10,wood,[x,fy+.24,z]);
    for(let i=0;i<3;i++){const y=fy+.60+.50*i,turn=[.06,-.20,.10][i],c=Math.cos(turn),n=Math.sin(turn);
      k.box(w-.34,.36,.36,pale,[x,y,z],[turn,0,0]);
      const host=k.as('coat',()=>k.box(w-.38,.325,.006,white,[x,y-n*.183,z+c*.183],[turn,0,0]));
      for(const s of [-1,1]){k.rod([x+s*(w/2-.19),y,z],[x+s*(w/2+.05),y,z],.035,wood,10);k.turn([[.055,-.012],[.055,.012]],bronze,[x+s*(w/2-.165),y,z],[0,0,Math.PI/2],14)}
      // Letters lie on the painted face of the beam.
      const face=tilted(k,y,z,turn);if(i===2)write(face,text,[x,y+.115,z+.1885],{size:.042});lines(face,w-.52,.24,[x,y+(i===2?.04:.115),z+.1875],.033,2,{host});
    }
  },
  table(k,{x,z,w,d,h}){k.box(w,.06,d,pale,[x,fy+h-.03,z]);for(const s of [-1,1])for(const e of [-1,1])k.box(.08,h-.06,.08,wood,[x+s*(w/2-.1),fy+(h-.06)/2,z+e*(d/2-.08)]);k.box(w-.24,.07,.045,wood,[x,fy+.19,z]);
    // Folding tablets of wax, a scroll, two voting urns.
    for(const s of [-1,1]){k.box(.17,.014,.25,wood,[x-.32+s*.088,fy+h+.009,z+.06],[0,0,s*.05]);k.as('coat',()=>k.box(.135,.004,.21,[.09,.035,.018],[x-.32+s*.088,fy+h+.0185,z+.06],[0,0,s*.05]))}
    k.rod([x-.02,fy+h+.024,z-.12],[x+.24,fy+h+.024,z-.02],.024,linen,12);k.rod([x+.02,fy+h+.02,z+.16],[x+.13,fy+h+.006,z+.05],.004,bronze,6);
    for(const [u,c] of [[.42,bronze],[.62,wood]])k.turn([[0,0],[.055,0],[.05,.02],[.085,.12],[.075,.18],[.05,.20],[.06,.225],[.045,.225]],c,[x+u,fy+h,z-.05],[],20)},
  seat(k,{x,z,w,d}){for(const s of [-1,1])for(const e of [-1,1])k.rod([x+s*w*.44,fy,z+e*d*.46],[x+s*w*.38,fy+(e<0?.98:.46),z+e*d*(e<0?.52:.36)],.024,wood,8);k.box(w*.82,.05,d*.8,pale,[x,fy+.455,z]);k.as('cloth',()=>k.box(w*.78,.05,d*.74,red,[x,fy+.50,z]));k.box(w*.86,.17,.035,pale,[x,fy+.90,z-d*.49])},
  chest(k,{x,z,w,d,h}){k.box(w,h-.10,d,pale,[x,fy+(h-.1)/2+.04,z]);k.box(w+.05,.06,d+.05,wood,[x,fy+h-.03,z]);for(const s of [-1,1])k.box(.05,h-.08,d+.025,wood,[x+s*w*.34,fy+(h-.1)/2+.04,z]);k.box(.09,.12,.02,bronze,[x,fy+h-.13,z+d/2+.01]);for(let i=0;i<4;i++)k.rod([x-.3+.06*i,fy+h+.028,z-.14],[x-.26+.06*i,fy+h+.028,z+.12],.026,i%2?linen:straw,10)},
};
// The slab of the kit stands on y = 0; the floor of a stoa does not.
function at(k){const up=p=>p?[p[0],p[1]+fy,p[2]]:[0,fy,0];return {...k,box:(w,h,d,c,p,r)=>k.box(w,h,d,c,up(p),r),add:(g,c,p,...r)=>k.add(g,c,up(p),...r)}}
function tilted(k,y,z,a){const c=Math.cos(a),s=Math.sin(a);return {...k,add:(g,q,[u,v,w],[rx=0,ry=0,rz=0]=[],...r)=>k.add(g.rotateZ(rz),q,[u,y+(v-y)*c-(w-z)*s,z+(v-y)*s+(w-z)*c],[a,0,0],...r)}}

function furnish(g,plan,D,name){
  const k=kit('stoa/'+plan);for(const f of stoaFittings(plan,D))build[f.kind](k,f);
  const m=new Mesh(k.done(),kitMaterial());m.name=name+':civic-decor';m.castShadow=m.receiveShadow=true;
  Object.assign(m.userData,{noMerge:true,walkable:false,basis:'conjectural'});g.add(m);return m;
}
export const buildPoikileDecor=(g,W,D)=>furnish(g,'painted',D,'Poikile');
export const buildZeusStoaDecor=(g,W,D)=>furnish(g,'zeus',D,'StoaOfZeus');
export const buildRoyalStoaDecor=(g,W,D)=>furnish(g,'royal',D,'RoyalStoa');
// Bronze plates punched with a dedication, like the shield from Pylos found in
// the Agora (B 262): the Athenians, from the Lakedaimonians, out of Pylos.
export function shieldLetters(places){
  const k=kit('stoa/shields');
  for(const {x,y,z,from} of places){
    const text=from==='skione'?'ΑΘΕΝΑΙΟΙΣΚΙΟΝΑΙΟΝ':'ΑΘΕΝΑΙΟΙΑΠΟΛΑΚΕΔΑΙΜΟΝΙΟΝΕΚΠΥΛΟ',n=text.length;
    k.as('bronze',()=>{k.turn([[.405,.008],[.447,.010],[.462,-.006]],from==='skione'?[.42,.27,.11]:[.16,.11,.06],[x,y,z+.003],[Math.PI/2+.06,0,0],40)});
    k.as('coat',()=>[...text].forEach((c,i)=>{const a=(i-(n-1)/2)*Math.min(.19,3.6/n),u=x+.31*Math.sin(a),v=y+.31*Math.cos(a);
      write({...k,add:(g,q,p,r,...o)=>k.add(g.rotateZ(r[2]).translate(p[0]-u,p[1]-v,0),q,[u,v,p[2]],[0,0,-a],...o)},c,[u,v,z+.082],{size:.05,colour:from==='skione'?[.10,.06,.025]:[.42,.29,.13]})}));
  }
  const m=new Mesh(k.done(),kitMaterial());m.name='Poikile:shield-letters';m.receiveShadow=true;Object.assign(m.userData,{noMerge:true,walkable:false,castShadow:false});return m;
}

// Inscribed slabs in other buildings, each {x,y,z,turn,w,h,t,head} on the floor
// at y. The heading is cut large, the text below it in ruled lines.
export function inscribedSlabs(name,places){
  const parts=places.map(({x,y=0,z,turn=0,w,h,t,head},i)=>{
    const k=kit(name+'/'+i);slab(k,w,h,t,[0,0],{head,taper:.02});
    return k.done().rotateY(turn).translate(x,y,z);
  });
  const m=new Mesh(mergeGeometries(parts),kitMaterial());m.name=name;m.castShadow=false;m.receiveShadow=true;
  Object.assign(m.userData,{noMerge:true,walkable:false,castShadow:false});return m;
}

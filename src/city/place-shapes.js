// Shapes of the small things in the streets, by the kind that public-places.js
// gives them. It touches neither the page nor the city plan, so that
// place-model-worker.js can make them away from the page.
import {CylinderGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {smallKitSite} from '../world/small-kit.js';
import {kit,surfaced} from '../world/sanctuary-surface.js';
import {tradeModel,trades} from '../world/trade-kit.js';
import {builder,crops} from '../world/civic-plants.js';
import {blossomModel} from '../world/blossom.js';
import {coarse} from '../sculpt/wares.js';
import {giftModel} from '../world/kerameikos-kit.js';
import {pottersModel} from '../world/potters-kit.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],lime=[.60,.57,.50];
const cloths=[[.56,.49,.36],[.44,.17,.10],[.50,.34,.13],[.33,.36,.33],[.62,.57,.46]];
function booth(s){
  const k=kit('booth/'+s.seed),rng=new RNG('booth/'+s.seed),cloth=rng.pick(cloths);
  for(const x of [-.96,.96]){
    k.rod([x,-.25,-.88],[x,1.94,-.88],.033,wood);k.rod([x,-.25,.90],[x,2.24,.90],.033,wood);
    k.rod([x,1.94,-.9],[x,2.24,.95],.026,pale);
  }
  k.rod([-1.05,2.24,.92],[1.05,2.24,.92],.028,pale);k.rod([-1.05,1.94,-.89],[1.05,1.94,-.89],.028,pale);
  // The awning hangs a little between its poles and over the front.
  const n=5;for(let i=0;i<n;i++){
    const t=(i+.5)/n,sag=.10*Math.sin(Math.PI*t);
    k.box(2.16,.014,1.88/n+.03,cloth,[0,1.965+.3*t-sag,-.9+1.84*t],[-.16+(.5-t)*.33,0,0]);
  }
  k.box(2.16,.17,.014,cloth,[0,2.17,.975]);
  // Trestle table, the counter towards the aisle.
  k.box(1.78,.045,.56,pale,[0,.78,.52]);
  for(const x of [-.72,.72])for(const z of [.32,.72])k.rod([x,-.05,z],[x*.92,.77,.52],.025,wood);
  // What is for sale, in baskets and heaps along the counter.
  const fill=rng.pick([[.33,.125,.045],[.13,.17,.05],[.42,.30,.08],[.16,.022,.045],[.50,.40,.20],[.30,.33,.09]]);
  for(const x of s.bare?[]:[-.62,-.1,.45])if(rng.random()<.85)k.basket(rng.range(.15,.2),.13,[.27,.175,.078],[x+rng.range(-.05,.05),.80,.52],{fill:rng.random()<.7?fill:[.52,.39,.17],lump:.036});
  return k.done();
}
// Dug beds with trodden paths between: cabbage, leeks and onions, beans or a
// vine on canes. Watered by hand, so green in August when all else is straw.
const earth=[.105,.066,.040];
function plot(o){
  const k=kit('plot/'+o.seed),rng=new RNG('plot/'+o.seed),m=builder(),rows=Math.floor(o.d*2/1.5),L=o.w*2;
  let last='';
  for(let r=0;r<rows;r++){
    const v=(r-(rows-1)/2)*1.5,crop=rng.pick(Object.keys(crops).filter(c=>c!==last));last=crop;
    // A mounded bed, raked round and sunk into the ground at its edges.
    k.add(new CylinderGeometry(.56,.60,L,14,Math.ceil(L/.5)),earth,[0,-.10,v],[0,0,Math.PI/2],[.42,1,1],.05);
    const plant=(u,w)=>{const at=new RNG(o.seed+'/'+r+'/'+u+w);crops[crop](m,at,u+rng.range(-.03,.03),v+w)};
    if(crop==='climber')for(let u=-L/2+.45;u<L/2-.2;u+=.85){
      for(const e of [-1,1])k.rod([u,.05,v+e*.32],[u+rng.range(-.04,.04),1.70,v-e*.05],.012,pale,4);
      plant(u,0);
    }else for(const lane of crop==='gourd'?[0]:[-.24,.24])for(let u=-L/2+.25;u<L/2-.12;u+={leek:.17,gourd:.95,salad:.32}[crop]??.46)if(rng.random()>.07)plant(u,lane);
  }
  // Plants grow from the top of the bed.
  const g=m.finish('garden').toNonIndexed();g.translate(0,.13,0);
  return mergeGeometries([k.done(),surfaced(g)]);
}
function terraceWalls(w,d,deep,seed){
  const k=kit('terrace/'+seed+deep),r=k.rng;
  k.box(2*w,.2,2*d,earth,[0,-.09,0]);
  for(const [x,z,L,turn] of [[0,d,w,0],[0,-d,w,0],[w,0,d,1],[-w,0,d,1]])for(let y=.16;y>-deep;y-=.19){
    for(let s=-L-.1;s<L+.05;){
      const l=Math.min(L+.14-s,r.range(.28,.62)),c=s+l/2,v=r.range(.74,1.12),off=r.range(-.03,.03);
      k.box(turn?.36:l-.015,.18,turn?l-.015:.36,[.42*v,.37*v,.29*v],turn?[x+off,y-.09,c]:[c,y-.09,z+off],[0,r.range(-.05,.05),r.range(-.03,.03)]);s+=l;
    }
  }
  return k.done();
}
export function placeShape(kind){
  if(kind.endsWith('/coarse'))return coarse(()=>placeShape(kind.slice(0,-7)));
  const [what,a,b,deep]=kind.split('/');
  if(what==='gift')return giftModel(...JSON.parse(kind.slice(5)));
  if(what==='potters')return surfaced(pottersModel(a));
  if(what==='bench'){
    const k=kit(kind);
    k.box(1.86,.13,.44,lime,[0,.385,0]);for(const x of [-.66,.66])k.box(.2,.5,.38,lime,[x,.08,0]);
    return k.done();
  }
  if(what==='plot'){const [w,d]=a.split('x').map(Number);return plot({seed:kind,w,d})}
  if(what==='step'){const [w,d]=a.split('x').map(Number);return mergeGeometries([plot({seed:'plot/'+a+'/'+b,w:w-.2,d:d-.2}),terraceWalls(w-.18,d-.18,+deep,a+b)])}
  if(what==='trade')return surfaced(tradeModel(a,b));
  if(what==='flower')return blossomModel(a,+b,kind.endsWith('/far'));
  if(what!=='booth')throw new Error('no such small thing: '+kind);
  if(a==='potter')return booth({seed:kind,bare:true});
  const goods=trades[a]?tradeModel(a,b).translate(0,0,-.12):smallKitSite(['local/'+kind,0,0,.9,0,[[a,0,-.18,Math.PI]]]);
  goods.scale(.82,.82,.82);
  return mergeGeometries([booth({seed:kind}),surfaced(goods)]);
}

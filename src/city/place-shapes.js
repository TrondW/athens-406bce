// Shapes of the small things in the streets, by the kind that public-places.js
// gives them. It touches neither the page nor the city plan, so that
// place-model-worker.js can make them away from the page.
import {BufferGeometry,Float32BufferAttribute,IcosahedronGeometry,TorusGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {smallKitSite} from '../world/small-kit.js';
import {HOED,kit,surfaced} from '../world/sanctuary-surface.js';
import {tradeModel,trades} from '../world/trade-kit.js';
import {builder,crops} from '../world/civic-plants.js';
import {blossomModel} from '../world/blossom.js';
import {coarse} from '../sculpt/wares.js';
import {giftModel} from '../world/kerameikos-kit.js';
import {pottersModel} from '../world/potters-kit.js';
import {openGroundModel} from '../world/open-ground-kit.js';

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
// The same booth after sunset: the awning rolled up on its rail, the table bare, and what was not carried
// home in hampers under it, covered with the counter cloth and tied down.
function shutBooth(seed){
  const k=kit('booth shut/'+seed),rng=new RNG('booth shut/'+seed),cloth=rng.pick(cloths),sheet=rng.pick(cloths);
  for(const x of [-.96,.96]){k.rod([x,-.25,-.88],[x,1.94,-.88],.033,wood);k.rod([x,-.25,.90],[x,2.24,.90],.033,wood);k.rod([x,1.94,-.9],[x,2.24,.95],.026,pale)}
  k.rod([-1.05,2.24,.92],[1.05,2.24,.92],.028,pale);k.rod([-1.05,1.94,-.89],[1.05,1.94,-.89],.028,pale);
  for(let i=0;i<9;i++){const x=-.93+.2325*i,s=.012*Math.sin(i*2.1+rng.range(0,2));k.rod([x-.12,2.03+s,-.86],[x+.12,2.03-s,-.86],.082+.008*Math.sin(i*1.7),cloth,12)}
  for(const x of [-.7,0,.7])k.add(new TorusGeometry(.093,.008,5,14),pale,[x,2.03,-.86],[0,Math.PI/2,0]);
  k.box(1.78,.045,.56,pale,[0,.78,.52]);for(const x of [-.72,.72])for(const z of [.32,.72])k.rod([x,-.05,z],[x*.92,.77,.52],.025,wood);
  for(const [x,z,r,h] of [[-.52,.42,.21,.36],[-.06,.36,.19,.30],[.44,.44,.22,.38]]){k.basket(r,h,[.27,.175,.078],[x,0,z]);k.ball(r*1.02,sheet,[x,h,z],[1,.26,1],[0,rng.range(0,3),0],2);k.add(new TorusGeometry(r*1.0,.008,5,18),pale,[x,h-.05,z],[Math.PI/2,0,0])}
  // The cloth of the counter, folded, with a stone on it, and a board against the poles.
  if(rng.random()<.6){k.box(.42,.035,.30,sheet,[rng.range(-.4,.4),.82,.5],[0,rng.range(-.3,.3),0]);k.box(.12,.07,.09,lime,[.0,.86,.5])}
  if(rng.random()<.5)k.box(.9,.55,.03,pale,[rng.range(-.3,.3),.27,-.80],[-.12,0,0]);
  return k.done();
}
// Dug beds with trodden paths between: cabbage, leeks and onions, beans or a
// vine on canes. Watered by hand, so green in August when all else is straw.
const earth=[.105,.066,.040];
// Two raked ridges with a watering furrow between them. The hoe leaves clods,
// and the edge runs out unevenly into the trodden path.
const damp=[.066,.042,.026],crest=[.205,.140,.088],trodden=[.31,.245,.165];
function tilled(L,rng){
  const nu=Math.ceil(L/.10),nv=20,p=[],ix=[],a=rng.range(0,9),hoe=(u,v)=>Math.sin(7.3*u+3*v+a)*Math.sin(5.1*u-9*v+2*a);
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=-L/2+L*i/nu,s=2*j/nv-1,end=Math.min(1,(L/2-Math.abs(u))/.22),wide=.59+.05*Math.sin(3.1*u+a)+.04*Math.sin(8.7*u+2*a)*Math.sign(s)+.03*Math.sin(23*u+5*a+2*Math.sign(s)),v=s*wide*(.86+.14*end);
    const ridge=Math.exp(-(((Math.abs(v)-.25)/.12)**2)),rim=Math.min(1,(1-Math.abs(s))*3.2)*Math.min(1,.1+end);
    p.push(u,-.05+rim*(.094+.092*ridge+.016*hoe(u,v)+rng.range(-.014,.016)),v);   // the furrow stays above the ground beside it
    if(i&&j){const c=i*(nv+1)+j,b=c-1,d=c-nv-1,e=d-1;ix.push(e,b,c,e,c,d)}
  }
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
// Damp and dark in the furrow, dry and pale on the crests, and at the rim the
// colour of the trodden path, so that no line is drawn round the bed.
function weathered(g,L,v0){
  const {position:p,color:c,surf}=g.attributes;
  for(let i=0;i<p.count;i++){
    surf.setY(i,HOED);
    const u=p.getX(i),v=p.getZ(i)-v0,dry=Math.min(1,Math.max(0,(p.getY(i)-.012)/.115)),n=Math.sin(41*u+17*v)*Math.sin(29*v-13*u),
      edge=Math.min(.63-Math.abs(v),L/2-Math.abs(u)),out=Math.min(1,Math.max(0,1-(edge+.05*n-.02)/.15)),t=out*out*(3-2*out),k=1+.16*n;
    c.setXYZ(i,...damp.map((d,q)=>k*(d+(crest[q]-d)*dry+(trodden[q]-d-(crest[q]-d)*dry)*t)));
  }
}
// A lump of earth: broken, no two alike, its edges rubbed round.
function clod(a){
  const g=new IcosahedronGeometry(1,0),{position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.86+.26*Math.sin(5.3*x+a)*Math.sin(4.1*y+2*a)+.16*Math.sin(6.7*z-a),nx=.4*n.getX(i)+x,ny=.4*n.getY(i)+y,nz=.4*n.getZ(i)+z,l=Math.hypot(nx,ny,nz);
    p.setXYZ(i,x*k,y*k,z*k);n.setXYZ(i,nx/l,ny/l,nz/l);
  }
  return g;
}
function plot(o){
  const k=kit('plot/'+o.seed),rng=new RNG('plot/'+o.seed),soil=new RNG('soil/'+o.seed),m=builder(),rows=Math.floor(o.d*2/1.5),L=o.w*2;
  let last='';
  for(let r=0;r<rows;r++){
    const v=(r-(rows-1)/2)*1.5,crop=rng.pick(Object.keys(crops).filter(c=>c!==last));last=crop;
    k.as('earth',()=>{
      weathered(k.add(tilled(L,soil),earth,[0,0,v],[0,0,0],1,.06),L,v);
      // Clods on the bed and crumbs that rolled off it into the path, all half sunk in.
      for(let i=0;i<L*9;i++){
        const on=i%4,s=on?soil.range(.012,.036):soil.range(.006,.016),w=on?soil.range(.02,.52):soil.range(.52,.74),y=.030+(w<.46?.092*Math.exp(-(((w-.25)/.12)**2)):-.035);
        k.add(clod(soil.range(0,9)),w<.12?damp.map((d,q)=>.5*(d+crest[q])):on?crest:trodden.map(c=>c*.8),[soil.range(-L/2,L/2),y+s*.1,v+soil.sign()*w],[soil.range(0,3),soil.range(0,3),0],[s,s*.62,s*.85],.16);
      }
    });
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
  k.as('earth',()=>k.box(2*w,.2,2*d,earth,[0,-.09,0]));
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
  if(what==='open')return openGroundModel(a,b,plot,deep==='far');
  if(what==='bench'){
    const k=kit(kind);
    k.box(1.86,.13,.44,lime,[0,.385,0]);for(const x of [-.66,.66])k.box(.2,.5,.38,lime,[x,.08,0]);
    return k.done();
  }
  if(what==='plot'){const [w,d]=a.split('x').map(Number);return plot({seed:kind,w,d})}
  if(what==='step'){const [w,d]=a.split('x').map(Number);return mergeGeometries([plot({seed:'plot/'+a+'/'+b,w:w-.2,d:d-.2}),terraceWalls(w-.18,d-.18,+deep,a+b)])}
  if(what==='trade')return surfaced(tradeModel(a,b));
  if(what==='flower')return blossomModel(a,+b,kind.endsWith('/far'));
  if(what==='shut')return shutBooth(a);
  if(what!=='booth')throw new Error('no such small thing: '+kind);
  if(a==='potter')return booth({seed:kind,bare:true});
  const goods=trades[a]?tradeModel(a,b).translate(0,0,-.12):smallKitSite(['local/'+kind,0,0,.9,0,[[a,0,-.18,Math.PI]]]);
  goods.scale(.82,.82,.82);
  return mergeGeometries([booth({seed:kind}),surfaced(goods)]);
}

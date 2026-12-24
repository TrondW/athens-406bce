// Which species stands where. The older planting only knew olive, plane, pine
// and cypress. Give each broad crown the tree that suits its ground, and set
// evergreen scrub on the dry slopes. Nothing is moved: only the species of a
// planted root changes, so all the clearances measured for it still hold.
//
// White poplar, elm, plane and olive at the Academy: Aristophanes, Clouds
// 1005-1008. A white poplar in the Agora: Andocides 1.133 (399 BCE). Planes in
// the Agora: Plutarch, Kimon 13.8. Fig trees with the houses: Birds 38-41.
// Which root is which species is conjectural.
import {ANCIENT_STREAMS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,isInsideThemistocleanWall,queryNearestRoad} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';
import {treeForms} from '../plants/tree-forms.js';
import {fbmPatch} from '../plants/patches.js';
import {hollow,onHill} from './hill-herbs.js';

export const kinds=['fig','poplar','elm','willow','laurel','almond','pear','quince','pomegranate','myrtle','lentisk','kermes-oak'];
/** One list of roots near the busiest places (always detailed), one with a distant tier. */
export const newStands=()=>Object.fromEntries(kinds.map(k=>[k,[[],[]]]));

const dice=(x,z)=>new RNG(`species/${x.toFixed(2)}/${z.toFixed(2)}`);
const water=(x,z)=>Math.min(...[ANCIENT_STREAMS.eridanos,ANCIENT_STREAMS.ilissos].map(s=>distToPolylineWithTangent(x,z,s.pts).dist-s.width/2));

function speciesFor(spot){
  const r=dice(spot.x,spot.z),h=r.random();
  if(spot.fig)return 'fig';
  const {x,z}=spot;
  if(x<-1350&&z<-1750)return h<.34?'elm':h<.56?'poplar':'plane';
  if(x>-460&&x<-260&&z>-560&&z<-330)return h<.13?'poplar':'plane';
  const bank=water(x,z);
  if(bank<15&&h<.42)return 'willow';
  if(bank<48&&h<.62)return h<.42?'poplar':'elm';
  return h<.16?'elm':'plane';
}
// Keep the height a root was given, within what its new species reaches.
function settle(spot,kind,from){
  const h=treeForms[kind].height,k=from/h;
  let sy=spot.sy*k;const cap={fig:1.15,willow:1.15}[kind]??1.05,low=.62,s=Math.min(cap,Math.max(low,sy))/spot.sy;
  return Object.assign(spot,{sx:spot.sx*s,sy:spot.sy*s,sz:(spot.sz??spot.sx)*s,kind});
}
/** Take the figs, poplars, elms and willows out of the plane lists. */
export function sortStands(planes,stands){
  for(const [list,from,shade] of planes)for(let i=list.length-1;i>=0;i--){
    const kind=speciesFor(list[i]);
    if(kind==='plane')continue;
    const [spot]=list.splice(i,1);
    stands[kind][shade?0:1].push(settle(spot,kind,from));
  }
}

/** Among the house olives stand some figs, pomegranates and bays. */
export function mixCourts(olives,stands){
  for(const list of olives)for(let i=list.length-1;i>=0;i--){
    const {x,z,sy}=list[i],h=dice(x,z).random();
    if(h>.24||sy>1.15||!isInsideThemistocleanWall(x,z))continue;
    const kind=h<.12?'fig':h<.19?'pomegranate':'laurel',[spot]=list.splice(i,1),old=spot.sy;
    const s=Math.max(.7,Math.min(1.05,sy*1.15));
    // Never wider than the olive that the clearances were measured for.
    Object.assign(spot,{kind,sy:s,sx:Math.min(s,spot.sx*1.1),sz:Math.min(s,(spot.sz??spot.sx)*1.1),cr:.96+.1*h,cg:1,cb:.95,y:spot.y+.12*old});
    stands[kind][1].push(spot);
  }
}

/** Species of a tree set in rows on a planned plot. */
export function orchardKind(p,i){
  const r=new RNG('orchard-kind/'+i),h=r.random();
  if(p.shade)return h<.34?'plane':h<.62?'elm':h<.74?'fig':'olive';
  if(p.young)return h<.42?'laurel':h<.6?'pomegranate':'olive';
  return h<.46?'olive':h<.60?'fig':h<.70?'almond':h<.80?'pear':h<.90?'quince':'pomegranate';
}

// A tree where people wait: at each public well, and outside each city gate in
// the angle of road and wall. The habit is ancient (Phaedrus 229a-230b praises
// the shade and spring under a plane); each spot here is conjectural.
export function waitingTrees(wells,open){
  const out=[];
  const plant=(id,x,z,near,far,choice,turn=0,arc=Math.PI*2)=>{
    const r=new RNG('waiting-tree/'+id);
    for(let k=0;k<60;k++){
      const a=turn+(r.random()-.5)*arc,d=near+(far-near)*k/60,u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
      if(!open(u,v)||queryNearestRoad(u,v).clearance<2.4||water(u,v)<2.5||out.some(t=>Math.hypot(t.x-u,t.z-v)<9))continue;
      out.push({x:u,z:v,kind:r.pick(choice),id:id+'',scale:r.range(.66,.84)});return;
    }
  };
  wells.forEach((w,i)=>plant('well'+i,w.x,w.z,3.4,9,['plane','elm','plane','fig']));
  for(const g of HISTORIC_GATES){
    const n=THEMISTOCLEAN_WALL_RING.length,[x,z]=THEMISTOCLEAN_WALL_RING[g.idx],a=THEMISTOCLEAN_WALL_RING[(g.idx+n-1)%n],b=THEMISTOCLEAN_WALL_RING[(g.idx+1)%n];
    let turn=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2;
    if(isInsideThemistocleanWall(x+30*Math.cos(turn),z+30*Math.sin(turn)))turn+=Math.PI;
    for(let i=0;i<(g.major?3:2);i++)plant(g.id+i,x,z,14,34,['plane','elm','poplar','plane'],turn+(i%2?.7:-.7),.9);
  }
  return out;
}

// Lentisk, kermes oak and wild myrtle in broken thickets on the dry hills,
// thicker where the ground is steep and hollow. Modern analogy: the scrub of
// Philopappos, Hymettos and Aigaleo (docs/coordination/verdure77-plants.md).
export function hillScrub(surface,open){
  const out=[],slope=(x,z)=>Math.hypot(surface(x+1.5,z)-surface(x-1.5,z),surface(x,z+1.5)-surface(x,z-1.5))/3;
  const span=1500,step=11;
  for(let i=-span/step|0;i<=span/step;i++)for(let j=-span/step|0;j<=span/step;j++){
    const r=new RNG(`hill-scrub/${i}/${j}`),cx=(i+r.random())*step,cz=(j+r.random())*step;
    const patch=fbmPatch(cx*.021,cz*.021);
    const hill=onHill(cx,cz);
    if(patch<(hill?.36:.44))continue;
    const steep=slope(cx,cz),town=isInsideThemistocleanWall(cx,cz);
    // The city hills are well wooded in their gullies and barer on the ribs.
    const wet=hill?.9+Math.max(-.5,Math.min(1.6,2.4*hollow(surface,cx,cz))):1;
    const chance=Math.min(1,(steep-(hill?.03:.07))*(town?3.2:4.2)*(hill?2.3:1))*(patch-(hill?.32:.40))*4.2*wet;
    if(!(steep>(hill?.06:.09))||r.random()>chance)continue;
    for(let k=0,n=r.int(1,hill?5:town?3:4);k<n;k++){
      const x=cx+r.range(-3.6,3.6),z=cz+r.range(-3.6,3.6),h=r.random();
      if(queryNearestRoad(x,z).clearance<3.2||!open(x,z))continue;
      if(out.some(p=>Math.abs(p.x-x)<1.5&&Math.abs(p.z-z)<1.5))continue;
      const y=surface(x,z)-.10-.35*steep;if(!Number.isFinite(y))continue;   // no ground here, no bush
      const kind=water(x,z)<30?'myrtle':h<.62?'lentisk':'kermes-oak',s=hill?r.range(.34,1.08):r.range(.62,1.12),tone=r.range(.86,1.12);
      out.push({kind,x,z,y,yaw:r.range(0,Math.PI*2),tiltX:r.range(-.06,.06),tiltZ:r.range(-.06,.06),
        sx:s*r.range(.9,1.35),sy:s*r.range(.75,1.1),sz:s*r.range(.9,1.35),detailReach:56,cr:tone*r.range(.96,1.08),cg:tone,cb:tone*.94});
    }
  }
  return out;
}

// The great vineyard on the slope between the road to Piraeus and the plain,
// at the start of the vintage. This file says where everything stands;
// vintage.js builds it.
//
// Read in translation: grapes are cut in September, shown to the sun ten days,
// shaded five and pressed on the sixth (Hesiod, Works and Days 609-614); a drying floor, pickers and treaders at work side by side
// (Odyssey 7.122-126); a vineyard with a path, props, ditch and fence at the
// vintage (Iliad 18.561-572); vines and fruit grafts on an Attic farm (Demosthenes
// 53.15); fox cubs that eat the grapes (Aristophanes, Knights 1076-1077, where
// the text was read without line numbers). Vines trained up trees are not in
// those passages: here they are conjectural.
// Conjectural: this plot, its size, its yard and every single vine. In a war
// year it is worked because it lies within sight of the wall.
import {RNG} from '../core/rng.js';
import {vineyard as plot,localOf,onPlot,pointOf} from '../data/farm-plots.js';

// u runs beside the road toward Piraeus, v away from it, down to the plain.
export const vintagePoint=(u,v)=>pointOf(plot,u,v);
export const vintageLocal=(x,z)=>localOf(plot,x,z);
export const vintageYaw=Math.atan2(-plot.u[1],plot.u[0]);
export const {extent}=plot;
export const lane=96,path=74;               // cart lane down the slope, foot path across it
export const yard={u:[68,92],v:[17,42]};     // press yard beside the lane
export const drying={u:[104,126],v:[15,30]};
export const floor={u:80,v:24},trays={u:73.5,v:34.5},jars={u:86,v:37.5},platform={u:187,v:24};
// Cut down and planted again: rows of cuttings.
export const replanted={u:[148,194],v:[104,131]};
// Vines on props stand nearest the yard, where the best grapes are.
export const propped={u:[104,150],v:[34,70]};
// Small elms along the lane carry vines from tree to tree.
export const treeRow=Array.from({length:11},(_,i)=>82+5*i);
/** Rows picked so far start from here down the slope. */
export const pickedFrom=100;

const inside=(q,u,v,p=0)=>u>q.u[0]-p&&u<q.u[1]+p&&v>q.v[0]-p&&v<q.v[1]+p;
const onWay=(u,v,p=0)=>Math.abs(u-lane)<1.8+p&&v>-4&&v<136||Math.abs(v-path)<1.0+p&&u>1&&u<199;
/** True on the vineyard's land and in its gateway. */
export const inVintage=(x,z,pad=0)=>onPlot(plot,x,z,pad);
export function vintageSward(x,z){
  if(!inVintage(x,z,.8))return;
  const [u,v]=vintageLocal(x,z);
  if(onWay(u,v)||inside(yard,u,v,-1)||inside(drying,u,v,-.6))return 0;
  if(onWay(u,v,.7)||inside(yard,u,v,.5)||inside(drying,u,v,.6))return .4;
  // A few weeds between the hoed rows, more by the walls.
  const edge=Math.min(u-extent.u[0],extent.u[1]-u,v-extent.v[0],extent.v[1]-v);
  return edge<2.2?.8:.10+.10*Math.sin(u*.7)*Math.sin(v*.9);
}

let made;
/** {u,v,x,z,kind:'gobelet'|'staked'|'cutting',form,yaw,scale,tone,ripe,fruit} */
export function vines(){
  if(made)return made;
  made=[];
  const [v0,v1]=[extent.v[0]+4.2,extent.v[1]-5];
  for(let j=0;v0+2.35*j<v1;j++){
    const row=new RNG('vintage/row/'+j),v=v0+2.35*j,shift=row.range(0,1.9),vigour=row.range(.92,1.08);
    for(let i=0;i<101;i++){
      const u=4+shift+1.92*i+row.range(-.17,.17),w=v+.22*Math.sin(u*.045+j*.6)+row.range(-.10,.10);
      const gone=row.random(),yaw=row.range(0,6.283),size=row.range(.84,1.17)*vigour,tone=row.range(.84,1.12),turn=row.random(),form=row.int(0,2),white=row.random();
      if(u>196||onWay(u,w,.85)||inside(yard,u,w,1.1)||inside(drying,u,w,1.1)||Math.hypot(u-platform.u,w-platform.v)<3.6||gone<.03||
        w>path+4&&Math.abs(u-lane)<5.2)continue;
      const kind=inside(replanted,u,w)?'cutting':inside(propped,u,w)?'staked':'gobelet',[x,z]=vintagePoint(u,w);
      made.push({u,v:w,x,z,kind,form:kind==='gobelet'?form:0,yaw,scale:size,tone,turn,white:white<.16,fruit:kind!=='cutting'&&w<pickedFrom});
    }
  }
  return made;
}

/** Solon's rule: a fig stands nine feet from the boundary, other trees five. */
export function fieldEdgeTrees(){
  const r=new RNG('vintage/edge trees'),out=[];
  const kinds=['fig','almond','pear','fig','quince','almond','fig','pomegranate'];
  for(let i=0;i<13;i++){
    const u=9+15.2*i+r.range(-2,2),kind=kinds[i%kinds.length],back=kind==='fig'?3.1:2.2,scale=r.range(.74,1.02);
    if(Math.abs(u-lane)<5)continue;
    const [x,z]=vintagePoint(u,extent.v[1]-back);out.push({x,z,kind,scale});
  }
  for(const [u,v,kind] of [[62.5,17,'fig'],[63,41,'pomegranate'],[128.5,18.5,'fig']]){const [x,z]=vintagePoint(u,v);out.push({x,z,kind,scale:.92})}
  return out;
}

export const breaches=[[42,8],[200,88],[0,52]];
export const walls=(()=>{
  const [a,b]=extent.u,[c,d]=extent.v,g=2.0;
  return [[[a,c],[lane-g,c]],[[lane+g,c],[b,c]],[[b,c],[b,d]],[[a,d],[a,c]],[[b,d],[lane+g,d]],[[lane-g,d],[a,d]]];
})();
/** Spots where pickers, treaders and a boy with a lyre can stand, for the people of the place. */
export const workers=[
  ...[[61,60],[69,62],[54,55.5],[118,55],[126,58],[134,50],[40,90],[52,92],[122,88],[130,90]].map(([u,v])=>{const j=Math.round((v-13.4)/2.35);return {role:'picker',u,v:13.375+2.35*j+.22*Math.sin(u*.045+(j+.5)*.6)}}),
  {role:'treader',u:79.4,v:23.6},{role:'treader',u:80.7,v:24.4},{role:'treader',u:73.5,v:34.5,tray:true},
  {role:'jar carrier',u:85,v:27.6},{role:'turns the drying grapes',u:113,v:22.5},{role:'watcher',u:187,v:24,raised:2.2},{role:'donkey with panniers',u:97.2,v:48},{role:'boy with a lyre',u:90,v:44.5},
].map(w=>{const [x,z]=vintagePoint(w.u,w.v);return {...w,x,z}});

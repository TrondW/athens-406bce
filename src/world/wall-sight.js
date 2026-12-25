// Is a plot outside the circuit wall wholly hidden from an eye inside it? The
// drawn curtain rises more than 10 m above the ground; 8.5 m are counted here,
// and nothing for 15 m on either side of a gate. Any doubt keeps the plot in view.
import {HISTORIC_GATES,THEMISTOCLEAN_WALL_RING as ring,isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {heightAt} from './athens_heightfield.js';

const TOP=8.5,GATE=15;
/** points: [x,y,z] along the upper outline of the plot. Returns (x,y,z)=>hidden. */
export function wallSight(points,ground=heightAt){
  const gates=HISTORIC_GATES.map(g=>ring[g.idx]);
  const covers=(x,y,z,[a,b,c])=>{
    for(let i=0;i<ring.length;i++){
      const p=ring[i],q=ring[(i+1)%ring.length],ex=q[0]-p[0],ez=q[1]-p[1],dx=a-x,dz=c-z,det=dx*ez-dz*ex;
      if(Math.abs(det)<1e-9)continue;
      const t=((p[0]-x)*ez-(p[1]-z)*ex)/det,s=((p[0]-x)*dz-(p[1]-z)*dx)/det;
      if(t<=0||t>=1||s<0||s>1)continue;
      const X=x+dx*t,Z=z+dz*t;
      if(gates.some(g=>Math.hypot(g[0]-X,g[1]-Z)<GATE))continue;
      if(y+(b-y)*t<ground(X,Z)+TOP)return true;
    }
    return false;
  };
  let at=[1e9,0,0],answer=false;
  return (x,y,z)=>{
    // Asked every frame, worked out again after each metre.
    if(Math.hypot(x-at[0],y-at[1],z-at[2])<1)return answer;
    at=[x,y,z];
    return answer=isInsideThemistocleanWall(x,z)&&points.every(p=>covers(x,y,z,p));
  };
}
/** Leaves a whole plot out of the picture while the wall stands before it, `unless` some of it stands on this side near (x,z). */
export function hideBehindWall(engine,group,points,unless=()=>false){
  if(!engine.onUpdate)return;
  const hidden=wallSight(points);
  engine.onUpdate(()=>{const p=engine.camera.position,o=engine.worldRoot.position;const x=p.x-o.x,z=p.z-o.z;group.visible=!hidden(x,p.y-o.y,z)||unless(x,z)});
}
/** Points along the edge of a rectangle in plot measure, `rise` above the ground. */
export function outline({u:[a,b],v:[c,d]},point,ground,rise,step=12){
  const out=[],put=(u,v)=>{const [x,z]=point(u,v);out.push([x,ground(x,z)+rise,z])};
  for(let i=0,n=Math.ceil((b-a)/step);i<=n;i++){put(a+(b-a)*i/n,c);put(a+(b-a)*i/n,d)}
  for(let i=1,n=Math.ceil((d-c)/step);i<n;i++){put(a,c+(d-c)*i/n);put(b,c+(d-c)*i/n)}
  return out;
}

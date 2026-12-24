// Walls of boxes on level ground, and Lykos going at them. Everything is measured on the drawn body.
import {Vector3} from 'three';
import {on,off} from '../../src/game/bus.js';
import {feelRig} from './feel.mjs';

export const X=-1500,Z=-1900;
export async function climbLab(){
  const rig=await feelRig(),{walker:w,hero}=rig;
  /** boxes: [x, z, half across, half along, height, tag, foot]; z counts away from him, he starts at 0. */
  const build=(boxes,ground=()=>0)=>{
    rig.land((x,z)=>ground(x-X,Z-z));const cw=new rig.World();for(const [x,z,a,b,h,tag='house',lo=-1] of boxes)cw.addOBB({cx:X+x,cz:Z-z,halfW:a,halfD:b,rotY:0,minY:lo,maxY:h,tag});w.collisionWorld=hero.world=cw;return cw;
  };
  /** One wall across his way, its face `at` metres ahead. */
  const wall=(high,deep,{at=3,tag,ground}={})=>build([[0,at+deep/2,6,deep/2,high,tag]],ground);
  const place=(x=0,z=0,yaw=0)=>{w.enterAt(X+x,Z-z,yaw,-.1);w.setThirdPerson(true);hero.camera.reset();for(let i=0;i<30;i++)w.update(1/60)};
  /** Goes at the wall (stand, walk, run, sprint: Shift twice, which the walker tells by the real clock), jumps, and is measured until he has stood for a second. */
  const go=({how='walk',clock=()=>1/60,at=3,after=1.1,gap=how==='sprint'?1.45:how==='run'?1.3:how==='walk'?.95:.5,keep=false}={})=>{
    const m=hero.motion,k=m.scale,heard=[],stop=['climb','climbed','climb:off','barred','trespass','jump','land'].map(n=>{const f=e=>heard.push([n,{...e}]);on(n,f);return ()=>off(n,f)}),world=p=>m.toWorld(p.x,p.z,{y:m.y+k*p.y});
    if(how==='stand')place(0,at-gap);else{place();rig.down('KeyW');if(how==='run'||how==='sprint'){w._shiftAt=how==='sprint'?performance.now():-1e4;rig.down('ShiftLeft')}for(let i=0;i<300&&Z-w.worldPos.z<at-gap;i++)w.update(clock())}
    rig.down('Space');const r={heard,time:null,kind:null,jolt:{},hands:0,feet:0,near:9,sink:0,shin:0,rows:[]},last={};let t=0,began=null,done=null;
    for(let i=0;t<5;i++){
      const dt=clock();w.update(dt);t+=dt;if(i===2){rig.up('Space');if(!keep){rig.up('KeyW');rig.up('ShiftLeft')}}
      const c=hero.vault?.climb;if(c&&began===null){began=t;r.kind=c.l.kind;r.l=c.l;r.way=c.way}if(began!==null&&!c&&done===null){done=t;r.time=t-began}
      if(began!==null)for(const [n,p] of [['hip',world(m.pose.P('Pelvis'))],['head',world(m.pose.P('Head'))],['eye',w.engine.camera.position]]){const q=last[n]??=[];q.push([p.x,p.y,p.z,dt]);if(q.length>3)q.shift();if(q.length===3){const [a,b,e]=q,A=Math.hypot(...[0,1,2].map(j=>((e[j]-b[j])/e[3]-(b[j]-a[j])/b[3])*2/(e[3]+b[3])));if(!(r.jolt[n]>=A)){r.jolt[n]=A;r[n+'At']=t-began}}}
      if(c){
        r.near=Math.min(r.near,hero.camera.dist);
        for(let j=0;j<2;j++){
          const keys=c.way.hands[j].P,o=[...keys.at(c.t)],b=[...keys.at(c.t-.02)],P=c.place(o[0],o[1],o[2],new Vector3()),h=world(m.pose.hold(j?'R':'L'));
          if(c.on[2+j]>.98&&Math.hypot(...o.map((x,i)=>x-b[i]))<.002)r.hands=Math.max(r.hands,Math.hypot(h.x-P.x,h.y-P.y,h.z-P.z));
          const f=[...c.way.feet[j].at(c.t)],g=c.way.feet[j].at(c.t-.03),Q=c.place(f[0],f[1],f[2],new Vector3()),s=rig.soles()[j].ball,e=Math.hypot(s.x-Q.x,s.y-Q.y,s.z-Q.z);if(Math.hypot(f[0]-g[0],f[1]-g[1],f[2]-g[2])<.002&&!(c.t>c.way.quit*.4&&f[2]<.01))if(e>r.feet){r.feet=e;r.footAt=[j,c.t,f.map(x=>+x.toFixed(2)),k*Math.hypot(...[0,1,2].map(q=>["x","y","z"][q]).map(q=>m.pose.P(["L","R"][j]+"_Thigh")[q]-m.pose.P(["L","R"][j]+"_Foot")[q]))]}
        }
      }
      if(done!==null&&t-done>after||began===null&&t>1.2)break;
    }
    for(const s of stop)s();rig.up('KeyW');rig.up('ShiftLeft');rig.up('Space');
    r.end={x:w.worldPos.x-X,z:Z-w.worldPos.z,y:w._feetY};r.free=!hero.world.resolveCapsule(w.worldPos.x,w.worldPos.z,w._feetY+.02,w.playerRadius*.75,1.5).hitCount;r.view=hero.camera.dist;return r;
  };
  return {rig,w,hero,build,wall,place,go};
}

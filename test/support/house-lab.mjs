// Lykos goes through the doors of his own house, by hand (the player turns the
// view towards the way) and by stick (the view is left alone), on lines that
// are never quite the same. What the lens does is kept picture by picture.
// Only his plot stands here: no city, a second to load.
import {AthensCollisionWorld} from '../../src/core/collision_world.js';
import {HomePlot} from '../../src/world/home-plot.js';
import {homeAt,HOME,homeFloor} from '../../src/world/home-site.js';
import {ballCast,inStone} from '../../src/game/hero-camera.js';
import {buildRider,wrap} from './city-rig.mjs';

const H=homeAt;
export const WAYS={2:[H(0,2.2),H(0,-1.5),H(1.2,-5),H(3.0,-6.3),H(5,-6.3),H(6.6,-7.4),H(6.2,-5.5),H(5,-6.3),H(2.9,-6.3),H(0,-6),H(0,-2)],
  5:[H(0,-3),H(1.2,-5),H(3.0,-6.3),H(5,-6.3),H(5.4,-7.4),H(5.4,-9.6),H(5.8,-10.8),H(5.4,-9.2),H(5.35,-7),H(5,-6.3),H(2.9,-6.3),H(0,-6)],
  7:[H(0,-3),H(1.4,-2.6),H(3.0,-3.05),H(5.2,-3.05),H(6,-2.6),H(5.2,-3.05),H(3,-3.05),H(1.4,-5),H(3.0,-6.3),H(5,-6.3),H(6.6,-7.4)]};
/** camera: makes another camera, to compare. */
export async function houseLab(camera=null){
  const world=new AthensCollisionWorld(),flat=()=>HOME.level,rig=await buildRider({world,floor:(x,z)=>homeFloor(x,z)??HOME.level}),{walker:w,hero,engine}=rig,plot=new HomePlot({root:{add(){},remove(){}},collision:world,ground:flat});
  plot.choice='workshop';const Camera=hero.camera.constructor;
  /** by: 'hand' | 'stick'; k: which of the lines, all a hand's breadth apart. */
  function walk(stage,by,k,{dt=1/60}={}){
    plot.stage=stage;const cam=hero.camera=camera?.()??new Camera();cam.side=k%2?-1:1;cam.sideX.set(cam.side);
    const line=WAYS[stage].map(([x,z],i)=>i?[x+Math.sin(k*7.1+i*3.3)*.14,z+Math.cos(k*5.7+i*2.1)*.14]:[x,z]),rows=[],face=(x,z)=>Math.atan2(w.worldPos.x-x,w.worldPos.z-z);
    rig.up('KeyW');w.touchMove=null;w.enterAt(...line[0],face(...line[1])||Math.atan2(line[0][0]-line[1][0],line[0][1]-line[1][1]),-.1);w.yaw=face(...line[1]);w.setThirdPerson(true);hero.looked=9;for(let i=0;i<40;i++)w.update(dt);
    let i=1,t=0,left=1.5,vy=0,since=0;
    while(t<40){
      if(i<line.length){
        const [x,z]=line[i];if(Math.hypot(x-w.worldPos.x,z-w.worldPos.z)<(by==='hand'?.5:.35)){i++;since=0;continue}if((since+=dt)>6){rows.stuck=i;break}
        if(by==='hand'){const g=wrap(face(x,z)-w.yaw),a=Math.max(-14,Math.min(14,20*g-9*vy));vy=Math.max(-3.2,Math.min(3.2,vy+a*dt));w.yaw+=vy*dt;rig.down('KeyW')}
        else{const a=face(x,z)-w.yaw;w.touchMove={x:-Math.sin(a),y:-Math.cos(a),run:false}}
      }else{rig.up('KeyW');w.touchMove=null;if(by==='hand'&&Math.abs(vy)>1e-3){vy*=Math.exp(-8*dt);w.yaw+=vy*dt}if((left-=dt)<0)break}
      w.update(dt);t+=dt;const c=engine.camera.position,[lx,lz]=engine.floatingOrigin.worldToLocalXZ(0,0),q=[c.x-lx,c.y,c.z-lz],C=hero.camera;
      rows.push({t,q,x:w.worldPos.x,z:w.worldPos.z,e:C.eyes.x,dist:C.dist,stone:inStone(world,q,.06),hid:ballCast(world,[w.worldPos.x,w._feetY+1.55,w.worldPos.z],q,.04)<1,side:C.sideX.x,slip:C.slipX.x,shade:C.shade,safe:C.out.safe});
    }
    rig.up('KeyW');w.touchMove=null;let most=0,at=0;for(let j=20;j<rows.length;j++){const [a,b,c]=[rows[j-2].q,rows[j-1].q,rows[j].q],v=Math.hypot(...c.map((x,n)=>x-2*b[n]+a[n]))/dt/dt;if(v>most){most=v;at=j}}
    return {rows,most,at,stone:rows.filter(r=>r.stone).length,hid:rows.filter(r=>r.hid).length*dt,eyes:rows.filter(r=>r.e>.99).length*dt,neck:rows.filter(r=>r.dist<1&&r.e<.02).length*dt,stuck:rows.stuck};
  }
  return {walk,rig,plot,world};
}

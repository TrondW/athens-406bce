import {heightAt} from '../world/athens_heightfield.js';

// Local coordinates for the approaches. z starts at the exterior plaster.
// The side flights fit between a projecting jamb and the street parapet.
// Only the herm (or shop jar) and a small pot fit on the closed end.
export function porchLayout(spec,plan){
  const hd=spec.d/2,hw=spec.w/2;
  const parallel=plan.mode==='parallel',side=parallel?-plan.stairDir:-1;
  const shop=['pottery_workshop','olive_press','bakery','tavern'].includes(spec.archetype);
  const seed=Math.abs(Math.round(spec.x*7+spec.z*13));
  const shadows=[],scans=[],pads=[],ledges=[];
  const shade=({x,y,z},w,d)=>shadows.push([x,y,z,w,d]);
  const scan=(id,x,y,z,ry,scale,w,d)=>{
    const pose={x,y,z,ry,scale};
    scans.push({id,pose});
    shade(pose,w,d);
  };
  const ground=(x,z)=>heightAt(...plan.toWorld(x,z))-plan.floorY;
  // A level paving stone under each item on sloping cobbles. Sample its
  // own four corners, since the bench can stand several courses higher.
  function pad(x,z,w,d){
    const levels=[ground(x,z)];
    for(const a of [-.5,.5])for(const b of [-.5,.5])levels.push(ground(x+a*w,z+b*d));
    const y=Math.max(...levels)+.018;
    pads.push({x,y,z,w,d,h:y-Math.min(...levels)+.084});
    return y;
  }
  const y=parallel?0:-.02;
  // The side flight turns past this jamb. A broom here would cut the
  // gap to the corner post below shoulder width for the walker.
  const broom=parallel?null:{x:1.31,y:0,z:hd+.60,reach:.30,lean:-.083};
  if(!parallel){
    shade(broom,.39,.22);
    const cheek=plan.landingHalfW+.22;
    ledges.push([shop?-2.55:-hw+.22,-cheek,shop?.68:.72],
      [cheek,shop?2.55:3.36,shop?.68:.72]);
  }
  const angle=.65+(seed%5)*.30;
  if(parallel)scan('potted_plant_02',side*1.235,0,hd+1.087,angle,.82,.40,.40);
  else scan('potted_plant_02',shop?2.14:2.055,y,hd+.405,angle,.95,.48,.47);

  if(shop){
    const jar=parallel?{x:side*1.234,y,z:hd+.652}:{x:-2.15,y,z:hd+.397};
    shade(jar,.50,.50);
    return {broom,jar,scans,pads,shadows,ledges};
  }

  const bx=parallel?side*Math.min(hw-1.25,3.35):-hw*.58,bz=hd+(parallel?.68:.36);
  const bench={x:bx,y:parallel?ground(bx,bz):y,z:bz};
  if(!parallel)shade(bench,2.05,.69);
  scans.push({id:'throw_pillows_01',pose:{x:bx+.56,y:bench.y+.653,z:bz-.034,ry:-.35,scale:.68}});
  const herbX=bx+(parallel?side*1.11:-1.13),herbZ=bz+.02;
  const herbY=parallel?pad(herbX,herbZ,.43,.45):y;
  scan('potted_plant_02',herbX,herbY,herbZ,.8,.92,.42,.43);
  if(parallel){
    const x=side*2.128,z=hd+.615;
    scan('wicker_basket_02',x,pad(x,z,.62,.52),z,-.35,.80,.59,.43);
    scan('ceramic_vase_01',bx-.707,bench.y+.555,bz,.42,.72,.30,.31);
  }else{
    scan('ceramic_vase_01',2.398,y,hd+.487,.42,.76,.36,.36);
    scan('ceramic_vase_04',2.577,y,hd+.275,-.65,.56,.30,.30);
    scan('wicker_basket_02',3.005,y,hd+.414,-.26,.84,.67,.53);
  }
  // The sponsor's plinth is bonded into the stone cheek as part of its
  // baked facade. Nikias has a separate free-standing base.
  const herm=parallel?{x:side*1.24,y,z:hd+.644}
    :{x:spec.id==='choragos-house-south'?-1.98:-2.08,y,z:hd+.42};
  shade(herm,parallel?.54:.67,parallel?.54:.58);
  // Tops of the two moulded limestone copings and of the baked marble one.
  const lamp=parallel?{x:side*1.61,y:.86,z:hd+.737}
    :{x:-(plan.landingHalfW+.12),y:spec.id==='choragos-house-south'?.2945:.324,z:hd+plan.landingDepth*.58};
  shade(lamp,.153,.153);
  return {broom,herm,bench,lamp,scans,pads,shadows,ledges};
}

// Full widths and heights relative to the shell floor. Retaining walls
// run down to the foot of the stairs so a walker at street level cannot
// enter the raised platform sideways. The bottom two side treads stay open.
export function porchObstacles(spec,plan){
  const {landingDepth:d,stepRise,stepTread,stepCount}=plan;
  const {bench,herm,jar,ledges,pads}=porchLayout(spec,plan);
  const hd=spec.d/2,base=-plan.totalDrop-1.35,boxes=[];
  for(const side of [-1,1])boxes.push([side*(plan.doorW/2+.16),hd+.19,.36,.38,0,2.67]);
  for(const [a,b,depth] of ledges)boxes.push([(a+b)/2,hd+depth/2,b-a,depth,base,-.02]);
  if(bench)boxes.push([bench.x,bench.z,1.75,.52,bench.y-.35,bench.y+.65]);
  if(herm)boxes.push([herm.x,herm.z,.44,.42,herm.y,herm.y+1.57]);
  if(jar)boxes.push([jar.x,jar.z,.36,.36,jar.y,jar.y+.66]);
  for(const pad of pads)boxes.push([pad.x,pad.z,pad.w,pad.d,pad.y-pad.h,pad.y+.36]);
  if(plan.mode==='parallel'){
    const {stairDir:dir,flightStartX:start,landingMinX:a,landingMaxX:b}=plan;
    const closed=dir>0?a+.11:b-.11,rail=hd+d-.11;
    boxes.push([closed,hd+d/2,.28,d,base,.84],[(a+b)/2,rail,b-a,.28,base,0]);
    // Below the landing, keep the retaining wall at full depth. On the
    // landing the coping is below the arms. The 42 cm shoulder envelope
    // can reach 18 cm over its inner edge while the hips stay 24 cm back.
    boxes.push([(a+b)/2,rail+.09,b-a,.10,0,.84]);
    const count=stepCount-2;
    for(let i=0;i<count;i+=2){
      const span=Math.min(count-i,2);
      boxes.push([start+dir*(i+span/2)*stepTread,rail,span*stepTread+.04,.28,base,.49-(i+1)*stepRise]);
    }
    boxes.push([start+dir*(count*stepTread+.02),rail,.34,.34,base,.695-count*stepRise]);
  }else{
    for(const side of [-1,1]){
      const x=plan.landingHalfW+.12;
      boxes.push([side*x,hd+d/2,.28,d+.1,base,.2945]);
      for(let i=0;i<stepCount;i++)boxes.push([side*(x+.04*Math.min(2,i)),
        hd+d+(i+.5)*stepTread,.27,stepTread+.06,base,.25-(i+1)*stepRise]);
    }
  }
  return boxes;
}

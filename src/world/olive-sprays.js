import {station,sideGrowth} from './olive-form.js';
import {species} from '../plants/species.js';
import {Vector3} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

const up=new Vector3(0,1,0);
const {sin,cos,PI}=Math;
const leafTones=species.olive.leaf;

// Separate the random streams so leaf counts and crops cannot move the
// woody skeleton. All dimensions are local metres. See OLIVE_EVIDENCE.md.
export function oliveSprays({vertex,indices,wood,compact}){
  const branch=mulberry32(72191),leaf=mulberry32(52587),crop=mulberry32(7345);
  const stats={shoots:0,leaves:0,folded:0,fruit:0,renewal:0};

  // A hanging drupe with a slightly offset style scar. Its pedicel begins
  // inside a bearing node. The short green stalk penetrates the shoulder.
  function fruit(foot,side,light){
    const down=side.clone().multiplyScalar(.63).addScaledVector(up,-1.4).normalize();
    const axis=foot.clone().addScaledVector(down,.017+crop()*.015);
    const width=.0056+.0022*crop(),length=.015+.008*crop();
    const across=down.clone().cross(up).normalize(),out=down.clone().cross(across);
    const stem=axis.clone().addScaledVector(down,.003);
    wood([foot,foot.clone().lerp(stem,.5).addScaledVector(side,.003),stem],.0012,.0008,3,2);
    const tint=species.olive.fruit[crop()<.6?0:1];
    const north=vertex(axis,tint,light*.58);
    const sides=6;
    for(let i=1;i<=4;i++){
      const t=PI*i/5,y=(1-cos(t))*.5;
      const r=width*sin(t)*(1.08-.16*y);
      for(let k=0;k<sides;k++){
        const a=k*2*PI/sides;
        const p=axis.clone().addScaledVector(down,y*length)
          .addScaledVector(across,r*cos(a)+y*y*.0013).addScaledVector(out,r*sin(a));
        const j=vertex(p,tint,light*(.72+.27*sin(t)+.09*cos(a)));
        const next=j+(k===sides-1?1-sides:1);
        if(i===1)indices.push(north,next,j);
        else indices.push(j-sides,next-sides,j,j,next-sides,next);
      }
    }
    const scar=vertex(axis.clone().addScaledVector(down,length).addScaledVector(across,.0013),
      0x685831,.62*light);
    for(let k=0;k<sides;k++)indices.push(scar-sides+k,scar-sides+(k+1)%sides,scar);
    stats.fruit++;
  }

  // U within ±.04 of 1 measures the distance to the midrib. Positive
  // V weights flutter. A paired blade and its opposite share a fixed foot.
  function blade(foot,dir,size,half,light,detail){
    const edge=dir.clone().cross(up).normalize().applyAxisAngle(dir,(leaf()-.5)*1.54);
    const normal=edge.clone().cross(dir);
    const tip=foot.clone().addScaledVector(dir,size).addScaledVector(normal,-size*(.038+.083*leaf()))
      .addScaledVector(edge,size*(leaf()-.5)*.12);
    const tint=leafTones[Math.floor(leaf()*leafTones.length)];
    const flex=.11+.092*leaf();
    const j=vertex(foot,tint,.55*light,.0001,1);
    if(detail){
      // Two cupped cross-sections carry a raised spine and rolled edges.
      // Give the outer section a slight twist. Its acute tip catches sky.
      const twist=(leaf()-.5)*.48;
      for(const t of [.29,.64]){
        const centre=foot.clone().lerp(tip,t).addScaledVector(normal,.025*size);
        const w=half*(t<.5?.94:.86);
        const across=edge.clone().applyAxisAngle(dir,twist*(t-.38));
        const bend=.18*w;
        const v=flex*t*t;
        vertex(centre.clone().addScaledVector(across,w).addScaledVector(normal,-bend),tint,.87*light,v,1.04);
        vertex(centre,tint,1.09*light,v,1);
        vertex(centre.clone().addScaledVector(across,-w).addScaledVector(normal,-bend),tint,.94*light,v,.96);
      }
      vertex(tip,tint,1.12*light,flex,1);
      indices.push(j,j+1,j+2,j,j+2,j+3,
        j+1,j+4,j+2,j+2,j+4,j+5,j+2,j+5,j+3,j+3,j+5,j+6,
        j+4,j+7,j+5,j+5,j+7,j+6);
      stats.folded++;
    }else{
      const mid=foot.clone().lerp(tip,.45).addScaledVector(normal,-.11*half);
      vertex(mid.clone().addScaledVector(edge,half),tint,light,.28*flex,1.04);
      vertex(tip,tint,1.15*light,flex,1);
      vertex(mid.addScaledVector(edge,-half),tint,.91*light,.28*flex,.96);
      indices.push(j,j+1,j+2,j,j+2,j+3);
    }
    stats.leaves++;
  }

  function spray(axis,count,exposure,renewal=false,secondary=false){
    stats.shoots++;
    if(renewal)stats.renewal++;
    const spin=leaf()*PI;
    const fruitNode=!compact&&!renewal&&crop()<.106 ? 2+Math.floor(crop()*5) : -1;
    const size=.077+.017*leaf();
    const width=.102+.026*leaf();
    for(let i=0;i<count;i++){
      const t=(i+.63+.23*leaf())/count;
      const foot=station(axis,t);
      const seg=Math.floor(t*(axis.length-1));
      const tangent=axis[seg+1].clone().sub(axis[seg]).normalize();
      const side=tangent.clone().cross(up).normalize();
      const cross=side.clone().cross(tangent);
      const angle=spin+i*PI/2+.5*t+(leaf()-.5)*.16;
      const spread=side.multiplyScalar(cos(angle)).addScaledVector(cross,sin(angle));
      const light=exposure*(.76+.38*t);
      for(const sign of [-1,1]){
        const dir=spread.clone().multiplyScalar(sign).addScaledVector(tangent,.54+.61*t);
        dir.y*=.83;
        const len=size*(.92+.14*leaf())*(1-.24*t**4);
        blade(foot,dir.normalize(),len,len*width,light,!compact&&(renewal||(!secondary&&foot.y<2.90)));
      }
      if(i===fruitNode)fruit(foot,spread,light);
    }
  }

  function fan(bough,outer){
    const count=compact?14:24;
    const end=bough.at(-1);
    const bearing=Math.atan2(outer.z,outer.x);
    const veil=branch()<.57;
    const length=.45+.17*branch();
    const light=Math.min(1.24,.63+.21*(end.y-2.3)+.12*branch());
    for(let i=0;i<count;i++){
      // The terminal continues the bough. Side shoots alternate between
      // its flanks. Older outer sprays bend down under their own weight.
      const t=i===0?1:.34+.65*((i-1+branch())/(count-1));
      const root=station(bough,t);
      const angle=bearing+(i===0?0:(i%2?1:-1)*(.31+branch()*1.86));
      const len=length*(.65+.55*branch());
      const drop=(veil ? .39 : .08)+.18*(1-t);
      const rise=.04+.54*branch()-drop;
      const tip=root.clone().add(new Vector3(cos(angle)*len,rise,sin(angle)*len));
      // Keep the west court walk clear even under the lowest droop.
      tip.y=Math.max(tip.y,2.33);
      const middle=root.clone().lerp(tip,.48);
      middle.y+=.043+.09*branch();
      middle.x+=.052*sin(2*angle);
      const axis=wood([root,middle,tip],.005+.002*branch(),.0014,3,3);
      spray(axis,compact?15:15+Math.floor(branch()*5),light*(.77+.28*t));
    }
  }

  // Shorter shoots spring from older wood inside the outer fans. The
  // lower pair falls away from the leader. Higher pairs reach into the
  // sunlit interior, breaking the large fork silhouette into small gaps.
  const random=mulberry32(1709);
  function inner(limb){
    const apex=limb.at(-1);
    const heading=Math.atan2(apex.z,apex.x);
    for(let j=0;j<5;j++){
      const t=.36+.118*j+.035*random();
      const root=station(limb,t);
      const a=heading+(j%2?1:-1)*(.76+.95*random());
      const reach=.48+.45*random();
      const tip=root.clone().add(new Vector3(reach*cos(a),.36+.48*random(),reach*sin(a)));
      tip.y=Math.max(2.93,tip.y);
      const spur=wood(sideGrowth(limb,t,tip,a+1.76*j),.028,.004,6,14);
      for(let k=0;k<13;k++){
        const base=station(spur,k===0?1:.48+.50*random());
        const angle=a+(random()-.5)*4.1;
        const len=.32+random()*.32;
        const end=base.clone().add(new Vector3(len*cos(angle),random()*.68-.34,len*sin(angle)));
        end.y=Math.max(2.37,end.y);
        const bend=base.clone().lerp(end,.42);
        bend.y+=.12;
        spray(wood([base,bend,end],.0047,.0012,3,3),15,.73+.23*random(),false,true);
      }
    }
  }

  function renew(roots){
    // A few vertical, non-bearing shoots grow directly out of exposed
    // buttresses. Leave the gate-facing central fork visible.
    for(const [i,t,lean,height] of [[0,.69,.15,.54],[0,.715,-.04,.34],[4,.68,.14,.45],[7,.70,-.02,.26]]){
      const base=station(roots[i],t),end=base.clone();
      end.y+=height;
      end.x+=.13*cos(i*2.4)+lean;
      end.z+=.15*sin(i*2.4)-.08;
      const mid=base.clone().lerp(end,.46);
      mid.z-=.046;
      spray(wood([base,mid,end],.006,.0016,4,4),Math.round(33*height),.84,true);
    }
  }
  return {stats,fan,inner,renew};
}

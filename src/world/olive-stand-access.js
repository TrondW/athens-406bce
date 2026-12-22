// A clear trunk can still leave a low lateral across a lane. Reserve
// walking height using the visible grade at the foot of the perpendicular
// to each path. Only turn a tree if its current scaffold needs clearance.
import {Euler,Matrix4,Vector3} from 'three/webgpu';
import {oliveScaffold} from './grove-olive.js';
import {oliveAge,oliveCrown} from './olive-stand.js';
import {residentialPaths as traced,directPoints as traceEnds} from '../city/residential-paths.js';
import {stillWalked} from '../city/residential-reserves.js';
import {inQuarter} from '../city/city-plan.js';
// Trails to houses that gave way to planned streets need no headroom.
const residentialPaths=traced.filter(stillWalked),directPoints=traceEnds.filter(p=>!inQuarter(...p,12));

function corridors(paths,entrances){
  const cells=new Map(),cell=x=>Math.floor(x/16),key=(i,j)=>4096*i+j;
  function add([x,z],[a,b]){
    const dx=a-x,dz=b-z,len2=dx*dx+dz*dz;
    const segment={x,z,dx,dz,inv:len2?1/len2:0};
    for(let i=cell(Math.min(a,x));i<=cell(Math.max(a,x));i++){
      for(let j=cell(Math.min(b,z));j<=cell(Math.max(b,z));j++){
        const id=key(i,j);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(segment);
      }
    }
  }
  for(const {pts} of paths)for(let i=1;i<pts.length;i++)add(pts[i-1],pts[i]);
  for(const p of entrances)add(p,p);
  return (x,z,r)=>{
    const nearby=new Set();
    for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++){
      const list=cells.get(key(i,j));
      if(list)for(const s of list){
        const u=x-s.x,v=z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv));
        if((u-s.dx*t)**2+(v-s.dz*t)**2<r*r)nearby.add(s);
      }
    }
    return [...nearby];
  };
}

// Sample each span at 12 cm or less. The radius includes the extreme
// bark ridge (up to 21.4% on mature trunks) and a half-step between
// stations. The longer trunk section below grade needs no extra samples.
function stations(name){
  const samples=[];
  for(const axis of oliveScaffold(name)){
    for(let i=1;i<axis.length;i++){
      const a=axis[i-1],b=axis[i];
      const count=Math.ceil(b.centre.distanceTo(a.centre)/.12);
      for(let j=1;j<=count;j++){
        const t=j/count,p=a.centre.clone().lerp(b.centre,t);
        const r=a.radius+(b.radius-a.radius)*t;
        if(p.y<.1)continue;
        samples.push({p,r:r*1.22+.06,tip:i===axis.length-1&&j===count});
      }
    }
  }
  // Allow outer leaves over the shoulders. Keep the inner, densely
  // painted part of each folded spray away from a walking eye.
  const positions=oliveCrown(name).attributes.position,point=new Vector3();
  for(let i=0;i<positions.count;i+=4){
    const p=new Vector3();
    for(let k=0;k<4;k++)p.add(point.fromBufferAttribute(positions,i+k));
    p.multiplyScalar(.25);
    let radius=0;
    for(let k=0;k<4;k++)radius=Math.max(radius,p.distanceTo(point.fromBufferAttribute(positions,i+k)));
    samples.push({p,r:radius*.62,leaf:true});
  }
  return samples;
}

export function fitOliveWalks(stands,ground,vacant,paths=residentialPaths,entrances=directPoints){
  const nearby=corridors(paths,entrances),matrix=new Matrix4(),rotation=new Euler(),scale=new Vector3();
  const point=new Vector3(),result={turned:0,narrowed:0,raised:0,blocked:0};
  for(const [name,plots] of stands){
    const samples=stations(name);
    for(const tree of plots){
      const {x,y,z,sx,sy,sz=sx,yaw=0,tiltX=0,tiltZ=0}=tree;
      const segments=nearby(x,z,4.5*Math.max(sx,sy,sz)+.5);
      if(!segments.length)continue;
      function clear(turn,width,lift,guard){
        scale.set(sx*width,sy*lift,sz*width);
        matrix.makeRotationFromEuler(rotation.set(tiltX,yaw+turn,tiltZ)).scale(scale).setPosition(x,y,z);
        const size=Math.max(scale.x,scale.z);
        // A tall, narrow tree needs different bounds along each axis.
        // Project its local upright onto the lane, including planting tilt.
        const e=matrix.elements,lean=Math.hypot(e[4],e[6])/scale.y;
        const horizontal=Math.sqrt(size**2+Math.max(0,scale.y**2-size**2)*lean**2);
        const vertical=Math.sqrt(scale.y**2+Math.max(0,size**2-scale.y**2)*lean**2);
        for(const {p,r,tip,leaf} of samples){
          const q=point.copy(p).applyMatrix4(matrix);
          const margin=horizontal*r;
          if(guard&&!leaf&&!vacant(q.x,q.z,tip?size*1.06:margin,true))return false;
          const reach=(leaf?.14:.43)+margin;
          for(const s of segments){
            const u=q.x-s.x,v=q.z-s.z,t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv));
            if((u-s.dx*t)**2+(v-s.dz*t)**2>reach*reach)continue;
            const h=q.y-ground(s.x+s.dx*t,s.z+s.dz*t);
            if(h+vertical*r>=(leaf?1.47:.5)&&h-vertical*r<=(leaf?1.85:1.96))return false;
          }
        }
        return true;
      }
      if(clear(0,1,1,false))continue;
      // If a plot is too confined to turn the arms away, leave their
      // direction alone and pull the whole frame closer to the fixed root.
      let solution=null;
      for(const [width,lift] of [[1,1],[.9,1],[.8,1],[.7,1],[.7,1.12],[.6,1.14],[.5,1.18],[.45,1.2]]){
        for(let step=width===1?1:0;step<=24;step++){
          const turn=Math.ceil(step/2)*(step%2?1:-1)*Math.PI/12;
          if(clear(turn,width,lift,turn!==0)){
            solution={turn,width,lift};
            break;
          }
        }
        if(solution)break;
      }
      if(!solution){result.blocked++;continue;}
      if(solution.turn)result.turned++;
      if(solution.width<1)result.narrowed++;
      if(solution.lift>1)result.raised++;
      tree.oliveStage=oliveAge(tree);
      tree.yaw=yaw+solution.turn;
      tree.sx=sx*solution.width;
      tree.sz=sz*solution.width;
      tree.sy=sy*solution.lift;
    }
  }
  return result;
}

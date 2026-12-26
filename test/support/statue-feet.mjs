// Where a cast statue stands, for tests: its feet against the stone below.
import {readFileSync} from 'node:fs';
import {Box3,Matrix4,Raycaster,Vector3} from 'three';
import {readCast} from '../../src/sculpt/gallery.js';

const casts=new Map();
export function castOf(figure){
  if(!casts.has(figure)){
    const b=readFileSync(new URL('../../assets/sculpture/'+figure+'.bin',import.meta.url));
    casts.set(figure,readCast(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))[0].geometry);
  }
  return casts.get(figure);
}
/** Every point of the soles in the world: how many have stone within a finger's breadth below, and the widest gap there. */
export function footing(site,stones,within=.02){
  const s=site.scale,c=Math.cos(site.ry)*s,k=Math.sin(site.ry)*s,h=site.mirror?-1:1;
  const pose=new Matrix4().set(c*h,0,k,site.x,0,s,0,site.y,-k*h,0,c,site.z,0,0,0,1);
  const p=castOf(site.figure).attributes.position,v=new Vector3(),soles=new Box3(),body=new Box3(),feet=[];
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(pose);body.expandByPoint(v);
    if(p.getY(i)<within){soles.expandByPoint(v);feet.push(v.clone())}
  }
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.6);
  const step=Math.max(1,Math.floor(feet.length/90));let held=0,tried=0,gap=0;
  for(let i=0;i<feet.length;i+=step){
    tried++;ray.ray.origin.set(feet[i].x,site.y+.5,feet[i].z);
    const near=ray.intersectObjects([stones].flat(),true).map(q=>Math.abs(q.point.y-site.y)).sort((a,b)=>a-b)[0];
    if(near<.03){held++;gap=Math.max(gap,near)}
  }
  return {soles,body,gap,held:held/tried,feet:feet.length};
}

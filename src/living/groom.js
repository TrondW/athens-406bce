// Root short facial hair on actual facial triangles. All distances refer to
// the actor's two eye centres. The same jaw and head transforms animate both.
import { BufferGeometry, Float32BufferAttribute, Vector3, MathUtils } from 'three/webgpu';
import { mulberry32 } from '../core/rng.js';
import {strandTier} from './surface-tier.js';

const { smoothstep } = MathUtils;
const { abs, max, min, sin, cos, sqrt } = Math;

export function beardMask(x, y, z) {
  const a = abs(x);
  // Diffuse the upper edge into the cheek. Keep pigmentation and strand
  // density registered even where the smile raises one side of the lip.
  const patches = .0034*sin(264*x+86*z) + .0021*sin(566*x-113*z);
  const line = .062 - .017*smoothstep(a,.021,.05) - .031*smoothstep(a,.043,.068) + patches;
  // The transition on the cheek is softer than the edge near the lip.
  const cheek = smoothstep(-y, line-.015, line+.017);
  const moustache = smoothstep(-y, .048 + .18*a, .056 + .12*a) *
    (1 - smoothstep(a, .020,.030)) * (1 - smoothstep(-y,.064,.068));
  const mouth = 1 - smoothstep(Math.hypot(x/.024,(y+.068)/.0108), .82, 1.16);
  const underLip = smoothstep(-y, .075,.089-.007*bellTuft(x));
  const shape = max(moustache, cheek * max(smoothstep(a,.013,.032),underLip));
  const sideburn = smoothstep(a,.052,.066)*smoothstep(-y,-.008,.022);
  return max(shape,sideburn) * (1-mouth) * smoothstep(z,-.061,-.031)
    * smoothstep(y,-.124,-.107) * (1-smoothstep(a,.065,.074));
}

function bellTuft(x) {
  return 1-smoothstep(abs(x),.002,.011);
}

export function facialHair(geometry, rig) {
  const {position,normal} = geometry.attributes;
  const eye = new Vector3(...rig.eye);
  const right = new Vector3(...rig.side), up = new Vector3(...rig.up), front = new Vector3(...rig.front);
  const pos=[], norm=[], colors=[], tex=[], index=[];
  const rng=mulberry32(40672);
  const a=new Vector3(), b=new Vector3(), c=new Vector3(), cross=new Vector3();
  const p=new Vector3(), n=new Vector3(), rel=new Vector3(), tmp=new Vector3();
  const dir=new Vector3(), lateral=new Vector3(), pt=new Vector3();
  const source = geometry.index?.array;
  for(let i=0; i<(source?.length ?? position.count); i+=3) {
    const ia=source?source[i]:i,ib=source?source[i+1]:i+1,ic=source?source[i+2]:i+2;
    a.fromBufferAttribute(position,ia);
    if (a.y > eye.y+.013 || a.y<eye.y-.132 || a.z < eye.z-.078) continue;
    b.fromBufferAttribute(position,ib).sub(a);
    c.fromBufferAttribute(position,ic).sub(a);
    const count=Math.floor(cross.crossVectors(b,c).length()*177000 + rng());
    for (let j=0;j<count;j++) {
      const u=sqrt(rng()), v=rng()*u;
      p.copy(a).addScaledVector(b,u-v).addScaledVector(c,v);
      rel.copy(p).sub(eye);
      const x=rel.dot(right), y=rel.dot(up), z=rel.dot(front);
      const mask=beardMask(x,y,z);
      if(mask<.07 || mask<rng()*.89)continue;
      n.fromBufferAttribute(normal,ia).multiplyScalar(1-u)
        .addScaledVector(tmp.fromBufferAttribute(normal,ib),u-v)
        .addScaledVector(tmp.fromBufferAttribute(normal,ic),v).normalize();
      if (n.dot(front)<-.42 || n.dot(up)>.78)continue;
      const sign=Math.sign(x);
      const lip=abs(x)<.024 && y>-.066;
      const chin=smoothstep(-y,.048,.101)*(1-smoothstep(abs(x),.018,.059));
      // Adjacent hairs grow in locks. Bend and value follow the same
      // cheek-space field, with smaller variations on individual fibres.
      const patch=sin(355*x+130*y+sin(z*100)*2);
      const roll=sin(143*x-62*z+1.4*sin(115*y));
      const tuft=.5+.5*cos(y*205+sin(x*194+z*48)+3*roll);
      const len=(lip?.0075:.0058+.011*chin)*(.70+.49*rng()+.11*patch+.19*tuft)*(.32+.68*mask);
      const w=(lip?.00073:.00089)*(.77+rng()*.46)*(.38+.62*mask);
      const tint=.70+.35*rng()+patch*.15+.09*roll+.23*tuft, curl=rng()*.78+patch*1.8+roll;
      dir.copy(up).multiplyScalar(lip?-.46:-1).addScaledVector(right,sign*(lip?.74:-.22)+rng()*.16-.08+.18*patch+.27*roll)
        .addScaledVector(n,.38+.13*rng()).normalize();
      lateral.crossVectors(n,dir).normalize();
      for(let k=0;k<=3;k++) {
        const t=k/3;
        pt.copy(p).addScaledVector(n,-.00053+len*.19*sin(t*2.7))
          .addScaledVector(dir,len*t).addScaledVector(lateral,len*.149*t*sin(t*4.7+curl));
        for (const edge of [-1,1]) {
          tmp.copy(pt).addScaledVector(lateral,w*edge*(1.03-t*t));
          pos.push(tmp.x,tmp.y,tmp.z);
          tmp.copy(n).addScaledVector(lateral,.26*edge+.11*roll).normalize();
          norm.push(tmp.x,tmp.y,tmp.z);
          // Preserve partial coverage for short isolated hairs at the
          // cheek. Treat them as a mixture of hair and underlying skin.
          colors.push(tint*(.53+.47*t),chin,.23+.77*smoothstep(mask,.08,.82));
          tex.push((edge+1)*.5,t);
        }
        const h=pos.length/3-2;
        if (k) index.push(h-2,h,h-1,h-1,h,h+1);
      }
    }
  }
  if(!index.length)return null;
  const g=new BufferGeometry();
  for(const [id,values,size] of [['position',pos,3],['normal',norm,3],['color',colors,3],['uv',tex,2]])
    g.setAttribute(id,new Float32BufferAttribute(values,size));
  g.setIndex(index);
  strandTier(g);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return { geometry:g, slotName:'mat_beard',rawMaterial:{ userData:{ portrait:{...rig,facialHair:true} } } };
}

// Pausanias 1.24.7 places an ivory head of Medusa on the chest. The
// contours and scale here are a reconstruction over the worn relief of
// SMK KAS255. The twelve curling locks take their cue from the earlier
// Acropolis bronze EAM X 6510, not a surviving part of the cult image.
// https://www.theacropolismuseum.gr/en/gorgon-head
import {BufferAttribute,MathUtils,Matrix4,SphereGeometry} from 'three';
import {MeshBuilder,tube} from './geom.js';

export function gorgoneion(cast, { snakes = true } = {}){
  const {position,finish}=cast.attributes,indices=cast.index.array;
  const m=new MeshBuilder(),ids=new Map();
  // Turn the cast's face forward and broaden its cheeks. Sink the cut
  // edges into an oval back so the chin reads from the lower aisles.
  for(let k=0;k<position.count;k++){
    const y=position.getY(k);
    if(y<7.84||y>8.54||!finish.getY(k))continue;
    const x=position.getX(k),z=position.getZ(k);
    const u=.95*x-.315*z-.073+(y-8.28)*.077,v=y-8.24-.093*u;
    const d=.315*x+.95*z,r=(u/.355)**2+(v/.408)**2;
    if(r>1.08||d<.605)continue;
    const edge=Math.max(MathUtils.smoothstep(r,.73,1),MathUtils.smoothstep(v,.274,.315));
    const relief=.124+(d-.81-.2*v)*.51-.11*edge;
    const light=(.47+.53*finish.getY(k))*(1-.36*edge);
    ids.set(k,m.v(u*.53,v*.42-.014,relief,0,0,1,[light,0,0,0]));
  }
  if(!ids.size)return null;
  for(let i=0;i<indices.length;i+=3){
    const a=ids.get(indices[i]);
    if(a===undefined)continue;
    const b=ids.get(indices[i+1]),c=ids.get(indices[i+2]);
    if(b!==undefined&&c!==undefined)m.t(a,b,c);
  }
  const faceCount=m.count;
  m.push().translate(0,0,-.038);
  m.scale(.208,.201,.118).merge(new SphereGeometry(1,16,8),null,[.59,0,0,0]);
  m.pop();
  if(snakes){
    for(const sign of [-1,1])for(let j=0;j<6;j++){
      const angle=.089+.446*j;
      tube(m,(t,out)=>{
        const a=angle+.133*Math.sin(Math.PI*t*1.74)+.11*t;
        const r=.122+.111*t+.008*Math.sin(j*2.7+t*2);
        out[0]=sign*r*Math.sin(a)-sign*.022*(1-t)*(1-t);
        out[1]=r*Math.cos(a);
        out[2]=.013+.058*Math.sin(t*3.2)+.011*Math.sin(j*4+t*6);
      },t=>t===1 ? .001 : t>.72 ? .018 : .029,8,5,{aux:t=>[.65+.28*t,0,0,0]});
    }
  }
  const g=m.geometry(),p=g.attributes.position;
  const inlay=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    inlay[i*2]=1;
    inlay[i*2+1]=g.attributes.aux.getX(i);
  }
  g.setAttribute('finish',new BufferAttribute(inlay,2));
  g.deleteAttribute('aux');
  // Retain the smooth analytic normals across each lock's seam.
  const normals=g.attributes.normal,original=normals.array.slice(3*faceCount);
  g.computeVertexNormals();
  normals.array.set(original,3*faceCount);
  g.normalizeNormals();
  return g;
}

export function ivoryGorgoneion(cast){
  const g=gorgoneion(cast);
  if(!g)return null;
  // Follow the diagonal breast surface under the original carving.
  g.applyMatrix4(new Matrix4().set(
    1,0,0,.15, 0,1,0,6.936, .172,-.264,1,.839, 0,0,0,1
  ));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

// The floor inside a public stoa: beaten clay with lime in it, laid level from the
// wall to the back of the stylobate, rubbed smooth and walked to a dull polish.
// Clay floors are what was found (T. L. Shear jr., Hesperia 40 (1971) 243-260 and
// 53 (1984) 5-19; Thompson and Wycherley, Agora XIV (1972) 83-96). The share of
// lime, the lines people walked and the small cove at the foot of the wall are
// conjectural.
import {BufferGeometry,Color,Float32BufferAttribute,Mesh} from 'three';
import {mortarFloorMaterial} from '../materials/mortar.js';
import {ensureStoneUV} from './temple-distance.js';

const clay=new Color(0xc6ab87),lime=new Color(0xd9ccb2),cove=clay.clone().lerp(lime,.5),LIME=.62;
// rects: {x0,x1,z0,z1, lines:[[z,half width,how much]], across, walls:'nsew'} in metres.
export function beatenFloor(rects,y,drop=.025,share=LIME){
  const at=[],norm=[],rgb=[],coat=[];
  const quad=(q,n,c,k)=>{for(const i of [0,1,2,0,2,3]){at.push(...q[i]);norm.push(...n);rgb.push(c.r,c.g,c.b);coat.push(k,q[i].walk??0)}};
  for(const {x0,x1,z0,z1,lines=[],across=false,walls=''} of rects){
    // Rows lie across the walk, so its polish fades out over a stride.
    const [a0,a1,b0,b1]=across?[z0,z1,x0,x1]:[x0,x1,z0,z1],rows=Math.max(2,Math.round((b1-b0)/.42)),n=Math.max(1,Math.round((a1-a0)/6));
    const point=(a,b)=>{const p=across?[b,y,a]:[a,y,b];p.walk=Math.min(1,lines.reduce((m,[c,w,k])=>m+k*Math.exp(-(((b-c)/w)**2)),0));return p};
    for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
      const a=a0+(a1-a0)*i/n,c=a0+(a1-a0)*(i+1)/n,b=b0+(b1-b0)*r/rows,d=b0+(b1-b0)*(r+1)/rows;
      quad(across?[point(a,b),point(c,b),point(c,d),point(a,d)]:[point(a,b),point(a,d),point(c,d),point(c,b)],[0,1,0],clay,share);
    }
    // Cut edge towards the stone, and a hand's breadth of lime up the wall.
    const side=(k,p,q,n)=>{
      if(!walls.includes(k))return quad([[p[0],y,p[1]],[p[0],y-drop,p[1]],[q[0],y-drop,q[1]],[q[0],y,q[1]]],n,clay,share);
      const e=.05,h=.055,i=Math.SQRT1_2,off=(s,o)=>[s[0]-n[0]*o,s[1]-n[2]*o],P=off(p,e),Q=off(q,e);
      quad([[p[0],y+h,p[1]],[q[0],y+h,q[1]],[Q[0],y+.001,Q[1]],[P[0],y+.001,P[1]]],[-n[0]*i,i,-n[2]*i],cove,.8);
    };
    side('n',[x1,z0],[x0,z0],[0,0,-1]);side('s',[x0,z1],[x1,z1],[0,0,1]);
    side('w',[x0,z0],[x0,z1],[-1,0,0]);side('e',[x1,z1],[x1,z0],[1,0,0]);
  }
  const g=new BufferGeometry();
  for(const [name,v,s] of [['position',at,3],['normal',norm,3],['color',rgb,3],['coat',coat,2]])g.setAttribute(name,new Float32BufferAttribute(v,s));
  ensureStoneUV(g);
  return g;
}
export function addBeatenFloor(g,name,rects,y,share=LIME){
  const m=new Mesh(beatenFloor(rects,y,.025,share),mortarFloorMaterial());
  m.name=name;m.receiveShadow=true;m.castShadow=false;
  Object.assign(m.userData,{walkable:true,noMerge:true,walkableMaxLift:4,conjectural:true});
  g.add(m);return m;
}

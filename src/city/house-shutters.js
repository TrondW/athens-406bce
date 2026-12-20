// Secondary carpentry on the operable leaves. Work in the final local
// house frame so the hinges, handedness and any offset within a duplex
// are the same on the full building and its nearby joinery.
import {BufferAttribute,Matrix4,Vector3} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {hash01} from '../core/rng.js';

export const leafThickness=.05;

// Some households shade one side, others pull both leaves almost to.
// A terrace above the lane can come right up to the rear or side
// windows below. Pin those leaves back. Serving hatches stay open.
export function shutterAngles(x,y,z,yaw,w,h){
  const bay=[x,y,z,yaw,w,h].map(v=>Math.round(100*v));
  const pair=hash01(...bay,0);
  const wide=w>1.07,upper=y-h*.5>3;
  const pulled=pair<.24?-1:pair<.48?1:0;
  return [-1,1].map(side=>{
    const t=hash01(...bay,side);
    if(!upper&&yaw!==0)return .095+.045*t*t;
    if(!wide&&(pulled===side||pair>.88)){
      // The bowl and drying cloth occupy the centre of the sill.
      // A narrower opening limits the inward swing of either leaf.
      return w<.88 ? 2.01+.08*t : upper?2.15+.38*t:2.46+.07*t;
    }
    if(upper&&pair>.66&&side===1)return 1.12+.57*t;
    return .095+.59*t*t;
  });
}

// In the merged box stream each leaf is a 50 mm board. Require a complete
// upright box and the height and width of its original opening, excluding
// balustrades, lintels and the thinner trim framing the door panels.
export function shutterFaces({wood,recess}){
  const {position:p,normal:n}=wood.attributes;
  const {position:r,uv}=recess.attributes;
  const corners=(attr,i)=>new Vector3().fromBufferAttribute(attr,i);
  const openings=[];
  for(let i=0;i<r.count;i+=6){
    if(uv.getX(i)<1.5)continue;
    const start=corners(r,i),end=corners(r,i+2);
    openings.push({y:(start.y+end.y)*.5,w:Math.hypot(start.x-end.x,start.z-end.z)*.5-.012,
      h:Math.abs(start.y-end.y)-.035});
  }
  const frames=[];
  for(let i=0;i+35<p.count;i+=3){
    if(n.getY(i+12)!==1||n.getY(i+18)!==-1)continue;
    if(Math.abs(corners(p,i).distanceTo(corners(p,i+2))-leafThickness)>.0001)continue;
    // +Z face of a BoxGeometry in A B D, B C D order.
    const origin=corners(p,i+24);
    const across=corners(p,i+26).sub(origin),up=origin.clone().sub(corners(p,i+25));
    const w=across.length(),h=up.length();
    origin.lerp(corners(p,i+28),.5);
    if(!openings.some(o=>Math.abs(o.y-origin.y)+Math.abs(o.w-w)+Math.abs(o.h-h)<.0001))continue;
    const normal=corners(n,i+24);
    const matrix=new Matrix4().makeBasis(across.normalize(),up.normalize(),normal).setPosition(origin);
    frames.push({w,h,matrix});
    i+=33;
  }
  return frames;
}

// Distances from the back of each recess to the existing timber leaf
// and its two cross rails. The side wicket has only a plain backing.
export function doorLeaf(b){
  if(b.h>2.6)return {kind:'villa',width:b.w-.27,face:.085,rail:.115,lower:.28};
  if(Math.abs(Math.sin(b.a))>.99)return {kind:'wicket',width:b.w-.13,face:.06,rail:.101,lower:.26};
  return {kind:'house',width:b.w-.205,face:.05,rail:.09,lower:.26};
}

export function shutterJoinery(house,doors=[]){
  const m=new MeshBuilder();
  for(const {w,h,matrix} of shutterFaces(house)){
    m.push().apply(matrix);
    // Three narrow planks joined by two battens. The existing leaf
    // closes the joints and presents a plain back to the interior.
    for(let i=0;i<3;i++){
      const x=(i-1)*w/3;
      boxC(m,x,0,.0015,w/3-.009,h-.008,.013,0,[.87+.11*Math.sin(x*11+matrix.elements[12]),0,0,0]);
    }
    for(const side of [-1,1]){
      const y=h*.307*side;
      boxC(m,0,y,.021,w-.018,.073,.034,0,[.64,0,0,0]);
      for(let i=-1;i<=1;i++){
        const x=w*i/3;
        boxC(m,x,y,.039,.019,.022,.01,0,[.19,0,0,0]);
      }
    }
    m.pop();
  }
  // The original timber core remains behind the boards and closes the
  // 7 mm joints. Keep the stiles and crossbars proud of the painted faces.
  for(const b of doors){
    const {kind,width,face,rail,lower}=doorLeaf(b);
    const n=kind==='wicket'?6:8,run=width/n;
    m.push().translate(b.x,b.y,b.z).rotateY(b.a);
    for(let i=0;i<n;i++){
      const x=run*(i+.5-n*.5);
      const gain=.84+.14*Math.cos(i*19.7+b.x*22);
      boxC(m,x,b.h*.5,face+.004,run-.007,b.h-.13,.014,.0025,[gain,0,0,0]);
    }
    if(kind==='wicket'){
      for(const t of [lower,.72])
        boxC(m,0,b.h*t,rail-.022,width-.025,.075,.044,.004,[.69,0,0,0]);
    }
    m.pop();
  }
  if(m.empty)return null;
  const g=m.geometry();
  const {position,aux}=g.attributes;
  const colors=new Float32Array(3*position.count);
  for(let i=0;i<position.count;i++)colors.fill(aux.getX(i),3*i,3*i+3);
  g.setAttribute('color',new BufferAttribute(colors,3));
  g.deleteAttribute('aux');
  return g;
}

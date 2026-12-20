import {Color,Euler,Float32BufferAttribute,LatheGeometry,Matrix4,Mesh,PlaneGeometry,Vector2} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {breadPeel,firewoodStack} from '../streaming/hearth-masonry.js';
import {buildRusticBreadGeo,grainSack} from '../streaming/bakery-board.js';
import {streetPose} from '../living/market-stock.js';
import {bakery} from './street-supplies.js';

// The oven slab is level, but its two sides differ by nearly 20 cm
// at ground level. Work in the frame of the mouth and fit each leg.
export function ovenBench(ground){
  const {oven,board,grain,peel}=bakery;
  const c=Math.cos(oven.rotY),s=Math.sin(oven.rotY),base=ground(oven.x,oven.z);
  const groundAt=(u,v)=>ground(oven.x+c*u+s*v,oven.z-s*u+c*v)-base;
  const {x,z,w,d}=board;
  const top=groundAt(x,z)+.911;
  const frame=new MeshBuilder(),stock=new MeshBuilder();
  for(let i=-1;i<=1;i++)
    boxC(frame,x,top-.032,z+i*d/3,w,.064,d/3-.003,.006);
  for(const end of [-1,1]){
    const u=x+.91*end;
    for(const edge of [-1,1]){
      const v=z+edge*.314;
      const foot=groundAt(u,v)-.034,shoulder=top-.063;
      boxC(frame,u,(foot+shoulder)*.5,v,.102,shoulder-foot,.102,.006);
      frame.push().translate(u-end*.126,top-.254,v).rotateZ(-end*.79);
      boxC(frame,0,0,0,.346,.058,.062,.005);
      frame.pop();
    }
    boxC(frame,u,top-.112,z,.094,.098,.734,.004);
    boxC(frame,x,top-.123,z+end*.32,w-.3,.123,.072,.005);
  }
  const shelf=top-.545;
  for(let i=-1;i<=1;i++)boxC(frame,x,shelf-.023,z+i*.17,1.834,.046,.157,.004);
  for(const side of [-1,1])boxC(frame,x+side*.91,shelf-.071,z,.077,.054,.72,.005);

  // Split ends face the street. Keep the fuel dry on the slatted rack.
  const wood=firewoodStack(12,3,.455,406);
  for(const [set,shade] of [[wood.wood,0xb48351],[wood.bark,0x563921]]){
    stock.push().translate(x,shelf-.001,z);
    set.forEach((g,i)=>stock.merge(g,null,new Color(shade).multiplyScalar(.63+.19*Math.cos(i*4.7)).toArray()));
    stock.pop();
  }

  // Lean the peel against the outside arris without blocking the opening.
  const low=groundAt(peel.x,peel.z);
  const paddle=breadPeel(1.04/1.2,.904-low);
  for(const g of [paddle.blade,paddle.handle])g.translate(-1.04,low-.991,peel.z-paddle.z).rotateZ(.262).translate(1.04,.991,0);
  const p=paddle.blade.attributes.position;
  let foot=-Infinity;
  for(let i=0;i<p.count;i++)
    foot=Math.max(foot,groundAt(p.getX(i),p.getZ(i))-p.getY(i));
  for(const g of [paddle.blade,paddle.handle])
    frame.merge(g.translate(-foot*Math.tan(.487),foot-.002,0));

  // The sack rests across the slope, not upright on its downhill toe.
  const place=streetPose(groundAt,grain.x,grain.z,-.54,1,-.005);
  const transform=new Matrix4().makeRotationFromEuler(new Euler(place.rx,place.ry,place.rz))
    .setPosition(place.x,place.y,place.z);
  const sack=grainSack(true);
  stock.merge(sack.cloth,transform,new Color(0xa68a63).toArray());
  stock.merge(sack.flour,transform,new Color(0xf3deb0).toArray());

  // Linen under the cooling loaves turns over the leading plank.
  const cloth=new PlaneGeometry(1,1,36,22),pts=cloth.attributes.position;
  for(let i=0;i<pts.count;i++){
    const u=pts.getX(i),v=.5-pts.getY(i);
    const rim=Math.max(0,v-.69)/.31;
    const hem=.32+.08*Math.sin(7*u)+.025*Math.cos(23*u);
    const fold=.014*Math.cos(34*u+rim*2)+.022*Math.sin(u*17-rim*.5);
    const depth=rim>0?d/2+.014+rim*(.011+fold):-.348+.785*v/.69;
    pts.setXYZ(i,x-.43+1.21*u,top+.004-hem*rim,z+depth);
  }
  cloth.computeVertexNormals();
  const start=stock.count;
  stock.merge(cloth);
  const dye=new Color(0x873625),oat=new Color(0xf1ddb5);
  for(let i=0;i<pts.count;i++){
    const u=Math.abs(cloth.attributes.uv.getX(i)-.5);
    const color=(u>.407&&u<.43||u>.458&&u<.477?dye:oat).clone();
    color.multiplyScalar(.85+.09*Math.sin(pts.getX(i)*93));
    stock.A.a.set(color.toArray(),4*(start+i));
  }

  for(const [dx,dz,ry,flat] of [
    [-.87,.155,.59,false],[-.495,.21,-.64,true],[-.102,.187,-.35,false],
    [-.81,-.146,-.83,false],[-.406,-.113,.27,false],[.012,-.136,1.15,true],
  ]){
    const h=flat?.051:.098;
    const g=buildRusticBreadGeo(x+dx,top+.003,z+dz,.149,h,.113,ry,flat,true);
    const first=stock.count;
    stock.merge(g);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getZ(i),t=(p.getY(i)-top)/h;
      const crumb=.74+.14*Math.sin(113*a+84*b)+.11*Math.cos(141*b-51*a);
      const tint=new Color(0x975221).lerp(new Color(0xe5a557),Math.max(0,1-Math.abs(t-.54)*1.45));
      tint.multiplyScalar(crumb);
      stock.A.a.set(tint.toArray(),4*(first+i));
    }
  }
  const bowl=new LatheGeometry([[0,0],[.119,0],[.146,.021],[.194,.077],[.229,.137],
    [.241,.175],[.249,.19],[.244,.201],[.223,.201],[.212,.169],[.186,.12],[.134,.07],[0,.047]]
    .map(p=>new Vector2(...p)),32);
  frame.merge(bowl.translate(x+.747,top,z-.084));
  const dough=new LatheGeometry([[0,.05],[.129,.066],[.181,.117],[.192,.159],[.166,.181],
    [.092,.209],[0,.215]].map(p=>new Vector2(...p)),22);
  stock.merge(dough.translate(x+.747,top,z-.084),null,new Color(0xe4c392).toArray());
  const geometry=m=>{
    const g=m.geometry();
    ensureStoneUV(g);
    if(m===stock){
      const a=g.attributes.aux,rgb=new Float32Array(a.count*3);
      for(let i=0;i<a.count;i++)rgb.set(a.array.subarray(4*i,4*i+3),3*i);
      g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    }
    return g.deleteAttribute('aux');
  };
  return {top,shelf,frame:geometry(frame),stock:geometry(stock)};
}

export function addOvenBench(group,ground,timber,pigment){
  const {oven}=bakery,{frame,stock}=ovenBench(ground);
  for(const [name,g,m] of [['timber',frame,timber],['bread',stock,pigment]]){
    const mesh=new Mesh(g,m);
    mesh.position.set(oven.x,ground(oven.x,oven.z),oven.z);
    mesh.rotation.y=oven.rotY;
    mesh.name='street-bakery-'+name;
    mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=86;
    group.add(mesh);
  }
}

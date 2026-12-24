// The upper storey of South Stoa I and the roofs, after the restoration of
// Thompson, Hesperia 37 (1968), pp. 46-48 and figs. 2-3. The road behind stood
// so high at the east that a one-storeyed cornice would have grazed it. He
// restores a long narrow gallery over the dining rooms, entered from the road
// near the east end and opening southward through windows, and a shed roof
// over the colonnade. No piece of the gallery survives: crude brick, timber,
// piers, lattice and all measurements above the lower ceiling follow his
// drawing or are ours.
import {BufferGeometry,Float32BufferAttribute,Group,Mesh} from 'three/webgpu';
import {MeshBuilder,boxC} from './geom.js';
import {stoneGeometry} from './civic-stone.js';

export const gallery={floor:.16,sill:.92,head:2.18,wall:2.62,ridge:1.05,pitch:2.42};
export function galleryPlan(p){
  const {W,D,floor,wallH,rooms}=p,base=floor+wallH,back=-D/2,front=rooms[0].north+.41;
  const n=Math.round((W-1)/gallery.pitch),bay=(W-1)/n;
  // The east end lies at -X, where the road comes up to the floor.
  return {W,back,front,depth:front-back,base,n,bay,door:1,top:base+gallery.wall};
}
const quad=(pos,uv,a,b,c,d,w,h)=>{pos.push(...a,...b,...c,...a,...c,...d);uv.push(0,0,w,0,w,h,0,0,w,h,0,h)};
export function buildSouthGallery(p,{plaster,poros,wood,boards,tile,rib,roof}){
  const g=new Group(),q=galleryPlan(p),{W,back,front,depth,base,n,bay,door,top}=q;
  g.name='South Stoa I · upper gallery and shed roof';
  const wall=new MeshBuilder(),stone=new MeshBuilder(),timber=new MeshBuilder(),plank=new MeshBuilder(),cover=new MeshBuilder();
  const t=.42,z=back+.22,mid=(back+front)/2;
  // Long north wall above the shed roof, and the two ends.
  boxC(wall,0,(base+top)/2,front-.2,W-.02,top-base,.4);
  for(const s of [-1,1])boxC(wall,s*(W/2-.21),(base+top)/2,mid,.42,top-base,depth-.8);
  boxC(plank,0,base+gallery.floor/2,mid,W-.86,gallery.floor,depth-.62);
  for(let i=0;i<30;i++)boxC(timber,(i-14.5)*(W-1.4)/30,top-.13,mid,.16,.2,depth-.3,.006);
  boxC(timber,0,top-.13,z,W-.1,.24,t-.02,.008);
  // Piers, sills and lattice toward the road.
  boxC(stone,0,base+.09,z,W-.02,.18,t+.06,.008);
  for(let i=0;i<=n;i++)boxC(wall,-W/2+.5+i*bay,(base+top)/2-.12,z,.46,top-base-.24,t);
  for(let i=0;i<n;i++){
    const x=-W/2+.5+(i+.5)*bay,open=bay-.46,lo=base+.18,hi=base+gallery.sill;
    if(i===door){
      for(const s of [-1,1])boxC(timber,x+s*(open/2-.05),(base+top)/2-.1,z,.1,top-base-.4,.2,.006);
      boxC(timber,x,base+gallery.head,z,open,.12,.2,.006);
      continue;
    }
    boxC(timber,x,hi,z,open,.09,.2,.008);boxC(timber,x,lo+.04,z,open,.07,.1,.005);
    // Crossed laths, stopped at the frame.
    const h=hi-lo-.12,y=(hi+lo)/2,step=.24;
    for(const s of [-1,1])for(let k=-Math.ceil(h/step);k*step<open;k++){
      const a=Math.max(0,k*step),b=Math.min(open,k*step+h);if(b-a<.05)continue;
      const u=(a+b)/2-open/2,rise=(a+b)/2-k*step-h/2;
      timber.push().translate(x+s*u,y+rise,z+s*.012).rotateZ(s*Math.PI/4);
      boxC(timber,0,0,0,(b-a)*Math.SQRT2,.032,.022);timber.pop();
    }
  }
  // The shed roof over both aisles, from the eaves to the foot of the wall.
  const eave={y:4.80,z:p.D/2+.42},head={y:base+1.62,z:front},half=W/2+.42;
  const run=Math.hypot(eave.z-head.z,head.y-eave.y),angle=Math.atan2(head.y-eave.y,eave.z-head.z),pos=[],uv=[];
  quad(pos,uv,[-half,eave.y,eave.z],[half,eave.y,eave.z],[half,head.y,head.z],[-half,head.y,head.z],2*half*.55,run*.55);
  const shed=new BufferGeometry();
  shed.setAttribute('position',new Float32BufferAttribute(pos,3));shed.setAttribute('uv',new Float32BufferAttribute(uv,2));
  shed.computeVertexNormals();
  const cy=(eave.y+head.y)/2,cz=(eave.z+head.z)/2,rows=93;
  for(const b of [cover,timber,wall])b.push().translate(0,cy,cz).rotateX(angle);
  for(let i=0;i<rows;i++){
    const x=(i-(rows-1)/2)*(2*half-.2)/(rows-1);
    boxC(cover,x,.045,0,.15,.09,run-.02,.03);
    // An upright disc closes each cover tile at the eaves.
    boxC(cover,x,.075,run/2-.02,.19,.2,.045,.02);
    if(i%2===0)boxC(timber,x,-.13,0,.11,.15,run-.1);
  }
  boxC(timber,0,-.04,0,2*half-.03,.05,run-.03);
  for(const s of [-1,1])boxC(cover,s*(half-.05),.05,0,.12,.13,run,.02);
  for(const b of [cover,timber,wall])b.pop();
  // Side walls close the wedge between the lower ceiling and the shed.
  for(const s of [-1,1])for(let i=0;i<8;i++){
    const a=front+(eave.z-.8-front)*i/8,b=front+(eave.z-.8-front)*(i+1)/8,k=(eave.z-(a+b)/2)/(eave.z-head.z);
    const y=eave.y+(head.y-eave.y)*k-.16;if(y>base)boxC(wall,s*(W/2-.25),(base-.05+y)/2,(a+b)/2,.48,y-base+.05,b-a);
  }
  boxC(cover,0,head.y+.05,front+.06,2*half-.5,.1,.16,.03);
  const add=(name,geometry,material,cast)=>{
    const m=new Mesh(geometry,material);m.name='South Stoa I:gallery-'+name;
    m.castShadow=m.userData.castShadow=cast;m.receiveShadow=true;m.userData.noMerge=true;m.userData.walkable=false;g.add(m);
  };
  add('walls',stoneGeometry(wall),plaster,true);add('sill',stoneGeometry(stone),poros,false);
  add('timber',stoneGeometry(timber),wood,false);add('floor',stoneGeometry(plank),boards,false);
  add('shed',shed,tile,true);add('covers',stoneGeometry(cover),rib,false);
  const high=new Group();high.position.z=mid;roof(high,W,depth,top,gallery.ridge);g.add(high);
  return g;
}

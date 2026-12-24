// Builds the planting of grand-garden-plan.js. The trees stand with those of
// the city (athens_flora.js). Drawn within 75 m; the court only from inside
// the house's own walls, before its open door, or from above.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {climberMaterial,climberShape,closeVine} from '../plants/climbers.js';
import {gardenCrop,leafyCrops} from '../plants/garden-crops.js';
import {bladeMaterial} from '../plants/leaf-blades.js';
import {at,scatter} from '../world/port-kit.js';
import {look} from '../world/great-grove.js';
import {flowerContainer} from './flower-dressing.js';
import {grandLevel,grandLocal,grandPoint,standingPlots} from './grand-plots.js';
import {bedHeight,grandGardens,grandPlanting} from './grand-garden-plan.js';

const REACH=75,earth=[.080,.053,.034],path=[.205,.152,.100],poros=[.50,.43,.32],wood=[.150,.095,.055];
function painted(g,c,rng,vary=.1){
  const n=g.attributes.position.count,a=new Float32Array(3*n);
  for(let i=0;i<n;i++){const k=rng.range(1-vary,1+vary);for(let j=0;j<3;j++)a[3*i+j]=c[j]*k}
  g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g;
}
function rod(points,r0,r1,rng){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n=points.length*5,g=new T.TubeGeometry(curve,n,1,7),p=g.attributes.position,c=new T.Vector3();
  for(let i=0;i<=n;i++){curve.getPointAt(i/n,c);const r=(r0+(r1-r0)*i/n)*(1+.10*Math.sin(i*1.9));for(let k=0;k<8;k++){const j=i*8+k;p.setXYZ(j,c.x+(p.getX(j)-c.x)*r,c.y+(p.getY(j)-c.y)*r,c.z+(p.getZ(j)-c.z)*r)}}
  g.computeVertexNormals();return painted(g,wood,rng,.18);
}
// Kerbs, earth and the stock of the vine, in the frame of the house.
export function courtWork(p,g){
  const rng=new RNG('grand garden court/'+p.id),parts=[],y=p.court;
  for(const [x,z,a,b] of g.beds){
    for(const s of [-1,1]){
      parts.push(painted(new T.BoxGeometry(2*a+.24,.15,.12).translate(x,y+.045,z+s*(b+.06)),poros,rng,.05));
      parts.push(painted(new T.BoxGeometry(.12,.146,2*b).translate(x+s*(a+.06),y+.045,z),poros,rng,.05));
    }
    const soil=new T.PlaneGeometry(2*a,2*b,8,8).rotateX(-Math.PI/2),q=soil.attributes.position;
    for(let i=0;i<q.count;i++)q.setY(i,.05+.03*Math.sin(9*q.getX(i)+2)*Math.cos(8*q.getZ(i))+.02*rng.random());
    soil.translate(x,y+.02,z).computeVertexNormals();parts.push(painted(soil,earth,rng,.16));
  }
  const {foot:[fx,fz],along:[a,b],high:h}=g.vine,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  parts.push(rod([[fx,y-.05,fz],[fx-.05,y+.6,fz+.05],[fx-.02,y+1.35,fz-.05],[fx-.08,y+2.1,fz+.04],[a[0],h,fz+.05]],.042,.026,rng));
  for(const end of [a,b])parts.push(rod([[a[0],h,fz+.05],[a[0]-.02,h+.05,(fz+end[1])/2],[end[0],h+.02,end[1]]],.024,.010,rng));
  // A cord carries it along the beam.
  parts.push(painted(new T.CylinderGeometry(.008,.008,L+.5,5).rotateX(Math.PI/2).translate((a[0]+b[0])/2,h+.06,(a[1]+b[1])/2),[.42,.33,.20],rng));
  return mergeGeometries(parts);
}
// Dug earth with raised beds, and the trodden path by the house wall.
function landSheet(p,g,ground){
  const [x0,z0,x1,z1]=g.land,rng=new RNG('grand garden land/'+p.id),nx=30,nz=150,pos=[],col=[],ix=[];
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const u=x0+(x1-x0)*i/nx,v=z0+(z1-z0)*j/nz,w=u+.04*Math.sin(2.3*v)+.02*Math.sin(6*v),q=v+.04*Math.sin(2.1*u)+.02*Math.sin(7*u),h=bedHeight(g,w,q),[x,z]=grandPoint(p,u,v);
    const edge=Math.min(u-x0,x1-u,v-z0,z1-v),k=rng.range(.90,1.10)*(1+.08*Math.sin(3*u+2*v)),t=Math.min(1,h/.10);
    pos.push(x,ground(x,z)+.014+h+(h>.12?.010*Math.sin(16*q):0),z);
    col.push(...earth.map((c,n)=>(path[n]*(1-t)+c*1.15*t)*k),Math.min(1,edge/.35+.1));
    if(i&&j){const a=(i-1)*(nz+1)+j-1,b=a+1,c=i*(nz+1)+j-1,d=c+1;ix.push(a,b,c,b,d,c)}
  }
  const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(pos,3));s.setAttribute('color',new T.Float32BufferAttribute(col,4));s.setIndex(ix);s.computeVertexNormals();
  return s;
}
export function growGrandGardens({engine,ground,soil=ground,collisionWorld}){
  const group=new T.Group();group.name='grand-gardens';
  const all=grandPlanting(),small=look('grand-garden-kit',{roughness:.88,side:T.DoubleSide}),bed=look('grand-garden-earth',{roughness:.96,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const clay=look('grand-garden-pots',{color:0xb4734a,roughness:.85});declareFinish(clay,{kind:'pottery'});
  const homes=[];
  for(const p of standingPlots){
    const g=grandGardens[p.id];if(!g)continue;
    const level=grandLevel(p,ground),court=new T.Group(),open=new T.Group(),base=level+p.court;court.name='grand-garden:court-'+p.id;open.name='grand-garden:land-'+p.id;
    const add=(to,mesh)=>{mesh.receiveShadow=true;to.add(mesh);return mesh};
    const work=add(court,new T.Mesh(courtWork(p,g),small));work.name='grand-garden:court-work';work.position.set(p.at[0],level,p.at[1]);work.rotation.y=p.yaw;work.castShadow=work.userData.castShadow=true;
    const {along:[a,b],high}=g.vine,n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/2.3),seats=[];
    for(let i=0;i<n;i++){const t=(i+.5)/n,[x,z]=grandPoint(p,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);seats.push(at(x,level+high+.10,z,p.yaw+Math.PI/2+(i%2?Math.PI:0),{sx:.72,sy:.80,sz:.72}))}
    add(court,scatter('grand-garden:vine',closeVine('swag',1),bladeMaterial(),seats,{tier:'near',reach:9,spread:0,cast:true}));
    add(court,scatter('grand-garden:vine-mid',closeVine('swag',1,true),bladeMaterial(),seats,{tier:'far',reach:9,spread:0,max:REACH,cast:true}));
    const pots=all.pots.filter(o=>o.plot===p),bushes=all.bushes.filter(o=>o.plot===p);
    add(court,scatter('grand-garden:pots',flowerContainer('bowl').scale(1,1.35,1),clay,pots.map(o=>at(o.x,base,o.z,o.yaw,{sx:o.pot,sy:o.pot,sz:o.pot})),{max:REACH,cast:true}));
    for(const kind of new Set(pots.map(o=>o.kind))){
      const some=pots.filter(o=>o.kind===kind);
      add(court,scatter('grand-garden:'+kind,climberShape(kind,kind==='mallow'?'spire':'bush',1).near,climberMaterial(kind),some.map(o=>at(o.x,base+.24*o.pot,o.z,o.yaw,{sx:o.size,sy:o.size,sz:o.size})),{max:REACH,cast:true}));
    }
    for(const o of pots)collisionWorld?.addCylinder({cx:o.x,cz:o.z,radius:.23*o.pot,minY:base-.2,maxY:base+.9,tag:'grand-pot',blocksCamera:false});
    add(open,scatter('grand-garden:myrtle',climberShape('myrtle','bush',2).near,climberMaterial('myrtle'),bushes.map(o=>at(o.x,soil(o.x,o.z),o.z,o.yaw,{sx:o.size*1.15,sy:o.size,sz:o.size*1.15})),{max:REACH,cast:true}));
    const sheet=add(open,new T.Mesh(landSheet(p,g,soil),bed));sheet.name='grand-garden:earth';sheet.renderOrder=1;
    const crops=all.crops.filter(o=>o.plot===p);
    for(const kind of new Set(crops.map(o=>o.kind)))for(const form of [0,1]){
      const some=crops.filter(o=>o.kind===kind&&o.form===form);if(!some.length)continue;
      const places=some.map(o=>at(o.x,soil(o.x,o.z)+bedHeight(g,o.u,o.v)+.012,o.z,o.yaw,{sx:o.scale,sy:kind==='bean'?1:o.scale,sz:o.scale})),dim=kind==='cabbage'?.74:.88,colors=some.map(o=>new T.Color(o.tone*dim,o.tone*dim,o.tone*dim*.92)),real=leafyCrops.has(kind),name='grand-garden:'+kind+'-'+form;
      add(open,scatter(name,gardenCrop(kind,form,real?'mid':false),real?bladeMaterial():small,places,{tier:'near',spread:3,reach:16,colors,cast:true}));
      add(open,scatter(name+'-mid',gardenCrop(kind,form,true),small,places,{tier:'far',spread:3,reach:16,max:REACH,colors}));
    }
    const beans=crops.filter(o=>o.kind==='bean'),pole=painted(new T.CylinderGeometry(.008,.013,2.2,5).translate(.02,.86,0),[.30,.22,.12],new RNG('bean poles'));
    if(beans.length)add(open,scatter('grand-garden:poles',pole,small,beans.map(o=>at(o.x,soil(o.x,o.z)+.12,o.z,o.yaw)),{max:REACH}));
    group.add(court,open);homes.push({p,court,open,level});
  }
  const update=()=>{
    const o=engine.worldRoot.position,c=engine.camera.position,x=c.x-o.x,y=c.y-o.y,z=c.z-o.z;
    for(const h of homes){
      const [u,v]=grandLocal(h.p,x,z),d=Math.hypot(Math.max(0,Math.abs(u)-h.p.w/2),Math.max(0,Math.abs(v)-h.p.d/2)),up=y-h.level>h.p.eave+.4,[dx]=h.p.doors[0].at;
      h.open.visible=d<REACH&&(up||u>h.p.w/2-1||Math.abs(v)>h.p.d/2);
      h.court.visible=d<REACH&&(up||d===0||v>h.p.d/2&&Math.abs(u-dx)<2.2+.45*(v-h.p.d/2));
    }
  };
  update();engine.addWorld(group,{outsideTemple:true});engine.onUpdate(update);
  return {group,update,plants:all};
}

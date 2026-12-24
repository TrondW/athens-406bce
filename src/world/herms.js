// The herms that stand only because src/data/herms.js says so. Near by each is a stone of its own, with its words; from
// some way off all of one kind share a plain form. The heads come with the small things and look after themselves.
import {BufferGeometry,DoubleSide,Float32BufferAttribute,Group,IcosahedronGeometry,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial} from 'three';
import {herms as rows} from '../data/herms.js';
import {herms as kinds,hermStone,kindOf,seatOf} from '../arch/street-herm.js';
import {setHermHead} from './small-places.js';
import {placeStatue} from '../sculpt/gallery.js';
import {mulberry32} from '../core/rng.js';
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {linear,species} from '../plants/species.js';

export const near=24,far=170;
const {olive}=species;
export const standing=rows.filter(h=>h.stands==='here');
// The whole head comes from the statues, with what is left of the paint on hair, beard and eyes.
const heads={old:'mb-head-old',mended:'mb-head-mended'};

/** Late summer: a bough of olive bent from arm to arm, its berries ripening; some are of last week and gone brown. */
export function garland(kind,dry){
  const {arm:[tip,y,ah,az],d}=kinds[kind],end=tip-.040,crest=y+ah+.008,rnd=mulberry32(dry?77:41),P=[],N=[],C=[],I=[];
  const at=u=>[end*u,crest-.335+.20*u*u+.115*u**6,Math.max(d*.93+.020,az+.012)+.008*Math.sin(u*7)];   // u: -1 at one arm, 1 at the other
  const bark=dry?[.12,.075,.04]:[.10,.075,.04],green=dry?[.21,.155,.065]:linear(olive.leaf[1]),pale=dry?[.27,.21,.12]:linear(olive.silver).map(c=>c*.66);
  const unripe=linear(olive.fruit[0]).map(c=>c*.55),ripe=linear(olive.table[3]);
  const v=(p,n,c)=>{P.push(...p);N.push(...n);C.push(...c);return P.length/3-1};
  // The stem, hooked over the arms.
  const path=[[-end,crest-.10,-az-.012],[-end,crest,-az],[-end,crest+.004,0],[-end,crest,az+.002]];for(let i=0;i<=26;i++)path.push(at(-1+i/13));path.push([end,crest,az+.002],[end,crest+.004,0],[end,crest,-az],[end,crest-.10,-az-.012]);
  path.forEach((p,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],t=[0,1,2].map(k=>b[k]-a[k]),l=Math.hypot(...t)||1,s=[t[1]/l,-t[0]/l,0],q=Math.hypot(...s)||1,e=s.map(w=>w/q),f=[(e[1]*t[2])/l,(-e[0]*t[2])/l,(e[0]*t[1]-e[1]*t[0])/l],r=.0062-.002*Math.abs(i/path.length-.5);
    const from=P.length/3;for(let k=0;k<6;k++){const w=k*Math.PI/3,n=[0,1,2].map(j=>e[j]*Math.cos(w)+f[j]*Math.sin(w));v(p.map((c,j)=>c+n[j]*r),n,bark.map(c=>c*(.8+.4*rnd())))}
    if(i)for(let k=0;k<6;k++){const j=(k+1)%6;I.push(from-6+k,from-6+j,from+j,from-6+k,from+j,from+k)}});
  // Leaves in pairs: narrow, folded along the rib and bent, smooth to the light; the silver side shows on some.
  for(let i=1;i<40;i++)for(const side of [-1,1]){
    const u=-1+i/20+.012*(rnd()-.5),o=at(u),q=at(u+.02),dir=Math.atan2(q[1]-o[1],q[0]-o[0])+(u>0?Math.PI:0),turn=dir+side*(.45+.55*rnd()),L=.045+.026*rnd(),B=.0065+.0035*rnd(),roll=(rnd()-.5)*1.5,lift=.12+.55*rnd(),curl=(rnd()-.5)*.6;
    const shade=(.75+.55*rnd()),tint=(rnd()<.22?pale:green).map(c=>c*shade),cx=Math.cos(turn),cy=Math.sin(turn),from=P.length/3,S=6;
    for(let j=0;j<=S;j++){const t=j/S,w=B*Math.sin(Math.PI*Math.min(1,t*.96+.04))**.75,a=lift+curl*t,r=L*t,out=r*Math.sin(a),along=r*Math.cos(a);
      for(const k of [-1,0,1]){const c=Math.cos(roll),s=Math.sin(roll),off=k*w*c,dz=k*w*s-(k?0:w*.28);
        const n=[-cx*Math.sin(a)+cy*s-cy*k*.35*c,-cy*Math.sin(a)-cx*s+cx*k*.35*c,Math.cos(a)*c],l=Math.hypot(...n);v([o[0]+cx*along-cy*off,o[1]+cy*along+cx*off,o[2]+.004+out+dz],n.map(x=>x/l),tint.map(x=>x*(k?1:1.28)))}
      if(j)for(const k of [0,1]){const p=from+(j-1)*3+k;I.push(p,p+3,p+4,p,p+4,p+1)}}}
  // Berries, round.
  const ball=new IcosahedronGeometry(1,2),bp=ball.attributes.position;
  for(let k=0;k<15;k++){const o=at(-.9+1.8*k/14+.04*(rnd()-.5)),r=.0068+.002*rnd(),c=dry?[.09,.05,.035]:rnd()<.3?unripe:ripe,from=P.length/3;
    for(let i=0;i<bp.count;i++){const n=[bp.getX(i),bp.getY(i),bp.getZ(i)];v([o[0]+n[0]*r,o[1]-.014-.008*(k%3)+n[1]*r*1.35,o[2]+.008+n[2]*r],n,c);I.push(from+i)}}
  const g=new BufferGeometry();for(const [k,a] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new Float32BufferAttribute(a,3));g.setIndex(I);return g;
}

export function buildHerms({root,ground}){
  const group=new Group();group.name='herms-of-the-ways';root.add(group);
  const stone=declareFinish(new MeshStandardMaterial({name:'marble:street-herm',vertexColors:true,roughness:.78}),{kind:'marble'});
  const leaves=new MeshStandardMaterial({name:'offering:herm-garland',vertexColors:true,roughness:.74,side:DoubleSide});
  const sites=standing.map((h,i)=>{
    const m=new Matrix4().makeRotationY(h.yaw).setPosition(h.x,ground(h.x,h.z),h.z),{y,scale}=seatOf(h.look);
    const at={x:h.x,y:m.elements[13]+y,z:h.z,ry:h.yaw,scale};
    if(heads[h.look])setHermHead(heads[h.look],at);else placeStatue({figure:'herm',finish:'marble',size:.4,...at});
    return {h,i,m,kind:kindOf(h.look),mesh:null,state:''};
  });
  const batches=Object.fromEntries(Object.keys(kinds).map(kind=>{
    const count=sites.filter(s=>s.kind===kind).length,b=declareRole(new InstancedMesh(hermStone(kind,{far:true}),stone,count),{whole:true,shadow:'street'});
    b.name='herms:'+kind;b.count=0;b.visible=b.frustumCulled=false;b.castShadow=b.receiveShadow=true;group.add(b);return [kind,b];
  }));
  const wreaths=new Map(),wreath=(kind,dry)=>{const k=kind+dry;if(!wreaths.has(k))wreaths.set(k,garland(kind,dry));return wreaths.get(k)};
  function show(s){
    const mesh=s.mesh=declareRole(new Mesh(hermStone(s.h.look,{cut:s.h.cut,side:s.h.side,seed:s.i+1}),stone),{whole:true,shadow:'street'});
    mesh.name='herm:'+s.h.id;mesh.castShadow=mesh.receiveShadow=true;mesh.applyMatrix4(s.m);
    // Not every stone has been remembered this week.
    if(s.i%4!==3){const w=new Mesh(wreath(s.kind,s.i%5===2),leaves);w.name='herm-garland';w.userData.castShadow=w.castShadow=false;w.receiveShadow=true;mesh.add(w)}
    group.add(mesh);
  }
  let key='';
  /** Called with the place of the eye. At most one stone is cut in a frame, well before it is needed. */
  function update(x,z){
    let made=false,sign='';
    for(const s of sites){
      const d=Math.hypot(s.h.x-x,s.h.z-z);
      if(d<near*1.7&&!s.mesh&&!made){show(s);made=true}
      s.state=s.mesh&&d<near*(s.state==='n'?1.12:1)?'n':d<far?'f':'';sign+=s.state||'-';
    }
    if(sign===key&&!made)return;key=sign;
    for(const b of Object.values(batches))b.count=0;
    for(const s of sites){if(s.mesh)s.mesh.visible=s.state==='n';if(s.state==='f'){const b=batches[s.kind];b.setMatrixAt(b.count++,s.m)}}
    for(const b of Object.values(batches)){b.visible=b.count>0;b.instanceMatrix.needsUpdate=true}
  }
  group.userData.sites=sites;return {group,sites,update};
}

// Ivy takes root in the seam above the stone bed. Work from the
// actual lower-storey faces, including the two offsets of a paired house.
import {declareFinish} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {species} from '../plants/species.js';
import {blades} from '../plants/leaf-blades.js';
import {hashString,mulberry32} from '../core/rng.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {streetSide} from './house-margins.js';

export function ivyPiers({wall,recess,socle},margin=.9){
  const {position:p,normal:n}=wall.attributes;
  const r=recess.attributes.position;
  const cap=new T.Mesh(socle,new T.MeshBasicMaterial({side:T.DoubleSide}));
  // The low workshop bed ends at .92 m after removal of its stone cap.
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.66);
  const points=[];
  for(let i=0;i+5<p.count;i+=3){
    // Unindexed upright box faces in A B D, B C D order.
    if(Math.abs(n.getY(i))>.001||p.getY(i+1)>.8||p.getY(i)<3.1||
      p.getY(i+2)!==p.getY(i)||p.getY(i+4)!==p.getY(i+1))continue;
    const nx=n.getX(i),nz=n.getZ(i),x=p.getX(i),z=p.getZ(i);
    if(x*nx+z*nz<3.4)continue;
    const width=(p.getX(i+2)-x)*nz-(p.getZ(i+2)-z)*nx;
    if(width<2*margin)continue;
    const blocked=[];
    // Include the open leaves, the closed leaves and all doorways.
    for(let j=0;j+5<r.count;j+=6){
      const dx=r.getX(j)-x,dz=r.getZ(j)-z;
      if(Math.abs(dx*nx+dz*nz)>.35)continue;
      const span=(r.getX(j+2)-r.getX(j))*nz-(r.getZ(j+2)-r.getZ(j))*nx;
      blocked.push([dx*nz-dz*nx+span*.5,Math.max(.94,Math.abs(span))+margin]);
    }
    const count=Math.ceil((width-2*margin)/(margin<.9?.34:.65));
    for(let k=0;k<=count;k++){
      const along=margin+(width-2*margin)*k/Math.max(1,count);
      if(blocked.some(([u,w])=>Math.abs(u-along)<w))continue;
      const a=x+nz*along,b=z-nx*along;
      // Probe high enough to catch taller beds on the alternate skyline.
      ray.ray.origin.set(a+.072*nx,2.51,b+.072*nz);
      const [hit]=ray.intersectObject(cap);
      if(!hit||hit.face.normal.y<.99||p.getY(i)-hit.point.y<1.9)continue;
      // The projecting stone above an oven can end partway through a
      // narrow pier. Its two shoulders must carry the whole root pocket.
      if(margin<.9&&[-.18,.18].some(offset=>{
        ray.ray.origin.set(a+.066*nx+offset*nz,2.51,b+.066*nz-offset*nx);
        const [edge]=ray.intersectObject(cap);
        return !edge||Math.abs(edge.point.y-hit.point.y)>.01;
      }))continue;
      points.push({x:a,y:hit.point.y,z:b,a:Math.atan2(nx,nz),height:p.getY(i)-hit.point.y-.33});
    }
  }
  cap.material.dispose();
  return points;
}

// Both stands share one small linear chart. Its left half is a leaf cut out
// along its lobes, with pale veins from the petiole; its right half is plain,
// for stems, soil and the kites of the distant plant.
const CHART=128,LEAF={x:-.80,y:-.36,span:1.60};
const leafUV=(u,v)=>[(u-LEAF.x)/LEAF.span/2,(v-LEAF.y)/LEAF.span];
const plainUV=(u,v)=>[.53+.44*Math.min(1,Math.max(0,u)),Math.min(.97,Math.max(.03,v))];
// Five lobes as on a creeping shoot: pointed, with shallow bays between them.
const HALF=[[0,1],[.055,.86],[.13,.68],[.195,.50],[.225,.44],[.31,.455],[.47,.455],[.68,.385],[.60,.25],[.47,.12],[.375,.035],[.385,-.03],[.43,-.13],[.47,-.27],[.35,-.285],[.21,-.235],[.09,-.14],[0,-.06]];
const EDGE=[...HALF,...HALF.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
// Metres of the chart inside the margin of the leaf, negative outside it.
function inside(x,y){
  let d=9,within=false;
  for(let i=0,j=EDGE.length-1;i<EDGE.length;j=i++){
    const [a,b]=EDGE[j],[c,e]=EDGE[i],s=Math.min(1,Math.max(0,((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2)));
    d=Math.min(d,Math.hypot(x-a-s*(c-a),y-b-s*(e-b)));
    if((b>y)!==(e>y)&&x<(c-a)*(y-b)/(e-b)+a)within=!within;
  }
  return within?d:-d;
}
function ivyPigment(){
  const n=CHART,data=new Uint8Array(2*n*n*4),rng=mulberry32(341),{veins}=blades.ivy.shape(),rib=new Float32Array(n*n);
  const px=LEAF.span/n,at=i=>(i+.5)*px;
  for(const {w,p} of veins)for(let i=1;i<p.length;i++){
    const [a,b]=p[i-1],[c,d]=p[i],l=(c-a)**2+(d-b)**2||1,r=.030*(w<.5?.62:1)*(1-.5*(i-1)/p.length)+px*.6;
    const x0=Math.floor((Math.min(a,c)-r-LEAF.x)/px),x1=Math.ceil((Math.max(a,c)+r-LEAF.x)/px),y0=Math.floor((Math.min(b,d)-r-LEAF.y)/px),y1=Math.ceil((Math.max(b,d)+r-LEAF.y)/px);
    for(let y=Math.max(0,y0);y<Math.min(n,y1);y++)for(let x=Math.max(0,x0);x<Math.min(n,x1);x++){
      const X=LEAF.x+at(x),Y=LEAF.y+at(y),s=Math.min(1,Math.max(0,((X-a)*(c-a)+(Y-b)*(d-b))/l)),k=(w<.5?.5:1)*Math.max(0,1-Math.hypot(X-a-s*(c-a),Y-b-s*(d-b))/r);
      if(k>rib[y*n+x])rib[y*n+x]=k;
    }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const X=LEAF.x+at(x),Y=LEAF.y+at(y),edge=inside(X,Y),v=rib[y*n+x];
    // Darker beside the veins, a little lighter toward the margin.
    const pulp=.60+.07*Math.sin(9*X+5*Y)*Math.cos(11*Y-4*X)+.09*(rng()-.5)+.10*Math.exp(-Math.max(0,edge)/.07);
    const set=(k,rgb,a)=>{for(let c=0;c<3;c++)data[k+c]=Math.min(255,255*rgb[c]);data[k+3]=a};
    set((y*2*n+x)*4,[pulp+.60*v,pulp+.36*v,pulp+.40*v],255*Math.min(1,Math.max(0,.5+edge/px/1.6)));
    const q=.69+.16*(rng()-.5);set((y*2*n+n+x)*4,[q,q,q],255);
  }
  const map=new T.DataTexture(data,2*n,n);
  map.name='ivy leaf';
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
// A blade in the hand: folded along its midrib, its tip bent down.
const GRID=[-.76,0,.76].flatMap(u=>[-.34,.36,1.04].map(v=>[u,v]));
function layLeaf(put,faces,curl,shade,mirrored=false){
  const k=GRID.map(([u,v])=>put(u,v,-curl*v*Math.abs(v)-.16*Math.abs(u)+(v<0?.03:0),shade(u,v),...leafUV(u,v)));
  for(const i of [0,1,3,4])mirrored?faces.push(k[i],k[i+4],k[i+3],k[i],k[i+1],k[i+4]):faces.push(k[i],k[i+3],k[i+4],k[i],k[i+4],k[i+1]);
}

// A forked, tapering runner with overlapping sprays. Fold each blade
// around its midrib so it catches side light even against a shaded wall.
// The five lobes keep their tips and the notches between them. `far` is the
// same plant with kites for leaves, for walls across the square.
// Base, two side lobes and the tip. Close to, a leaf is a hand's palm wide at
// most even on the tallest front, where the plant is drawn 1.95 times as large.
export const LOBES=[1,4,8,12,15],PALM=.045;
const KITE=[[0,0],[-.56,.34],[0,1],[.56,.36]];
export function wallIvy(seed,far=false){
  const random=mulberry32(seed),pos=[],rgb=[],uv=[],faces=[];
  const {leaf,...ivy}=species.ivy,palette=leaf.map(x=>new T.Color(x));
  const young=new T.Color(ivy.young),yellow=new T.Color(ivy.autumn);
  function point(x,y,z,c,k,u,v){
    pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);uv.push(u,v);
    return pos.length/3-1;
  }
  function blade(x,y,z,angle,len,fresh){
    // Two small leaves at the base grow upwards out of the moss.
    if(y<(far?.09:.14)){
      if(!far)return; // small leaves leave the soil at the foot in sight
      const side=y<0?-1:1;
      x=.09*side;y=.020;z=.053;len=.061;angle=side*2.58;
    }else len=Math.min(len,far?.94*y:PALM*(.80+.20*len/.19),.94*y);
    const c=palette[Math.floor(random()*palette.length)].clone().lerp(young,fresh);
    if(y<1.6&&random()<.095)c.lerp(yellow,.72);
    const a=Math.cos(angle),b=Math.sin(angle);
    const tilt=.09+random()*.83,side=(random()-.5)*.63,gain=.57+random()*.61;
    const p=(u,v,h,k,s,t)=>point(x+len*(u*a+v*b),y+len*(u*b-v*a),
      z+len*(h+v*tilt+u*side),c,k*gain,s,t);
    const hub=pos.length/3-1;
    const curl=.08+.22*random();
    if(!far)return layLeaf(p,faces,curl,(u,v)=>.50+.42*Math.max(0,v)+.22*random(),true);
    for(const [u,v] of KITE)p(u*(.9+.16*random()),v,-curl*v*v-.091*Math.abs(u),.42+.61*v+.28*random(),...plainUV(.5+.75*u,v));
    faces.push(hub+1,hub+2,hub+3,hub+1,hub+3,hub+4);
  }
  const bark=new T.Color(ivy.wood),runners=[];
  function stem(x,y,u,v,r,size,growing=false){
    const angle=Math.atan2(u-x,y-v),w=r*Math.cos(angle),d=r*Math.sin(angle);
    const z=.066+.011*Math.sin(37*x+9*y),tip=.066+.011*Math.sin(37*u+9*v);
    if(far){
      const s=point(x-w,y-d,z,bark,.56,...plainUV(0,0));
      point(x+w,y+d,z,bark,.86,...plainUV(1,0));
      point(u+.55*w,v+.55*d,tip,bark,.9,...plainUV(1,1));
      point(u-.55*w,v-.55*d,tip,bark,.62,...plainUV(0,1));
      faces.push(s,s+1,s+2,s,s+2,s+3);
    }else{
      // It creeps: no length of it is straight, and it is round to the light.
      const n=5,sway=Math.min(.016,.07*Math.hypot(u-x,v-y)),turn=23*x+31*y;
      for(let i=0;i<=n;i++){
        const t=i/n,k=1-.45*t,off=sway*Math.sin(Math.PI*t)*Math.sin(turn+7*t),X=x+(u-x)*t+off*Math.cos(angle),Y=y+(v-y)*t+off*Math.sin(angle),Z=z+(tip-z)*t;
        const s=point(X-w*k,Y-d*k,Z-r*.5,bark,.50,...plainUV(0,t));
        point(X,Y,Z+r*.7,bark,.98,...plainUV(.5,t));point(X+w*k,Y+d*k,Z-r*.5,bark,.66,...plainUV(1,t));
        if(i)faces.push(s-3,s-2,s+1,s-3,s+1,s,s-2,s-1,s+2,s-2,s+2,s+1);
      }
    }
    runners.push({x,y,u,v,z,tip,angle,size,growing,length:Math.hypot(u-x,v-y)});
  }
  // One plant fans out near the base. The other has an upright leader
  // and spills over in longer, off-centre curtains higher up the wall.
  const low=seed%2,lean=low?-.095:.12;
  let x=0,y=-.025;
  for(let i=0;i<10;i++){
    const u=(random()-.5)*.29+lean*i/10,v=.24*(i+1)+.07*Math.sin(i*3.75);
    stem(x,y,u,v,.014-i*.0009,.235,i===9);
    const side=i%2?1:-1;
    const spread=low?.82+.17*Math.sin(i*.45):.52+.05*i;
    const end=side*(.39+.24*random())*spread;
    const a=u+(end-u)*.54,b=v+.27*random()-.095;
    stem(u,v,a,b,.009,.232);
    const tip=b-.07+random()*.21;
    const pendant=i>1&&random()<.78;
    stem(a,b,end,tip,.006,.21,!pendant);
    if(pendant){
      const length=Math.min(tip-.14,(low?.18:.38)+.56*random());
      const mid=end-side*(.23*random()-.05),half=tip-length*.48;
      stem(end,tip,mid,half,.005,.207);
      stem(mid,half,mid+side*(.13*random()-.07),tip-length,.004,.188,true);
    }
    x=u;y=v;
  }
  // Count by length over the whole runner, including its hanging tips.
  const step=runners.reduce((sum,r)=>sum+r.length,0)/(far?120:1150);
  let offset=0;
  for(const {x,y,u,v,z,tip,angle,size,growing,length} of runners){
    let j=0;
    while(offset<length){
      const t=offset/length;
      const fresh=growing?.12+.73*t*t:.13*random();
      // Small leaves stand off their runner on stalks and close the wall between.
      const turn=angle+(j++%2?1:-1)*(.69+random()*1.63),off=far||y<.4?0:.10*random();
      blade(x+(u-x)*t+off*Math.sin(turn),Math.min(2.82,y+(v-y)*t+off*Math.cos(turn)),z+(tip-z)*t,
        turn,size*(far?1.16:1.04)*(.47+.31*random()-.17*fresh),fresh);
      offset+=step;
    }
    offset-=length;
    if(growing){
      // The youngest tip projects free of the plaster and curls back.
      let a=u,b=v;
      const side=random()<.5?-1:1;
      for(let k=0;k<5;k++){
        const r=.004-.0006*k;
        const head=angle+side*(.49*k+.08*k*k),c=Math.cos(head),s=Math.sin(head);
        const i=point(a-c*r,b-s*r,tip+.013*k,young,.36,...plainUV(.5,.28));
        point(a+c*r,b+s*r,tip+.013*k,young,.51,...plainUV(.5,.28));
        if(k)faces.push(i-2,i-1,i,i-1,i+1,i);
        a+=s*(.077-.011*k);
        b-=c*(.077-.011*k);
      }
    }
  }
  // Dark earth catches in the worn bed joint. Its skirts tuck into
  // the cap even at the deepest chips on the shortest scaled plants.
  const loam=new T.Color(0x473221),moss=new T.Color(0x637337);
  const crest=[[-.26,-.065],[-.19,.018],[-.09,.036],[-.04,.022],
    [.011,.049],[.09,.042],[.158,.013],[.24,-.065]];
  for(const [j,[u,h]] of crest.entries()){
    const k=point(u,-.065,.012,loam,.47,...plainUV(.1,.1));
    point(u,h,.049+.011*random(),j%3===1?loam:moss,.71+.36*random(),...plainUV(.22,.38));
    point(u,-.065,.108,loam,.52,...plainUV(.8,.6));
    if(j)for(const i of [k,k+1])faces.push(i-3,i-2,i,i-2,i+1,i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

// The plant stands in the ground. Three stems rise from a ring of field stones
// filled with earth, climb the stone bed of the wall and bend in over its
// coping to the shoots above. `h` is the height from the soil to the coping.
export function ivyRoot(seed,h){
  const random=mulberry32(seed),pos=[],rgb=[],uv=[],faces=[],{leaf,...ivy}=species.ivy;
  const bark=new T.Color(ivy.wood),palette=leaf.map(x=>new T.Color(x)),earth=new T.Color(0x473221),stone=new T.Color(0x9a8d78);
  const point=(x,y,z,c,k,u=.75,v=.28)=>{pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);uv.push(u,v);return pos.length/3-1};
  for(let s=0;s<3;s++){
    const foot=(s-1)*.10+.03*random(),head=(s-1)*.045,r0=.017-.003*s,path=[];
    for(let i=0;i<=8;i++){
      const t=i/8,y=-h-.05+(h+.03)*Math.min(1,t*1.12),bend=.035*Math.sin(t*7+s*2.1)*(1-t);
      path.push([foot+(head-foot)*t+bend,t>.94?.045:y,t>.94?.075:.335-.045*t+.02*Math.sin(t*9+s),r0*(1-.35*t)]);
    }
    let last=null;
    for(const [i,[x,y,z,r]] of path.entries()){
      const ring=Array.from({length:6},(_,k)=>{const a=k/6*2*Math.PI;return point(x+r*Math.cos(a),y,z+r*Math.sin(a),bark,.55+.5*(k%2)*random()+.2*random())});
      if(last)for(let k=0;k<6;k++){const b=(k+1)%6;faces.push(last[k],ring[k],ring[b],last[k],ring[b],last[b])}
      last=ring;
      if(i<2)continue;
      for(let q=0;q<3;q++){
        const side=random()<.5?-1:1,len=.055+.045*random(),a=x+side*(.02+.10*random()),b=y+(random()-.5)*h*.12,c=z+.012+.03*random(),turn=side*(.5+random()*1.2),co=Math.cos(turn),si=Math.sin(turn);
        const tone=palette[Math.floor(random()*palette.length)],k=.7+.5*random(),at=(u,v,w,q,s,t)=>point(a+.72*len*(u*co+v*si),b+.72*len*(v*co-u*si),c+.72*len*w,tone,k*q,s,t);
        layLeaf(at,faces,.16,(u,v)=>.72+.35*Math.max(0,v));
      }
    }
  }
  const hub=point(0,-h+.045,.33,earth,.8),rim=Array.from({length:12},(_,k)=>{const a=k/12*2*Math.PI;return point(.33*Math.cos(a),-h-.05+.03*random(),.33+.235*Math.sin(a),earth,.65+.4*random())});
  for(let k=0;k<12;k++)faces.push(hub,rim[(k+1)%12],rim[k]);
  for(let k=0;k<9;k++){
    // Stones along the open side only. The wall closes the back.
    const a=-.12+k/8*(Math.PI+.24),x=.36*Math.cos(a),z=.33+.265*Math.sin(a),w=.062+.022*random(),d=.052+.014*random(),y=-h+.03+.025*random(),q=a+random()*.5,c=Math.cos(q),s=Math.sin(q),shade=.8+.35*random();
    const ring=(r,y,k)=>Array.from({length:7},(_,i)=>{const b=i/7*2*Math.PI,u=w*r*Math.cos(b),v=d*r*Math.sin(b);return point(x+u*c+v*s,y,z-u*s+v*c,stone,shade*k)});
    const low=ring(1,-h-.09,.6),mid=ring(1.06,y-.012,.85),top=ring(.72,y+.028,1.05),cap=point(x,y+.034,z,stone,shade);
    for(let i=0;i<7;i++){const j=(i+1)%7;for(const [p,n] of [[low,mid],[mid,top]])faces.push(p[i],n[i],n[j],p[i],n[j],p[j]);faces.push(top[i],cap,top[j])}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(faces);g.computeVertexNormals();return g;
}

// A house's established planting bed is part of its frontage layout.
// Keep this reservation independent of new shoots. Changing it would
// also move the next loom or potter along the same street.
export function frontagePiers(archetypes,placements){
  const beds=archetypes.map(h=>ivyPiers(h)),occupied=new Map();
  for(const [i,piers] of beds.entries()){
    if(!piers.length)continue;
    for(const p of placements[i]){
      const random=mulberry32(hashString('ivy:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
      const lane=streetSide(p.x,p.z,p.rotY);
      if(random()>(lane ? .64 : .27))continue;
      const facing=lane&&piers.filter(b=>Math.sin(b.a)*lane.u+Math.cos(b.a)*lane.v>3);
      const choices=facing?.length?facing:piers;
      occupied.set(p,choices[Math.floor(random()*choices.length)]);
    }
  }
  return {beds,occupied};
}

/** Piers toward a lane that ivy and workbenches leave free, in world metres. */
export const climbableFronts=[];
export function addHouseIvy(root,archetypes,placements,frontage=frontagePiers(archetypes,placements),work=[],{ground,taken}={}){
  climbableFronts.length=0;
  const groups=[[],[]],{beds}=frontage,occupied=new Map();
  const fittings=new Map(work.map(({p,b})=>[p,b]));
  const free=[];
  for(const [i,arch] of archetypes.entries()){
    const piers=beds[i];
    // A narrow strip between shutters can support a young climber
    // without being wide enough for a workbench or mature ivy.
    const strips=ivyPiers(arch,.54);
    if(!piers.length&&!strips.length)continue;
    for(const p of placements[i])free.push([p,piers,strips]);
    for(const p of placements[i]){
      const random=mulberry32(hashString('ivy:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
      const lane=streetSide(p.x,p.z,p.rotY);
      if(random()>(lane ? .92 : .58))continue;
      const street=lane||random()<.37;
      const faces=b=>lane?Math.sin(b.a)*lane.u+Math.cos(b.a)*lane.v>3:Math.cos(b.a)>.9;
      let choices=street?piers.filter(faces):piers;
      let slim=false;
      if(!choices.length||random()<.14){
        const other=street?strips.filter(faces):strips;
        if(other.length){choices=other;slim=true}
        else if(!choices.length){choices=piers.length?piers:strips;slim=!piers.length}
      }
      let spot=choices[Math.floor(random()*choices.length)];
      const fixture=fittings.get(p);
      if(fixture){
        const free=b=>Math.hypot(b.x-fixture.x,b.z-fixture.z)>=1.94;
        if(!free(spot)){
          spot=frontage.occupied.get(p)??piers.find(free);
          slim=!spot;
          spot??=strips.find(free);
          if(!spot)continue;
        }
      }
      occupied.set(p,spot);
      // Where the foot of the wall is out of reach, or on a stair, no ivy grows.
      let drop=0;
      if(ground){
        const c=Math.cos(p.rotY),s=Math.sin(p.rotY),u=spot.x*p.scaleX+.36*Math.sin(spot.a),v=spot.z*p.scaleZ+.36*Math.cos(spot.a),X=p.x+c*u+s*v,Z=p.z-s*u+c*v;
        drop=p.y+spot.y*p.scaleY-ground(X,Z);
        if(drop<.05||drop>1.75||taken?.(X,Z))continue;
      }
      const width=slim?.49+.15*random():.86+.21*random();
      const height=Math.min(spot.height/2.88,width*(.93+.77*random()));
      groups[random()<.5?0:1].push({p,spot,width,height,tone:.88+.34*random(),warmth:random()-.5,drop});
    }
  }
  for(const [p,piers,strips] of free){
    const lane=streetSide(p.x,p.z,p.rotY),held=[occupied.get(p),fittings.get(p)].filter(Boolean).map(b=>[b.x,b.z,1.95]);
    let left=3;
    for(const [list,slim] of [[piers,false],[strips,true]])for(const b of list){
      if(!left||!(lane?Math.sin(b.a)*lane.u+Math.cos(b.a)*lane.v>3:Math.cos(b.a)>.9))continue;
      const room=slim?.62:1.05;
      if(held.some(([x,z,r])=>Math.hypot(b.x-x,b.z-z)<r-.95+room))continue;
      held.push([b.x,b.z,room+.95]);left--;
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY),u=b.x*p.scaleX,v=b.z*p.scaleZ;
      climbableFronts.push({x:p.x+c*u+s*v,y:p.y+b.y*p.scaleY,z:p.z-s*u+c*v,yaw:p.rotY+b.a,height:b.height*p.scaleY,slim});
    }
  }
  const mat=declareFinish(new T.MeshStandardMaterial({name:'Household hedera',map:ivyPigment(),alphaTest:.45,vertexColors:true,roughness:.62,side:T.DoubleSide}),{kind:'leaf'});
  mat.addEventListener('dispose',()=>mat.map.dispose());
  for(const [k,h] of ground?[.3,.55,.95,1.5].entries():[]){
    const list=groups.flat().filter(({drop})=>k===(drop<.41?0:drop<.72?1:drop<1.2?2:3));if(!list.length)continue;
    const mesh=new T.InstancedMesh(ivyRoot(611+k,h),mat,list.length),m=new T.Object3D();
    mesh.name='neighborhoods:wall-ivy-root-'+k;mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;mesh.userData.streetDetailMaxDist=48;
    for(const [i,{p,spot:b,drop,tone}] of list.entries()){
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY),u=b.x*p.scaleX,v=b.z*p.scaleZ;
      m.position.set(p.x+c*u+s*v,p.y+b.y*p.scaleY,p.z-s*u+c*v);m.rotation.y=p.rotY+b.a;m.scale.set(1,drop/h,1);m.updateMatrix();
      mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,new T.Color().setScalar(tone));
    }
    filterStaticInstances(mesh,.05,false,48);root.add(mesh);
  }
  const pose=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color();
  for(const [id,sites] of groups.entries()){
    if(!sites.length)continue;
    for(const far of [false,true]){
    const mesh=new T.InstancedMesh(wallIvy(481+id,far),mat,sites.length);
    mesh.name='neighborhoods:wall-ivy-'+id+(far?'-far':'');
    mesh.userData.treeTier=far?'far':'near';
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=63;
    for(const [i,{p,spot:b,width,height,tone,warmth}] of sites.entries()){
      pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      local.makeRotationY(b.a).scale(scale.set(width,height,1)).setPosition(b.x,b.y,b.z);
      mesh.setMatrixAt(i,pose.multiply(local));
      mesh.setColorAt(i,tint.setRGB(1+.34*warmth,1,1-.27*warmth).multiplyScalar(tone));
    }
    filterStaticInstances(mesh,.05,false,60,false,sites.map(()=>({detailReach:13,detailSpread:4})));
    root.add(mesh);
    }
  }
  return {beds,occupied};
}

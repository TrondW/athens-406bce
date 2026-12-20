// Ivy takes root in the seam above the stone bed. Work from the
// actual lower-storey faces, including the two offsets of a paired house.
import * as T from 'three/webgpu';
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

// A single small linear pigment chart is shared by both stands. The
// five veins radiate from the petiole, with finer ribs along the midrib.
function ivyPigment(){
  const n=96,data=new Uint8Array(n*n*4),rng=mulberry32(341);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=((x+.5)/n-.5)/.75,v=(y+.5)/n,a=Math.abs(u);
    const mid=Math.abs(u+.005*Math.sin(13*v));
    const side=Math.min(Math.abs(v-.02-.39*a),Math.abs(v-.043-1.08*a));
    const rib=Math.abs((v-.68*a+.064)%.128-.064);
    const veins=Math.max(0,1-mid/(.006+.017*(1-v)),
      1-side/.016,.61-rib/.018-1.2*a);
    const pulp=.69+.081*Math.sin(42*u+24*v)*Math.cos(v*58-23*u)+.16*(rng()-.5);
    const k=(x+n*y)*4;
    data[k]=Math.min(255,255*(pulp+.65*veins));
    data[k+1]=Math.min(255,255*(pulp+.34*veins));
    data[k+2]=Math.min(255,255*(pulp+.43*veins));
    data[k+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// A forked, tapering runner with overlapping sprays. Fold each blade
// around its midrib so it catches side light even against a shaded wall.
export function wallIvy(seed){
  const random=mulberry32(seed),pos=[],rgb=[],uv=[],faces=[];
  const palette=[0x224932,0x3c6131,0x61833d,0x234d30,0x4a7138,0x31502a].map(x=>new T.Color(x));
  const young=new T.Color(0x98b84f),yellow=new T.Color(0xae7e39);
  const outline=[[0,0],[-.48,-.057],[-.36,.19],[-.62,.46],[-.29,.43],[0,1],
    [.28,.45],[.63,.47],[.36,.21],[.49,-.036]];
  function point(x,y,z,c,k,u,v){
    pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);uv.push(u,v);
    return pos.length/3-1;
  }
  function blade(x,y,z,angle,len,fresh){
    // Two small leaves at the base grow upwards out of the moss.
    if(y<.09){
      const side=y<0?-1:1;
      x=.09*side;y=.020;z=.053;len=.061;angle=side*2.58;
    }else len=Math.min(len,.94*y);
    const c=palette[Math.floor(random()*palette.length)].clone().lerp(young,fresh);
    if(y<1.6&&random()<.095)c.lerp(yellow,.72);
    const a=Math.cos(angle),b=Math.sin(angle);
    const tilt=.09+random()*.83,side=(random()-.5)*.63,gain=.57+random()*.61;
    const p=(u,v,h,k)=>point(x+len*(u*a+v*b),y+len*(u*b-v*a),
      z+len*(h+v*tilt+u*side),c,k*gain,.5+.75*u,v);
    const hub=p(0,.26,.125,1.31);
    const curl=.08+.22*random();
    for(const [u,v] of outline)p(u*(.9+.16*random()),v,-curl*v*v-.091*Math.abs(u),.42+.61*v+.28*random());
    for(let i=0;i<outline.length;i++)faces.push(hub,hub+i+1,hub+(i+1)%outline.length+1);
  }
  const bark=new T.Color(0x59462b),runners=[];
  function stem(x,y,u,v,r,size,growing=false){
    const angle=Math.atan2(u-x,y-v),w=r*Math.cos(angle),d=r*Math.sin(angle);
    const z=.066+.011*Math.sin(37*x+9*y),tip=.066+.011*Math.sin(37*u+9*v);
    const s=point(x-w,y-d,z,bark,.56,0,0);
    point(x+w,y+d,z,bark,.86,1,0);
    point(u+.55*w,v+.55*d,tip,bark,.9,1,1);
    point(u-.55*w,v-.55*d,tip,bark,.62,0,1);
    faces.push(s,s+1,s+2,s,s+2,s+3);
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
  const step=runners.reduce((sum,r)=>sum+r.length,0)/178;
  let offset=0;
  for(const {x,y,u,v,z,tip,angle,size,growing,length} of runners){
    let j=0;
    while(offset<length){
      const t=offset/length;
      const fresh=growing?.12+.73*t*t:.13*random();
      blade(x+(u-x)*t,y+(v-y)*t,z+(tip-z)*t,
        angle+(j++%2?1:-1)*(.69+random()*1.63),size*(.47+.31*random()-.17*fresh),fresh);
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
        const i=point(a-c*r,b-s*r,tip+.013*k,young,.36,.5,.28);
        point(a+c*r,b+s*r,tip+.013*k,young,.51,.5,.28);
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
    [.011,.049],[.09,.034],[.158,.013],[.24,-.065]];
  for(const [j,[u,h]] of crest.entries()){
    const k=point(u,-.065,.012,loam,.47,.1,.1);
    point(u,h,.049+.011*random(),j%3===1?loam:moss,.71+.36*random(),.22,.38);
    point(u,-.065,.108,loam,.52,.8,.6);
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

export function addHouseIvy(root,archetypes,placements,frontage=frontagePiers(archetypes,placements),work=[]){
  const groups=[[],[]],{beds}=frontage,occupied=new Map();
  const fittings=new Map(work.map(({p,b})=>[p,b]));
  for(const [i,arch] of archetypes.entries()){
    const piers=beds[i];
    // A narrow strip between shutters can support a young climber
    // without being wide enough for a workbench or mature ivy.
    const strips=ivyPiers(arch,.54);
    if(!piers.length&&!strips.length)continue;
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
      const width=slim?.49+.15*random():.86+.21*random();
      const height=Math.min(spot.height/2.88,width*(.93+.77*random()));
      groups[random()<.5?0:1].push({p,spot,width,height,tone:.88+.34*random(),warmth:random()-.5});
    }
  }
  const mat=new T.MeshStandardMaterial({name:'Household hedera',map:ivyPigment(),vertexColors:true,roughness:.83,side:T.DoubleSide});
  mat.addEventListener('dispose',()=>mat.map.dispose());
  const pose=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color();
  for(const [id,sites] of groups.entries()){
    if(!sites.length)continue;
    const mesh=new T.InstancedMesh(wallIvy(481+id),mat,sites.length);
    mesh.name='neighborhoods:wall-ivy-'+id;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=63;
    for(const [i,{p,spot:b,width,height,tone,warmth}] of sites.entries()){
      pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      local.makeRotationY(b.a).scale(scale.set(width,height,1)).setPosition(b.x,b.y,b.z);
      mesh.setMatrixAt(i,pose.multiply(local));
      mesh.setColorAt(i,tint.setRGB(1+.34*warmth,1,1-.27*warmth).multiplyScalar(tone));
    }
    filterStaticInstances(mesh,.05,false,60);
    root.add(mesh);
  }
  return {beds,occupied};
}

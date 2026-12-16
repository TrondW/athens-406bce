// Agora council group, 406 BCE. The older building's southern lobby is
// accessible. The archive and the debating chamber have closed doors.
// Sources and interpretation are recorded in docs/scene-reviews/council.json.
import {Mesh} from 'three/webgpu';
import {MeshBuilder,boxC,ellipsoid,tube} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {pavingBlock} from './greek-dining.js';

export function councilPlan(site){
  const old=site.council==='archives';
  const width=old?22.74:16.90,depth=old?23.30:21.50;
  const t=.65,front=depth/2,half=width/2;
  const lobby=4.78,span=old?2.22:2.04;
  const doors=old?[-5.68,5.68]:[6.21];
  const walls=[],blockers=[];
  const wall=(x,z,w,d)=>walls.push({x,z,w,d});
  const solid=(x,z,w,d)=>blockers.push({x,z,w,d});
  for(const side of [-1,1])wall(side*(half-t/2),0,t,depth-2*t);
  for(const sign of [-1,1]){
    const z=sign*(front-t/2);
    let start=-half;
    for(const x of old&&sign<0?[]:doors){
      wall((x-span/2+start)/2,z,x-span/2-start,t);
      start=x+span/2;
    }
    wall((half+start)/2,z,half-start,t);
  }
  if(old){
    wall(0,lobby-t/2,width-2*t,t);
    solid(0,(lobby-front)/2,width,lobby+front);
    for(const w of walls)if(w.z>lobby||w.d>depth/2)solid(w.x,w.z,w.w,w.d);
    for(const x of doors){
      solid(x,lobby+.09,span+.42,.18);
      for(const side of [-1,1])solid(x+side*(span/2-.06),front-t-.55,.12,1.10);
    }
    for(const side of [-1,1])solid(side*(half-t-.39),7.76,.58,2.4);
  }else{
    solid(0,0,width,depth);
  }
  return {old,width,depth,t,front,lobby,span,doors,walls,blockers};
}

const batches=keys=>Object.fromEntries(keys.map(k=>[k,new MeshBuilder()]));
function finish(group,parts,mats,label){
  for(const [name,builder] of Object.entries(parts)){
    if(builder.empty)continue;
    const geo=builder.geometry();
    ensureStoneUV(geo);
    const mesh=new Mesh(geo,mats[name]);
    mesh.name=label+':'+name;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.noMerge=true;
    if(name==='pavement')mesh.userData.walkable=true;
    group.add(mesh);
  }
}

// A rebated frame around a pair of planked doors. Bronze rings hang on
// bosses set into the central rails. The jambs continue into the wall.
function portal(parts,x,y,z,w,h,yaw=0,open=false){
  const {stone,boards,cedar,bronze,pavement}=parts;
  for(const b of Object.values(parts))b.push().translate(x,y,z).rotateY(yaw);
  pavingBlock(pavement,0,.023,-.24,w+.50,.068,.87);
  for(const side of [-1,1]){
    const jamb=side*(w/2+.113);
    boxC(stone,jamb,h/2+.0115,-.22,.226,h-.023,.77,.009);
    boxC(cedar,jamb-side*.141,h/2+.0115,-.12,.072,h-.023,.35,.006);
    const u=side*(w/2-.077);
    if(open){
      // The open leaves pivot immediately behind the reveal.
      boxC(cedar,jamb-side*.149,h/2,-.496,.078,h,.398,.004);
      for(const hy of [.37,h-.31])boxC(bronze,u,hy,-.675,.16,.146,.20,.009);
    }
    for(const b of [boards,cedar,bronze]){
      b.push().translate(u,0,open?-.66:-.09).rotateY(open?-side*Math.PI/2:0);
    }
    const leaf=w/2-.085;
    for(let i=0;i<5;i++)boxC(boards,-side*(i+.5)*leaf/5,h/2+.012,0,leaf/5,h-.044,.082,.004);
    for(const py of [.37,h*.45,h-.31]){
      boxC(cedar,-side*leaf/2,py,.06,leaf,.112,.046,.005);
      for(const f of [.105,.895]){
        bronze.push().translate(-side*leaf*f,py,.081);
        ellipsoid(bronze,.029,.029,.016,10,5);
        bronze.pop();
      }
    }
    bronze.push().translate(-side*leaf*.80,h*.45,.084);
    ellipsoid(bronze,.058,.057,.041,12,7);
    tube(bronze,(u,o)=>{
      o[0]=.077*Math.sin(2*Math.PI*u);
      o[1]=.077*(Math.cos(2*Math.PI*u)-1);
      o[2]=.034;
    },.01,18,7);
    bronze.pop();
    for(const b of [boards,cedar,bronze])b.pop();
  }
  boxC(cedar,0,h+.107,-.20,w+.57,.214,.84,.009);
  boxC(stone,0,h+.274,-.15,w+.72,.12,.99,.009);
  for(const b of Object.values(parts))b.pop();
}

export function tholosDoor(g,R,mats){
  const b=batches(['boards','cedar','bronze','stone','pavement']);
  // The first circular tread cannot support the outer corners of the
  // sill. Carry both jambs to a rectangular stone bed over the next one.
  boxC(b.stone,0,.005,R+.051,2.84,.230,.796,.005);
  portal(b,0,.12,R+.182,2.30,3.47);
  finish(g,b,mats,'Tholos:entrance');
}

export function councilWalls(g,site,p,mats){
  const {W,L,H}=site;
  const {old,t,width,depth,front,lobby,doors,span,walls}=p;
  const b=batches(['poros','plaster','boards','cedar','bronze','stone','pavement','red']);
  const {poros,plaster,cedar,boards,pavement}=b;
  // A continuous bedding course under the sills, stepped down on the
  // south and also on the north at the two-ended council passage.
  boxC(poros,0,-2.1,0,W,3.84,L);
  boxC(pavement,0,-.09,0,W,.18,L,.003);
  for(const side of old?[1]:[-1,1]){
    const n=Math.ceil(W/1.3),pitch=W/n;
    for(let i=0;i<n;i++)pavingBlock(pavement,(i+.5-n/2)*pitch,-.18,
      side*(L/2+.19),pitch,3.7,.38);
  }
  for(const {x,z,w,d} of walls){
    const along=w>d,len=along?w:d,n=Math.ceil(len/1.24);
    for(let j=0;j<n;j++){
      const offset=len*((j+.5)/n-.5);
      boxC(poros,x+(along?offset:0),.45,z+(along?0:offset),
        along?w/n:w,.9,along?d:d/n,.006);
    }
    // High openings in the newer chamber admit light above the seats.
    // Cut them through the wall and carry a timber head over each bay.
    if(!old&&len>8){
      const count=along?2:4,step=len/count;
      for(const m of [plaster,boards,cedar,poros])m.push().translate(x,0,z).rotateY(along?0:Math.PI/2);
      const lower=H-2.95,upper=H-1.44,span=1.32;
      boxC(plaster,0,(lower+.9)/2,0,len,lower-.9,t);
      boxC(plaster,0,(upper+H)/2,0,len,H-upper,t);
      for(let i=0;i<=count;i++){
        const length=(i===0||i===count)?(step-span)/2:step-span;
        const centre=i===0?(length-len)/2:i===count?(len-length)/2:i*step-len/2;
        boxC(plaster,centre,(lower+upper)/2,0,length,upper-lower,t);
        if(i===count)break;
        const a=(i+.5)*step-len/2;
        boxC(poros,a,lower+.05,0,span,.1,t+.14,.008);
        boxC(cedar,a,upper-.088,0,span,.176,t+.08,.005);
        for(let j=-2;j<=2;j++)boxC(boards,a+j*.30,(lower+upper)/2-.038,0,
          j%2===0 ? .086 : .04,upper-lower-.276,.155,.004);
        for(const y of [lower+.457,upper-.534])boxC(cedar,a,y,0,span,.04,.149,.003);
      }
      for(const m of [plaster,boards,cedar,poros])m.pop();
    }else boxC(plaster,x,(H+.9)/2,z,w,H-.9,d);
    // Narrow pigment line at the dressed stone and plaster junction.
    boxC(b.red,x,.931,z,w+.008,.061,d+.008);
  }
  for(const side of old?[1]:[-1,1]){
    for(const x of doors){
      const h=3.15;
      boxC(plaster,x,(H+h)/2,side*(front-t/2),span,H-h,t);
      portal(b,x,0,front*side,span,h,side<0?Math.PI:0,old);
      if(old)portal(b,x,0,lobby+.144,span,h);
    }
  }
  // Keep the roof structure above the high door heads. A pair of
  // simple timber benches lines the ends of the old entrance lobby.
  boxC(boards,0,H-.043,0,width,.086,depth);
  if(old){
    for(let i=0;i<17;i++)boxC(cedar,(i-8)*1.24,H-.226,(front+lobby)/2,.17,.28,front-lobby,.005);
    for(const side of [-1,1]){
      const x=side*(width/2-t-.39);
      for(const sz of [-1,1])for(const sx of [-1,1])
        boxC(boards,x+sx*.205,.201,7.76+sz,.068,.402,.089,.004);
      for(const dx of [-.145,.145])boxC(cedar,x+dx,.438,7.76,.29,.072,2.4,.007);
    }
  }
  finish(g,b,mats,'Bouleuterion');
}

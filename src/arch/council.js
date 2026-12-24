// Agora council group, 406 BCE. The older building's southern lobby and the
// newer debating chamber (council-chamber.js) are open. The archive is closed.
// Sources and interpretation are recorded in docs/scene-reviews/council.json.
import {BufferAttribute,Group,Mesh} from 'three/webgpu';
import {MeshBuilder,boxC,ellipsoid,lathe,quadOut,surface,triOut,tube} from './geom.js';
import {stoaAntefix} from './agora-stoa.js';
import {stoneGeometry} from './civic-stone.js';
import {ensureStoneUV} from './temple-distance.js';
import {pavingBlock} from './greek-dining.js';
import {councilCourt} from '../world/way-grading.js';
import {bearingToRotY} from '../geo/enu.js';
import {chamberMeshes} from './council-chamber.js';
import {councilLobby,lobbyFittings} from './council-lobby.js';

// Floor of either hall: just clear of the highest ground under its footprint.
const clearance=.12;
export function councilFloor(site,ground){
  const {enu:[x,z],bearingDeg,W,L}=site,a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const levels=[-.5,0,.5].flatMap(u=>[-.5,0,.5].map(v=>ground(x+u*W*c+v*L*s,z-u*W*s+v*L*c)));
  return Math.max(...levels)+clearance;
}
export function councilPlan(site){
  const old=site.council==='archives';
  const width=old?22.74:16.90,depth=old?23.30:21.50;
  // The excavated sizes in the site data (17.50 by 22.50 and 23.30 by 23.80) are
  // those of the foundations. How far the walls stood back on them is ours. The
  // newer hall had a lower wall about 1.50 m thick (Agora XIV, p. 32). Ours is as
  // thin as the 0.64 m that Hesperia 6 (1937), pl. VIII draws at floor level.
  const t=.65,front=depth/2,half=width/2;
  const lobby=4.78,span=old?2.22:2.04;
  const doors=old?[-5.68,5.68]:[6.56];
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
    for(const f of lobbyFittings(lobby))solid(f.x,f.z,f.w,f.d);
  }else{
    for(const w of walls)solid(w.x,w.z,w.w,w.d);
    for(const x of doors)for(const end of [-1,1])for(const side of [-1,1])
      solid(x+side*(span/2-.06),end*(front-t-.55),.12,1.10);
  }
  return {old,width,depth,t,front,lobby,span,doors,walls,blockers};
}

// The broad flight that climbed to the forecourt south of the newer hall from
// the east (Agora XIV, p. 32). Its line is drawn in Hesperia Suppl. 4, fig. 62,
// from the corner of the old hall to the yard of the Tholos. The number and
// height of the steps are ours. Frame: +x east, +z south, from the hall corner.
export function buildForecourtFlight(ground,stone){
  const {origin:[x0,z0],yaw,level,run,length}=councilCourt,g=new Group(),b=batches(['pavement']),c=Math.cos(yaw),s=Math.sin(yaw);
  g.name='New council house forecourt steps';
  g.position.set(x0,level,z0);g.rotation.y=yaw;
  const foot=Math.min(...[.2,2,4,6,7.6].map(z=>ground(x0+.1*c+z*s,z0-.1*s+z*c)))-level;
  const risers=Math.max(2,Math.round(-foot/.16)),h=-foot/risers,tread=run/risers;
  const n=Math.round(length/1.3),w=length/n;
  // A landing of one broad slab carries the edge of the levelled ground.
  for(let i=0;i<n;i++)boxC(b.pavement,-run-1.05,-.17,.1+(i+.5)*w,2.1,.4,w-.006,.008);
  for(let k=0;k<risers;k++)for(let i=-(k%2);i<n;i++){
    const from=Math.max(0,(i+(k%2)/2)*w),to=Math.min(length,(i+1+(k%2)/2)*w);
    if(to-from<.05)continue;
    const top=.03-k*h;
    boxC(b.pavement,-run+(k+.5)*tread-.03,top-.3,.1+(from+to)/2,tread+.06,.6,to-from-.006,.01);
  }
  finish(g,b,{pavement:stone},'Council:forecourt');
  return g;
}

const batches=keys=>Object.fromEntries(keys.map(k=>[k,new MeshBuilder()]));
function finish(group,parts,mats,label){
  for(const [name,builder] of Object.entries(parts)){
    if(builder.empty)continue;
    const geo=name==='rustic'?stoneGeometry(builder):builder.geometry();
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
function portal(parts,x,y,z,w,h,yaw=0,open=false,sillDepth=.068){
  const {stone,boards,cedar,bronze,pavement}=parts;
  for(const b of Object.values(parts))b.push().translate(x,y,z).rotateY(yaw);
  pavingBlock(pavement,0,.023,-.24,w+.50,sillDepth,.87);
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

// A closed gateway above a single 18 cm sill. The back board covers
// the meeting seam and the undercut below the leaves from the court.
export function courtyardPortal(g,front,w,h,mats,open=false){
  const b=batches(['boards','cedar','bronze','stone','pavement']);
  if(!open)boxC(b.boards,0,.18+h*.5,front+.267,w+.015,h+.024,.081);
  portal(b,0,.157,front+.44,w,h,0,open,.18);
  finish(g,b,mats,'Civic:gateway');
}

// The leaves stand open in the thickness of the round wall. The sill lies
// just above the ground: the hall had no step (Thompson 1940, p. 50).
export function tholosDoor(g,R,mats){
  const b=batches(['boards','cedar','bronze','stone','pavement']);
  portal(b,0,.012,R-.12,2.30,2.95,0,true);
  finish(g,b,mats,'Tholos:entrance');
}

// A conjectural row of high lights facing the square. Three share the
// archive wall. The fourth lights the lobby beyond its dividing wall.
// Work along the gable with the exterior at +t/2. The grille sits well
// back in the reveal, leaving the stone sill exposed to the morning sun.
function archiveLights(b,x,len,t,H){
  const {plaster,stone,boards,cedar}=b;
  for(const m of [plaster,stone,boards,cedar])m.push().translate(x,0,0).rotateY(Math.PI/2);
  const low=H-2.94,high=H-1.38,span=1.62,clear=high-low-.34;
  boxC(plaster,0,(low+.9)/2,0,len,low-.9,t);
  boxC(plaster,0,(high+H)/2,0,len,H-high,t);
  let start=-len/2;
  for(const u of [-7.78,-1.92,3.14,8.2]){
    const end=u-span/2;
    boxC(plaster,(start+end)/2,(high+low)/2,0,end-start,high-low,t);
    start=u+span/2;
    boxC(stone,u,low+.069,-.015,span,.138,t+.03,.007);
    boxC(stone,u,low+.069,t/2+.075,span+.32,.138,.15,.007);
    boxC(boards,u,high-.101,0,span,.202,t+.014);
    boxC(cedar,u,high-.101,t/2+.057,span+.42,.202,.109,.006);
    boxC(stone,u,high+.053,t/2+.075,span+.54,.106,.176,.006);
    const mid=low+.138+clear/2;
    for(const side of [-1,1]){
      boxC(cedar,u+side*(span/2-.046),mid,.083,.092,clear,.372,.005);
      for(const dy of [-.26,.26])boxC(boards,u+side*.387,mid+clear*dy,-.015,.662,.061,.07);
      for(const du of [.216,.45])boxC(boards,u+side*du,mid,.054,.052,clear,.072);
    }
    boxC(cedar,u,mid,.055,.112,clear,.216,.005);
  }
  boxC(plaster,(start+len/2)/2,(high+low)/2,0,len/2-start,high-low,t);
  for(const m of [plaster,stone,boards,cedar])m.pop();
}

// The west and north walls inside the closed archive face the same
// morning sun as the facade. Beyond the shadow range they would read
// as plaster filling the grilles. Bake their low skylight exposure into
// the inward faces alone. Separate vertices keep the exterior unchanged.
function archiveShade(geometry,{width,front,lobby,t},H){
  const {position,normal}=geometry.attributes;
  const tone=new BufferAttribute(new Float32Array(position.count*3).fill(1),3);
  for(let i=0;i<position.count;i++){
    const west=normal.getX(i)>.99&&Math.abs(position.getX(i)+width/2-t)<.001&&position.getZ(i)<lobby-t/2;
    const north=normal.getZ(i)>.99&&Math.abs(position.getZ(i)+front-t)<.001;
    if(!west&&!north)continue;
    const light=.011+.004*(H-position.getY(i));
    tone.setXYZ(i,light,light,light*1.09);
  }
  geometry.setAttribute('color',tone);
}

// The lower walls of the newer hall were hard grey poros in courses of 0.565 m.
// Each block kept a rough raised centre inside a dressed margin 0.06 m wide
// (Thompson, Hesperia 6, 1937, p. 144). Three courses are shown. How high the
// stone ran is not known.
export const rusticCourse=.565;
function rusticFace(b,x,z,len,yaw,reach,seed){
  const margin=.06,joint=.005,aux=t=>[.03,.05,t,0];
  let s=seed;const rnd=()=>{s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0;return (s>>>0)/4294967296};
  b.push().translate(x,0,z).rotateY(yaw);
  const count=Math.max(2,Math.round(len/1.22)),pitch=len/count;
  for(let row=0;row<3;row++){
    const y0=row*rusticCourse,y1=y0+rusticCourse,shift=row%2?.5:0;
    for(let i=0;i<count+(shift?1:0);i++){
      const u0=Math.max(0,(i-shift)*pitch)-len/2+joint,u1=Math.min(len,(i+1-shift)*pitch)-len/2-joint;
      const tone=.88+.22*rnd(),a=y0+joint,c=y1-joint,P=(u,y,h=0)=>[u,y,reach+h];
      const U=[u0+margin,u1-margin],V=[a+margin,c-margin],out=[0,0,1];
      // The dressed margin lies in the plane of the wall.
      quadOut(b,P(u0,a),P(u1,a),P(U[1],V[0]),P(U[0],V[0]),out,aux(tone));
      quadOut(b,P(U[0],V[1]),P(U[1],V[1]),P(u1,c),P(u0,c),out,aux(tone));
      quadOut(b,P(u0,a),P(U[0],V[0]),P(U[0],V[1]),P(u0,c),out,aux(tone));
      quadOut(b,P(U[1],V[0]),P(u1,a),P(u1,c),P(U[1],V[1]),out,aux(tone));
      // The rough centre rises steeply from the margin to a broad, uneven face.
      const nx=Math.max(5,Math.round((U[1]-U[0])/.1)+2),ny=6,h=[],bump=[rnd()*6.3,rnd()*6.3,.6+rnd()];
      const spread=(i,n,lo,hi)=>i===0?lo:i===n?hi:lo+.022+(hi-lo-.044)*(i-1)/(n-2);
      for(let q=0;q<=ny;q++)for(let p=0;p<=nx;p++){
        const rim=p===0||q===0||p===nx||q===ny,edge=p===1||q===1||p===nx-1||q===ny-1,j=rim?0:edge?.012:.045;
        const u=spread(p,nx,...U)+j*(rnd()-.5),v=spread(q,ny,...V)+j*(rnd()-.5);
        const swell=.5+.25*Math.sin(u*7*bump[2]+bump[0])+.25*Math.sin(v*11+bump[1]);
        h.push(P(u,v,rim?0:(edge?.026:.036)+.012*swell+.010*rnd()));
      }
      for(let q=0;q<ny;q++)for(let p=0;p<nx;p++){
        const k=q*(nx+1)+p,t=aux(tone*(.93+.12*rnd()));
        if((p+q)%2){triOut(b,h[k],h[k+1],h[k+nx+1],out,t);triOut(b,h[k+1],h[k+nx+2],h[k+nx+1],out,t)}
        else{triOut(b,h[k],h[k+1],h[k+nx+2],out,t);triOut(b,h[k],h[k+nx+2],h[k+nx+1],out,t)}
      }
    }
  }
  b.pop();
}

export function councilWalls(g,site,p,mats){
  const {W,L,H}=site;
  const {old,t,width,depth,front,lobby,doors,span,walls}=p,base=old?.9:3*rusticCourse;
  const b=batches(['poros','plaster','boards','cedar','bronze','stone','pavement','red','rustic']);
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
    if(!old){
      const s=along?Math.sign(z):Math.sign(x),yaw=along?(s>0?0:Math.PI):s*Math.PI/2;
      boxC(b.rustic,x,base/2,z,w-(along?.02:.024),base,d-(along?.024:.02),0,[.6,0,.55,0]);
      // The long sides cover the ends of the short ones at the corners.
      rusticFace(b.rustic,x,z,along?len:len+2*t,yaw,t/2,Math.round(97*(x+31*z)));
    }
    // High openings in the newer chamber admit light above the seats.
    // Cut them through the wall and carry a timber head over each bay.
    if(old&&!along&&x>0){
      archiveLights(b,x,len,t,H);
    }else if(!old&&len>8){
      const count=along?2:4,step=len/count;
      for(const m of [plaster,boards,cedar,poros])m.push().translate(x,0,z).rotateY(along?0:Math.PI/2);
      const lower=H-2.95,upper=H-1.44,span=1.32;
      boxC(plaster,0,(lower+base)/2,0,len,lower-base,t);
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
    }else if(old&&!along&&x<0){
      // The public lobby receives direct light through the open doors.
      const seam=lobby-t;
      boxC(plaster,x,(H+.9)/2,(seam-d/2)/2,w,H-.9,d/2+seam);
      boxC(plaster,x,(H+.9)/2,lobby-t/2,w,H-.9,t);
      boxC(plaster,x,(H+.9)/2,(lobby+d/2)/2,w,H-.9,d/2-lobby);
    }else boxC(plaster,x,(H+base)/2,z,w,H-base,d);
    // Narrow pigment line at the dressed stone and plaster junction.
    if(old)boxC(b.red,x,.931,z,w+.008,.061,d+.008);
    // The older hall has a deeper painted skirt and a fine upper rule
    // confined to the outside. Stop both at the recessed door jambs.
    if(old&&(!along||Math.abs(z)>lobby)){
      const dx=along?0:Math.sign(x),dz=along?Math.sign(z):0;
      for(const [y,h] of [[1.106,.292],[1.342,.052]]){
        boxC(b.red,x+dx*t/2,y,z+dz*t/2,along?w:.012,h,along?.012:d);
      }
    }
  }
  for(const side of old?[1]:[-1,1]){
    for(const x of doors){
      const h=3.15;
      boxC(plaster,x,(H+h)/2,side*(front-t/2),span,H-h,t);
      portal(b,x,0,front*side,span,h,side<0?Math.PI:0,true);
      if(old)portal(b,x,0,lobby+.144,span,h);
    }
  }
  // Keep the roof structure above the high door heads. A pair of
  // simple timber benches lines the ends of the old entrance lobby.
  boxC(boards,0,H-.043,0,width,.086,depth);
  if(old){
    // A timber plate under the eaves, with a narrow madder fascia
    // and projecting tie ends beneath both gables.
    for(const side of [-1,1]){
      boxC(boards,0,H-.288,side*(front+.03),width+.22,.238,.16,.009);
      boxC(b.red,0,H-.363,side*(front+.11),width+.232,.064,.012);
      boxC(boards,side*(width/2+.03),H-.288,0,.16,.238,depth-.10,.009);
      boxC(b.red,side*(width/2+.11),H-.363,0,.012,.064,depth+.208);
      for(let i=-8;i<=8;i++)boxC(cedar,side*(width/2+.18),H-.268,i*1.32,.208,.189,.163);
    }
    for(let i=0;i<17;i++)boxC(cedar,(i-8)*1.24,H-.226,(front+lobby)/2,.17,.28,front-lobby,.005);
    for(const side of [-1,1]){
      const x=side*(width/2-t-.39);
      for(const sz of [-1,1])for(const sx of [-1,1])
        boxC(boards,x+sx*.205,.201,7.76+sz,.068,.402,.089,.004);
      for(const dx of [-.145,.145])boxC(cedar,x+dx,.438,7.76,.29,.072,2.4,.007);
    }
  }
  finish(g,b,mats,'Bouleuterion');
  if(!old){
    const room=chamberMeshes(H);
    finish(g,room,mats.room,'Chamber');
    for(const k of ['earth','treads'])g.getObjectByName('Chamber:'+k).userData.walkable=true;
  }
  if(old)councilLobby(g,lobby);
  if(old)archiveShade(g.getObjectByName('Bouleuterion:plaster').geometry,p,H);
}

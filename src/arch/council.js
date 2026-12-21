// Agora council group, 406 BCE. The older building's southern lobby is
// accessible. The archive and the debating chamber have closed doors.
// Sources and interpretation are recorded in docs/scene-reviews/council.json.
import {BufferAttribute,Mesh} from 'three/webgpu';
import {MeshBuilder,boxC,ellipsoid,lathe,surface,tube} from './geom.js';
import {stoaAntefix} from './agora-stoa.js';
import {stoneGeometry} from './civic-stone.js';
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
export function courtyardPortal(g,front,w,h,mats){
  const b=batches(['boards','cedar','bronze','stone','pavement']);
  boxC(b.boards,0,.18+h*.5,front+.267,w+.015,h+.024,.081);
  portal(b,0,.157,front+.44,w,h,0,false,.18);
  finish(g,b,mats,'Civic:gateway');
}

export function tholosDoor(g,R,mats){
  const b=batches(['boards','cedar','bronze','stone','pavement']);
  // The first circular tread cannot support the outer corners of the
  // sill. Carry both jambs to a rectangular stone bed over the next one.
  boxC(b.stone,0,.005,R+.051,2.84,.230,.796,.005);
  portal(b,0,.12,R+.182,2.30,3.47);
  finish(g,b,mats,'Tholos:entrance');
}

// Annular treads stop underneath the riser above. Each stone spans
// two sectors, breaking joint with the two stones on the next course.
// The shallow 3 mm joint admits raking light and is safe to walk on.
export function tholosSteps(radius,rise,tread,count,sectors){
  const b=new MeshBuilder(),pitch=2*Math.PI/sectors;
  for(let i=0;i<count;i++){
    const y=.12-i*rise,r=radius+.23+i*tread;
    const stone=(a,joint)=>{
      const x=Math.sin(a),z=Math.cos(a);
      const v=(d,h)=>[x*(r-d),y-h,z*(r-d)];
      return [v(tread+.064,.003*joint),v(.003,.003*joint),
        v(.003*joint,.0013+.003*joint),v(.003*joint,.065-.003*joint),
        v(.04,.065-.003*joint),v(.03+.003*joint,rise+.01)];
    };
    for(let j=0;j<sectors/2;j++){
      const a=(2*j+i%2+.5)*pitch,d=.011/r;
      const tint=.988+.037*Math.sin(j*4.48+2.1*i);
      const strips=[stone(a,1),stone(a+d,0),stone(a+pitch,0),
        stone(a+2*pitch-d,0),stone(a+2*pitch,1)];
      for(let k=0;k<strips.length-1;k++){
        const u=strips[k],v=strips[k+1];
        const tone=tint*(k===0||k===3?.89:1);
        for(let n=0;n<u.length-1;n++)
          b.quadP(u[n],u[n+1],v[n+1],v[n],[0,0,n===3?.78*tone:tone]);
      }
    }
  }
  return stoneGeometry(b);
}

// Interpretive cover tiles over the 32 radial joints. Stop each rib
// inside a turned collar rather than running 32 full widths to a point.
// Leave the conical field and its continuous texture coordinates intact.
export function tholosRoofTrim(g,r,base,rise,sectors,mats){
  const clay=new MeshBuilder(),fans=new MeshBuilder(),gold=new MeshBuilder();
  const apex=base+rise,inner=.475,outer=r-.128,n=16;
  const samples=[0];
  for(let i=0;i<n;i++)samples.push((i+.035)/n,(i+1)/n);
  const fan=stoaAntefix();
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    clay.push().rotateY(a);
    surface(clay,(u,v,p)=>{
      const z=inner+(outer-inner)*u,w=.033+.044*u;
      const tile=(u*n)%1;
      const lip=tile<.035?1-tile/.035:(tile-.035)/.965;
      p[0]=-w*Math.cos(v*Math.PI);
      p[1]=apex-z*rise/r-.006+(.9*w+.012*lip)*Math.sin(v*Math.PI);
      p[2]=z;
    },2*n,6,{us:samples});
    clay.pop();
    fans.push().rotateY(a).translate(0,base,r-.085);
    boxC(fans,0,.038,0,.196,.080,.141,.004);
    fans.translate(0,.078,0).merge(fan);
    fans.pop();
  }
  fan.dispose();

  // A returned edge hides the knife-thin end of the cone from the
  // square. Its soffit seats inside the splayed stone cornice.
  clay.push().translate(0,base,0);
  lathe(clay,[[r-.69,-.047],[r-.129,-.047,0,0,true],
    [r-.103,-.055],[r-.094,-.083],[r-.083,-.089],
    [r-.017,-.089],[r+.012,-.068],[r+.012,-.017],[r,0]],sectors);
  clay.pop();
  clay.push().translate(0,apex,0);
  lathe(clay,[[.555,-.248],[.565,-.167],[.551,-.145],[.477,-.139],
    [.462,-.122],[.462,-.091],[.435,-.079],[.38,-.079]],64);
  clay.pop();
  gold.push().translate(0,apex,0);
  lathe(gold,[[.408,-.079],[.415,-.048],[.409,-.023],[.36,-.012],
    [.345,.008],[.344,.045],[.323,.062],[.281,.076],[.277,.103],
    [.312,.121],[.314,.143],[.302,.162],[.254,.18],[.151,.59],
    [.047,1.073],[.027,1.189],[.009,1.225]],32,{capTop:true});
  gold.pop();
  finish(g,{clay,fans,gold},mats,'Tholos:roof');
}

// Interpretive service stair. The kitchen door faces the square, beyond
// the reach of the high inner steps of the rotunda. Carry its sill down
// to the sloping ground and let the west edge meet the circular courses.
export function tholosKitchenStair(kitchen,depth,pavement){
  const b=new MeshBuilder(),bottom=-2.38;
  const x=.75,front=depth/2;
  for(let i=0;i<=11;i++){
    const y=.14-.19*i;
    const a=front+(i===0?.10:.99+(i-1)*.33),d=i===0?.89:.33;
    const z=a+d/2;
    boxC(b,x,(bottom+y-.07)/2,z-.018,2.04,y-.07-bottom,d);
    // Two treads across the landing, breaking joint with the course below.
    const seam=i%2 ? .18 : -.16;
    for(const [lo,hi] of [[-1.04,seam],[seam,1.04]])
      pavingBlock(b,x+(lo+hi)/2,y,z,hi-lo,.076,d);
    // Stepped cheek wall (parotid) along the exposed east side of the 12-step kitchen flight.
    const cheekTop=y+(i===11?.16:.30);
    boxC(b,x+1.11,(bottom+cheekTop)/2,z-.018,.18,cheekTop-bottom,d,.012);
  }
  finish(kitchen,{pavement:b},{pavement},'Tholos:kitchen-stair');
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
    if(old&&!along&&x>0){
      archiveLights(b,x,len,t,H);
    }else if(!old&&len>8){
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
    }else if(old&&!along&&x<0){
      // The public lobby receives direct light through the open doors.
      const seam=lobby-t;
      boxC(plaster,x,(H+.9)/2,(seam-d/2)/2,w,H-.9,d/2+seam);
      boxC(plaster,x,(H+.9)/2,lobby-t/2,w,H-.9,t);
      boxC(plaster,x,(H+.9)/2,(lobby+d/2)/2,w,H-.9,d/2-lobby);
    }else boxC(plaster,x,(H+.9)/2,z,w,H-.9,d);
    // Narrow pigment line at the dressed stone and plaster junction.
    boxC(b.red,x,.931,z,w+.008,.061,d+.008);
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
      portal(b,x,0,front*side,span,h,side<0?Math.PI:0,old);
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
  if(old)archiveShade(g.getObjectByName('Bouleuterion:plaster').geometry,p,H);
}

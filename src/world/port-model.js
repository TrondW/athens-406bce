// Selected harbour frontages in the summer 406 scenario. Coordinates are
// fitted to the inferred coast, never surveyed excavation corners.
// See docs/ATTIC_COAST.md for dating, alternatives and source dimensions.
import {Color,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {ATTIC_PORTS} from '../geo/attic-coast.js';
import {PORT_FEATURES,PORT_VESSELS,PORT_ACCESS,streetLevel,frame,bay,step,back,front,run,platformY} from '../geo/port-layout.js';
export {PORT_FEATURES};
import {RNG} from '../core/rng.js';
import {MeshBuilder,boxC,cylinder,lathe} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {GeoBuilder} from '../city/geobuilder.js';
import {WOOD_ATTRS,SAIL_ATTRS} from '../city/shipmats.js';
import {amphora,buildShip,rope,shipMatrix} from '../city/ships.js';

const finish={
  street:['road-earth',0xbf9e72,.92],
  stone:['ashlar-poros',0xd3b991,.86],rubble:['fieldstone',0x928572,.88],
  wet:['wet-fieldstone',0x4b5442,.24],
  roof:['terracotta',0xc57d55,.82],timber:['timber',0x825334,.84],
  wall:['mudbrick-plaster',0xe1cfa8,.88],earth:['earth',0xb48b5d,.93],
  fittings:['timber-fittings',0x87593c,.82],canvas:['linen',0xead8ad,.92],
};
const shipColours=[0x372a22,0x946842,0xa43324,0x8d5836,0xaa743e,0xc79345,0x49342b,
  0xf1e7cd,0x815336,0x956943,0xf1dfbb,0xb96140,0xe8c88c,0xc2875e];

function station(builders,feature,work){
  const {shore:[x,z],yaw}=feature,c=Math.cos(yaw),s=Math.sin(yaw);
  for(const b of Object.values(builders))b.push().translate(x,0,z).rotateY(yaw);
  work((u,v)=>[x+c*u+s*v,z-s*u+c*v]);
  for(const b of Object.values(builders))b.pop();
}
// Flat ends on closed cargo and quay fittings have constant pigment and
// normal. A convex rim fan avoids a centre and a repeated seam vertex.
function cappedLathe(b,profile,n,{capTop,capBottom,...surface}){
  lathe(b,profile,n,surface);
  function cap([r,y],up){
    const start=b.count;
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2;
      b.v(r*Math.sin(a),y,r*Math.cos(a),0,up?1:-1,0,surface.aux);
    }
    for(let i=1;i<n-1;i++){
      if(up)b.t(start,start+i,start+i+1);
      else b.t(start,start+i+1,start+i);
    }
  }
  if(capTop)cap(profile.at(-1),true);
  if(capBottom)cap(profile[0],false);
}
function post(b,x,z,base,h,r){
  b.push().translate(x,base,z);
  cylinder(b,r,r*.87,0,h,8);
  b.pop();
}
function slab(b,x0,x1,z0,z1,y,aux){
  b.quadP([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],aux);
}
function ropeCoil(b,x,y,z,scale=1,tone=.78){
  const t=tone*.74;
  b.push().translate(x,y,z).scale(scale,scale,scale);
  lathe(b,[[.10,0,t*.82],[.24,.024,t],[.21,.076,t*1.04],[.10,.072,t*.86]],6,{streak:1});
  b.pop();
}
function mooringBollard({stone,fittings,timber},cx,cz,y0,rng,isStone=false){
  const yaw=rng.range(-.24,.24),h=rng.range(.78,.88),t=rng.range(.85,1.02);
  const body=isStone?stone:fittings;
  const targets=isStone?[stone,timber]:[stone,fittings,timber];
  for(const b of targets)b.push().translate(cx,y0,cz).rotateY(yaw);
  // Hand-dressed poros socket plinth seated flush on the limestone wharf.
  boxC(stone,0,.045,0,.46,.09,.46,0,[rng.range(.84,.98),0,0,0],{bottom:false});
  // Tapered octagonal mooring post with waisted rope-wear groove at hawser height (y0+0.46..0.56).
  cappedLathe(body,[
    [.195,.08,t*.86],
    [.162,.45,t*.70],
    [.160,.56,t*.68],
    [.188,.67,t*.96],
    [.130,h,t*.92],
  ],8,{capTop:true,aux:[t*.92,0,0,0]});
  // Iron/tarred collar band accenting the rope-wear waist on stone bollards or crown cap on timber.
  if(isStone){
    lathe(timber,[[.169,.47,.72],[.169,.54,.72]],8);
  }
  for(const b of targets)b.pop();
}
function quayShelter({stone,timber,fittings,canvas},cx,cz,y0,rng,style=0){
  const dh=style===1?.14:style===2?-.07:0;
  const halfU=2,halfV=1.5,eaveY=y0+2.34+dh,ridgeY=eaveY+(style===1?.54:style===2?.46:.50);
  const rise=ridgeY-eaveY,pitch=Math.atan2(rise,halfV);
  // Corner stone plinths, square timber posts, bolster caps & diagonal knee braces.
  for(const s of [-1,1])for(const h of [-1,1]){
    const px=cx+s*halfU,pz=cz+h*halfV;
    boxC(stone,px,y0+.075,pz,.28,.17,.28,0,[rng.range(.87,.98),0,0,0],{bottom:false});
    boxC(timber,px,y0+1.19+dh/2,pz,.15,2.10+dh,.15,0,[rng.range(.88,1.02),0,0,0],{top:false,bottom:false});
    boxC(fittings,px,eaveY-.09,pz,.42,.10,.22,0,[.94,0,0,0]);
    fittings.push().translate(px-s*.31,eaveY-.35,pz).rotateZ(-s*Math.PI/4);
    boxC(fittings,0,0,0,.88,.08,.085,0,[.92,0,0,0],{px:false,nx:false});
    fittings.pop();
    fittings.push().translate(px,eaveY-.33,pz-h*.27).rotateX(h*Math.PI/4);
    boxC(fittings,0,0,0,.085,.08,.77,0,[.92,0,0,0],{pz:false,nz:false});
    fittings.pop();
  }
  // Overhanging eave beams, end tie beams, king-posts and longitudinal ridge beam.
  for(const h of [-1,1])boxC(timber,cx,eaveY,cz+h*halfV,4.56,.14,.13,0,[.96,0,0,0]);
  for(const s of [-1,1]){
    boxC(timber,cx+s*halfU,eaveY-.04,cz,.13,.13,3.28,0,[.93,0,0,0]);
    boxC(timber,cx+s*halfU,eaveY+rise/2,cz,.11,rise,.11,0,[.95,0,0,0],{top:false,bottom:false});
  }
  boxC(timber,cx,ridgeY,cz,4.64,.12,.11,0,[.98,0,0,0]);
  // Four pairs of pitched rafters overhanging both eaves.
  const reach=1.84,slopeLen=Math.hypot(reach,reach*rise/halfV);
  for(let k=0;k<4;k++){
    const rx=cx-2.0+k*(4/3);
    for(const side of [-1,1]){
      const midV=cz+side*reach/2,midY=ridgeY+.04-(reach/2)*rise/halfV;
      fittings.push().translate(rx,midY,midV).rotateX(side*pitch);
      boxC(fittings,0,0,0,.075,.09,slopeLen,0,[.95,0,0,0],side>0?{nz:false}:{pz:false});
      fittings.pop();
    }
  }
  // Pitched, gently catenary-sagging woven trade-cloth canopy aligned to the 4 rafters.
  const uSpan=2.34,vSpan=1.88,bayU=4/3;
  const us=[cx-uSpan,cx-2,cx,cx+2,cx+uSpan];
  const vs=[cz-vSpan,cz-vSpan/2,cz,cz+vSpan/2,cz+vSpan];
  const canopyY=(u,v)=>{
    const av=Math.abs(v-cz),du=Math.abs(u-cx);
    let y=ridgeY+.115-av*rise/halfV;
    if(du<=2+1e-6){
      const phase=((u-(cx-2))/bayU)%1,t=phase<0?phase+1:phase;
      y-=.038*4*t*(1-t)*Math.sin(Math.PI*Math.min(1,av/vSpan));
    }else{
      y-=.042*(du-2)/(uSpan-2);
    }
    return y;
  };
  const palettes=[
    [1.04,.94,1.03,.91,1.05,.92],
    [.92,.82,.94,.80,.91,.83],
    [1.02,.79,1.01,.78,1.03,.80],
  ];
  const stripTones=palettes[style%palettes.length];
  for(let i=0;i<us.length-1;i++){
    const u0=us[i],u1=us[i+1],tone=stripTones[i%stripTones.length];
    for(let j=0;j<vs.length-1;j++){
      const v0=vs[j],v1=vs[j+1];
      const shade=tone*(j===0||j===vs.length-2?.95:1);
      canvas.quadP([u0,canopyY(u0,v1),v1],[u1,canopyY(u1,v1),v1],
        [u1,canopyY(u1,v0),v0],[u0,canopyY(u0,v0),v0],[shade,0,0,0]);
    }
    // Hanging sunlit valance hems along seaward (+v) and landward (-v) eaves.
    for(const side of [-1,1]){
      const ve=cz+side*vSpan,vo=ve+side*.03;
      const d0=.16+.024*Math.sin(i*Math.PI/2),d1=.16+.024*Math.sin((i+1)*Math.PI/2);
      const t0=canopyY(u0,ve),t1=canopyY(u1,ve),hem=[tone*.85,0,0,0];
      if(side>0)canvas.quadP([u0,t0-d0,vo],[u1,t1-d1,vo],[u1,t1,ve],[u0,t0,ve],hem);
      else canvas.quadP([u1,t1-d1,vo],[u0,t0-d0,vo],[u0,t0,ve],[u1,t1,ve],hem);
    }
  }
}
function amphoraRack({timber},wood,point,x,y0,rng){
  const uMid=x+2.66,vMid=-4.18,railY=y0+.355;
  // Four corner legs, lower end stretchers and two continuous sole-bed planks for the toes.
  for(const su of [-1,1])for(const sv of [-1,1]){
    boxC(timber,uMid+su*.93,y0+.215,vMid+sv*.575,.08,.43,.08,0,[.92,0,0,0],{bottom:false});
  }
  for(const su of [-1,1])boxC(timber,uMid+su*.93,y0+.06,vMid,.065,.075,1.15,0,[.86,0,0,0]);
  for(const vRow of [-4.50,-3.86])boxC(timber,uMid,y0+.0375,vRow,1.82,.075,.20,0,[.84,0,0,0],{bottom:false});
  // Interlocking waist-high collar rails forming 6 snug pockets around the amphora bellies.
  for(const sv of [-1,1])boxC(timber,uMid,railY,vMid+sv*.575,1.92,.07,.065,0,[.96,0,0,0]);
  boxC(timber,uMid,railY,vMid,1.86,.07,.19,0,[.90,0,0,0]);
  for(const su of [-1,1])boxC(timber,uMid+su*.93,railY,vMid,.065,.07,1.21,0,[.94,0,0,0]);
  for(const uDiv of [x+2.33,x+2.99])boxC(timber,uDiv,railY,vMid,.19,.07,1.15,0,[.91,0,0,0]);
  for(let j=0;j<6;j++){
    const [a,b]=point(x+2+(j%3)*.66,-4.5+Math.floor(j/3)*.64);
    amphora({wood},a,y0+.04,b,rng.range(.89,1.06),rng.random());
  }
}
function compactAmphoraRack({timber},wood,point,cx,cz,y0,rng){
  const railY=y0+.355;
  // Compact 1x3 mortised timber cradle holding 3 pointed amphorae solidly at y0.
  for(const su of [-1,1])for(const sv of [-1,1]){
    boxC(timber,cx+su*.93,y0+.215,cz+sv*.29,.075,.43,.075,0,[.92,0,0,0],{bottom:false});
  }
  boxC(timber,cx,y0+.0375,cz,1.86,.075,.22,0,[.84,0,0,0],{bottom:false});
  for(const sv of [-1,1])boxC(timber,cx,railY,cz+sv*.29,1.92,.065,.06,0,[.95,0,0,0]);
  for(const su of [-1,1])boxC(timber,cx+su*.93,railY,cz,.06,.065,.62,0,[.92,0,0,0]);
  for(const du of [-.33,.33])boxC(timber,cx+du,railY,cz,.14,.065,.58,0,[.90,0,0,0]);
  for(let j=0;j<3;j++){
    const [a,b]=point(cx+(j-1)*.66,cz);
    amphora({wood},a,y0+.04,b,rng.range(.88,1.05),rng.random());
  }
}
function tradeBundle({canvas,timber},cx,y0,cz,w,h,d,yaw,tone){
  for(const b of [canvas,timber])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Bulging 8-sided horizontal burlap/flax trade bundle seated flush at y0.
  canvas.push().translate(0,h*.49,0).scale(1,h*.50,d*.50).rotateZ(Math.PI/2);
  cappedLathe(canvas,[
    [.58,-w*.50,tone*.72],
    [1.02,-w*.27,tone],
    [1.02, w*.27,tone],
    [.58, w*.50,tone*.72],
  ],8,{capTop:true,capBottom:true,streak:1,aux:[tone*.76,0,1,0]});
  canvas.pop();
  // Two transverse dark hemp rope lashings hugging the curved flanks & crown.
  timber.push().translate(0,h*.49,0).scale(1,h*.50,d*.50).rotateZ(Math.PI/2);
  for(const rx of [-w*.20,w*.20]){
    lathe(timber,[[1.055,rx-.016,.66],[1.055,rx+.016,.66]],6,{a0:-Math.PI/4,a1:Math.PI*1.25});
  }
  timber.pop();
  // Crossed longitudinal dark rope lashing wrapping both tucked ends & crown.
  const rw=.017,ex=w*.50+.010,sx=w*.27,ty=h*1.022,sy=h*.795,by=h*.18;
  const pts=[[-ex,by],[-ex,sy],[-sx,ty],[sx,ty],[ex,sy],[ex,by]];
  for(let k=0;k<pts.length-1;k++){
    const [x0,y1]=pts[k],[x1,y2]=pts[k+1];
    timber.quadP([x0,y1,rw],[x1,y2,rw],[x1,y2,-rw],[x0,y1,-rw],[.64,0,0,0]);
  }
  for(const b of [canvas,timber])b.pop();
}
function grainSack({canvas,timber},x,y,z,r,sh,tone){
  const spin=x*11+z*17+sh*23+tone*31;
  const ox=r*.026*Math.sin(spin*1.3),oz=r*.026*Math.cos(spin*1.7);
  // Smooth 10-sided plump rounded burlap belly tapering to a tightly cinched neck.
  canvas.push().translate(x,y,z).rotateY(spin);
  lathe(canvas,[
    [r*.74,0,tone*.68],
    [r*1.04,sh*.32,tone],
    [r*.90,sh*.62,tone*.94],
    [r*.28,sh*.80,tone*.46],
  ],10,{streak:1});
  // Gathered 5-pleat cloth ruffle above the tie + recessed tucked inner crown (no flat saucer cap).
  const segs=10,neck=[],lip=[],inLip=[];
  for(let s=0;s<segs;s++){
    const a=s*Math.PI*2/segs,sn=Math.sin(a),cs=Math.cos(a),crest=s%2===0;
    const rn=r*.28,yn=sh*.80;
    const rl=r*(crest?.365+.025*Math.sin(s*1.7+spin):.235+.018*Math.cos(s*2.1+spin));
    const yl=sh*(crest?.985+.025*Math.cos(s*1.3+spin):.915+.018*Math.sin(s*1.9+spin));
    neck.push([rn*sn,yn,rn*cs,tone*.46]);
    lip.push([ox+rl*sn,yl,oz+rl*cs,tone*(crest?.88:.60)]);
    inLip.push([ox+rl*sn,yl,oz+rl*cs,tone*(crest?.80:.52)]);
  }
  const tuck=[ox*.55,sh*.835,oz*.55,tone*.28];
  for(let s=0;s<segs;s++){
    const s1=(s+1)%segs,n0=neck[s],n1=neck[s1],l0=lip[s],l1=lip[s1];
    let ux=n1[0]-n0[0],uy=n1[1]-n0[1],uz=n1[2]-n0[2];
    let wx=l0[0]-n0[0],wy=l0[1]-n0[1],wz=l0[2]-n0[2];
    let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;
    let l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    canvas.q(
      canvas.v(n0[0],n0[1],n0[2],nx,ny,nz,[n0[3],0,1,0]),
      canvas.v(n1[0],n1[1],n1[2],nx,ny,nz,[n1[3],0,1,0]),
      canvas.v(l1[0],l1[1],l1[2],nx,ny,nz,[l1[3],0,1,0]),
      canvas.v(l0[0],l0[1],l0[2],nx,ny,nz,[l0[3],0,1,0]),
    );
    const i0=inLip[s],i1=inLip[s1];
    ux=i1[0]-i0[0];uy=i1[1]-i0[1];uz=i1[2]-i0[2];
    wx=tuck[0]-i0[0];wy=tuck[1]-i0[1];wz=tuck[2]-i0[2];
    nx=uy*wz-uz*wy;ny=uz*wx-ux*wz;nz=ux*wy-uy*wx;
    l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    canvas.t(
      canvas.v(i0[0],i0[1],i0[2],nx,ny,nz,[i0[3],0,1,0]),
      canvas.v(i1[0],i1[1],i1[2],nx,ny,nz,[i1[3],0,1,0]),
      canvas.v(tuck[0],tuck[1],tuck[2],nx,ny,nz,[tuck[3],0,1,0]),
    );
  }
  canvas.pop();
  // Slightly varied dark hemp tie cord cinching the neck.
  const cordTone=.56+.12*((Math.sin(spin*3.7)+1)*.5);
  timber.push().translate(x,y+sh*.80,z).rotateY(spin)
    .rotateX(.032*Math.sin(spin*2.3)).rotateZ(.032*Math.cos(spin*2.9));
  lathe(timber,[[r*.45,-sh*.026,cordTone*.84],[r*.345,sh*.028,cordTone]],8);
  timber.pop();
}
function quayCargo({timber,fittings,canvas},cx,cz,y0,rng,tall=false){
  const yaw=rng.range(-.22,.22);
  for(const b of [timber,fittings,canvas])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Dunnage pallet base elevating strapped crates above damp stone.
  boxC(timber,0,.03,0,.78,.06,.56,0,[.80,0,0,0],{bottom:false});
  boxC(fittings,0,.29,0,.72,.46,.50,0,[rng.range(.84,.98),0,0,0],{bottom:false});
  boxC(timber,0,.295,0,.75,.07,.53,0,[.82,0,0,0],{top:false,bottom:false});
  if(tall){
    fittings.push().translate(-.04,.72,.02).rotateY(.16);
    boxC(fittings,0,0,0,.56,.40,.44,0,[rng.range(.86,1.0),0,0,0],{bottom:false});
    fittings.pop();
    tradeBundle({canvas,timber},.04,.92,-.02,.46,.24,.36,-.28,rng.range(.46,.58));
  }else{
    tradeBundle({canvas,timber},.02,.52,0,.48,.26,.38,.24,rng.range(.46,.58));
  }
  for(const b of [timber,fittings,canvas])b.pop();
}
function sackBaleCluster({timber,fittings,canvas},cx,cz,y0,rng){
  const yaw=rng.range(-.24,.24);
  for(const b of [timber,fittings,canvas])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Wooden dunnage pallet keeping wool bales & grain sacks dry.
  boxC(timber,0,.04,0,1.26,.08,.82,0,[.82,0,0,0],{bottom:false});
  // Bulging tied burlap/linen trade bundle lashed with crossed dark cords.
  tradeBundle({canvas,timber},-.26,.08,.04,.64,.36,.50,rng.range(-.08,.08),rng.range(.46,.58));
  // Two plump 10-sided cinched grain sacks sitting beside the bale.
  for(const [sx,sz,sh,sc] of [[.34,-.15,.46,rng.range(.48,.58)],[.30,.20,.42,rng.range(.44,.54)]]){
    grainSack({canvas,timber},sx,.08,sz,.21,sh,sc);
  }
  for(const b of [timber,fittings,canvas])b.pop();
}
function wineCaskPair({timber,fittings},cx,cz,y0,rng){
  const yaw=rng.range(-.25,.25);
  for(const b of [timber,fittings])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Low timber cradle chock supporting a pair of horizontal pitched trade casks.
  boxC(timber,0,.05,0,1.08,.10,.56,0,[.80,0,0,0],{bottom:false});
  for(const sx of [-.27,.27]){
    const t=rng.range(.84,.98);
    fittings.push().translate(sx,.31,-.38).rotateX(Math.PI/2);
    cappedLathe(fittings,[[.20,0,t*.78],[.255,.38,t],[.20,.76,t*.78]],6,{capTop:true,capBottom:true,aux:[t*.82,0,0,0]});
    fittings.pop();
  }
  for(const b of [timber,fittings])b.pop();
}
function timberBeamStack({timber,fittings},cx,cz,y0,rng,withOars=true){
  const yaw=rng.range(-.12,.12);
  for(const b of [timber,fittings])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Transverse trestle skid supporting squared cedar/pine ship-timber balks.
  for(const sx of [-.92,.92])boxC(timber,sx,.045,0,.13,.09,.88,0,[.80,0,0,0],{bottom:false});
  for(let k=0;k<3;k++){
    const len=rng.range(2.4,2.9),z=(k-1)*.26;
    boxC(k%2?fittings:timber,rng.range(-.1,.1),.17,z,len,.16,.19,0,[rng.range(.84,1.0),0,0,0],{bottom:false});
  }
  boxC(fittings,rng.range(-.1,.1),.33,-.08,rng.range(2.2,2.6),.15,.22,0,[rng.range(.88,1.02),0,0,0],{bottom:false});
  if(withOars){
    // Pair of spare ship oars resting across the stacked balks.
    for(let k=0;k<2;k++){
      fittings.push().translate(-.15+k*.25,.435,(k-.5)*.22).rotateY(.07-k*.12);
      boxC(fittings,-.10,0,0,2.45,.055,.055,0,[.96,0,0,0],{bottom:false});
      boxC(fittings,1.35,0,0,.58,.03,.13,0,[.92,0,0,0],{bottom:false});
      fittings.pop();
    }
  }
  for(const b of [timber,fittings])b.pop();
}
function weighingTable({timber,fittings,canvas,rubble},cx,cz,y0,rng){
  const yaw=rng.range(-.16,.16);
  for(const b of [timber,fittings,canvas,rubble])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Classical trestle-legged merchant weighing counter.
  for(const sx of [-.50,.50])boxC(timber,sx,.37,0,.08,.74,.52,0,[.86,0,0,0],{bottom:false,top:false});
  boxC(fittings,0,.77,0,1.26,.065,.64,0,[rng.range(.90,1.02),0,0,0]);
  // Two flared 8-sided woven reed/grain baskets + stone trade weight on the counter.
  for(const [bx,bz,br] of [[-.32,-.04,.17],[.22,.05,.15]]){
    canvas.push().translate(bx,.80,bz);
    cappedLathe(canvas,[[br*.72,0,.46],[br,.25,.60]],8,{capTop:true,streak:1,aux:[.50,0,1,0]});
    canvas.pop();
  }
  boxC(rubble,.48,.85,-.10,.13,.10,.13,0,[.84,0,0,0],{bottom:false});
  for(const b of [timber,fittings,canvas,rubble])b.pop();
}
function stoneAnchorBlock({stone,canvas},cx,cz,y0,rng){
  const yaw=rng.range(0,Math.PI);
  for(const b of [stone,canvas])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Classical 5th-c. BCE trapezoidal stone anchor block (lithos) with hawser loop.
  cappedLathe(stone,[[.32,0,.84],[.18,.42,.96]],4,{capTop:true,aux:[.96,0,0,0]});
  boxC(canvas,0,.43,0,.12,.06,.22,0,[.76,0,0,0],{bottom:false});
  for(const b of [stone,canvas])b.pop();
}
function dockHandCart({timber,fittings,canvas},cx,cz,y0,yaw,rng){
  for(const b of [timber,fittings,canvas])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Two 8-sided wooden wheels seated cleanly at y0 (center y = 0.36, r = 0.36).
  for(const side of [-1,1]){
    timber.push().translate(-.16,.36,side*.46).rotateX(Math.PI/2);
    cappedLathe(timber,[[.36,-.035,.86],[.36,.035,.86]],8,{capTop:true,capBottom:true,aux:[.80,0,0,0]});
    timber.pop();
  }
  // Axle, front rest leg, planked bed, side rails & pulling shafts.
  boxC(fittings,-.16,.36,0,.09,.09,1.08,0,[.88,0,0,0]);
  boxC(timber,.48,.20,0,.07,.40,.66,0,[.84,0,0,0],{bottom:false,top:false});
  for(const side of [-1,1]){
    boxC(timber,.18,.60,side*.37,1.22,.22,.055,0,[.90,0,0,0],{bottom:false});
    boxC(timber,.98,.44,side*.32,.96,.065,.06,0,[.92,0,0,0]);
  }
  boxC(fittings,-.14,.43,0,1.26,.06,.74,0,[rng.range(.88,.98),0,0,0]);
  boxC(timber,-.74,.60,0,.06,.22,.74,0,[.88,0,0,0],{bottom:false});
  // Loaded cargo inside cart bed (crate + plump 10-sided tied grain sack).
  boxC(fittings,-.34,.66,-.04,.46,.40,.46,0,[.94,0,0,0],{bottom:false});
  grainSack({canvas,timber},.20,.46,.04,.21,.44,rng.range(.48,.58));
  for(const b of [timber,fittings,canvas])b.pop();
}
function quayGangplank({timber,fittings},cx,cz,y0,yaw){
  for(const b of [timber,fittings])b.push().translate(cx,y0,cz).rotateY(yaw);
  // Heavy cleated timber boarding ramp staged solidly on chocks beside moored berths.
  for(const sx of [-1.05,1.05])boxC(timber,sx,.045,0,.14,.09,.88,0,[.80,0,0,0],{bottom:false});
  boxC(fittings,0,.13,0,3.10,.08,.76,0,[.92,0,0,0],{bottom:false});
  for(const side of [-1,1])boxC(timber,0,.145,side*.40,3.16,.11,.065,0,[.84,0,0,0],{bottom:false});
  for(let k=-2;k<=2;k++)boxC(timber,k*.58,.185,0,.06,.03,.72,0,[.82,0,0,0],{bottom:false});
  for(const b of [timber,fittings])b.pop();
}
function hangingFender({canvas,fittings},cx,cz,y0,rng){
  const drop=rng.range(.58,.78),fz=cz+.02,topY=y0+.108;
  // Woven 8-sided cylindrical hemp rope fender hanging visibly down the stone seawall with coping lanyard.
  canvas.push().translate(cx,drop,fz);
  cappedLathe(canvas,[[.075,0,.48],[.11,.29,.60],[.075,.58,.48]],8,{capTop:true,capBottom:true,streak:1,aux:[.48,0,1,0]});
  canvas.pop();
  boxC(fittings,cx,(drop+.56+topY)/2,fz-.045,.045,topY-(drop+.54),.045,0,[.76,0,0,0],{top:false,bottom:false});
  boxC(canvas,cx,topY,fz-.24,.05,.042,.44,0,[.54,0,1,0],{bottom:false});
}
function along(b,x,y,z,w,h,d,faces=null){
  const pitch=Math.atan(1/12);
  // Hold the vertical posts plumb. Only the ramps and roof follow the grade.
  b.push().translate(x,y-z/12,z).rotateX(pitch);
  boxC(b,0,0,0,w,h,d/Math.cos(pitch),0,null,faces);
  b.pop();
}

function shipsheds(B,f){
  const {stone,timber,roof,wall,fittings}=B;
  const half=f.span/2,mid=(front+back)/2;
  station(B,f,()=>{
    boxC(stone,0,-back/12+.28,back-.64,f.span+1,1.38,1.22,0,null,{bottom:false});
    boxC(wall,0,-back/12+3.31,back-.64,f.span+.58,4.73,.74,0,null,{bottom:false});
    for(let k=0;k<=f.count;k++){
      const x=k*bay-half;
      along(stone,x,-.22,mid,1.04,.95,run+1,{bottom:false});
      along(timber,x,5.61,mid,.47,.42,run+1.4);
      for(let j=0;j<=14;j++){
        const z=back+j*step,y=.27-z/12;
        boxC(stone,x,y,z,1.17,.54,.87,0,null,{bottom:false});
        post(stone,x,z,y+.27,4.72,.335);
        boxC(stone,x,y+5.04,z,.78,.24,.78,0,null,{top:false});
      }
      if(k===f.count)break;
      // Lateral work lanes, central ramp foundation, transverse sleepers.
      const axis=x+bay/2;
      along(stone,axis,-.29,mid,bay-.86,1,run,{bottom:false});
      along(stone,axis,.27,mid,1.52,.22,run,{bottom:false});
      for(let t=back+.5;t<front;t+=2.75)along(fittings,axis,.42,t,1.57,.12,.19,{bottom:false});
      if(k%2===0)continue;
      // A common gable covers two adjacent hauling lanes.
      const rise=1.72,reach=bay+.23,angle=Math.atan2(rise,reach);
      for(const sign of [-1,1]){
        roof.push().translate(x,5.88+rise-mid/12,mid).rotateX(Math.atan(1/12))
          .rotateZ(-sign*angle);
        const wing=Math.hypot(reach,rise);
        boxC(roof,sign*wing/2,0,0,wing,.18,(run+2)*1.004);
        roof.pop();
      }
      along(roof,x,5.99+rise,mid,.36,.19,run+2.03,{bottom:false});
      for(let j=0;j<=14;j+=2){
        const z=back+j*step,y=5.68-z/12;
        boxC(timber,x,y,z,bay*2,.25,.22,0,null,{px:false,nx:false});
        for(const sign of [-1,1]){
          timber.push().translate(x,y+rise,z).rotateZ(-sign*angle);
          boxC(timber,sign*reach/2,.015,0,Math.hypot(reach,rise),.21,.22,0,null,{top:false,px:false,nx:false});
          timber.pop();
        }
      }
    }
  });
}

// Tide-facing joints, a broad rubble foot and heavy protected heads.
// Towers are limited to Mounichia where the early entrance is best known.
function mole({stone,rubble,wall,wet},f,ground,rng){
  const {pts}=f;
  for(let i=1;i<pts.length;i++){
    const {point,yaw,len}=frame(pts[i-1],pts[i]),[x,z]=point(0,0);
    for(const b of [stone,rubble,wet])b.push().translate(x,0,z).rotateY(yaw);
    boxC(wet,0,.24,0,len+.08,1.18,7.36,0,[.92,0,0,0],{top:false,bottom:false});
    const n=Math.ceil(len/4.2),step=len/n;
    for(let j=0;j<n;j++){
      const u=(j+.5)*step-len/2,bottom=Math.min(-1,ground(...point(u,0))-1.3);
      const coreFaces={bottom:false};
      if(j>0)coreFaces.nx=false;
      if(j<n-1)coreFaces.px=false;
      boxC(rubble,u,(bottom+1)/2,0,step+.08,1-bottom,7.3,0,null,coreFaces);
      boxC(stone,u,1.16,0,step-.025,.46,6.8,0,[rng.range(.76,1.06),0,0,0],{bottom:false});
      for(const side of [-1,1]){
        rubble.push().translate(u,.1,side*3.57).rotateY(rng.range(-.52,.52)).rotateX(-side*.47);
        boxC(rubble,0,0,0,rng.range(1.9,2.95),1.36,rng.range(1.48,2.72),0,null,{bottom:false});
        rubble.pop();
        if(f.port==='mounichia')boxC(stone,u,1.88,side*2.86,step-.025,1.13,.94,0,null,{bottom:false});
      }
    }
    for(const b of [stone,rubble,wet])b.pop();
  }
  const [x,z]=pts.at(-1),y=Math.min(-1,ground(x,z)-1.65);
  stone.push().translate(x,0,z);
  cylinder(stone,6.7,5.7,y,2.4,14,{capTop:true});
  stone.pop();
  wet.push().translate(x,0,z);
  cylinder(wet,6.76,6.42,-.40,.86,14);
  wet.pop();
  if(f.port==='mounichia'){
    wall.push().translate(x,2.32,z);
    cylinder(wall,5.18,4.82,0,5.62,14,{capTop:true});
    wall.pop();
    for(let i=0;i<14;i++)boxC(stone,x+4.35*Math.cos(i*Math.PI/7),8.42,
      z+4.35*Math.sin(i*Math.PI/7),.84,1.04,.84,0,null,{bottom:false});
  }
}

function exchange(B,f,wood,rng){
  const {stone,rubble,wet,wall,timber,fittings,roof,earth,canvas}=B;
  station(B,f,point=>{
    // The uphill store floor is raised one metre above the working apron.
    boxC(rubble,0,.05,-4.6,f.span,2.76,19.2,0,null,{bottom:false,top:false});
    // Dark recessed mortar bedding just below y=1.60 prevents gaps between dressed quay slabs.
    boxC(stone,0,1.475,-4.6,f.span,.23,19.2,0,[.72,0,0,0],{bottom:false});
    boxC(stone,0,1.68,-22,f.span,1.84,16,0,null,{bottom:false});
    for(let j=0;j<5;j++)boxC(stone,0,1.69+j*.2,-12.42-j*.35,f.span,.22,.41,0,null,{bottom:false});
    boxC(wall,0,4.83,-29.48,f.span,4.52,.62,0,null,{bottom:false,top:false});
    for(let i=0;i<=f.count;i++){
      const x=(i-f.count/2)*6;
      boxC(wall,x,4.83,-24.88,.48,4.52,9,0,null,{bottom:false,top:false,nz:false});
      boxC(wall,x,4.83,-20.39,2.66,4.52,.43,0,null,{bottom:false,top:false});
      for(let j=0;j<(i===f.count?1:2);j++){
        post(stone,x+j*3,-14.6,2.59,4.3,.286);
        boxC(stone,x+j*3,6.88,-14.6,.74,.25,.74,0,null,{top:false});
      }
      if(i===f.count)continue;
      boxC(timber,x+3,6.61,-20.4,3.4,1.22,.42);
      if(i%3!==0)boxC(timber,x+3,4.31,-20.54,3.36,3.44,.12,0,null,{bottom:false,top:false});
      // Tapered octagonal weathered mooring bollards (timber & occasional banded stone) at v=4.27.
      mooringBollard(B,x+3,4.27,1.6,rng,i%4===0);
      // Quay apron surfacing at y=1.60: dressed limestone wharf flags, border kerb & compacted earth cartway.
      for(let j=0;j<2;j++)slab(stone,x+j*3+.015,x+(j+1)*3-.015,-12.22,-10.52,1.6,[rng.range(.86,1.04),0,0,0]);
      slab(earth,x,x+6,-10.50,-6.10,1.6,[rng.range(1.06,1.15),0,0,0]);
      if(i%4===1){
        for(let c=0;c<3;c++)for(let r=0;r<2;r++){
          slab(stone,x+c*2+.015,x+(c+1)*2-.015,-6.08+r*2.09,-4.02+r*2.09,1.6,[rng.range(.85,1.03),0,0,0]);
        }
      }else if(i%4===3){
        slab(earth,x,x+6,-6.10,-4.00,1.6,[rng.range(1.02,1.12),0,0,0]);
        for(let c=0;c<3;c++)slab(stone,x+c*2+.015,x+(c+1)*2-.015,-3.98,-1.92,1.6,[rng.range(.84,1.02),0,0,0]);
      }else{
        slab(earth,x,x+6,-6.10,-1.90,1.6,[rng.range(1.04,1.14),0,0,0]);
      }
      slab(earth,x,x+6,-1.90,1.88,1.6,[rng.range(.97,1.07),0,0,0]);
      for(let j=0;j<2;j++)slab(stone,x+j*3+.015,x+(j+1)*3-.015,1.89,2.08,1.6,[rng.range(.84,1.02),0,0,0]);
      for(let j=0;j<3;j++)slab(stone,x+j*2+.015,x+(j+1)*2-.015,2.10,3.43,1.6,[rng.range(.86,1.05),0,0,0]);
      for(let j=0;j<2;j++)slab(stone,x+j*3+.015,x+(j+1)*3-.015,3.46,4.79,1.6,[rng.range(.80,.98),0,0,0]);
      // Sea-face 3-course running-bond Attic poros seawall with subtle organic tide seam.
      // Lower wet course (3 x 2.0 m, z-face flush at 5.285 m behind hangingFender back face 5.29 m).
      const yMid=1.205+rng.range(-.012,.012);
      const yTideBase=0.78+0.07*Math.sin(x*0.18+i*0.6);
      const yTides=[];
      for(let j=0;j<3;j++){
        const bx=x+1+j*2;
        const yTide=yTideBase+rng.range(-0.028,0.032);
        yTides.push(yTide);
        boxC(wet,bx,(yTide-0.40)/2,5.04,1.98,yTide+0.40,0.49,0,[rng.range(0.76,1.05),0,0,0],{bottom:false,nz:false});
      }
      // Middle running-bond course (half-block ends + 2 full blocks: seamless continuous stagger across bays).
      // Seat each block strictly down to the lowest supporting wet block top (zero undercut slit).
      const midBlocks=[[0.5,0.98,yTides[0]],[2.0,1.98,Math.min(yTides[0],yTides[1])],[4.0,1.98,Math.min(yTides[1],yTides[2])],[5.5,0.98,yTides[2]]];
      for(let j=0;j<midBlocks.length;j++){
        const [off,bw,blockTide]=midBlocks[j];
        const bx=x+off;
        const dryH=Math.max(0.24,yMid-blockTide);
        boxC(stone,bx,blockTide+dryH/2,5.035,bw,dryH,0.48,0,[rng.range(0.82,1.06),0,0,0],{bottom:false,top:false,nz:false});
      }
      // Upper coping course (full bond, slightly proud 0.02 m drip lip catching raking afternoon sun).
      for(let j=0;j<3;j++){
        const yTop=1.685+rng.range(-0.012,0.012);
        boxC(stone,x+1+j*2,(yMid+yTop)/2,5.048,1.98,yTop-yMid,0.495,0,[rng.range(0.84,1.06),0,0,0],{bottom:false,nz:false});
      }
      // --- Crowded Emporion working-port dressing (clear walking/cart lane kept at v in [-1.8, +2.0]) ---
      const berth=i%5===2;
      const roadEntry=(f.id==='emporion-north'&&i>=f.count-2)||(f.id!=='emporion-north'&&i<=1);
      // 1. Mid-wharf market shelters (staggered every other bay) & open-air cargo bays (v in [-5.9, -2.1]).
      if(i%2===1){
        quayShelter(B,x+3,-4,1.6,rng,(i>>1)%3);
        if(i%4===1){
          amphoraRack(B,wood,point,x,1.6,rng);
          weighingTable(B,x+4.42,-4.35,1.6,rng);
          quayCargo(B,x+4.35,-3.05,1.6,rng,false);
        }else{
          if(f.id==='emporion-centre'){
            compactAmphoraRack(B,wood,point,x+2.35,-4.45,1.6,rng);
          }else{
            sackBaleCluster(B,x+2.30,-4.35,1.6,rng);
          }
          weighingTable(B,x+4.25,-3.65,1.6,rng);
          if(i%8===7)wineCaskPair(B,x+2.20,-3.15,1.6,rng);
          else quayCargo(B,x+2.05,-3.15,1.6,rng,false);
        }
      }else if(i%4===0){
        quayCargo(B,x+1.65,-4.55,1.6,rng,true);
        sackBaleCluster(B,x+4.40,-4.15,1.6,rng);
        if(i%8===0)dockHandCart(B,x+1.70,-2.65,1.6,rng.range(-.10,.10),rng);
        else wineCaskPair(B,x+2.25,-3.15,1.6,rng);
      }else{
        timberBeamStack(B,x+2.65,-4.70,1.6,rng,true);
        wineCaskPair(B,x+4.45,-3.30,1.6,rng);
        stoneAnchorBlock(B,x+1.30,-3.10,1.6,rng);
        ropeCoil(canvas,x+1.95,1.6,-2.85,1.1);
      }
      // 2. Harbour-front mooring & loading zone (v in [+2.4, +5.4], never encroaching on lane v < +2.1).
      if(berth){
        quayGangplank(B,x+1.65,3.25,1.6,rng.range(-.07,.07));
        ropeCoil(canvas,x+3.72,1.6,3.92,1.25,.80);
        stoneAnchorBlock(B,x+4.55,3.82,1.6,rng);
        quayCargo(B,x+4.85,2.85,1.6,rng,false);
        hangingFender(B,x+1.35,5.38,1.6,rng);
        hangingFender(B,x+4.65,5.38,1.6,rng);
      }else if(i%4===0){
        quayCargo(B,x+1.45,3.05,1.6,rng,false);
        ropeCoil(canvas,x+3.62,1.6,3.88,1.05);
        stoneAnchorBlock(B,x+4.70,3.68,1.6,rng);
      }else if(i%4===1){
        wineCaskPair(B,x+1.35,3.00,1.6,rng);
        ropeCoil(canvas,x+3.55,1.6,3.84,1.1);
        hangingFender(B,x+2.15,5.38,1.6,rng);
        quayCargo(B,x+4.75,2.95,1.6,rng,false);
      }else if(i%4===2){
        if(i%8===2||f.id==='emporion-centre')dockHandCart(B,x+1.65,2.95,1.6,rng.range(-.10,.10),rng);
        else quayCargo(B,x+1.55,3.00,1.6,rng,true);
        sackBaleCluster(B,x+4.55,3.05,1.6,rng);
        ropeCoil(canvas,x+3.52,1.6,4.02,.95);
      }else{
        timberBeamStack(B,x+1.80,3.00,1.6,rng,i%8===3);
        ropeCoil(canvas,x+3.65,1.6,3.95,1.05);
        stoneAnchorBlock(B,x+4.65,3.45,1.6,rng);
      }
      // 3. Back-of-wharf & stoa-foot spillover depot (v in [-11.4, -7.2]), keeping road entries open.
      if(!roadEntry){
        if(i%3===0){
          sackBaleCluster(B,x+2.40,-9.50,1.6,rng);
          if(f.id==='emporion-centre')quayCargo(B,x+4.55,-10.90,1.6,rng,true);
        }else if(i%3===1){
          timberBeamStack(B,x+3.10,-9.85,1.6,rng,false);
          if(f.id==='emporion-centre'&&i%6===1)dockHandCart(B,x+1.55,-7.55,1.6,rng.range(-.22,.22),rng);
        }else{
          wineCaskPair(B,x+2.30,-10.65,1.6,rng);
          if(f.id==='emporion-centre')quayCargo(B,x+4.35,-8.95,1.6,rng,false);
        }
      }
    }
    boxC(timber,0,7.13,-14.6,f.span+.54,.43,.46);
    for(const side of [-1,1]){
      roof.push().translate(0,8.98,-22).rotateX(side*.2);
      boxC(roof,0,0,side*4.33,f.span+2,.2,8.7);
      roof.pop();
    }
    boxC(roof,0,9.08,-22,f.span+2.03,.19,.46,0,null,{bottom:false});
  });
}

function landing(B,f,ground){
  station(B,f,()=>{
    const y=platformY(f,ground);
    boxC(B.earth,0,y-.33,-14,14,.66,12,0,null,{bottom:false});
    for(const z of [-18,-16]){
      boxC(B.earth,-1,y+.3,z,8,.61,.58,0,null,{bottom:false});
      boxC(B.earth,-5,y+.3,z+1.25,.58,.61,3.12,0,null,{bottom:false});
    }
    for(const x of [-2,2]){
      boxC(B.timber,x,y+.02,-11.6,.48,.07,.48,0,null,{bottom:false});
      for(let j=0;j<9;j++){
        const t=j*Math.PI*2/9;
        boxC(B.rubble,x+.42*Math.cos(t),y+.08,-11.6+.42*Math.sin(t),.22,.21,.26,0,null,{bottom:false});
      }
    }
  });
}

// Thucydides 1.93.5 describes squared blocks in the Piraeus curtain.
// Use broad coursed stone returns here, distinct from the urban mudbrick.
function landward(B,f,ground,rng){
  const {stone,timber,fittings}=B;
  station(B,f,point=>{
    const at=(u,v)=>ground(...point(u,v));
    function pier(x,z,w,d,top){
      const bottom=Math.min(...[-1,1].flatMap(s=>[-1,1].map(t=>at(x+s*w/2,z+t*d/2))))-1;
      boxC(stone,x,(bottom+top)/2,z,w,top-bottom,d,0,[rng.range(.86,.99),0,0,0],{bottom:false});
      boxC(stone,x,top+.16,z,w+.29,.34,d+.29,0,[1.1,0,0,0]);
    }
    if(f.kind==='curtain'){
      const n=Math.ceil(f.span/5.5),w=f.span/n;
      for(let i=0;i<n;i++){
        const x=(i+.5)*w-f.span/2,top=at(x,0)+10.9;
        pier(x,0,w+.08,f.width,top);
        boxC(stone,x,top+.78,-2.22,w+.06,.94,1.03,0,null,{bottom:false});
        for(const side of [-1,1])boxC(stone,x+side*w/4,top+1.81,-2.22,w*.27,1.19,1.02,0,null,{bottom:false});
      }
      return;
    }
    const {span,width:depth,gap,court,length}=f;
    const datum=at(0,0),h=datum+12;
    for(const side of [-1,1]){
      const x=side*(span+court)/4;
      pier(x,0,(span-court)/2,depth,h);
      const z=-depth/2-1.22;
      pier(x,z,6.52,4.32,h+3.7);
      for(let i=-1;i<=1;i++){
        boxC(stone,x+i*2.28,h+4.72,z-1.6,1.08,1.55,1.04,0,null,{bottom:false});
        boxC(stone,x+i*2.28,h+4.72,z+1.6,1.08,1.55,1.04,0,null,{bottom:false});
      }
      for(let j=0;j<11;j++)boxC(stone,x,h+1.1,(j-5)*2.38,1.14,1.63,1.22,0,null,{bottom:false});
      for(const end of [-1,1]){
        const v=end*(depth+length)/4,d=(depth-length)/2;
        pier(side*(court+gap)/4,v,(court-gap)/2,d,h);
        // Open leaves folded back against the jambs.
        for(let j=0;j<8;j++)boxC(timber,side*(gap/2-.12),datum+2.92,
          v+(j-3.5)*.56,.2,6.45,.55,0,[rng.range(.78,1.07),0,0,0],{bottom:false});
        for(let j=0;j<4;j++)boxC(fittings,side*(gap/2-.24),datum+.55+j*1.63,v,.11,.22,4.43);
      }
    }
    for(const end of [-1,1]){
      const z=end*(depth+length)/4,d=(depth-length)/2;
      for(let i=-3;i<=3;i++)boxC(timber,0,datum+6.65,z+i*.71,gap+.81,.74,.69);
      boxC(stone,0,datum+9.5,z,gap+.12,5.02,d);
      boxC(stone,0,h+.16,z,gap+.14,.34,d+.29);
      for(let j=-2;j<=2;j++)boxC(stone,j*1.83,h+1.1,z,1.11,1.63,1.25,0,null,{bottom:false});
    }
    // Build the draped threshold and court across the surveyed road end.
    const n=Math.ceil(depth/2),rows=8;
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
      const v=depth*i/(2*n),u=court*(j/rows-.5),w=court/rows,d=depth/(2*n);
      const vertex=(x,z)=>[x,at(x,z)+.082,z];
      stone.quadP(vertex(u,v),vertex(u,v+d),vertex(u+w,v+d),vertex(u+w,v),
        [rng.range(.64,.92),0,0,0]);
    }
  });
}

// Longitudinal sections follow the actual triangular harbour terrain.
// Short raised entries take the last metre up to the working quay.
function street(b,e,ground){
  const {x,z,tx,tz,r,half}=e;
  const n=Math.ceil(half*2/1.86),lanes=Math.ceil(2*r/2.2);
  const cross=[-r-.36,...Array.from({length:lanes+1},(_,i)=>r*(2*i/lanes-1)),r+.36];
  function row(along){
    return cross.map(offset=>{
      const u=x+tx*along-tz*offset,v=z+tz*along+tx*offset;
      const y=ground(u,v);
      return [u,Math.abs(offset)>r?y-.14:streetLevel(e,along,y),v];
    });
  }
  let prev=row(-half);
  for(let i=1;i<=n;i++){
    const curr=row(half*(2*i/n-1));
    for(let j=1;j<cross.length;j++){
      const edge=j===1||j===cross.length-1;
      const k=edge?.68:.98+.052*Math.sin(i*.1+j*4);
      b.quadP(prev[j-1],prev[j],curr[j],curr[j-1],[k,0,0,0]);
    }
    prev=curr;
  }
}

// One batch per harbour and finish. Share pigments & UVs with the land
// renderer. Small fittings can be dropped before the harbour silhouette.
export function buildPortModel(ground){
  const root=new Group();
  root.name='Attic ports · 406 BCE';
  const materials=new Map();
  for(const port of Object.keys(ATTIC_PORTS)){
    const rng=new RNG('Attic ports / '+port),group=new Group();
    group.name=port;
    const B=Object.fromEntries(Object.keys(finish).map(k=>[k,new MeshBuilder()]));
    const wood=new GeoBuilder(WOOD_ATTRS),sail=new GeoBuilder(SAIL_ATTRS);
    const boats=[];
    function ship(type,[x,z],yaw,sailState){
      const spec=buildShip(wood,sail,shipMatrix(x,0,z,yaw),{type,seed:rng.random(),crew:3,
        sailState,sailKind:0,yardYaw:.24,scale:1,oarsOut:type==='trireme'},rng);
      boats.push({type,x,z,yaw,...spec});
      return spec;
    }
    const features=PORT_FEATURES.filter(f=>f.port===port);
    for(const f of features){
      if(f.kind==='shipsheds')shipsheds(B,f);
      if(f.kind==='gate'||f.kind==='curtain')landward(B,f,ground,rng);
      if(f.kind==='quay')exchange(B,f,wood,rng);
      if(f.kind==='mole')mole(B,f,ground,rng);
      if(f.kind==='landing')landing(B,f,ground);
    }
    for(const e of PORT_ACCESS)if(e.port===port)street(B.street,e,ground);
    for(const vessel of PORT_VESSELS)if(vessel.port===port){
      const {type,point,yaw,sail,post}=vessel;
      const hull=ship(type,point,yaw,sail);
      if(post){
        const x=point[0]-Math.sin(yaw)*hull.L*.472,z=point[1]-Math.cos(yaw)*hull.L*.472;
        rope({wood},[post[0],2.11,post[1]],[x,2.31,z],.81,rng.random());
      }
    }
    function add(geometry,name,color,fine=false,roughness=.86){
      ensureStoneUV(geometry);
      const {position,aux,aW}=geometry.attributes;
      const values=new Float32Array(position.count*3),tone=new Color();
      for(let i=0;i<position.count;i++){
        const pigment=aW?shipColours[Math.round(aW.getW(i))]:color;
        const tint=aux?.getX(i)||1,warm=aux?.getZ(i)||0;
        tone.setHex(pigment).multiplyScalar(tint);
        if(warm>0)tone.setRGB(tone.r*(1+.12*warm),tone.g*(1-.04*warm),tone.b*(1-.26*warm));
        tone.toArray(values,i*3);
      }
      geometry.setAttribute('color',new Float32BufferAttribute(values,3));
      for(const a of ['aW','aSail','aSailSize','aux'])geometry.deleteAttribute(a);
      if(!materials.has(name)){
        const mat=new MeshStandardMaterial({vertexColors:true,roughness,side:DoubleSide});
        mat.name='port-'+name;
        if(roughness!==.86)mat.userData.stoneRough=roughness;
        materials.set(name,mat);
      }
      const mesh=new Mesh(geometry,materials.get(name));
      mesh.name=port+'-'+name;
      mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
      if(fine)mesh.userData.streetDetailMaxDist=760;
      group.add(mesh);
    }
    for(const [key,mb] of Object.entries(B))if(!mb.empty){
      const [name,color,rough]=finish[key];
      add(mb.geometry(),name,color,key==='fittings',rough);
    }
    if(!wood.empty)add(wood.toGeometry(),'timber-ships',0x926540);
    if(!sail.empty)add(sail.toGeometry(),'linen-sails',0xe8dabc);
    group.userData.vessels=boats;
    group.userData.features=features.map(f=>f.id);
    root.add(group);
  }
  return root;
}

import {declareFinish} from '../materials/finish.js';
import {campContact} from './camp-contacts.js';
import {Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,
  Mesh,MeshStandardMaterial,RepeatWrapping,Vector3} from 'three/webgpu';
import {MeshBuilder,lathe,tube} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from '../world/attica-ground.js';
import {campRow,campPoint} from './long-wall-camp.js';

const palette=[0xc3a57c,0xaaa590,0xcdb890,0x957c60,0xd5c19c,0xb39973];
const paint=(hex,gain=1)=>new Color(hex).multiplyScalar(gain).toArray();

export function rod(m,a,b,r,tint,ends=0){
  const sides=r<.03?4:r<.05?5:6,start=m.count;
  tube(m,(t,p)=>{for(let i=0;i<3;i++)p[i]=a[i]+(b[i]-a[i])*t},r,1,sides,{aux:paint(tint)});
  // Cut the exposed end grain across the existing ring, with a hard
  // normal at its edge. Leave buried ends and rafter joints concealed.
  if(!ends)return;
  const inverse=m.m.clone().invert(),p=new Vector3();
  const direction=new Vector3(...b).sub(new Vector3(...a)).normalize();
  for(let end=0;end<ends;end++){
    const first=m.count,ring=end?start:start+sides+1;
    const n=end?direction.clone().negate():direction;
    for(let j=0;j<sides;j++){
      p.fromArray(m.P.a,3*(ring+j)).applyMatrix4(inverse);
      m.v(p.x,p.y,p.z,n.x,n.y,n.z,paint(tint,1.22+.17*Math.cos(j*2)));
    }
    for(let j=first+1;j<first+sides-1;j++){
      if(end)m.t(first,j+1,j);
      else m.t(first,j,j+1);
    }
  }
}

// A metre-wide strip of cloth. Offset one edge slightly as it is
// turned and sewn down. The doubled seam casts a narrow shadow.
let canvas;
export function shelterCloth(){
  if(canvas)return canvas;
  const n=256,bytes=new Uint8Array(n*n*4),rnd=mulberry32(4060812);
  const warp=Float32Array.from({length:n},()=>14*rnd()-7);
  for(let j=0;j<n;j++){
    const a=j*Math.PI*2/n,edge=1.2*Math.sin(2*a)+.54*Math.sin(7*a);
    const weft=12*rnd()-6;
    for(let i=0;i<n;i++){
      const b=i*Math.PI*2/n,x=Math.abs(i-n*.5+edge);
      const creases=12*Math.sin(3*b+Math.sin(a)) + 8*Math.cos(5*b+2*a);
      const thread=8*Math.cos(64*b)*Math.sin(64*a);
      const seam=x<1?-.42:x<2.1?.05:x<4.2?-.18:0;
      const value=215+creases+warp[i]+weft+thread+18*rnd()-9+seam*215;
      const k=(j*n+i)*4;
      bytes[k]=bytes[k+1]=bytes[k+2]=Math.min(255,value);
      bytes[k+3]=255;
    }
  }
  const map=new DataTexture(bytes,n,n);
  map.name='camp · stitched strips';
  map.wrapS=map.wrapT=RepeatWrapping;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  canvas=map;
  return map;
}

function textile(m,n,k,f,shade){
  // Sample the drape at the stitched corners. Lighting and soil stains
  // continue across facets, with a crease only where two panels meet.
  const grid=Array.from({length:n+1},(_,i)=>Array.from({length:k+1},(_,j)=>
    new Vector3(...f(i/n,j/k))));
  // Measure the flat pattern along its long edge and down the middle.
  // This keeps the thread direction continuous over bends and folds.
  const width=grid[0][0].distanceTo(grid[n][0]),centre=grid[Math.floor(n/2)],v=[0];
  for(let j=1;j<=k;j++)v.push(v[j-1]+centre[j].distanceTo(centre[j-1]));
  const du=new Vector3(),dv=new Vector3();
  const corner=(i,j)=>{
    const p=grid[i][j];
    du.subVectors(grid[Math.min(n,i+1)][j],grid[Math.max(0,i-1)][j]);
    dv.subVectors(grid[i][Math.min(k,j+1)],grid[i][Math.max(0,j-1)]);
    const normal=du.cross(dv).normalize();
    const index=m.v(p.x,p.y,p.z,normal.x,normal.y,normal.z,shade(i/n,j/k));
    m.clothUV[2*index]=width*i/n;
    m.clothUV[2*index+1]=v[j];
    return index;
  };
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    m.q(corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1));
  }
}

// Coiled baskets tucked against the side of the tent. The rim rolls
// over into a darker interior. Keep the lower ring buried on the slope.
function basket(m,x,z,ground,width,height){
  const n=12;
  let last=[];
  const tint=0xab8050,foot=ground(x,z);
  for(const [r,h,gain] of [[.69,0,.47],[1,.88,.92],[1.04,1,1.15],[.9,1,.82],[.64,.15,.22]]){
    const ring=[];
    for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,u=Math.cos(a),v=Math.sin(a);
      const px=x+width*r*u,pz=z+width*r*v;
      const y=h===0?ground(px,pz)-.021:foot+h*height;
      const normal=new Vector3(u,h===1?1.4:-.17,v);
      if(gain<.3)normal.negate();
      const stain=paint(tint,gain*(j%2?.88:1.05));
      ring.push(m.v(px,y,pz,normal.x,normal.y,normal.z,stain));
    }
    if(last.length)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      m.q(last[j],ring[j],ring[k],last[k]);
    }
    last=ring;
  }
  for(let j=1;j<n-1;j++)m.t(last[0],last[j+1],last[j]);
}

function household({linen,wood,pottery,rope},site,i,ground){
  const {half:w,depth:d,eave:e,peak:h,shade}=site;
  const cloth=palette[i%palette.length],reed=0x745537,bark=0x57412c,hemp=0xb99a67;
  const hem=(u,v)=>.91-(.5+.13*Math.cos(12*u+i))*(1-v)**2+.044*Math.sin(18*u+i+2*v);
  const pole=(x,z,top,r=.053,ends=0)=>{
    campContact(site,x,z,r);
    rod(wood,[x,ground(x,z)-.09,z],[x,top,z],r,reed,ends);
  };
  const peg=(x,z,from)=>{
    const y=ground(x,z);
    pole(x,z,y+.112,.029,1);
    rod(rope,from,[x,y+.087,z],.012,hemp);
  };
  // The ridge rests on the paired rafters. The front support stands
  // clear of the entrance and the rear cloth reaches the ground.
  rod(wood,[0,h,-d-.19],[0,h,d+.19],.064,bark,2);
  const roofHeight=(u,v)=>{
    const sag=(.139+.046*(i%3)+.043*Math.cos(u*Math.PI*8+i))*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
    return e+(h-e)*v+.052-sag;
  };
  for(const s of [-1,1]){
    const roof=(u,v)=>[s*w*(1-v),roofHeight(u,v),(2*u-1)*d];
    // Uneven lengths of salvaged canvas carry different amounts of sun
    // and soot. Concentrate dirt where water drains off the eave.
    textile(linen,8,4,roof,(u,v)=>{
      const gain=.74+.26*v-.12*Math.exp(-((8*u-1-i%6)**2));
      return paint(cloth,gain*(1+.06*Math.sin(19*u+i)));
    });
    // A replaced panel is sewn over the old length, not a stain. Follow
    // complete rows of the curved roof so the overlap never cuts through.
    if((i+s+9)%4===0){
      const first=2+(3*i+3)%4,tint=i%3===2?0x9c9478:0xb88960;
      textile(linen,1,3,(u,v)=>{
        const [x,y,z]=roof((first+u)/8,(1+3*v)/4);
        return [x+.008*s,y+.009,z];
      },(u,v)=>paint(tint,.72+.18*v+.08*u));
    }
    for(const t of [-1,1]){
      pole(s*w,t*d,e+.036);
      rod(wood,[s*w,e,t*d],[0,h,t*d],.048,bark);
      peg(s*(w+.74),t*(d+.41),[s*w,e,t*d]);
    }
    // Short stitched lengths with a darker bottom hem. The baselines
    // use the same triangle interpolation as the nearby basin tiles.
    const skirt=(u,v)=>{
      const z=(2*u-1)*d,fold=.072*Math.sin(30*u+i)*Math.sin(Math.PI*u);
      const x=s*(w+fold*(1-v)),y=ground(x,z)-.064;
      return [x,y+(e+.052-y)*v,z];
    };
    textile(linen,12,3,skirt,(u,v)=>paint(cloth,hem(u,v)));
    // Pull one fly into a knot against the post. The lower corners
    // stay planted and the top seam still follows the rafter.
    const tied=s===(i%2?1:-1)&&i%3!==2;
    const flap=(u,v)=>{
      const edge=s*(w+(.62-.21*v-w)*u);
      const gather=tied?[0,.45,1,.54,.23,0][Math.round(v*5)]:0;
      const x=edge+(s*(w-.27*u)-edge)*gather;
      const lo=ground(x,d)-.068;
      const rise=(h-e)*(1-Math.abs(x)/w);
      const y=lo+(e+.04-lo)*v+(tied?.248*e*Math.sin(Math.PI*v)+rise*v**4:rise*v);
      return [x,y,d+(.031+.036*gather)*Math.sin(12*u+4*v)];
    };
    textile(linen,5,5,flap,(u,v)=>paint(cloth,hem(u,v)*(1-.47*u**5)));
    if(tied){
      const a=[s*(w+.016),flap(0,.4)[1],d+.061],b=[s*(w-.276),flap(1,.4)[1],d+.061];
      rod(rope,a,b,.021,hemp);
      rod(rope,b,[b[0]-.043*s,b[1]-.215,b[2]+.043],.012,reed,1);
    }
    linen.triP([0,h,d],[s*.41,h-(h-e)*.41/w,d],[0,h-.4,d],paint(cloth,.87));
    // The sunlit face of a double-sided canvas used to read as a pale
    // panel behind the door. Shade the actual inner faces separately.
    const rear=-d+.095,front=d-.068,a=s*(w-.087);
    rope.quadP([a,ground(a,rear)-.05,rear],[a,ground(a,front)-.05,front],
      [a,e+.078,front],[a,e+.078,rear],paint(cloth,.155));
  }
  textile(linen,8,2,(u,v)=>{
    const x=(2*u-1)*w,y=ground(x,-d)-.065;
    return [x,y+(e+.05-y)*v,-d];
  },(u,v)=>paint(cloth,hem(u,v)*.91));
  linen.triP([-w,e,-d],[w,e,-d],[0,h+.06,-d],paint(cloth,.96));
  const back=-d+.094;
  rope.quadP([-w,ground(-w,back)-.05,back],[w,ground(w,back)-.05,back],
    [w,e,back],[-w,e,back],paint(cloth,.097));
  rope.triP([-w,e,back],[w,e,back],[0,h-.043,back],paint(cloth,.12));
  if(i%3===1){
    const x=w-.45,a=d-1.84,b=d-.54;
    const roll=(u,v,r,tint)=>rod(rope,[x,ground(x,u)+.132,u],[x,ground(x,v)+.132,v],r,tint,2);
    roll(a,b,.155,i%2?0x6f4a35:0x825038);
    roll(a+.18,a+.245,.164,0xa78658);
    roll(b-.245,b-.18,.164,0xa78658);
    campContact(site,x,(a+b)/2,.24);
  }
  if(shade){
    const x=shade*(w+1.34),top=e+.37;
    for(const v of [-1.1,1.1])pole(x,v,top,.042);
    rod(wood,[x,top,-1.2],[x,top,1.2],.039,bark,2);
    // Share a complete row of four edges with the roof even where
    // the ridge sags. The outer hem follows the supporting crossbar.
    const awning=(u,v)=>{
      const y=roofHeight(.25+.5*u,.25);
      return [shade*(.75*w+(.25*w+1.34)*v),y+(top+.04-y)*v-.095*Math.sin(Math.PI*v),
        (d+(2.2-d)*v)*(u-.5)];
    };
    textile(linen,4,4,awning,(u,v)=>paint(palette[(i+2)%6],.96-.2*(2*u-1)**4+.036*v));
    // Leave some awnings free. On the rest a wool wrap dries across
    // the outside spar. Its upper fold follows the sloping awning.
    if(shade<0||i===0){
      const dye=[0x875246,0x566b70,0x997139][i===0?2:i%2];
      textile(linen,7,7,(u,v)=>{
        const z=(u-.5)*(1.03+.17*(i%3))+.26*Math.sin(i);
        if(v>=5/7){
          const [px,py]=awning(z/2.2+.5,1-(v-5/7)*1.08);
          return [px,py+.034,z];
        }
        const wave=.051*Math.sin(u*14+i),t=1-1.75*v;
        return [x+shade*(.073+t*(.057+wave)),top-.024-t*(.77+.067*u+wave),z];
      },(u,v)=>paint(v===1/7||v===6/7?0xd4b584:dye,.94+.1*Math.cos(u*14+i)));
      campContact(site,shade*(w+.93),-.48,.18);
      basket(rope,shade*(w+.93),-.48,ground,.28+.04*(i%2),.34+.045*(i%3));
    }
  }
  // A low earthen jar and an overturned bowl beside some of the doors.
  // Flat bases and hollow lips replace the two solid cylinders.
  const side=shade||-1;
  if(i%4!==2){
    const x=side*(w-.37),z=d+.46;
    campContact(site,x,z,.14);
    pottery.push().translate(x,ground(x,z)-.038,z);
    lathe(pottery,[[.124,0,.33],[.15,.095,.67],[.215,.32,1],[.194,.43,1.14],[.085,.53,.92],
      [.074,.6,.69],[.091,.628,1.03],[.071,.64,.65],[.058,.56,.22],[.051,.42,.07]],i===4?14:12,
      {capTop:true,aux:[.04]});
    for(const s of [-1,1])tube(pottery,(t,p)=>{
      p[0]=s*(.177-.105*t+.073*Math.sin(t*Math.PI));
      p[1]=.423+.16*Math.sin(t*Math.PI*.54);
      p[2]=0;
    },.015,6,i===4?5:4);
    pottery.pop();
    if(i%2===0){
      campContact(site,x-side*.435,z+.12,.095);
      pottery.push().translate(x-side*.435,ground(x-side*.435,z+.12)-.012,z+.12);
      lathe(pottery,[[.148,0,.45],[.134,.055,.89],[.065,.107,1.1],[.062,.125,.79]],12,{capTop:true});
      pottery.pop();
    }
  }
  // A few sticks gathered under cover. Each stack follows the slope.
  if(shade){
    campContact(site,shade*(w+.39),.04,.22);
    for(let k=0;k<6;k++){
      const x=shade*(w+.27+.095*(k%3)+.041*Math.floor(k/3)),r=.039+.006*(k%3);
      const end=.54+.041*(k%4),a=ground(x,-.43),b=ground(x,end);
      const lift=r+Math.floor(k/3)*.078;
      rod(wood,[x,a+lift,-.43],[x,b+lift,end],r,k%2?reed:bark,2);
    }
  }
}

export function buildLongWallShelters(){
  const group=new Group(),cx=-1290,cz=228,cy=atticaGround(cx,cz);
  group.position.set(cx,cy,cz);
  group.name='long-walls:households';
  const batches={linen:new MeshBuilder(),wood:new MeshBuilder(),rope:new MeshBuilder(),pottery:new MeshBuilder()};
  batches.linen.clothUV=[];
  for(const [i,p] of campRow.entries()){
    const y=atticaGround(p.x,p.z);
    for(const m of Object.values(batches))m.push().translate(p.x-cx,y-cy,p.z-cz).rotateY(p.rotY);
    household(batches,p,i,(u,v)=>atticaGround(...campPoint(p,u,v))-y);
    for(const m of Object.values(batches))m.pop();
  }
  for(const [kind,m] of Object.entries(batches)){
    const g=m.geometry(),{position,normal,aux}=g.attributes;
    const uv=[],rgb=[];
    for(let i=0;i<position.count;i++){
      if(m.clothUV?.[2*i]!=null)uv.push(m.clothUV[2*i],m.clothUV[2*i+1]);
      else uv.push(.52*(position.getX(i)+position.getZ(i)),.52*(Math.abs(normal.getY(i))>.64?position.getZ(i):position.getY(i)));
      if(kind==='pottery'){
        const value=aux.getX(i)||1;
        rgb.push(value,value,value);
      }else rgb.push(aux.getX(i),aux.getY(i),aux.getZ(i));
    }
    g.deleteAttribute('aux');
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    const mat=new MeshStandardMaterial({color:kind==='pottery'?0xad6840:0xffffff,
      roughness:kind==='pottery'?.77:.94,side:DoubleSide,vertexColors:true});
    if(kind==='linen'){
      mat.map=mat.bumpMap=shelterCloth();
      mat.bumpScale=.007;mat.userData.partsBefore='cloth';
    }
    mat.name='long-walls:'+kind;if(kind==='pottery')declareFinish(mat,{kind:'pottery'});
    const mesh=new Mesh(g,mat);
    mesh.name=mat.name;
    mesh.userData.streetDetailMaxDist=310;
    mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  return group;
}

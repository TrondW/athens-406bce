import {Color,DoubleSide,Float32BufferAttribute,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three/webgpu';
import {MeshBuilder,lathe,tube} from '../arch/geom.js';
import {outsideCore} from '../world/southern-shoulders.js';
import {campRow,campPoint} from './long-wall-camp.js';

// Replace the thirteen repeated kits on the first bend after the core.
// Compact all three instance streams together after the seeded draw so
// that every other camp and fire retains its existing position.
export function fitLongWallShelters(canvas,timber,clay){
  const mat=new Matrix4(),dye=new Color();
  let count=0;
  for(let i=0;i<canvas.count;i++){
    canvas.getMatrixAt(i,mat);
    const [x,,z]=mat.elements.slice(12,15);
    if(x< -1210&&x> -1395&&z>180&&z<280)continue;
    if(count!==i){
      for(const batch of [canvas,timber,clay])batch.setMatrixAt(count,mat);
      canvas.getColorAt(i,dye);
      canvas.setColorAt(count,dye);
    }
    count++;
  }
  canvas.count=timber.count=clay.count=count;
  return buildLongWallShelters();
}

const palette=[0xc3a57c,0xaaa590,0xcdb890,0x957c60,0xd5c19c,0xb39973];
const paint=(hex,gain=1)=>new Color(hex).multiplyScalar(gain).toArray();

function rod(m,a,b,r,tint){
  tube(m,(t,p)=>{for(let i=0;i<3;i++)p[i]=a[i]+(b[i]-a[i])*t},r,1,6,{aux:paint(tint)});
}

function textile(m,n,k,f,shade){
  // Sample the drape at the stitched corners. Lighting and soil stains
  // continue across facets, with a crease only where two panels meet.
  const grid=Array.from({length:n+1},(_,i)=>Array.from({length:k+1},(_,j)=>
    new Vector3(...f(i/n,j/k))));
  const du=new Vector3(),dv=new Vector3();
  const corner=(i,j)=>{
    const p=grid[i][j];
    du.subVectors(grid[Math.min(n,i+1)][j],grid[Math.max(0,i-1)][j]);
    dv.subVectors(grid[i][Math.min(k,j+1)],grid[i][Math.max(0,j-1)]);
    const normal=du.cross(dv).normalize();
    return m.v(p.x,p.y,p.z,normal.x,normal.y,normal.z,shade(i/n,j/k));
  };
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    m.q(corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1));
  }
}

function household({linen,wood,pottery,rope},site,i,ground){
  const {half:w,depth:d,eave:e,peak:h,shade}=site;
  const cloth=palette[i%palette.length],reed=0x745537,bark=0x57412c,hemp=0xb99a67;
  const hem=(u,v)=>.94-(.38+.08*Math.cos(12*u+i))*(1-v)**3+.024*Math.sin(18*u+i+2*v);
  const pole=(x,z,top,r=.053)=>rod(wood,[x,ground(x,z)-.09,z],[x,top,z],r,reed);
  const peg=(x,z,from)=>{
    const y=ground(x,z);
    pole(x,z,y+.112,.029);
    rod(rope,from,[x,y+.087,z],.012,hemp);
  };
  // The ridge rests on the paired rafters. The front support stands
  // clear of the entrance and the rear cloth reaches the ground.
  rod(wood,[0,h,-d-.19],[0,h,d+.19],.064,bark);
  for(const s of [-1,1]){
    const roof=(u,v)=>{
      const sag=(.085+.042*(i%3))*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      return [s*w*(1-v),e+(h-e)*v+.052-sag,(2*u-1)*d];
    };
    textile(linen,8,4,roof,(u,v)=>paint(cloth,.93+.09*v-.07*Math.exp(-((8*u-1-i%6)**2))));
    for(const t of [-1,1]){
      pole(s*w,t*d,e+.036);
      rod(wood,[s*w,e,t*d],[0,h,t*d],.048,bark);
      peg(s*(w+.74),t*(d+.41),[s*w,e,t*d]);
    }
    // Short stitched lengths with a darker bottom hem. The baselines
    // use the same triangle interpolation as the nearby basin tiles.
    const skirt=(u,v)=>{
      const z=(2*u-1)*d,fold=.04*Math.sin(43*u+i)*Math.sin(Math.PI*u);
      const x=s*(w+fold*(1-v)),y=ground(x,z)-.064;
      return [x,y+(e+.052-y)*v,z];
    };
    textile(linen,12,3,skirt,(u,v)=>paint(cloth,hem(u,v)));
    const flap=(u,v)=>{
      const x=s*(w+(.62-.21*v-w)*u);
      const lo=ground(x,d)-.068;
      const top=e+.04+(h-e)*(1-Math.abs(x)/w);
      return [x,lo+(top-lo)*v,d+.03*Math.sin(12*u+4*v)];
    };
    textile(linen,5,5,flap,(u,v)=>paint(cloth,hem(u,v)*(1-.29*u**5)));
    linen.triP([0,h,d],[s*.41,h-(h-e)*.41/w,d],[0,h-.4,d],paint(cloth,.87));
  }
  textile(linen,8,2,(u,v)=>{
    const x=(2*u-1)*w,y=ground(x,-d)-.065;
    return [x,y+(e+.05-y)*v,-d];
  },(u,v)=>paint(cloth,hem(u,v)*.91));
  linen.triP([-w,e,-d],[w,e,-d],[0,h+.06,-d],paint(cloth,.96));
  if(shade){
    const x=shade*(w+1.34),top=e+.37;
    for(const v of [-1.1,1.1])pole(x,v,top,.042);
    rod(wood,[x,top,-1.2],[x,top,1.2],.039,bark);
    textile(linen,5,4,(u,v)=>{
      const a=w-.66,b=e+.052+.66*(h-e)/w-.08;
      return [shade*(a+(w+1.34-a)*v),
        b+(top+.04-b)*v-.095*Math.sin(Math.PI*v),2.2*(u-.5)];
    },(u,v)=>paint(palette[(i+2)%6],.96-.2*(2*u-1)**4+.036*v));
  }
  // A low earthen jar and an overturned bowl beside some of the doors.
  // Flat bases and hollow lips replace the two solid cylinders.
  const side=shade||-1;
  if(i%4!==2){
    const x=side*(w-.37),z=d+.46;
    pottery.push().translate(x,ground(x,z)-.038,z);
    lathe(pottery,[[.124,0],[.15,.095],[.215,.32],[.194,.43],[.085,.53],
      [.074,.6],[.091,.628],[.071,.64],[.058,.56],[.051,.42]],14,{capTop:true});
    for(const s of [-1,1])tube(pottery,(t,p)=>{
      p[0]=s*(.177-.105*t+.073*Math.sin(t*Math.PI));
      p[1]=.423+.16*Math.sin(t*Math.PI*.54);
      p[2]=0;
    },.015,7,5);
    pottery.pop();
    if(i%2===0){
      pottery.push().translate(x-side*.435,ground(x-side*.435,z+.12)-.012,z+.12);
      lathe(pottery,[[.148,0],[.134,.055],[.065,.107],[.062,.125]],12,{capTop:true});
      pottery.pop();
    }
  }
  // A few sticks gathered under cover. Each stack follows the slope.
  if(shade){
    for(let k=0;k<6;k++){
      const x=shade*(w+.27+.095*(k%3)+.041*Math.floor(k/3)),r=.039+.006*(k%3);
      const end=.54+.041*(k%4),a=ground(x,-.43),b=ground(x,end);
      const lift=r+Math.floor(k/3)*.078;
      rod(wood,[x,a+lift,-.43],[x,b+lift,end],r,k%2?reed:bark);
    }
  }
}

export function buildLongWallShelters(){
  const group=new Group(),cx=-1290,cz=228,cy=outsideCore(cx,cz);
  group.position.set(cx,cy,cz);
  group.name='long-walls:households';
  const batches={linen:new MeshBuilder(),wood:new MeshBuilder(),rope:new MeshBuilder(),pottery:new MeshBuilder()};
  for(const [i,p] of campRow.entries()){
    const y=outsideCore(p.x,p.z);
    for(const m of Object.values(batches))m.push().translate(p.x-cx,y-cy,p.z-cz).rotateY(p.rotY);
    household(batches,p,i,(u,v)=>outsideCore(...campPoint(p,u,v))-y);
    for(const m of Object.values(batches))m.pop();
  }
  for(const [kind,m] of Object.entries(batches)){
    const g=m.geometry(),{position,normal,aux}=g.attributes;
    const uv=[],rgb=[];
    for(let i=0;i<position.count;i++){
      uv.push(.52*(position.getX(i)+position.getZ(i)),.52*(Math.abs(normal.getY(i))>.64?position.getZ(i):position.getY(i)));
      rgb.push(aux.getX(i),aux.getY(i),aux.getZ(i));
    }
    g.deleteAttribute('aux');
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    if(kind!=='pottery')g.setAttribute('color',new Float32BufferAttribute(rgb,3));
    const mat=new MeshStandardMaterial({color:kind==='pottery'?0xad6840:0xffffff,
      roughness:kind==='pottery'?.77:.94,side:DoubleSide,vertexColors:kind!=='pottery'});
    mat.name='long-walls:'+kind;
    const mesh=new Mesh(g,mat);
    mesh.name=mat.name;
    mesh.userData.streetDetailMaxDist=310;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  return group;
}

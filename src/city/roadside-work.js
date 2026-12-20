// Interpretive work along the port roads. The protected way carries
// bundled spars. On the open road farmers gather sheaves by the fields.
import {Color,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {MeshBuilder,surface} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {atticaGround} from '../world/attica-ground.js';
import {ANCIENT_ROADS} from './athens_master_plan.js';
import {rod} from './long-wall-shelters.js';

const tint=(hex,k=1)=>new Color(hex).multiplyScalar(k).toArray();
const wood=0x71553b;
function shade(m,y,rng){
  const w=1.82+.74*rng(),d=1.38+.43*rng(),rise=.35+.36*rng();
  const dye=[0xb67954,0x8d6354,0xb69a6b,0x898972,0x607572][Math.floor(5*rng())];
  const h=z=>2.39+rise*z/d*.5;
  for(const z of [-d,d]){
    for(const x of [-w,w]){
      rod(m,[x,y(x,z)-.08,z],[x,h(z)+.02,z],.046,wood,1);
      rod(m,[x,h(z)-.114,z],[x,h(z)-.046,z],.057,0xb39968);
    }
    rod(m,[-w-.16,h(z),z],[w+.16,h(z),z],.055,0x503d2c,2);
  }
  // Stitch three panels over two crosspieces and leave a soft valance
  // on the lower spar. The seams follow the sag in the middle.
  const wave=u=>.036*Math.sin(26*u)+.018*Math.sin(11*u);
  surface(m,(u,v,p)=>{
    const z=d*(2*v-1),t=Math.sin(Math.PI*v);
    p[0]=w*1.94*(u-.5);
    p[1]=h(z)+.06+t*(wave(u)-.13-.09*Math.sin(Math.PI*u));
    p[2]=z;
  },12,6,{flip:true,aux:(u,v)=>tint(u===.25||u===.75?0xe0caa0:dye,.85+.15*Math.cos(u*17+v))});
  surface(m,(u,v,p)=>{
    p[0]=w*1.94*(u-.5);
    p[1]=h(-d)+.06-v*(.31+wave(u));
    p[2]=-d-v*(.13+wave(u));
  },12,3,{aux:(u,v)=>tint(v===2/3?0xe1c48d:dye,.61+.35*v)});
}

function spars(m,y,rng){
  const l=1.94+1.02*rng(),r=.089+.043*rng();
  // A triangular bundle with the rope binding pressed into the bark.
  for(let row=0;row<3;row++)for(let i=0;i<3-row;i++){
    const z=r*(2*i+row-2),a=-l+.27*rng(),b=l-.3*rng();
    const lift=(.69+1.71*row)*r;
    rod(m,[a,y(a,z)+lift,z],[b,y(b,z)+lift,z],r,
      [0x614c37,0x856240,0x97714d,0x755235][Math.floor(rng()*4)],2);
  }
  for(const x of [-l+.58,l-.67]){
    const point=(u,v)=>[x,y(x,u*r)+v*r,u*r];
    const loop=[[-2,-.22],[-2.84,1.2],[-.82,4.65],[0,5.09],[.82,4.65],[2.84,1.2],[2,-.22]];
    for(let i=1;i<loop.length;i++)rod(m,point(...loop[i-1]),point(...loop[i]),.026,0xc5a671);
  }
}

function sheaf(m,x,z,soil,rng){
  const h=.89+.53*rng(),a=rng()*6.28;
  const straw=rng()>.55?0xb48a43:0xc4974c;
  const sway=.17*Math.cos(a),lean=.17*Math.sin(a);
  // The knot draws the cut stems in towards one another. Keep the
  // ragged outer tips separate against the sky.
  const point=(t,r,v)=>[x+v*sway+r*Math.sin(t),soil+h*v,z+v*lean+r*Math.cos(t)];
  for(let i=0;i<11;i++){
    const t=i*Math.PI*2/11,u=(i+1)*Math.PI*2/11;
    const k=.74+.51*rng();
    const strip=(r,v,s,w,c,b=1)=>m.quadP(point(t,r,v),point(u,r,v),point(u,s,w),point(t,s,w),tint(c,b*k));
    strip(.31,-.073,.117,.56,straw,.83);
    strip(.132,.54,.132,.602,0x7b5634);
    strip(.118,.59,.238,.91,straw);
    m.triP(point(t,.238,.91),point(u,.238,.91),point(t+.27,.29,.96+.17*rng()),tint(0xdfbd74,k));
    m.triP(point(u,.238,.91),point(t,.238,.91),point(t,0,1.03),tint(0xe3bd71,.86*k));
  }
}

export function roadsideWork(vacant){
  const group=new Group(),batches=new Map();
  group.name='long-walls:roadside-work';
  for(const route of ANCIENT_ROADS){
    const port=route.id==='piraeus_highway';
    if(!port&&route.id!=='peiraic_road')continue;
    const rng=mulberry32(port?70472:18345);
    for(let i=1;i<route.pts.length;i++){
      const [x0,z0]=route.pts[i-1],[x1,z1]=route.pts[i];
      const l=Math.hypot(x1-x0,z1-z0),tx=(x1-x0)/l,tz=(z1-z0)/l;
      for(let u=16+44*rng();u<l-10;u+=49+98*rng()){
        const side=rng()<.5?-1:1,offset=side*(route.width/2+3.8+3.7*rng());
        const x=x0+tx*u-tz*offset,z=z0+tz*u+tx*offset;
        if(x> -1680||x< -3830||!vacant(x,z,3.1))continue;
        const base=atticaGround(x,z);
        const angle=-Math.atan2(tz,tx)+rng()*.55-.275,c=Math.cos(angle),s=Math.sin(angle);
        const y=(a,b)=>atticaGround(x+c*a+s*b,z-s*a+c*b)-base;
        if(!(base>.6)||[-3,3].some(a=>[-2,2].some(b=>Math.abs(y(a,b))>.15)))continue;
        const tile=Math.floor(-x/280);
        if(!batches.has(tile))batches.set(tile,new MeshBuilder());
        const m=batches.get(tile);
        m.push().translate(x,base,z).rotateY(angle);
        if(rng()<(port?.46:.24))shade(m,y,rng);
        if(port)spars(m,y,rng);
        else{
          const n=3+Math.floor(5*rng());
          for(let j=0;j<n;j++){
            const a=(j-(n-1)*.5)*.59,b=j%2*.83-.42+rng()*.23;
            sheaf(m,a,b,y(a,b),rng);
          }
        }
        m.pop();
      }
    }
  }
  const mat=new MeshStandardMaterial({name:group.name,side:DoubleSide,vertexColors:true,roughness:.91});
  for(const [tile,m] of batches){
    const g=m.geometry(),{aux}=g.attributes,colors=[];
    for(let j=0;j<aux.count;j++)colors.push(aux.getX(j),aux.getY(j),aux.getZ(j));
    g.deleteAttribute('aux');
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    const mesh=new Mesh(g,mat);
    mesh.name=group.name+'-'+tile;
    mesh.userData.streetDetailMaxDist=260;
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    group.add(mesh);
  }
  return group;
}

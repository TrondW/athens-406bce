// Household textile work by the eastern lane. The c. 460 BCE Attic
// pyxis in the Met (06.1117a, b, collection 247535) shows a spindle over a
// kalathos. This address and the airing rail are interpretive.
import {Group,Mesh,MeshStandardMaterial,DoubleSide,BufferAttribute,DataTexture,
  RepeatWrapping,LinearMipmapLinearFilter} from 'three/webgpu';
import {MeshBuilder,boxC,surface,tube} from '../arch/geom.js';
import {addDoorsteps} from './threshold-crafts.js';
import {mulberry32} from '../core/rng.js';

// Survey point on the solved 12-step rear flight, not the front door.
// The stepped cheek takes up x=.830 to .989. Keep all cloth behind the
// road edge, which narrows to z=.46 at the right end of the rail.
export const textileLanding={
  x:248.66496658656712,y:83.33847831799952,z:-333.0719725901249,
  rotY:2.6366934644434226,scaleX:.8829787234042553,scaleY:.914205214404941,
};

const railZ=.267,railY=-.094;
function grain(){
  const n=128,bytes=new Uint8Array(4*n*n),rnd=mulberry32(406067);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+y*n)*4;
    const warp=Math.sin(Math.PI*x/4),weft=Math.sin(Math.PI*y/4);
    const knot=warp*weft;
    const shade=200+37*knot+17*rnd()-19*Math.abs(Math.cos(x*Math.PI/2));
    bytes[i]=bytes[i+1]=bytes[i+2]=shade;
    bytes[i+3]=255;
  }
  const map=new DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

function hanging(cloth,border,x,width,length,seed){
  const coord=(u,v,p,relief=0)=>{
    const front=v>.48,back=v<.37;
    const t=front?(v-.48)/.52:back?1-v/.37:0;
    const bend=back?0:front?Math.PI:(v-.37)*Math.PI/.11;
    const phase=u*24+seed+.53*t;
    const fold=.026*Math.sin(phase)+.017*Math.sin(phase*1.78+seed)+.011*Math.cos(phase*2.62+t);
    // Carry the same weave around the rail. The back edge sits against
    // the wall and the front edge falls in progressively deeper folds.
    p[0]=x+u*width+t*(.022*Math.cos(2*u+seed)+.004*Math.sin(4*t));
    p[1]=railY+.037*Math.sin(bend)-length*(front?1:.63)*t+
      (.014*Math.sin(phase)+.012*Math.cos(u*8+seed)-.031*u)*t*t;
    p[2]=railZ-.037*Math.cos(bend)+fold*(.045+t*.78)+(front ? .028*t : 0)+relief;
  };
  const vs=[];
  for(let i=0;i<=10;i++)vs.push(i*.037);
  for(let i=1;i<=10;i++)vs.push(.37+.011*i);
  for(let i=1;i<=22;i++)vs.push(.48+.52*i/22);
  surface(cloth,coord,40,vs.length-1,{vs,flip:true,aux:(u,v)=>[u*width,v*length*1.77,0,0]});
  for(const [v0,v1] of [[.926,.936],[.949,.977]]){
    surface(border,(u,v,p)=>coord(u,v0+(v1-v0)*v,p,.0025),40,2,
      {flip:true,aux:(u,v)=>[u*width,v*(v1-v0)*length,0,0]});
  }
  for(let i=0;i<26;i++){
    const u=(i+.45)/26;
    const a=[0,0,0];
    coord(u,1,a);
    tube(cloth,(t,p)=>{
      p[0]=a[0]+.007*Math.sin(t*3.8+i);
      p[1]=a[1]-t*(.034+.008*Math.cos(i*2.67));
      p[2]=a[2]+.005*Math.cos(t*4+i);
    },.0027,3,4);
  }
}

function fixture(m){
  tube(m,(t,p)=>{
    p[0]=1.199+3.14*t;p[1]=railY;p[2]=railZ;
  },.033,4,10);
  for(const x of [1.305,2.865,4.217]){
    boxC(m,x,railY-.081,.178,.084,.106,.354,.007);
    boxC(m,x,railY-.105,.073,.122,.269,.068,.008);
    boxC(m,x,railY-.022,.331,.071,.095,.048,.005);
  }
}

export function kydathenaionTextiles(){
  const group=new Group(),a=textileLanding;
  group.name='Kydathenaion household';
  group.position.set(a.x,a.y,a.z);
  group.rotation.y=a.rotY;
  const wool=new MeshBuilder(),linen=new MeshBuilder(),wood=new MeshBuilder(),weave=grain();
  fixture(wood);
  hanging(wool,linen,1.50,1.208,1.304,.86);
  hanging(linen,wool,3.021,.944,.947,2.66);
  function attach(mb,name,color,cloth){
    const g=mb.geometry();
    const aux=g.attributes.aux,uv=new Float32Array(aux.count*2);
    for(let i=0;i<aux.count;i++){
      uv[i*2]=aux.getX(i)*14;
      uv[i*2+1]=aux.getY(i)*14;
    }
    g.setAttribute('uv',new BufferAttribute(uv,2));
    g.deleteAttribute('aux');
    const mat=new MeshStandardMaterial({color,roughness:.91,side:DoubleSide});
    if(cloth){
      mat.map=weave;
      mat.bumpMap=weave;
      mat.bumpScale=.0012;
    }
    const mesh=new Mesh(g,mat);
    mesh.name='Kydathenaion:'+name;
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=64;
    group.add(mesh);
  }
  attach(wood,'timber-rail',0x714d34,false);
  attach(wool,'madder-cloth',0xa54832,true);
  attach(linen,'linen',0xe9d2a2,true);
  // Rest the spinning basket directly on the eighth tread. The 1.1 m
  // central walking route and the outer stone cheek both stay clear.
  addDoorsteps(group,[{kind:'wool',x:.687,y:-8*.185*a.scaleY,
    z:.36+7.5*.31,rotY:.14,scale:1.04,tint:.96}]);
  group.children.at(-1).name='Kydathenaion:wicker-kalathos';
  return group;
}

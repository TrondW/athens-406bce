// Floors under the shaded walks of the wrestling grounds: a low platform of lime
// mortar with a plastered lip, on it river pebbles and, in the walk within the
// walls, a picture. No such floor is known from a gymnasium of 406; they are a
// plausible guess after the private rooms of Corinth and Olynthos.
import {BufferGeometry,Color,Float32BufferAttribute,Mesh} from 'three';
import {layPebbles} from '../arch/pebble-floor.js';
import {mortarFloorMaterial} from '../materials/mortar.js';

const W=6.22,BACK=-1.60,FRONT=1.80,LIP=.16,R=.03,lime=new Color(0xb9a585),edge=new Color(0xa8977c),rim=new Color(0x9c7f5c);
// The platform in the frame of the walk: x along it, z to the front, y=0 its top.
export function walkPlatform(deep){
  const at=[],norm=[],rgb=[],coat=[];
  const quad=(q,n,c,k,w)=>{const s=[0,1,2,0,2,3],[a,b,d]=q,x=[(b[1]-a[1])*(d[2]-a[2])-(b[2]-a[2])*(d[1]-a[1]),(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]),(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])],m=[0,1,2].map(i=>n[0][i]+n[1][i]+n[2][i]);
    if(x[0]*m[0]+x[1]*m[1]+x[2]*m[2]<0)s.reverse();for(const i of s){at.push(...q[i]);norm.push(...n[i]);rgb.push(c.r,c.g,c.b);coat.push(k,w)}};
  const up=[0,1,0],flat=(l,n,r,s,c,k,w)=>quad([[l,0,n],[r,0,n],[r,0,s],[l,0,s]],[up,up,up,up],c,k,w);
  // Mortar within, a painted margin round the three open sides.
  const l=W-R,f=FRONT-R,b=BACK;
  flat(-l+LIP,b,l-LIP,f-LIP,lime,1,0);flat(-l,b,-l+LIP,f,rim,1,.35);flat(l-LIP,b,l,f,rim,1,.35);flat(-l+LIP,f-LIP,l-LIP,f,rim,1,.35);
  // A quarter round and an upright face, mitred at the corners.
  const prof=[];for(let k=0;k<=4;k++){const a=k*Math.PI/8;prof.push([-R+R*Math.sin(a),-R+R*Math.cos(a),Math.sin(a),Math.cos(a)])}prof.push([0,-deep,1,0]);
  const run=[[-W,b,-1,0],[-W,FRONT,-1,1],[W,FRONT,1,1],[W,b,1,0]],out=[[-1,0],[0,1],[1,0]];
  for(let k=0;k<3;k++)for(let q=0;q+1<prof.length;q++){
    const v=(p,g)=>[p[0]+p[2]*g[0],g[1],p[1]+p[3]*g[0]],n=g=>[out[k][0]*g[2],g[3],out[k][1]*g[2]],[A,B]=[run[k],run[k+1]],[g,h]=[prof[q],prof[q+1]];
    quad([v(A,g),v(B,g),v(B,h),v(A,h)],[n(g),n(g),n(h),n(h)],edge,1,.5);
  }
  const g=new BufferGeometry();
  for(const [k,a,n] of [['position',at,3],['normal',norm,3],['color',rgb,3],['coat',coat,2]])g.setAttribute(k,new Float32BufferAttribute(a,n));
  return g;
}

export function layWalkFloors(root,sites,ground){
  let first=true;
  for(const o of sites.filter(o=>o.trade==='shadedWalk')){
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw),place=(u,v)=>[o.x+c*u+s*v,o.z-s*u+c*v],h=[];
    for(let i=0;i<=12;i++)for(let j=0;j<=4;j++)h.push(ground(...place(-W+i*W/6,BACK+j*(FRONT-BACK)/4)));
    const top=Math.max(...h)+.055,mesh=new Mesh(walkPlatform(top-Math.min(...h)+.15),mortarFloorMaterial());
    mesh.position.set(o.x,top,o.z);mesh.rotation.y=o.yaw;mesh.name='palaistra:platform';mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;
    Object.assign(mesh.userData,{walkable:true,noMerge:true,interpretation:'Mortar platform and pebble floor of the shaded walk: conjectural.'});
    root.add(mesh);
    const put=(u,v,lift,opts)=>{const [x,z]=place(u,v);root.add(layPebbles({...opts,x,y:top+lift,z,turn:o.yaw,name:'palaistra:pebbles:'+opts.file}))};
    put(0,(BACK+FRONT-R-LIP)/2,.006,{file:'court',tile:true,width:2*(W-R-LIP)-.004,depth:FRONT-R-LIP-BACK-.002});
    if(first)put(0,.30,.010,{file:'palaistra-cocks'});
    first=false;
  }
}

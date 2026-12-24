// An interpretive scene on the commercial road from Piraeus. A carpenter's
// rack supports pointed transport jars. Nothing is set in the wheel tracks.
import {declareWare} from '../materials/finish.js';
import {Group,Mesh,MeshStandardMaterial,DoubleSide,Float32BufferAttribute} from 'three/webgpu';
import {MeshBuilder,lathe,tube,boxC,hash3,vnoise3} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {koileLoad,koilePoint} from './koile.js';

const tau=Math.PI*2,rail=.64;
const jars=[[-.755,.99,.22],[-.26,.925,-.32],[.229,1.025,-.74],[.742,.954,.45]];
const fired=[[1,.91,.78],[1.12,1.29,1.37],[.8,.72,.71],[1.03,1.04,.92]];

function transportJar({clay,paint,wood,cord},index){
  const [x,scale,yaw]=jars[index];
  // At this radius the belly touches the inner top corner of both rails.
  const bed=rail+.038-scale*(.245+(.153/scale-.149)/.32);
  for(const b of [clay,paint,wood,cord])b.push().translate(x,bed,0).rotateY(yaw).scale(scale);
  lathe(clay,[[.029,0],[.038,.024],[.038,.061],[.081,.118],
    [.149,.245],[.181,.345],[.211,.471],[.213,.544],[.2,.6],[.169,.648],
    [.104,.692],[.081,.72],[.078,.835],[.083,.903],[.097,.911],
    [.101,.928],[.095,.942],[.076,.942],[.069,.922],[.065,.835],[.059,.706]],24,{capBottom:true});
  for(const side of [-1,1])tube(clay,(t,p)=>{
    p[0]=side*(.15-.078*t+.066*Math.sin(t*Math.PI));
    p[1]=.637+.231*Math.sin(t*Math.PI*.56);p[2]=0;
  },t=>.016+.005*Math.abs(2*t-1),12,7);
  if(index===0||index===2){
    lathe(wood,[[.068,.93],[.075,.954],[.074,.962]],16,{capTop:true});
    for(let j=0;j<3;j++)tube(cord,(t,p)=>{
      const a=t*tau;
      p[0]=.086*Math.cos(a);p[1]=.884+j*.009;p[2]=.086*Math.sin(a);
    },.005,18,5);
  }else lathe(wood,[[.063,.704],[.061,.707]],16,{capTop:true});
  if(index!==1){
    lathe(paint,[[.2007,.601],[.194,.611]],24);
    lathe(paint,[[.1858,.624],[.1819,.63]],24);
  }else{
    // Five fine tally marks on a shoulder, after Lawall's Agora catalogue.
    // Project onto each chord of the wheel-thrown jar.
    for(let j=0;j<5;j++)tube(paint,(t,p)=>{
      const y=.605+(.035-.002*(j%3))*t;
      const a=.023+j*.051+.006*t,step=tau/24;
      const r=(.2-(y-.6)*.031/.048)*Math.cos(step/2)/Math.cos(a%step-step/2);
      p[0]=r*Math.sin(a);p[1]=y;p[2]=r*Math.cos(a);
    },.0016,3,4);
  }
  for(const b of [clay,paint,wood,cord])b.pop();
}

function rack(m,ground){
  const {wood,cord}=m;
  for(const s of [-1,1]){
    boxC(wood,0,rail,s*.18,2.26,.076,.062,.003);
    boxC(wood,s*1.023,rail-.089,0,.096,.107,.58,.004);
    for(const k of [-1,1]){
      const u=s*1.023,v=k*.19,foot=ground(u,v)-.045;
      boxC(wood,u,(rail-.14+foot)/2,v,.089,rail-.14-foot,.106,.004);
      boxC(wood,u,rail-.205,v,.112,.112,.124,.003);
      for(let j=0;j<3;j++)tube(cord,(t,p)=>{
        const angle=t*tau;
        p[0]=u+.072*Math.sin(angle);p[1]=rail-.208+.014*j;p[2]=v+.076*Math.cos(angle);
      },.008,12,4);
    }
    boxC(wood,0,rail-.31,s*.186,2.18,.067,.048,.004);
  }
  // A loose carrying line hung over one of the projecting rail ends.
  for(let j=0;j<5;j++)tube(cord,(t,p)=>{
    const a=t*tau;
    p[0]=-1.09+.045*Math.sin(a)+.018*j;
    p[1]=.455+(.227+.01*j)*Math.cos(a);
    p[2]=.237+(.087+.01*j)*Math.sin(a);
  },.0105,22,4);
}

// Swept into the corner by the stair. Each fragment retains a shallow
// curve from the wall of a vessel. Sink its low edge into the actual soil.
function fragments(clay,ground){
  for(const [x,z,size,yaw] of [[-1.53,-.19,.127,.35],[-1.72,-.14,.087,1.63],
    [-1.35,.043,.064,-.66],[-1.87,-.24,.046,.14],[-1.54,.084,.031,-1.1],
    [-1.18,-.27,.075,.58],[-1.97,.01,.047,-.32],[-1.41,-.31,.043,1.6]]){
    const c=Math.cos(yaw),s=Math.sin(yaw),thickness=Math.min(.012,.15*size);
    const point=(u,v,t)=>{
      const a=x+size*(u*c+v*s),b=z+size*(v*c-u*s);
      return [a,ground(a,b)+size*(.052+.19*u*u+.06*v)+t,b];
    };
    const rim=[[-1,-.2],[-.33,.65],[.45,.41],[.92,-.12],[.14,-.57]];
    const center=point(0,0,0);
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length];
      const l=point(...a,0),r=point(...b,0);
      clay.triP(center,l,r);
      clay.quadP(l,point(...a,-thickness),point(...b,-thickness),r);
      clay.triP(point(0,0,-thickness),point(...b,-thickness),point(...a,-thickness));
    }
  }
}

function clayColors(geo,ends){
  const p=geo.attributes.position,color=[];
  let jar=0;
  for(let i=0;i<p.count;i++){
    if(i===ends[jar])jar++;
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const firing=.86+.23*vnoise3(x*9,y*6,z*9)+.08*vnoise3(x*31,y*20,z*31);
    const shoulder=jar<jars.length?Math.min(1,.73+.96*(y-.36)):.77;
    for(const k of fired[jar]??fired[0])color.push(k*firing*shoulder);
  }
  geo.setAttribute('color',new Float32BufferAttribute(color,3));
}

function basket({cord,cloth,stone},grade){
  const x=1.493,z=-.018,h=grade(x,z)+.084;
  boxC(stone,x,h-.11,z,.684,.22,.642,.021);
  for(const b of [cord,cloth])b.push().translate(x,h,z).rotateY(.29);
  const r=y=>.183+.176*y;
  for(let i=0;i<20;i++){
    const a=i*tau/20;
    tube(cord,(t,p)=>{
      const y=.009+.514*t,d=r(y)+.005*Math.sin(t*14*Math.PI+i*Math.PI);
      p[0]=d*Math.sin(a);p[1]=y;p[2]=d*Math.cos(a);
    },.012,7,4);
  }
  for(let k=0;k<15;k++)tube(cord,(t,p)=>{
    const a=t*tau,y=.016+k*.036,d=r(y)+.009*Math.cos(10*a+k*Math.PI);
    p[0]=d*Math.sin(a);p[1]=y;p[2]=d*Math.cos(a);
  },k===14 ? .026 : .0185,40,5);
  for(const s of [-1,1])tube(cord,(t,p)=>{
    const a=Math.PI*t;
    p[0]=s*(.245+.041*Math.sin(a));p[1]=.5+.119*Math.sin(a);
    p[2]=.101*Math.cos(a);
  },.016,12,5);
  // Folded linen passes over the rim and hangs down on the road side.
  const section=[[-.203,.477],[-.13,.542],[0,.568],[.195,.569],[.281,.568],
    [.311,.549],[.318,.50],[.312,.4],[.327,.306],[.329,.22]];
  const vertex=(i,j)=>{
    const [v,y]=section[j],a=i/14-.5,fold=.014*Math.sin(i*1.8+j*.36);
    return [a*(.31+j*.006),y+fold+.035*a,v+fold];
  };
  for(let j=0;j<section.length-1;j++)for(let i=0;i<14;i++)
    cloth.quadP(vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j));
  cord.pop();cloth.pop();
}

// Lay out the front and the top separately. Both wind outwards.
// Each rim has its own corner losses and a second, shallower fracture
// around the shoulder. The backing closes any void beyond the lip.
function hewnFace(m,face,rim,centre,back){
  for(let j=0;j<rim.length;j++){
    const k=(j+1)%rim.length;
    m.triP(centre,face[j],face[k]);
    m.quadP(rim[j],rim[k],face[k],face[j]);
    if(back){
      m.quadP(back[j],back[k],rim[k],rim[j]);
      m.triP([centre[0],back[j][1],centre[2]],back[k],back[j]);
    }
  }
}

function cheek(m){
  const left=-3.048,pitch=1.03,base=1.30402,rise=.45797;
  for(let row=-3;row<5;row++){
    const a=left+Math.max(0,row)*pitch,b=2.117,y=base+rise*row;
    // A shallow continuous bed behind the facing stones. Narrow joints
    // reveal the same limestone in shade instead of a deep black slot.
    m.setAux([.83,.78,.72,0]);
    boxC(m,(a+b)/2,y-rise*.5,-.437,b-a,rise,.056);
    const bed=(x,k)=>base+k*rise+.014*Math.sin(3.9*x+2.16*k)+.005*Math.cos(8*x+k);
    for(let u=a,i=0;u<b;i++){
      const noise=j=>hash3(row,i,j);
      const width=!i&&row%2 ? .36+.21*noise(5) : .66+.37*noise(1);
      const v=b-u-width<.39 ? b : u+width;
      const mid=.5*(v+u),z=-.397+.008*noise(7);
      const tint=.72+.28*noise(11);
      m.setAux([tint,tint*(.94+.09*noise(2)),tint*(.86+.17*noise(3)),0]);
      // A common lean at each side prevents neighbouring stones from
      // cutting through one another. Exposed ends stay on the surveyed line.
      const lean=x=>x===a||x===b ? 0 : .041*Math.sin(7.23*x+2.32*row);
      const face=[],rim=[];
      for(const [j,[s,t]] of [[-1,-.80],[-.87,-1],[0,-1],[.91,-1],[1,-.89],
        [1,.09],[1,.86],[.91,1],[0,1],[-.93,1],[-1,.91],[-1,-.10]].entries()){
        const corner=Math.abs(s*t)>.5;
        const w=.5*(v-u);
        const x=mid+s*(w-.003)+t*.5*lean(mid+Math.sign(s)*w);
        const lo=bed(x,row-1)+.002;
        const hi=row>=0&&x<a+pitch?y-.001:bed(x,row)-.002;
        const h=lo+(hi-lo)*(.5+t*.5);
        const cut=.004+.007*noise(j+12)+(corner ? .019*noise(j+26) : 0);
        rim.push([x,h,-.415]);
        face.push([x-s*cut,h-t*cut,z+.006*(noise(j+43)-.5)]);
      }
      hewnFace(m,face,rim,[mid,y-.5*rise,z+.004]);
      u=v;
    }
  }
  // Each cap has a flat bearing under its centre and a chipped,
  // overhanging nose. Keep the five different surveyed heights.
  for(let j=0;j<5;j++){
    const x=left+.523+j*pitch,y=base+rise*j;
    const noise=k=>hash3(59,j,k);
    const face=[],rim=[],back=[];
    m.setAux([.93,.91,.86,0]);
    for(const [i,[s,t]] of [[-.94,1],[-.69,1],[-.44,1],[-.22,1],[.13,1],[.58,1],
      [.96,1],[1,.74],[1,-.79],[.92,-1],[-.95,-1],[-1,-.68],[-1,.79]].entries()){
      const u=x+.524*s,v=-.55+t*(.177+.019*noise(i));
      const cut=.009+.016*noise(21+i)+(i===j+1 ? .037 : 0);
      face.push([u-s*cut,y+.07+.002*noise(42+i),v-t*cut]);
      rim.push([u,y+.064-.69*cut,v]);
      back.push([u,y-.006,v]);
    }
    hewnFace(m,face,rim,[x,y+.071,-.55],back);
  }
}

export function koileCargo(soil){
  const group=new Group();
  const {x,z,rotY}=koileLoad;
  const y=soil(x,z);
  group.name='koile:loading-place';
  group.userData.streetDetailMaxDist=112;
  group.position.set(x,y,z);
  group.rotation.y=rotY;
  const ground=(u,v)=>soil(...koilePoint(u,v))-y;
  const parts={
    clay:['terracotta-amphora',0xbf7441],paint:['dado',0x653020],wood:['cedar-timber',0x705035],
    cord:['hemp-rope',0xc8a363],cloth:['linen',0xe3d4ad],stone:['poros',0xb7a484],
  };
  const m=Object.fromEntries(Object.keys(parts).map(k=>[k,new MeshBuilder()]));
  rack(m,ground);
  const ends=jars.map((_,i)=>{
    transportJar(m,i);
    return m.clay.count;
  });
  fragments(m.clay,ground);
  basket(m,ground);
  cheek(m.stone);
  for(const [key,[finish,color]] of Object.entries(parts)){
    const geo=m[key].geometry();
    ensureStoneUV(geo);
    if(key==='clay')clayColors(geo,ends);
    if(key==='stone'){
      const {aux}=geo.attributes,colors=[];
      for(let i=0;i<aux.count;i++)colors.push(aux.getX(i)||1,aux.getY(i)||1,aux.getZ(i)||1);
      geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    }
    const mat=new MeshStandardMaterial({color,vertexColors:key==='clay'||key==='stone',roughness:key==='clay' ? .74 : .9,side:DoubleSide});
    mat.name='koile:'+finish;declareWare(mat,finish);
    const mesh=new Mesh(geo,mat);
    mesh.name=mat.name;
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  return group;
}

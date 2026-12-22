// East gable. Acropolis Museum 19052, 19053 and 19054. The heads of
// Helios' four horses rise in the south corner, while Selene's team
// sinks into the opposite one. Poses and the lost parts are inferred.
import {BufferAttribute,BufferGeometry,Vector3,Matrix4} from 'three';
import {MeshBuilder,ellipsoid,tube,surface} from './geom.js';

// Classical Verri et al. (2023, Antiquity) polychrome palette for Helios's
// & Selene's pediment horses (warm ochre-chestnut coat, russet-brown mane,
// dark eye/nostril recess, madder mouth accent, and gilded bronze harness).
const ivory=[.90,.78,.60,0],bay=[.76,.58,.42,0],mane=[.54,.27,.12,0],groove=[.19,.13,.10,0],muzzle=[.62,.36,.28,0],vein=[.80,.66,.48,0];
function horse(m,sun,near) {
  const coat=near?ivory:bay;
  // Elliptical sections along the neck and then the brow, bridge and
  // muzzle. The two sides of the mouth are separated at the bit.
  function loft(rings,neck=false,aux=coat){
    const n=rings.length-1;
    surface(m,(u,v,o)=>{
      const a=2*Math.PI*u,k=Math.min(n-1,Math.floor(v*n)),f=v*n-k;
      const at=i=>rings[k][i]*(1-f)+rings[k+1][i]*f;
      o[0]=at(0)+(neck?at(2)*Math.cos(a):0);
      o[1]=at(1)+(neck?0:at(2)*Math.cos(a));
      o[2]=(neck?-1:1)*at(3)*Math.sin(a);
    },16,n,{closedU:true,aux});
  }
  function relief(x,y,z,w,h,d,angle=0,aux=coat){
    m.push().translate(x,y,z).rotateZ(angle);
    ellipsoid(m,w,h,d,10,6,aux);
    m.pop();
  }
  const height=(sun ? .86 : .68)-(near ? .12 : 0);
  const neck=[[-.25,0,.313,.185],[-.224,.23*height,.268,.174],[-.206,.48*height,.215,.151],
    [-.17,.71*height,.181,.132],[-.088,.91*height,.148,.111],[.005,height,.11,.096]];
  loft(neck,true);
  // Subtle sculpted jugular / sternocephalicus neck ridge (Phidian marble tension)
  for(const side of [-1,1]){
    tube(m,(u,p)=>{
      p[0]=-.15+.14*u;
      p[1]=height*(.12+.72*u);
      p[2]=side*(.135-.045*u);
    },u=>.022-.008*u,6,5,{aux:near?vein:coat});
  }
  // The crest is cut in flowing locks, each one rooted in the neck.
  for(let i=0;i<13;i++){
    const t=.09+i*.068;
    const k=neck.findIndex(a=>a[1]>t*height);
    const [x0,y0,r0]=neck[k-1],[x1,y1,r1]=neck[k];
    const x=x0-r0+(x1-r1-x0+r0)*(t*height-y0)/(y1-y0);
    tube(m,(u,p)=>{
      p[0]=x+.033-.098*u;
      p[1]=height*(t+.13*Math.sin(u*2.1)-.07*u);
      p[2]=.006*Math.sin(i*2.1)*u;
    },u=>.052-.048*u*u,5,6,{aux:mane});
  }
  const nod=(sun ? -.38 : -.78)+(near ? -.11 : .06);
  m.push().translate(0,height,0).rotateZ(nod);
  loft([[-.157,-.003,.008,.013],[-.128,.001,.103,.087],[-.055,-.014,.153,.129],
    [.055,-.019,.184,.149],[.132,-.001,.166,.14],[.217,.011,.133,.114],
    [.294,.027,.104,.102],[.399,.044,.082,.083],[.458,.046,.084,.085],
    [.503,.052,.101,.105],[.546,.041,.101,.097],[.574,.025,.077,.082],
    [.582,.02,.056,.058],[.584,.019,.014,.021],[.582,.019,0,0]]);
  loft([[-.075,-.055,.041,.056],[.034,-.079,.116,.128],[.16,-.088,.093,.104],
    [.267,-.097,.057,.075],[.381,-.088,.041,.073],[.476,-.097,.037,.079],
    [.511,-.105,.043,.085],[.541,-.105,.039,.074],[.553,-.104,.01,.022],
    [.553,-.104,0,0]]);
  for(const side of [-1,1]){
    // Sculpted masseter cheek plate & prominent Phidian zygomatic crest
    relief(.055,-.006,side*.128,.095,.072,.028,.12,coat);
    relief(.24,-.005,side*.102,.11,.022,.016,.08,near?vein:coat);
    relief(.146,.068,side*.119,.044,.032,.017,0,groove);
    relief(.146,.067,side*.131,.027,.019,.015,0,groove);
    relief(.146,.098,side*.112,.064,.016,.023,-.04,mane);
    relief(.515,.057,side*.097,.041,.027,.011,-.33,muzzle);
    relief(.513,.086,side*.094,.047,.012,.013,-.29,coat);
    // Tapered ears turn back against the crest on the setting team.
    m.push().translate(.006,.106,.071*side).rotateZ(sun ? .093 : .74);
    loft([[0,0,.046,.031],[-.005,.062,.054,.039],[-.017,.111,.037,.033],
      [-.037,.17,.013,.011],[-.041,.18,0,0]],true);
    m.pop();
    // Paired brow straps and the cheek piece follow the marble head.
    const gilt=[.88,.66,.22,0];
    tube(m,(t,p)=>{
      p[0]=.016+.415*t;
      p[1]=.116-.205*t+.014*Math.sin(t*Math.PI);
      p[2]=side*(.106+.064*Math.sin(t*5)-.017*t+.071*t*t);
    },.009,10,5,{aux:gilt});
    relief(.431,-.082,side*.081,.024,.024,.015,0,gilt);
  }
  const bit=new Vector3(.431,-.082,.081).applyMatrix4(m.m);
  m.pop();
  return bit;
}

export function chariotPair(sun) {
  const m=new MeshBuilder(),bits=[];
  for(const near of [false,true]){
    m.push().translate(near ? .123 : -.123,0,near ? .21 : -.21).rotateY(near ? -.044 : .063);
    bits.push(horse(m,sun,near));
    m.pop();
  }
  const g=m.geometry(),a=g.attributes.aux;
  const colors=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++)colors.set([a.getX(i),a.getY(i),a.getZ(i)],3*i);
  g.setAttribute('color',new BufferAttribute(colors,3));
  g.deleteAttribute('aux');
  g.userData.bits=bits;
  return g;
}

// Separate a torso from a standing figure at the waterline. Clip each
// triangle, retaining smooth normals and fold shading along the cut.
export function charioteer(source,sun){
  const cut=sun?1.33:1.02;
  const g=source.clone().rotateY(sun?1.16:.84).rotateZ(sun?.13:-.27);
  const fields=['position','normal','color'].map(name=>g.attributes[name]);
  const vertex=i=>fields.flatMap(a=>[a.getX(i),a.getY(i),a.getZ(i)]);
  const data=[[],[],[]];
  const emit=v=>{for(let k=0;k<3;k++)data[k].push(v[k*3],v[k*3+1],v[k*3+2])};
  for(let i=0;i<g.index.count;i+=3){
    const tri=[0,1,2].map(j=>vertex(g.index.getX(i+j)));
    const poly=[];
    let a=tri[2];
    for(const b of tri){
      if((a[1]-cut)*(b[1]-cut)<0){
        const t=(cut-a[1])/(b[1]-a[1]);
        poly.push(a.map((v,k)=>v+(b[k]-v)*t));
      }
      if(b[1]>=cut)poly.push(b);
      a=b;
    }
    for(let j=2;j<poly.length;j++){emit(poly[0]);emit(poly[j-1]);emit(poly[j]);}
  }
  const out=new BufferGeometry();
  for(const [i,key] of ['position','normal','color'].entries())
    out.setAttribute(key,new BufferAttribute(new Float32Array(data[i]),3));
  out.normalizeNormals();
  out.translate(0,-cut,0);
  const hand=new Vector3(-Infinity,0,0);
  const pos=out.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    if(y>.04&&y<(sun ? .22 : .44)&&pos.getX(i)>hand.x)hand.fromBufferAttribute(pos,i);
  }
  out.userData.hand=hand;
  return out;
}

export function easternCorners(layout,slots){
  // Reserve the three outer placements at either end. The row still
  // contains a reclining figure between each team and the seated group.
  for(const side of [-1,1]){
    const end=layout.filter(p=>Math.sign(p.u)===side).sort((a,b)=>Math.abs(b.u)-Math.abs(a.u));
    const settings=side<0?[
      ['helios',-13.33,1.07,.95],['dawn',-12.41,1.34,.86],['dawn',-11.17,1.34,1.07]
    ]:[
      ['dusk',13.36,1.45,.88],['dusk',12.19,1.46,1.05],['selene',10.94,1.10,1.15]
    ];
    for(const [i,[team,centre,width,s]] of settings.entries()){
      const f=end[i];
      Object.assign(f,{team,s,yaw:0,roll:0,z:.462,mirror:false});
      slots.set(f,{centre,width});
    }
  }
}

// Reins run from the extended hand to each cheek fitting. They remain
// separate from the marble, sharing a single bronze draw across the teams.
export function chariotReins(group){
  const m=new MeshBuilder(),frame=new Matrix4();
  for(const [driver,pair] of [['helios','dawn'],['selene','dusk']]){
    const charioteer=group.getObjectByName('parthenon-ped:'+driver+'|0');
    const horses=group.getObjectByName('parthenon-ped:'+pair+'|0');
    if(!charioteer||!horses)continue;
    charioteer.getMatrixAt(0,frame);
    const hand=charioteer.geometry.userData.hand.clone().applyMatrix4(frame);
    for(let i=0;i<horses.count;i++){
      horses.getMatrixAt(i,frame);
      for(const [k,bit] of horses.geometry.userData.bits.entries()){
        const end=bit.clone().applyMatrix4(frame);
        const fall=Math.min(.075,Math.abs(end.x-hand.x)*.032);
        tube(m,(t,p)=>{
          const bow=4*t*(1-t);
          p[0]=hand.x+(end.x-hand.x)*t;
          p[1]=hand.y+(end.y-hand.y)*t-fall*bow;
          p[2]=hand.z+(end.z-hand.z)*t+(k ? .25 : -.08)*bow;
        },.009,10,6);
      }
    }
  }
  return m.geometry();
}

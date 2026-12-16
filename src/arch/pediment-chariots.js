// East gable. Acropolis Museum 19052, 19053 and 19054. The heads of
// Helios' four horses rise in the south corner, while Selene's team
// sinks into the opposite one. Poses and the lost parts are inferred.
import {BufferAttribute,BufferGeometry} from 'three';
import {MeshBuilder,ellipsoid,tube,surface} from './geom.js';

const ivory=[.88,.08,0,0],groove=[.4,.49,0,0];
function horse(m,sun,near) {
  // Elliptical sections along the neck and then the brow, bridge and
  // muzzle. The two sides of the mouth are separated at the bit.
  function loft(rings,neck=false){
    const n=rings.length-1;
    surface(m,(u,v,o)=>{
      const a=2*Math.PI*u,k=Math.min(n-1,Math.floor(v*n)),f=v*n-k;
      const at=i=>rings[k][i]*(1-f)+rings[k+1][i]*f;
      o[0]=at(0)+(neck?at(2)*Math.cos(a):0);
      o[1]=at(1)+(neck?0:at(2)*Math.cos(a));
      o[2]=(neck?-1:1)*at(3)*Math.sin(a);
    },16,n,{closedU:true,aux:ivory});
  }
  function relief(x,y,z,w,h,d,angle=0,aux=ivory){
    m.push().translate(x,y,z).rotateZ(angle);
    ellipsoid(m,w,h,d,10,6,aux);
    m.pop();
  }
  const height=(sun?.86:.68)-(near?.12:0);
  const neck=[[-.28,0,.272,.185],[-.25,.23*height,.25,.174],[-.22,.48*height,.218,.151],
    [-.17,.71*height,.181,.129],[-.094,.91*height,.144,.107],[.005,height,.11,.096]];
  loft(neck,true);
  for(let i=0;i<11;i++){
    const y=(.06+i*.086)*height;
    const x=-.544+.42*(y/height)**1.68;
    relief(x,y,0,.067,.069,.045,-.23);
  }
  for(const side of [-1,1]){
    // Sweep the two tendons up the sides of the neck.
    tube(m,(t,p)=>{
      p[0]=-.33+.205*t+.14*t*t;p[1]=height*(.015+.86*t);p[2]=side*(.178-.081*t);
    },t=>.007+.009*Math.sin(t*Math.PI),9,6,{aux:ivory});
  }
  m.push().translate(0,height,0).rotateZ((sun?-.27:-.70)+(near?-.14:.045));
  loft([[-.146,.01,.02,.029],[-.093,.013,.118,.102],[.013,0,.166,.136],
    [.102,.002,.155,.138],[.185,.024,.125,.119],[.264,.038,.096,.095],
    [.414,.06,.068,.081],[.518,.066,.087,.097],[.568,.062,.081,.096],
    [.599,.045,.051,.08],[.61,.041,.006,.018]]);
  loft([[-.072,-.055,.041,.056],[.034,-.079,.101,.118],[.16,-.099,.068,.094],
    [.277,-.087,.044,.068],[.422,-.081,.031,.063],[.527,-.082,.045,.082],
    [.564,-.076,.033,.067],[.575,-.074,.002,.008]]);
  for(const side of [-1,1]){
    relief(.083,-.054,side*.079,.123,.111,.07,.16);
    relief(.156,.075,side*.12,.042,.031,.016,0,groove);
    relief(.156,.074,side*.131,.025,.019,.013);
    relief(.162,.102,side*.122,.058,.011,.014,.08);
    relief(.534,.081,side*.089,.039,.023,.012,-.33,groove);
    relief(.53,.105,side*.085,.045,.009,.014,-.29);
    relief(.016,.164,side*.071,.109,.031,.031,sun?-1.14:-.25);
    // Ridge above the cheek. It tapers before it reaches the nostril.
    tube(m,(t,p)=>{
      p[0]=.204+.261*t;p[1]=.016+.039*t;p[2]=side*(.115-.108*t+.077*t*t);
    },t=>.009-.006*t,8,5,{aux:ivory});
  }
  m.pop();
}

export function chariotPair(sun) {
  const m=new MeshBuilder();
  for(const near of [false,true]){
    m.push().translate(near?.122:-.122,0,near?.195:-.195).rotateY(near?-.074:.062);
    horse(m,sun,near);
    m.pop();
  }
  const g=m.geometry(),a=g.attributes.aux;
  const colors=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++)colors.set([a.getX(i),a.getY(i),0],3*i);
  g.setAttribute('color',new BufferAttribute(colors,3));
  g.deleteAttribute('aux');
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
  return out.translate(0,-cut,0);
}

export function easternCorners(layout,slots){
  // Reserve the three outer placements at either end. The row still
  // contains a reclining figure between each team and the seated group.
  for(const side of [-1,1]){
    const end=layout.filter(p=>Math.sign(p.u)===side).sort((a,b)=>Math.abs(b.u)-Math.abs(a.u));
    const settings=side<0?[
      ['helios',-13.64,1.07,.84],['dawn',-12.45,1.34,.83],['dawn',-11.17,1.34,1.07]
    ]:[
      ['dusk',13.61,1.45,.83],['dusk',12.32,1.46,1],['selene',10.94,1.10,1.15]
    ];
    for(const [i,[team,centre,width,s]] of settings.entries()){
      const f=end[i];
      Object.assign(f,{team,s,yaw:0,roll:0,z:.462,mirror:false});
      slots.set(f,{centre,width});
    }
  }
}

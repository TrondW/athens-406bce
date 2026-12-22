// Athena Nike parapet, ca. 410 BCE. The subjects follow Acropolis Museum
// records Ακρ. 972 and 7098 and the southwest corner slab. These are
// interpretations made from the city's statue library. Neither the poses
// nor the sequence of the surviving fragments can be inferred from them.
import * as T from 'three';
import {MeshBuilder,boxC} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';

// Local +Z is the east entrance. The local +X face looks north.
// Read each composition from the outside. Keep the open end free.
export const nikeFaces=[
  {side:'west',origin:[0,-.20,-6.64],yaw:Math.PI,length:11.2,
    groups:['pair','single','seated','turn','pair','single','pair','turn']},
  {side:'north',origin:[5.74,-.20,.125],yaw:Math.PI/2,length:13.25,
    groups:['single','pair','turn','bull','single','turn','seated','pair','single','turn']},
  {side:'south',origin:[-5.74,-.20,.125],yaw:-Math.PI/2,length:13.25,
    groups:['seated','single','turn','pair','bull','turn','single','pair','single','turn']},
];
const base=-.396;

function figure(m,source,x,y,h,yaw,lean,depth,mirror=1,skirts=false){
  const g=source.clone().rotateY(yaw);
  g.computeBoundingBox();
  const size=g.boundingBox.getSize(new T.Vector3());
  g.center().scale(h/size.y,h/size.y,depth/size.z);
  const p=g.attributes.position;
  // A shifting centre of gravity gives the free leg a different fall
  // without rotating the bearing foot off the carved ground line.
  for(let i=0;i<p.count;i++){
    const t=p.getY(i)/h+.5;
    p.setX(i,p.getX(i)+h*lean*(t*t*.55+.45*t));
  }
  g.computeVertexNormals();
  const normal=g.attributes.normal;
  for(let i=0;i<p.count;i++){
    const cut=T.MathUtils.smoothstep(-normal.getZ(i),.18,.73);
    const z=.023+depth/2+p.getZ(i);
    const f=skirts ? T.MathUtils.smoothstep(p.getY(i)/h+.5,.55,.61) : 1;
    p.setZ(i,.007+(z-.007)*(1-cut)*f);
  }
  g.computeVertexNormals();
  m.push().translate(x,y,0).scale(mirror,1,1);
  m.push().translate(0,h/2,0).merge(g).pop();
  if(skirts){
    chiton(m,h,yaw,lean);
    // Gather the hair at the nape and turn it with the head.
    const shift=h*(lean*.91+.011*Math.sin(yaw)),hair=new T.SphereGeometry(1,8,5);
    m.push().translate(shift,h*.937,.092).rotateY(yaw);
    m.push().translate(0,h*.011,-.030).scale(.039,.032,.037).merge(hair).pop();
    m.push().translate(0,-.009,.024).rotateX(-.28).scale(.008,.014,.013).merge(hair).pop();
    m.pop();
  }
  m.pop();
}

// Carve a shallow fan of drapery trailing the moving foot. At the hip
// the flutes turn under the diagonal overlap of the upper garment.
function chiton(m,h,yaw,lean){
  const w=h*(.10+.033*Math.cos(yaw));
  const rows=9,cols=24;
  const grid=[];
  const fractions=[0,.05,.19,.37,.54,.71,.87,.94,.966,1];
  for(let j=0;j<=rows;j++){
    const row=[],v=fractions[j];
    const r=1+.33*(1-v)**3+.075*Math.sin(4*v);
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1,curve=Math.cos(u*1.57),arc=Math.sin(v*3.14);
      const t=v*(.60-.043*u+.019*curve)+(1-v)*(-.008+.011*u*u);
      const a=5.8*Math.PI*(u+.035*arc);
      const x=w*(r*Math.sin(u*1.57)-.45*(1-v)**3+.16*arc)+h*lean*t;
      const z=.010+curve*(.113+.009*arc+.012*Math.sin(a)+.005*Math.sin(3*a+.15)+
        (j===8?.015:j===9?-.019:0));
      row.push(m.v(x,t*h,z,u,.005,curve));
    }
    grid.push(row);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
    m.q(grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]);
}

function curve(m,points,r){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  // Key the underside of every raised line into the marble.
  const tube=new T.TubeGeometry(path,points.length*2,r,7);
  const p=tube.attributes.position,n=tube.attributes.normal;
  for(let i=0;i<p.count;i++)if(n.getZ(i)<-.2)p.setZ(i,.010);
  tube.computeVertexNormals();
  m.merge(tube);
}

// Model the overlap of each flight feather in shallow relief. The
// raised shoulder bows into a thinner trailing edge towards the tip.
function wing(m,x,y,span,lift){
  m.push().translate(x,y,0).scale(span,1,1);
  for(let j=0;j<9;j++){
    const s=j/8;
    function point(i,v){
      const t=i/6,arc=Math.sin(t*Math.PI),middle=v===1;
      return [t*(1-.27*s),
        lift*t+.102*arc-s*(.032+.29*t)+(v-1)*(.012+.022*arc),
        middle ? .064+.012*arc-.05*t**5 : .013];
    }
    for(let i=0;i<6;i++)for(let v=0;v<2;v++)
      m.quadP(point(i,v),point(i+1,v),point(i+1,v+1),point(i,v+1));
  }
  m.pop();
}

// Mirror the two compositions. The silhouettes and the positions of
// the hooves are conjectural. The painted ropes have been omitted.
function bull(m,mirror){
  m.push().scale(mirror,1,1);
  const ribs=[[-.31,.29,.052],[-.265,.30,.105],[-.16,.30,.125],
    [-.045,.32,.153],[.08,.35,.146],[.16,.379,.118],[.217,.425,.081],
    [.27,.46,.077],[.325,.41,.056],[.37,.385,.034]];
  function pt(i,j){
    const [x,y,r]=ribs[i],a=Math.PI*j/10;
    return [x,base+y-r*Math.cos(a),.014+r*.73*Math.sin(a)];
  }
  for(let i=1;i<ribs.length;i++)for(let j=0;j<10;j++)
    m.quadP(pt(i-1,j),pt(i,j),pt(i,j+1),pt(i-1,j+1));
  for(const i of [0,ribs.length-1])for(let j=0;j<10;j++){
    const [x,y]=ribs[i],a=i===0?1:0;
    m.triP([x,base+y,.014],pt(i,j+a),pt(i,j+1-a));
  }
  const line=(pts,r,z)=>curve(m,pts.map(([x,y])=>[x,base+y,z]),r);
  line([[-.245,.28],[-.273,.143],[-.263,.034],[-.235,.015]],.025,.042);
  line([[-.177,.265],[-.143,.15],[-.112,.034],[-.083,.016]],.022,.027);
  line([[.101,.31],[.224,.214],[.192,.108],[.21,.08]],.026,.065);
  line([[.042,.29],[.132,.18],[.105,.073],[.120,.046]],.024,.038);
  line([[-.278,.34],[-.332,.21],[-.347,.091],[-.37,.071]],.009,.032);
  line([[.3,.50],[.28,.552],[.31,.604]],.011,.049);
  line([[.24,.49],[.205,.542],[.224,.586]],.013,.078);
  // Temple, ear, nostril and almond-shaped eye in low relief.
  const stone=new T.SphereGeometry(1,10,6);
  for(const [x,y,z,w,h,d,a] of [
    [.266,.46,.036,.071,.074,.044,-.46],[.246,.492,.087,.042,.016,.015,.48],
    [.300,.451,.078,.014,.009,.008,-.34],[.359,.381,.038,.021,.017,.009,-.58],
    [-.369,.081,.027,.009,.031,.013,-.22],
  ])m.push().translate(x,base+y,z).rotateZ(a).scale(w,h,d).merge(stone).pop();
  m.pop();
}

export function nikeRelief(figures){
  const m=new MeshBuilder();
  const cols=[];
  const paint=(rgb)=>{
    while(cols.length<m.count*3)cols.push(rgb[0],rgb[1],rgb[2]);
  };
  // Interpretive Classical polychromy palette (ca. 410 BCE, Acropolis Museum
  // records Ακρ. 972 & 7098; Carpenter 1929; Brouskari 1974):
  // faded Egyptian-blue slab ground so carved winged Nikai read crisply from
  // the ramp below; warm Pentelic ivory flesh & chitons; golden-ochre wings;
  // madder-red fillet trim; russet-ochre sacrificial bulls.
  const slabBlue=[0.24,0.36,0.52];
  const ledgeStone=[0.84,0.77,0.65];
  const corniceRed=[0.66,0.28,0.22];
  const nikeIvory=[0.93,0.85,0.70];
  const nikeOchre=[0.86,0.67,0.38];
  const bullCoat=[0.70,0.50,0.34];

  for(const [k,{origin,yaw,length,groups}] of nikeFaces.entries()){
    m.push().translate(...origin).rotateY(yaw);
    const w=length/groups.length;
    for(const [i,theme] of groups.entries()){
      const x=w*(i+.5)-length*.5;
      m.push().translate(x,0,0);
      // Each slab shares a ground line and its full-height vertical
      // joints run up to the sockets of the existing railing.
      boxC(m,0,.045,.006,w-.003,.934,.026,.005); paint(slabBlue);
      boxC(m,0,base-.012,.035,w-.003,.043,.101,.006); paint(ledgeStone);
      boxC(m,0,.488,.015,w-.003,.048,.064,.005); paint(corniceRed);
      if(!figures){m.pop();continue;}
      const phase=i*1.887+k*2.42;
      const u=Math.sin(phase),v=Math.cos(phase);
      const draped=(x,sign,h,span,lift,lean=.067,turn=1.04)=>{
        const shoulder=x+sign*lean*h*.68;
        wing(m,shoulder,base+h*.691,-sign*span,lift); paint(nikeOchre);
        figure(m,figures[3],x,base,h,turn,lean,.125,sign,true); paint(nikeIvory);
      };
      if(theme==='bull'){
        const sign=k===1?1:-1;
        draped(-sign*.442,sign,.774,.205,.209,.144,1.42);
        draped(sign*.482,-sign,.838,.179,.213,.059,.86);
        bull(m,sign); paint(bullCoat);
      }else if(theme==='seated'){
        const sign=k===2?1:-1;
        boxC(m,-sign*.314,base+.126,.028,.23,.254,.071,.014); paint(ledgeStone);
        figure(m,figures[2],-sign*.269,base,.67,1.18,.023,.137,sign); paint(nikeOchre);
        draped(sign*.25,-sign,.829,.358,.212,-.027,.94);
      }else if(theme==='pair'){
        draped(-.249,1,.787+.038*u,.34+.014*u,.204,.08+.059*v,1.18+.35*v);
        draped(.261,-1,.812-.04*v,.32,.17+.043*v,.081+.093*u,.88+.55*u);
      }else{
        const sign=(i+k)%2?1:-1;
        const h=.818+.036*u;
        if(theme==='turn'){
          wing(m,-sign*.014,base+h*.70,sign*.392,.161); paint(nikeOchre);
          draped(0,sign,h,.565,.24,-.051+.102*v,.12+.32*u);
        }else draped(sign*.067,sign,h,.57,.213,.152*u,1.34+.31*v);
      }
      m.pop();
    }
    m.pop();
  }
  const g=m.geometry();
  g.deleteAttribute('aux');
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  g.computeVertexNormals();
  ensureStoneUV(g);
  g.computeBoundingBox();
  return g;
}

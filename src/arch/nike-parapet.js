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
    groups:['pair','single','pair','turn','pair','single','turn','seated']},
  {side:'north',origin:[5.74,-.20,.125],yaw:Math.PI/2,length:13.25,
    groups:['single','pair','turn','bull','single','turn','seated','pair','single','turn']},
  {side:'south',origin:[-5.74,-.20,.125],yaw:-Math.PI/2,length:13.25,
    groups:['seated','single','turn','pair','bull','turn','single','pair','single','turn']},
];
const base=-.396;

function figure(m,source,x,y,h,yaw,lean,depth,mirror=1){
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
    p.setZ(i,z-cut*(z-.007));
  }
  g.computeVertexNormals();
  m.push().translate(x,y+h/2,0).scale(mirror,1,1).merge(g).pop();
}

function curve(m,points,r){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  m.merge(new T.TubeGeometry(path,points.length*2,r,6));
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
        (middle ? .061 : .030)+.012*arc-.014*t];
    }
    for(let i=0;i<6;i++)for(let v=0;v<2;v++)
      m.quadP(point(i,v),point(i+1,v),point(i+1,v+1),point(i,v+1));
  }
  m.pop();
}

// The north slab has the animal facing the opposite way from the south.
// The drawn line and the positions of the four hooves are conjectural.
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
  m.pop();
}

export function nikeRelief(figures){
  const m=new MeshBuilder();
  for(const [k,{origin,yaw,length,groups}] of nikeFaces.entries()){
    m.push().translate(...origin).rotateY(yaw);
    const w=length/groups.length;
    for(const [i,theme] of groups.entries()){
      const x=w*(i+.5)-length*.5;
      m.push().translate(x,0,0);
      // Each slab shares a ground line and its full-height vertical
      // joints run up to the sockets of the existing railing.
      boxC(m,0,.045,.006,w-.003,.934,.026,.005);
      boxC(m,0,base-.012,.035,w-.003,.043,.101,.006);
      boxC(m,0,.488,.015,w-.003,.048,.064,.005);
      if(!figures){m.pop();continue;}
      const phase=i*1.887+k*2.42;
      const u=Math.sin(phase),v=Math.cos(phase);
      const draped=(x,sign,h,span,lift,lean=.067,turn=1.04)=>{
        const shoulder=x+sign*lean*h*.68;
        wing(m,shoulder,base+h*.766,-sign*span,lift);
        figure(m,figures[3],x,base,h,turn,lean,.125,sign);
      };
      if(theme==='bull'){
        const sign=k===1?-1:1;
        draped(-sign*.442,sign,.774,.205,.209,.144,1.42);
        draped(sign*.456,-sign,.838,.196,.213,.093,.86);
        bull(m,sign);
      }else if(theme==='seated'){
        const sign=k===2?1:-1;
        boxC(m,-sign*.314,base+.126,.028,.23,.254,.071,.014);
        figure(m,figures[2],-sign*.269,base,.67,1.18,.023,.137,sign);
        draped(sign*.25,-sign,.829,.358,.212,-.027,.94);
      }else if(theme==='pair'){
        draped(-.249,1,.787+.038*u,.34+.014*u,.204,.08+.059*v,1.18+.35*v);
        draped(.261,-1,.812-.04*v,.32,.17+.043*v,.081+.093*u,.88+.55*u);
      }else{
        const sign=(i+k)%2?1:-1;
        const h=.818+.036*u;
        if(theme==='turn'){
          wing(m,-sign*.014,base+h*.755,sign*.392,.161);
          draped(0,sign,h,.565,.24,-.051+.102*v,.12+.32*u);
        }else draped(sign*.067,sign,h,.57,.213,.152*u,1.34+.31*v);
      }
      m.pop();
    }
    m.pop();
  }
  const g=m.geometry();
  g.deleteAttribute('aux');
  ensureStoneUV(g);
  g.computeBoundingBox();
  return g;
}

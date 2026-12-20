// The Demostrate fragment (BM 1816,0610.275) preserves a 43.18 cm body
// diameter. Its relief shows two standing women and two attendants.
// The seated pair here is an anonymous farewell, not that scene. The
// profile, total height, offerings and exact setting are conjectural.
// https://www.britishmuseum.org/collection/object/G_1816-0610-275
// https://www.atticinscriptions.com/inscription/ConzeGrabreliefs/ii-905
import {CatmullRomCurve3,Vector3} from 'three';
import {MeshBuilder,box,lathe,tube} from './geom.js';
import {graveRelief} from '../city/kerameikos-reliefs.js';
import {mulberry32} from '../core/rng.js';

const sill=.478;
const rows=[
  [.144,0],[.149,.005],[.149,.022],[.144,.027],[.119,.041],
  [.103,.055],[.097,.068],[.092,.082],[.092,.096],
  [.104,.121],[.126,.186],[.152,.287],[.171,.384],
  [.187,.51],[.203,.685],[.213,.841],[.2159,.94],[.214,.978],
  [.209,.994],[.194,1.011],[.154,1.034],[.093,1.058],
  [.072,1.073],[.066,1.086],[.067,1.095],[.065,1.10],
  [.059,1.104],[.055,1.126],[.052,1.26],[.055,1.323],
  [.063,1.351],[.081,1.374],[.114,1.396],[.121,1.406],[.128,1.493],
  [.126,1.50],[.091,1.50],[.074,1.488],[.058,1.45],[.043,1.395],
  [.023,1.385],
];

function radius(y){
  const i=rows.findIndex(([,h])=>h>=y);
  const [a,b]=rows[i-1],[c,d]=rows[i];
  return a+(c-a)*(y-b)/(d-b);
}

function bottle(){
  const m=new MeshBuilder();
  for(const [w,a,b] of [[.35,0,.158],[.287,.158,.398],[.311,.398,sill]]){
    box(m,[-w,a,-w],[w,b,w],.005);
  }
  m.translate(0,sill,0);
  lathe(m,rows,48,{capTop:true,capBottom:true});
  const handle=new CatmullRomCurve3([
    [.04,1.308,0],[.08,1.31,0],[.147,1.311,0],[.192,1.285,0],
    [.209,1.216,0],[.204,1.112,0],[.179,1.043,0],[.157,1.011,0],
  ].map(p=>new Vector3(...p)));
  tube(m,(t,p)=>handle.getPoint(t).toArray(p),t=>.017+.008*(2*t-1)**6,22,10);

  // Carry the whole farewell around the turn of the stone. Each
  // pleat and the edges of the clasp return into the sloping body.
  const group=graveRelief(false);
  const p=group.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=.445+.328*p.getY(i),a=1.92*p.getX(i);
    const r=radius(y)+.169*p.getZ(i)-.0003;
    p.setXYZ(i,r*Math.sin(a),y,r*Math.cos(a));
  }
  group.computeVertexNormals();
  m.merge(group);
  return m.geometry();
}

function fillet(){
  const m=new MeshBuilder();
  m.translate(0,sill,0);
  lathe(m,[[.06,1.105],[.062,1.11],[.058,1.136],[.054,1.14]],32);
  // A narrow binding at the knot. Each loose end takes a different
  // path over the shoulder, falling clear of the carved figures.
  for(const sign of [-1,1]){
    const path=[
      [1.132,.058,.08],[1.117,.067,.17],[1.087,.078,.36],
      [1.063,.11,.63],[1.036,.164,.78],[1.016,.197,.82],
      [.997,.219,.86],[.975,.225,.87],[.928,.226,.873],
      [.866,.226,.89],[.814,.23,.91],[.777+sign*.03,.222,.893],
    ];
    const edge=(i,j)=>{
      const [y,r,a]=path[i];
      const rot=sign*(a+j*.016/r)+.057;
      const fluting=(1-j*j)*.002+.002*j*Math.sin(i);
      return [(r+fluting)*Math.sin(rot),y,(r+fluting)*Math.cos(rot)];
    };
    for(let i=0;i<path.length-1;i++)for(const j of [-1,0]){
      m.quadP(edge(i,j),edge(i+1,j),edge(i+1,j+1),edge(i,j+1));
    }
  }
  return m.geometry();
}

function wreath(){
  const m=new MeshBuilder(),rand=mulberry32(406275);
  m.translate(0,sill,0);
  // The bound branch bears on the marble beside the foot.
  lathe(m,[[.181,.008],[.185,0],[.19,0],[.194,.008],[.19,.013],
    [.185,.013],[.181,.008]],36);
  for(let i=0;i<36;i++){
    const a=2*Math.PI*i/36;
    for(const sign of [-1,1]){
      m.push().rotateY(a).translate(0,.009,.187);
      m.rotateY(-sign*(.31+.41*rand())).rotateZ(.09+.43*rand());
      const length=.042+rand()*.023,w=.008+.005*rand();
      const origin=[0,0,0],ridge=[.46*length,.004,0],tip=[length,-.002,0];
      for(const j of [-1,1]){
        const edge=[.47*length,.001,j*w];
        m.triP(origin,edge,ridge);
        m.triP(ridge,edge,tip);
      }
      m.pop();
    }
  }
  return m.geometry();
}

export function funeraryLekythos(){
  return {marble:bottle(),wreath:wreath(),ribbon:fillet()};
}

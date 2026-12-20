// Offline comparison meshes. No renderer in the 406 scene imports these.
// Burnouf, Notice pour le plan d'Athènes antique, pp. 74–78, figs 1–7.
// https://athenswesternhills.org/wp-content/uploads/Burnouf_text-73-100.pdf
import {Group} from 'three/webgpu';
import {MeshBuilder,boxC} from '../src/arch/geom.js';
import {paint,paintedMesh} from '../src/city/household-objects.js';
import {mulberry32} from '../src/core/rng.js';

// Relative coordinates of selected corners, turns and non-joining ends.
// Units in the first two diagrams are arbitrary. No metrical control is
// supplied in these woodcuts. Graves are deliberately omitted.
export const rockPlans=[
  {id:'burnouf7',label:'Four tombs • residential cuttings',
    bed:[[-4.85,-4.85],[3.56,-4.85],[4.6,-3.5],[4.61,4.36],[2.1,4.49],[-4.7,4.54]],
    edges:[
      [[-4,2],[-4,-4],[3,-4],[3,-1.12]],
      [[-4,-1.55],[-1.57,-1.55],[-1.57,-4]],
      [[-1.18,-4],[-1.18,-1.55],[1.75,-1.55],[1.75,-4]],
      [[-3.92,-1.19],[-1.62,-1.19],[-1.62,1.92],[-3.9,1.92]],
      [[-.84,-1.19],[-1.21,-1.19],[-1.21,1.9],[-.53,1.9]],
      [[.29,1.9],[.94,1.9],[.94,3.7],[-1.66,3.7]],
      [[-3.9,2.27],[-1.81,2.27],[-1.81,3.58]],
      [[1.53,-1.18],[2.1,-1.18],[2.1,-2.1]],
      [[3.3,-2.03],[3.87,-2.03],[3.87,3.74],[1.39,3.74],[1.39,1.94]],
      [[3.87,1.52],[2.08,1.52],[2.08,-.53]],
      [[-.4,-1.19],[.72,-1.19],[.72,-.85]],
    ],steps:[[-3.62,2.81,0,5],[2.6,-3.17,Math.PI,4]],},
  {id:'burnouf8',label:'High corner-entry house',
    bed:[[-5,-3.78],[1,-4.1],[4.74,-3.44],[4.78,3.72],[-4.73,3.95]],
    edges:[
      [[-4.35,-2.76],[4.02,-2.76],[4.02,2.75],[-4.35,2.75],[-4.35,-1.18]],
      [[-4.35,-1.48],[.08,-1.48],[.08,-2.76]],
      [[-1.55,-1.11],[.08,-1.11],[.08,1.16],[-1.55,1.16],[-1.55,-1.11]],
      [[-3.59,-1.11],[-2.88,-1.11],[-2.88,.83]],
      [[-2.48,.91],[-2.48,1.97],[-4.04,1.97]],
      [[.52,-2.76],[.52,-.98],[1.66,-.98]],
      [[.52,-.63],[.52,-.27],[2.03,-.27],[2.03,-1.48],[4.02,-1.48]],
      [[.5,2.75],[.5,.23],[3.23,.23],[3.23,-.64]],
      [[2.45,-1.1],[3.64,-1.1],[3.64,.74],[2.71,.74]],
      [[-4.26,2.9],[-4.26,3.45],[-2.45,3.45]],
    ],steps:[[-3.89,-.54,Math.PI,5],[.84,-1.69,Math.PI,3]],},
];

const stone=0xb9ad94,floor=0xd0bf9f,cut=0x948971,shadow=0x504c41;
function rock(m,x,z,y,w,d,h,k=stone,gain=1){
  boxC(m,x,y+h/2,z,w,h,d,Math.min(.027,w*.1,d*.1,h*.1),paint(k,gain));
}
function segment(m,a,b,bottom,depth,h,k=stone,gain=1){
  const [x,z]=a,[u,v]=b;
  m.push().translate((x+u)*.5,0,(z+v)*.5).rotateY(Math.atan2(z-v,u-x));
  rock(m,0,0,bottom,Math.hypot(x-u,z-v)+.022,depth,h,k,gain);
  m.pop();
}
function mesh(m,id){
  const result=paintedMesh(m,id);
  result.name=id;result.userData.comparisonOnly=true;
  return result;
}
export function terrace(plan){
  const m=new MeshBuilder(),rng=mulberry32(102);
  for(const [i,a] of plan.bed.entries()){
    const b=plan.bed[(i+1)%plan.bed.length];
    const p=[...a],q=[...b];
    m.triP([0,0,0],[q[0],0,q[1]],[p[0],0,p[1]],paint(floor));
    m.quadP([a[0],0,a[1]],[b[0],0,b[1]],[b[0],-.53,b[1]],[a[0],-.53,a[1]],paint(cut));
  }
  for(const path of plan.edges)for(let j=1;j<path.length;j++){
    segment(m,path[j-1],path[j],-.03,.195,.34+rng()*.31,stone,.87+.21*rng());
  }
  for(const [x,z,angle,n] of plan.steps){
    m.push().translate(x,0,z).rotateY(angle);
    for(let j=0;j<n;j++)rock(m,0,(j-n/2)*.218,-.021,.612,.228,.082+.071*(n-j),cut);
    m.pop();
  }
  return mesh(m,plan.id);
}

// Local +x runs from A toward C, +z towards the eastern openings.
// Cross walls end at a common illustrative section plane. The outer
// cliff, joists, upper floor, doors and roof are omitted.
export const rockDimensions={front:15,A:4.70,doorC:1.25,doorHeight:2,diameter:4.75};
export function rockChambers(){
  const m=new MeshBuilder(),d=rockDimensions;
  rock(m,0,1.13,-.62,d.front,6.45,.62,floor);
  const h=2.22;
  function strip(x,u,z,v,level=0,height=h){
    rock(m,(x+u)/2,(z+v)/2,level,u-x,v-z,height,stone,.985+.04*Math.cos(x+z));
  }
  // Left opening and the shallow threshold drain. Here we simplify
  // the slightly tapering room to parallel sides.
  strip(-7.5,-6.56,-2.12,3.92);
  strip(-6.56,-1.86,-2.12,-1.54);
  strip(-1.86,-1.21,-2.12,.39);strip(-1.86,-1.21,1.37,3.92);
  strip(-6.56,-4.8,3.39,3.92);strip(-3.56,-1.86,3.39,3.92);
  rock(m,-4.16,3.33,.001,.115,1.98,.012,shadow);
  // B terminates in a shallow niche. Separate the doorway to A from
  // the open passage into the third rock chamber.
  strip(-1.21,-.75,-2.12,-1.45);strip(.17,.46,-2.12,-1.45);
  strip(-.75,.17,-2.12,-1.96);strip(-.75,.17,-1.96,-1.45,0,.72);
  strip(-.75,.17,-1.96,-1.45,1.49,.73);
  strip(-1.21,-.97,3.41,3.92);strip(.22,.48,3.41,3.92);
  strip(.46,1.1,-2.12,-.44);strip(.46,1.1,.73,3.92);
  strip(1.1,2.51,-2.12,-1.46);strip(3.53,7.5,-2.12,-1.46);
  strip(6.12,7.5,-1.46,3.92);
  strip(1.1,3.12,3.38,3.92);strip(3.12+d.doorC,6.12,3.38,3.92);
  strip(3.12,3.12+d.doorC,3.38,3.92,d.doorHeight,.22);
  // A tall tapered rock interior beyond C. The 4.75 m bottom diameter
  // comes from Burnouf. The visible height and taper are illustrative.
  const r=d.diameter/2,cx=3.02,cz=-4.47;
  const at=(t,R,y)=>[cx+Math.sin(t)*R,y,cz+Math.cos(t)*R];
  const sections=64;
  for(let j=0;j<sections;j++){
    const a=2*Math.PI*j/sections,b=2*Math.PI*(j+1)/sections;
    m.triP([cx,0,cz],at(a,r,0),at(b,r,0),paint(floor));
    for(const [lo,hi,R,S] of [[-.62,0,r,r],[0,1.74,r,r-.23],[1.74,2.38,r-.23,r-.35]]){
      const t=paint(stone,.96+.025*Math.sin(j));
      if((j<2||j>=sections-2)&&lo===0)continue;
      if(hi>0)m.quadP(at(a,R,lo),at(a,S,hi),at(b,S,hi),at(b,R,lo),t);
      m.quadP(at(a,r+.42,lo),at(b,r+.42,lo),at(b,r+.42,hi),at(a,r+.42,hi),paint(cut));
      if(hi>2)m.quadP(at(a,S,hi),at(a,r+.42,hi),at(b,r+.42,hi),at(b,S,hi),t);
    }
  }
  rock(m,cx,-2.14,-.19,1.02,.58,.19,floor);
  for(const s of [-1,1])rock(m,cx+s*.6,-2.08,0,.2,.61,1.74);
  return mesh(m,'muses-section');
}

export function sectionPair(){
  const g=new Group();
  for(let j=0;j<2;j++){
    const obj=terrace(rockPlans[j]);
    obj.position.x=j?5.42:-5.42;
    g.add(obj);
  }
  return g;
}

// Antaiou / Petralona. Later fourth century, off map. Local x increases
// toward the southern end and +z runs out to the west. Dimensions after
// O. Dakoura-Vogiatzoglou (2017), pp. 101–104, figs 31–36.
export function antaioSection(){
  const m=new MeshBuilder(),rng=mulberry32(4341),marble=0xcac8c0,liner=0xb3aa98;
  const wide=x=>2.14+2.34*Math.sqrt(Math.max(0,1-(x/3.75)**2));
  const high=x=>1+1.07*Math.cos(x*Math.PI/7.5);
  // Section cut along an idealized oval. The two surfaces of the
  // channel converge behind the parapet. No roof is inferred.
  for(let j=0;j<100;j++){
    const a=(j/100-.5)*7.5,b=a+.075;
    const v=-wide(a),w=-wide(b);
    m.quadP([a,0,0],[b,0,0],[b,0,w],[a,0,v],paint(marble,.96+.08*rng()));
    m.quadP([a,0,v],[b,0,w],[b,high(b),w],[a,high(a),v],paint(liner,.96+.06*rng()));
    m.quadP([a,high(a),v],[b,high(b),w],[b,high(b),w-.38],[a,high(a),v-.38],paint(stone));
    m.quadP([b,-.4,w-.38],[a,-.4,v-.38],[a,high(a),v-.38],[b,high(b),w-.38],paint(cut));
    if(Math.abs(a)<1.4)segment(m,[a,v+.025],[b,w+.025],1.002,.09,.086,cut);
  }
  for(const x of [-.82,-.5,.5,.56]){
    const r=x<0?.033:.023;
    rock(m,x,-wide(x)+.079,1.06-r,2*r,.037,2*r,shadow);
  }
  // Two pillars. The northern one rests on the northern slab.
  for(const x of [-1.15,1.02]){
    const floor=x<0?.69:0;
    rock(m,x,-.4,floor,.48,.68,1.94-floor,stone);
  }
  for(const s of [-1,1]){
    rock(m,3.84*s,-1.02,-.44,.38,2.61,1.75,stone);
    rock(m,3.825*s,-.36,1.26,.414,.66,.93,stone);
  }
  const north=-2.28;
  rock(m,north,-.125,-.22,2.85,.25,.77,marble);
  for(const s of [-1,1]){
    rock(m,north+s*.80,-.125,.55,1.25,.25,.14,marble);
    m.push().translate(north+s*.086,.606,-.125).rotateZ(s*.62);
    rock(m,0,0,-.02,.22,.25,.04,marble);
    m.pop();
  }
  rock(m,1.44,-.125,-.22,4.58,.25,.91,marble,.93);
  // Interpolated spans of the three arch heads. Vary the springing
  // heights, keeping the surviving piers deliberately unequal.
  for(const [x,u,h] of [[-3.7,-1.36,1.93],[-.94,.83,1.84],[1.21,3.7,2.04]]){
    function end(i){
      const t=i/24;
      return [x+(u-x)*t,h-.53*(1-Math.sin(t*Math.PI))];
    }
    for(let j=0;j<24;j++){
      const [a,y]=end(j),[b,q]=end(j+1);
      const p=paint(stone);
      m.quadP([a,y,-.04],[b,q,-.04],[b,2.19,-.04],[a,2.19,-.04],p);
      m.quadP([a,2.19,-.04],[b,2.19,-.04],[b,2.19,-.68],[a,2.19,-.68],p);
      m.quadP([b,q,-.68],[a,y,-.68],[a,2.19,-.68],[b,2.19,-.68],p);
    }
  }
  for(const x of [-1.15,1.02])rock(m,x,-.36,1.27,.543,.66,.92,stone);
  // Four percent fall towards the open western side.
  m.push().rotateX(Math.atan(.04));
  rock(m,0,2.5,-.39,7.5,5,.251,cut);
  for(let j=0;j<8;j++){
    let a=-3.75;
    while(a<3.74){
      let b=a+.62+rng()*.57;
      if(b>3.33)b=3.75;
      rock(m,(a+b)/2,(j+.5)*.625,-.147,b-a-.013,.613,.145,marble,.76+.17*rng());
      a=b;
    }
  }
  m.pop();
  return mesh(m,'antaiou-later-fountain');
}

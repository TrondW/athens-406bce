// Four long rows of stone seats on the lower slope of Kolonos Agoraios, below
// the Hephaisteion, laid about the middle of the fifth century.
// H. A. Thompson, "Buildings on the West Side of the Agora", Hesperia 6 (1937),
// pp. 218-220, 223, fig. 126; Agora XIV (1972), p. 71, pls. 5, 68a.
// Attested: soft grey poros; blocks of random length, 0.965 to 2.275 m, mostly
// 0.59 m wide (0.56 to 0.74) and 0.33 to 0.50 m thick; smooth faces showing
// 0.25 to 0.30 m; close joints; rows 1.55 to 1.60 m from centre to centre, the
// top of each level with the foot of the row above; never more than four rows;
// in line with the east front of the temple. Thompson has the councillors
// watch the Panathenaic procession from here.
// Position from Agora XIV, pl. 5, fitted to the temple and the council houses,
// with the south end short of the old hall's corner (Thompson: about 4 m). The
// plan and the text agree within a metre. The length of 38.5 m is measured on
// that plan; the text gives "approximately 40".
// The builders of the Stoa of Zeus broke up much of the lowest row. How much is
// not recorded: the 9 m missing at its north end is ours. So are the single
// blocks, the slight fall along the rows and the earth between them.
// Left out: the undated cutting in the rock behind the top row (p. 220).
import {declareFinish} from '../materials/finish.js';
import {Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {MeshBuilder,boxC} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {bearingToRotY} from '../geo/enu.js';
import {mulberry32} from '../core/rng.js';

const LENGTH=38.5,LOST=9;
// Row 0 is the lowest. South ends lie on the plan of the excavation.
export const seats={rows:4,spacing:1.575,depth:.59,show:.275,length:LENGTH,
  south:[-418.19,-423.65],to:row=>row?LENGTH:LENGTH-LOST};

export function seatFrame({bearingDeg}){
  // Along the rows, north: the line of the temple's east front.
  const a=bearingToRotY(bearingDeg),front=[Math.sin(a),Math.cos(a)];
  let north=[front[1],-front[0]];
  if(north[1]>0)north=[-north[0],-north[1]];
  const up=[north[1],-north[0]],[x0,z0]=seats.south;
  return {north,up,
    at:(s,e)=>[x0+north[0]*s+up[0]*e,z0+north[1]*s+up[1]*e],
    local:(x,z)=>[(x-x0)*north[0]+(z-z0)*north[1],(x-x0)*up[0]+(z-z0)*up[1]]};
}

// Distance outside the four rows, negative among them.
export function seatDistance(frame,x,z){
  const [s,e]=frame.local(x,z),h=seats.depth/2;
  const u=Math.max(-s,s-LENGTH),v=Math.max(-h-e,e-(seats.rows-1)*seats.spacing-h);
  return Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v));
}

// The top of a row. The rows fall gently with the foot of the hill.
export function seatLevels(ground,frame){
  let n=0,a=0,b=0,c=0,d=0;
  for(let s=0;s<=LENGTH;s+=.5){
    const y=ground(...frame.at(s,-.5));
    n++;a+=s;b+=s*s;c+=y;d+=s*y;
  }
  const fall=(n*d-a*c)/(n*b-a*a),base=(c-fall*a)/n;
  return (row,s)=>base+fall*s+(row+1)*seats.show;
}

export function buildKolonosBenches(ground,stone,site){
  const frame=seatFrame(site),top=seatLevels(ground,frame),random=mulberry32(40621);
  const {spacing,depth,rows}=seats,group=new Group(),poros=new MeshBuilder(),earth=new MeshBuilder();
  group.name='Kolonos:councillors-benches';
  const yaw=Math.atan2(-frame.north[1],frame.north[0]);
  for(let row=0;row<rows;row++){
    const end=seats.to(row);
    for(let s=0;s<end-.01;){
      let w=.965+random()*1.31;
      if(end-s-w<.97)w=end-s>2.275?(end-s)/2:end-s;
      const thick=.33+random()*.17,d=random()<.8?depth:.56+random()*.18;
      const [x,z]=frame.at(s+w/2,row*spacing+(d-depth)/2),y=top(row,s+w/2);
      poros.push().translate(x,y,z).rotateY(yaw).rotateZ(Math.atan2(top(row,s+w)-top(row,s),w));
      // Wear has rounded the soft edges.
      boxC(poros,0,-thick/2,0,w-.003,thick,d,.014,[.94+random()*.12,0,0,0]);
      poros.pop();
      s+=w;
    }
  }
  // Trodden earth, level with each seat, up to the face of the next row. At the
  // ends it runs out to the slope.
  const point=(s,e,y)=>{const [x,z]=frame.at(s,e);return [x,y,z]};
  const strip=(e0,e1,y0,y1,from,to)=>{
    for(let s=from;s<to-.01;){
      const n=Math.min(to,s+1.6);
      quad(earth,point(s,e0,y0(s)),point(n,e0,y0(n)),point(n,e1,y1(n)),point(s,e1,y1(s)));
      s=n;
    }
  };
  const low=(s,e)=>ground(...frame.at(s,e))-.05;
  for(let row=0;row<rows;row++){
    const e0=row*spacing+depth/2-.02,e1=row<rows-1?(row+1)*spacing-depth/2+.03:row*spacing+depth/2+1.7;
    const y=s=>top(row,s)-.012,far=row<rows-1?y:s=>Math.max(low(s,e1),y(s)-.5);
    strip(e0,e1,y,far,0,LENGTH);
    // Close the cut edge of each tread.
    for(const s of [0,LENGTH])wallQuad(earth,point(s,e0,y(s)),point(s,e1,far(s)),.9);
  }
  // Past both ends the earth banks up against the last blocks and runs out.
  // Its inner edge follows the treads and climbs over the end of each block.
  const last=(rows-1)*spacing+depth/2,back=last+1.7;
  const crest=(s,e)=>{
    if(e<=-depth/2)return top(0,s)-seats.show-.02+(e+depth/2)*.4;
    const row=Math.min(rows-1,Math.floor((e+depth/2)/spacing)),y=top(row,s)-.012;
    const t=Math.min(1,(e+depth/2-row*spacing)/depth);
    if(e>last)return y+(Math.max(low(s,back),y-.5)-y)*Math.min(1,(e-last)/1.7);
    return y-seats.show*(1-t);
  };
  const cuts=[...Array.from({length:rows},(_,r)=>[r*spacing-depth/2,r*spacing,r*spacing+depth/2,r*spacing+depth/2+.5]).flat(),back,back+.5];
  for(const [s,dir] of [[0,-1],[LENGTH,1]]){
    const list=dir>0?[-1.86,-1.34,-.82,...cuts]:[-.82,...cuts];
    for(let i=1;i<list.length;i++){
      const a=list[i-1],b=list[i],out=e=>s+dir*(1.9+.35*Math.sin(e*2.1)+.2*Math.sin(e*4.7));
      const y=e=>Math.max(crest(s,e),low(s,e)-.1),foot=e=>low(out(e),e)-.12,mid=e=>s+dir*.45;
      // A short level shoulder, then the slope.
      const rim=e=>Math.max(low(mid(e),e)-.02,y(e)-.05);
      quad(earth,point(s-dir*.05,a,y(a)),point(s-dir*.05,b,y(b)),point(mid(b),b,rim(b)),point(mid(a),a,rim(a)));
      quad(earth,point(mid(a),a,rim(a)),point(mid(b),b,rim(b)),point(out(b),b,foot(b)),point(out(a),a,foot(a)));
    }
  }
  // Where the lowest row is gone its bed has slumped.
  const gone=seats.to(0);
  const edge=s=>-depth/2-1.1-.35*Math.sin(s*1.9)-.2*Math.sin(s*4.3+1);
  for(let s=gone-.6;s<LENGTH-.01;s+=.5){
    const n=Math.min(LENGTH,s+.5),fade=u=>Math.max(0,(u-LENGTH+3)/3)*.26,lip=u=>top(0,Math.max(gone,u))-.012-fade(u);
    quad(earth,point(s,edge(s),low(s,edge(s))-.12),point(n,edge(n),low(n,edge(n))-.12),point(n,depth/2+.02,lip(n)),point(s,depth/2+.02,lip(s)));
  }
  const soil=declareFinish(new MeshStandardMaterial({name:'quarter-beaten-earth',color:0xc3a27e,roughness:.92}),{kind:'earth'});
  for(const [name,builder,material] of [['stone',poros,stone],['earth',earth,soil]]){
    const geo=builder.geometry();
    ensureStoneUV(geo);
    const mesh=new Mesh(geo,material);
    mesh.name='Kolonos:benches:'+name;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.noMerge=mesh.userData.walkable=true;
    group.add(mesh);
  }
  group.userData.archaeology={id:'kolonos-benches',placement:'fitted',
    source:'Thompson, Hesperia 6 (1937) pp. 218-220; Agora XIV p. 71, pl. 5',
    conjecture:'length lost from the lowest row, single blocks, fall along the rows'};
  return group;
}

// An upright face hanging `drop` below the edge from a to b, seen from both sides.
function wallQuad(mb,a,b,drop){
  const p=[a[0],a[1]-drop,a[2]],q=[b[0],b[1]-drop,b[2]];
  mb.quadP(p,q,b,a,[.9,0,0,0]);mb.quadP(q,p,a,b,[.9,0,0,0]);
}

// Wind upward whichever way the corners are given.
function quad(mb,a,b,c,d){
  const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  if(up>0)mb.quadP(a,b,c,d,[1,0,0,0]);else mb.quadP(d,c,b,a,[1,0,0,0]);
}

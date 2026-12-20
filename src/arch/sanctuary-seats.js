// A scenic stone exedra. All three runs meet the same ten radial joints.
// Small recesses at the joints keep the backs opaque without overlapping
// tangent slabs. Profile and mouldings are interpretive.
import {ShapeUtils,Vector2,Float32BufferAttribute} from 'three';
import {MeshBuilder,triOut} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {exedraArc,exedraSegments} from '../world/summit-votives.js';

// Face the assembly, keeping both ends clear of the well and the tripods.
export const theatreExedra={pos:[92.5,154.3],rot:Math.PI+.24,r:3.1};

// Radial offset, height and diffuse return. The plinth has a second
// foot ledge below the main step, visible only at the downhill end.
const base=[
  [-1.089,-1.535,.52],[.53,-1.535,.5],[.53,.154,.72],
  [.51,.179,.82],[.51,.202,.8],[.495,.215,.93],
  [-.924,.215,.91],[-.941,.198,.87],[-.941,.055,.71],
  [-1.076,.055,.8],[-1.089,.038,.75],
];
const seat=[
  [-.535,.215,.66],[.293,.215,.69],[.293,.28,.82],[.267,.296,.89],
  [.267,1.354,.88],[.254,1.37,.69],[-.01,1.37,.74],
  [-.059,.797,.92],[-.084,.699,.81],[-.122,.66,.84],
  [-.595,.66,.98],[-.615,.651,1],[-.622,.63,.95],[-.622,.56,.84],
  [-.59,.54,.77],[-.524,.519,.65],[-.511,.486,.7],[-.511,.284,.88],[-.535,.269,.77],
];
const coping=[
  [-.068,1.37,.69],[.298,1.37,.7],[.313,1.394,.87],[.354,1.404,.88],
  [.362,1.415,.85],[.362,1.507,.96],[.349,1.52,1],
  [-.106,1.52,.98],[-.118,1.508,.93],[-.118,1.424,.92],[-.079,1.396,.8],
];
const arm=[
  [-.586,.66,.76],[-.122,.66,.81],[-.084,.699,.81],[-.059,.797,.84],
  [-.059+.049*(1.142-.797)/(1.37-.797),1.142,.82],
  [-.082,1.121,.88],[-.182,1.014,.94],[-.29,.952,.97],
  [-.511,.938,1],[-.559,.919,.98],[-.586,.875,.87],
];

export function exedraGeometry(radius){
  const pitch=exedraArc/exedraSegments;
  const setback=.009/radius;
  function course(profile,armrests=false){
    const m=new MeshBuilder(),colours=[];
    const closed=ShapeUtils.triangulateShape(profile.map(([r,h])=>new Vector2(r,h)),[]);
    function cross(angle,joint){
      return profile.map(([u,h])=>{
        const r=radius+u*(joint?.993:1);
        return [r*Math.sin(angle),h-(joint?.004:0),-r*Math.cos(angle)];
      });
    }
    function paint(shade){
      while(colours.length<3*m.count)colours.push(shade,shade*.997,shade*.986);
    }
    function close(points,a,sign){
      for(const [i,j,k] of closed)triOut(m,points[i],points[j],points[k],
        [sign*Math.cos(a),0,sign*Math.sin(a)]);
      paint(.84);
    }
    for(let i=0;i<exedraSegments;i++){
      const left=i===0,right=i===exedraSegments-1;
      if(armrests&&!left&&!right)continue;
      const tone=.97+.048*Math.cos(i*5.79+radius*4);
      const a=(i-exedraSegments*.5)*pitch;
      const offsets=armrests
        ? left?[0,setback,pitch/3]:[pitch*2/3,pitch-setback,pitch]
        : [0,setback,pitch/3,pitch*2/3,pitch-setback,pitch];
      let from,previous;
      for(const d of offsets){
        const edge=d===0||d===pitch;
        const to=cross(a+d,edge);
        if(!from){
          if(left||armrests)close(to,a+d,-1);
        }else{
          for(let k=0;k<profile.length;k++){
            const j=(k+1)%profile.length;
            const cut=edge||d===setback;
            if(cut)m.quadP(from[k],from[j],to[j],to[k]);
            else{
              // Only round the arc. Retain sharp changes of plane at
              // mouldings and at the sloping cut at each end of a block.
              const dr=profile[j][0]-profile[k][0],dh=profile[j][1]-profile[k][1];
              const v=(p,t)=>m.v(...p,dh*Math.sin(t),-dr,-dh*Math.cos(t));
              m.q(v(from[k],previous),v(from[j],previous),v(to[j],a+d),v(to[k],a+d));
            }
            paint(tone*(cut?.63:1)*(profile[k][2]+profile[j][2])*.5);
          }
        }
        from=to;
        previous=a+d;
      }
      if(right||armrests)close(from,a+offsets.at(-1),1);
    }
    return {m,colours};
  }
  const cap=course(coping),sides=course(arm,true);
  cap.m.merge(sides.m);
  cap.colours.push(...sides.colours);
  return [course(base),course(seat),cap].map(({m,colours})=>{
    const g=m.geometry();
    ensureStoneUV(g);
    g.setAttribute('color',new Float32BufferAttribute(colours,3));
    return g;
  });
}

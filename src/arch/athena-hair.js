// A few long locks sweep forward from the gathered hair on Acropolis
// 1362. The surviving copies do not settle their number or length.
// https://www.theacropolismuseum.gr/en/statue-athena-parthenos
import {BufferAttribute,CatmullRomCurve3,MathUtils,Vector3} from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshBuilder,tube} from './geom.js';

// Control points in metres on the two different slopes of the drapery.
// Both roots enter the gathered hair and the tips return into the folds.
const paths = [
  [
    [-.12,7.77,-.43], [-.191,7.869,-.327], [-.277,7.819,-.194], [-.316,7.778,-.067],
    [-.238,7.738,.099], [-.226,7.623,.172], [-.297,7.544,.284], [-.314,7.442,.382],
    [-.259,7.347,.514], [-.216,7.205,.602], [-.26,7.08,.651], [-.32,6.986,.691],
    [-.3,6.878,.744], [-.219,6.819,.767], [-.188,6.847,.723],
  ],
  [
    [-.16,7.76,-.46], [-.285,7.836,-.388], [-.387,7.782,-.262], [-.392,7.728,-.137],
    [-.388,7.702,.043], [-.318,7.611,.193], [-.392,7.474,.29], [-.405,7.359,.358],
    [-.358,7.263,.47], [-.309,7.151,.589], [-.373,7.033,.636], [-.438,6.931,.681],
    [-.41,6.841,.709], [-.365,6.861,.71],
  ],
  [
    [.348,7.744,-.422], [.468,7.914,-.313], [.559,7.956,-.102], [.581,7.97,.038],
    [.55,7.845,.182], [.529,7.757,.255], [.549,7.629,.417], [.6,7.501,.552],
    [.563,7.342,.688], [.503,7.224,.749], [.459,7.093,.808], [.516,6.921,.914],
    [.552,6.831,.949], [.529,6.724,.977], [.469,6.68,.919],
  ],
  [
    [.392,7.72,-.42], [.561,7.889,-.306], [.649,7.97,-.154], [.676,7.963,.018],
    [.656,7.92,.128], [.628,7.787,.212], [.638,7.649,.378], [.694,7.573,.573],
    [.68,7.428,.695], [.622,7.277,.74], [.607,7.158,.782], [.641,7.047,.877],
    [.651,6.974,.989], [.667,6.892,1.013],
  ],
];

export function shoulderLocks(){
  const m=new MeshBuilder();
  for(const [i,path] of paths.entries()){
    const marks=path.map(p=>new Vector3(...p));
    const spline=new CatmullRomCurve3(marks),pt=new Vector3();
    const start=m.count, sides=5;
    tube(m,(t,out)=>{
      spline.getPoint(t,pt);
      if(t>.08&&t<.92){
        const mid=spline.getPoint(t-.038).lerp(spline.getPoint(t+.038),.5);
        pt.lerp(mid,.52);
      }
      pt.toArray(out);
    },t=>{
      const width=(i%2 ? .033 : .044)*(1+.117*Math.sin(19*t+.78*i));
      if(t===0)return .012;
      return t<.7?width:width*(1-.96*((t-.7)/.30)**1.18);
    },24,sides,{aux:t=>[.80+.065*Math.sin(27*t+.65*i),0,0,0]});
    const end=m.count-sides-1;
    for(let k=1;k<sides-1;k++){
      m.t(start,start+k+1,start+k);
      m.t(end,end+k,end+k+1);
    }
  }
  const g=m.geometry(),f=new Float32Array(2*m.count);
  for(let i=0;i<m.count;i++)f[2*i+1]=g.attributes.aux.getX(i);
  g.setAttribute('finish',new BufferAttribute(f,2));
  g.deleteAttribute('aux');
  // Weld the longitudinal seams left by the tube sweep.
  return mergeVertices(g);
}

// The scan’s original mask cuts across the turned cheek and the locks
// above the right eye. Follow the jaw in face coordinates, then blend
// back into the brow. Leave the tiny stone inlays and their shading intact.
const smooth=MathUtils.smoothstep;
export function refineIvory(geometry){
  const {position:p,finish:f}=geometry.attributes;
  let moved=false;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(x<-.3||x>.82||y<7.36||y>8.58||!f.getY(i))continue;
    const mask=f.getX(i);
    const depth=.315*x+.95*z,right=.95*x-.315*z;
    const neck=Math.min(y-7.470-.23*(x-.212)**2-.22*Math.max(0,.38-z),.344-Math.abs(x-.223),z+.174);
    const face=Math.min(depth-.273,right+.215,.473-right,y-7.996);
    const chin=Math.min(depth-.436,y-7.84,.39-Math.abs(right-.079));
    const skin=Math.min(Math.max(neck,face,chin),z+.172,.496-right, .264+right);
    const base=MathUtils.lerp(smooth(skin,-.014,.014),mask,smooth(y,8.39,8.475));
    const iv=Math.min(base,smooth(right,-.274,-.249));
    f.setX(i,iv);

    // High Classical Attic oval face refinement (inspired by Alan LeQuire's Nashville Athena):
    // gently slim the heavy Roman Giustiniani lower jaw corners, soften the protruding chin,
    // and brighten muddy shadow creases beneath the nose & across the lips.
    if(iv>.75&&y>7.86&&y<8.28&&depth>.42){
      const u0=.135, du=right-u0;
      // 1. Gentle jaw-corner slimming toward a serene classical Attic oval
      const jawY=Math.exp(-Math.pow((y-8.03)/.095,2));
      const jawW=smooth(Math.abs(du),.06,.24)*smooth(depth,.44,.64);
      const pullU=-du*.095*jawY*jawW;
      // 2. Soften the heavy forward lower chin & slightly lift chin underside
      const chinY=Math.exp(-Math.pow((y-7.955)/.065,2));
      const chinCenter=Math.exp(-Math.pow(du/.16,2))*smooth(depth,.58,.72);
      const tuckD=-.015*chinY*chinCenter;
      const liftY=.011*chinY*chinCenter;
      if(Math.abs(pullU)>1e-5||Math.abs(tuckD)>1e-5){
        p.setXYZ(i, x+.95*pullU+.315*tuckD, y+liftY, z-.315*pullU+.95*tuckD);
        moved=true;
      }
      // 3. Brighten dark smeared AO right beneath the nose & across the lip crease
      const lipAO=Math.exp(-Math.pow((y-8.11)/.11,2))*Math.exp(-Math.pow(du/.14,2))*smooth(depth,.62,.76);
      if(lipAO>.05){
        const curAO=f.getY(i);
        const cleanAO=Math.max(curAO, .76+.22*curAO);
        f.setY(i, MathUtils.lerp(curAO, cleanAO, lipAO*.85));
      }
    }
  }
  if(moved)geometry.computeVertexNormals();
}

// A conjectural bronze wreath and lyre for the fictional rehearsal.
// The pedestal faces the approach from the market, away from the route's
// positive local Z axis. Units in metres above the step datum.
import * as T from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const {sin,cos,PI}=Math;
const v=(x,y,z)=>new T.Vector3(x,y,z);
export function chorusRelief(stone,trim,bronze,gilt){
  const block=(x,y,z,w,h,d,r=.009)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z);
  const rail=(path,r,steps=16)=>new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>v(...a))),steps,r,8,false);
  // Recessed courses leave a small shadow line at the plinth and capital.
  for(const [y,w,h] of [[.601,1.485,.065],[.658,1.434,.034],[2.223,1.435,.044],[2.304,1.492,.065]]){
    trim(block(0,y,0,w,h,w));
  }
  for(let i=-5;i<=5;i++)for(const side of [-1,1]){
    trim(block(i*.133,2.263,.755*side,.072,.083,.092,.005));
    trim(block(.755*side,2.263,i*.133,.092,.083,.072,.005));
  }
  for(const side of [-1,1]) {
    for(const s of [-1,1]){
      stone(block(.642*s,.754,side*.642,.21,.125,.21));
      stone(block(.642*s,2.137,side*.642,.206,.1,.206));
    }
    trim(block(.457*side,1.462,-.705,.028,1.29,.028));
    trim(block(0,1.462+side*.64,-.705,.941,.03,.028));
  }
  // Each spray has a convex midrib. It lifts away from the face toward
  // the tips. Individual leaves alternate in size and angle.
  for(const dir of [-1,1]){
    const stem=t=>v(.349*dir*sin(t),1.448-.398*cos(t),-.739-.009*sin(t*4));
    bronze(rail(Array.from({length:21},(_,j)=>stem(-.21+j*.151).toArray()),.010,28));
    for(let i=0;i<17;i++){
      const a=.024+i*.15;
      const root=stem(a);
      for(const side of [-1,1]){
        const theta=a+side*(.65+.105*cos(i*4+side));
        const long=.088+.026*sin(i*.78)**2;
        const leaf=new T.SphereGeometry(1,8,6).scale(long*.5,.017+.004*cos(i*3),.006)
          .rotateZ(dir*theta).translate(root.x+.46*dir*long*cos(theta),root.y+.46*long*sin(theta),root.z-.004);
        if ((i+side)%4===0) gilt(leaf); else bronze(leaf);
      }
      if(i%3===1)gilt(new T.SphereGeometry(.014,8,6).translate(root.x,root.y,root.z-.012));
    }
    for(const a of [.51,1.56,2.47]){
      const p=stem(a);
      bronze(new T.CylinderGeometry(.009,.009,.06,8).rotateX(PI/2).translate(p.x,p.y,-.72));
    }
    bronze(rail([[dir*.072,1.29,-.731],[dir*.131,1.375,-.743],
      [dir*.15,1.51,-.75],[dir*.129,1.605,-.747],[dir*.153,1.67,-.737]],.018));
    gilt(new T.SphereGeometry(.022,10,8).translate(dir*.153,1.67,-.737));
  }
  bronze(new T.SphereGeometry(1,24,14).scale(.147,.084,.036).translate(0,1.294,-.729));
  gilt(block(0,1.61,-.75,.31,.025,.023));
  gilt(block(0,1.30,-.774,.156,.014,.016));
  for(let i=-3;i<=3;i++)gilt(rail([[i*.016,1.304,-.776],[i*.022,1.44,-.772],[i*.03,1.61,-.759]],.0038,4));
}

// Interpretive staging for the chorus. Use the theatre's own coordinate
// frame so the curtain pins, frame and pot feet stay on their supports.
import * as T from 'three/webgpu';
import {dionysosSkenePlan} from '../arch/dionysos-skene.js';
import {dionysosSeatingPlan} from '../arch/dionysos-plan.js';
import {heightAt} from '../world/athens_heightfield.js';
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

const {enu:[east,south],bearingDeg}=MONUMENTS_406BCE.theatre_dionysus;
const angle=bearingToRotY(bearingDeg),c=Math.cos(angle),s=Math.sin(angle);
const {front,floor,bay,opening}=dionysosSkenePlan();
const {orchestraY}=dionysosSeatingPlan();
const wood=0x6e3e24, flax=0xd5b17b, cord=0x956135;
export function dressRehearsal(stage,world){
  const base=heightAt(east,south);
  const at=(x,y,z)=>new T.Vector3(east+c*x+s*z,base+y,south+c*z-s*x);
  function prop(g,x,y,z,tint){
    const p=at(x,y,z);
    stage.solid(g.rotateY(angle).translate(p.x,p.y,p.z),tint);
  }
  const seat=(x,z,r,y,h)=>{
    const p=at(x,y,z);
    world.addCylinder({cx:p.x,cz:p.z,radius:r,minY:p.y-.045,maxY:p.y+h,
      tag:'rehearsal:equipment',blocksCamera:false});
  };
  const box=(x,y,z,w,h,d,color)=>prop(new T.BoxGeometry(w,h,d),x,y,z,color);
  function rod(points,r,tone){
    const path=new T.CatmullRomCurve3(points.map(p=>at(...p)));
    stage.solid(new T.TubeGeometry(path,points.length*3,r,6),tone);
  }
  // Pegged wool drapes, drawn back from the opening. Each side falls
  // with a different tension. The warp bunches at the cinch, while the
  // bottom of the fabric spreads into pleats. Pin both sets of seams.
  for(const sign of [-1,1]){
    const start=opening+.05,end=opening+bay*1.97;
    const dye=sign===1?0x762d25:0x8c3827;
    const z=front-.32;
    for(const x of [opening,opening+bay,opening+bay*2]){
      prop(new T.CylinderGeometry(.048,.048,.43,9).rotateX(Math.PI/2),sign*x,4.438,front-.217,wood);
    }
    rod([[sign*(start-.17),4.48,z],[sign*(end+.23),4.48,z]],.036,cord);
    const tie=sign===1?.59:.65;
    function curtain(u,t){
      const f=Math.sin(Math.PI*t),bunch=Math.exp(-(((t-tie)*5)**2));
      const drawn=Math.sin(Math.PI*.5*Math.min(1,t/tie));
      const wave=8*Math.PI*u+.55*f+.47*sign;
      const fold=Math.sin(wave)+.36*Math.sin(wave*2-.62)+.31*Math.cos(wave*3);
      const x=start+(end-start)*u+(1-u)*(2.30*drawn+.86*bunch+.24*f);
      const drop=3.76+.14*sign+.063*fold+.18*Math.sin(3.14*u);
      const y=4.495-drop*t-.29*Math.sin(Math.PI*u)*Math.sin(Math.PI*Math.min(1,t/tie));
      const depth=.042+.127*Math.sin(Math.PI*t*.89)+.08*t-.10*bunch;
      return at(sign*x,y,z-.061-.13*f-.12*t-depth*fold);
    }
    const rows=[0,.022,.032,.048,.065,.078,.13,.21,.32,.43,.49,.53,.56,.59,.62,.65,.68,.72,.79,.856,.893,.91,.923,.951,.966,1];
    for(let j=1;j<rows.length;j++){
      const t=rows[j-1],v=rows[j],hem=[2,5,21,24].includes(j);
      const flutter=q=>.28*Math.pow(Math.max(0,(q-.69)/.31),2);
      for(let i=0;i<40;i++){
        const a=i/40,b=(i+1)/40;
        const tint=hem||i===0||i===39?flax:j===23||j===3?0x503830:dye;
        stage.blade(curtain(a,t),curtain(b,t),curtain(b,v),curtain(a,v),tint,flutter(t),flutter(v));
      }
    }
    const rope=[0,.19,.4,.63,.85,1].map(u=>curtain(u,tie)).map((p,i)=>{
      const push=i===0||i===5?0:.19;
      p.z-=c*push;p.x-=s*push;
      return p;
    });
    stage.solid(new T.TubeGeometry(new T.CatmullRomCurve3(rope),16,.024,6),flax);
    // A pair of shoulder-height standards at the wings, with ivy and
    // small clusters of pale flowers. Leave both aisles unobstructed.
    const x=sign*(7.22+.14*sign),p=at(x,floor,front-1.1);
    const h=sign===1?1.23:1.08;
    stage.pot(p.x,p.y,p.z,h,sign===1);
    seat(x,front-1.1,h*.33,floor,h);
    for(let k=0;k<5;k++){
      const off=(k-2)*.25;
      const q=[x+off,floor+h+1.24-.86*Math.abs(off)+.13*Math.sin(12*off),front-1.04+.28*Math.cos(k)];
      rod([[x,floor+h-.18,front-1.1],[x,floor+h+.22,front-1.1],q],.014,0x655738);
      stage.spray(at(...q),.30,[0xeecfb4,0xd4974b,0xb24939]);
    }
  }
  // A tunic drying on the end of a trestle. The drum has a recessed
  // hoop and tensioning thongs, and a pair of pipes rests on the planks.
  const x=-5.49,z=4.28,y=orchestraY;
  for(const dx of [-.87,.87])for(const dz of [-.216,.216])
    box(x+dx,y+.266,z+dz,.112,.532,.113,wood);
  box(x,y+.21,z,1.76,.076,.072,wood);
  for(const dz of [-.162,.162])box(x,y+.58,z+dz,2.31,.096,.316,0x895332);
  for(const dx of [-.82,-.28,.28,.82])seat(x+dx,z,.355,y,.7);
  const fall=(u,v)=>at(x-.93+.74*u+.079*v,y+.636+.047*Math.sin(u*11+.81*v)
    -.49*Math.max(0,(v-.51)/.49),z+.23-.57*Math.min(1,v/.51)-.093*v+.025*Math.cos(u*16));
  const bands=[0,.26,.48,.51,.57,.73,.85,.88,.95,.974,1];
  for(let i=0;i<15;i++)for(let j=1;j<bands.length;j++){
    const a=i/15,b=(i+1)/15,t=bands[j-1],v=bands[j];
    stage.blade(fall(a,t),fall(b,t),fall(b,v),fall(a,v),j===7||j===9?flax:0x305365);
  }
  for(let i=0;i<2;i++){
    const a=.13*i-.05;
    rod([[x+.26,y+.65,z+a],[x+.91,y+.65,z+a-.13]],.019,flax);
  }
  const dx=x+.77,dz=z-.54,dy=y+.426;
  prop(new T.CylinderGeometry(.405,.405,.142,32).rotateX(Math.PI/2-.23),dx,dy,dz,0xb78758);
  for(const k of [-1,1])prop(new T.TorusGeometry(.414,.024,6,32).rotateX(-.23),dx,dy+.018*k,dz+.075*k,wood);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    prop(new T.CylinderGeometry(.011,.011,.175,5).rotateX(Math.PI/2-.23),dx+.416*Math.cos(a),dy+.405*Math.sin(a),dz-.095*Math.sin(a),flax);
  }
  seat(dx,dz,.31,y,.82);
  for(const [u,v,h] of [[6.1,5.91,.91],[5.59,5.39,.55],[6.61,5.46,.72]]){
    const p=at(u,y,v);
    stage.pot(p.x,p.y,p.z,h,h>.6);
    seat(u,v,h*.34,y,h);
  }
}

import {BoxGeometry,CylinderGeometry,PlaneGeometry,Quaternion,SphereGeometry,TorusGeometry,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const pi=Math.PI;
const beam={wall:.06,street:1.82,backY:3.54,frontY:3.12,r:.042};
const board=(w,h,d,x,y,z)=>new BoxGeometry(w,h,d).translate(x,y,z);
const between=(a,b,r,top=r)=>{
  const p=new Vector3(...a),q=new Vector3(...b);
  const g=new CylinderGeometry(top,r,p.distanceTo(q),10);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),q.clone().sub(p).normalize()));
  return g.translate(...p.lerp(q,.5).toArray());
};

// Tension the linen between the poles, let it turn around the leading
// pole, then carry the very same weave into the hanging hem. A single
// indexed surface keeps the light continuous across the folds.
function awningCloth(width,phase){
  const cols=60,span=10,turn=5,fall=5;
  const rows=span+turn+fall+1;
  const g=new PlaneGeometry(1,1,cols,rows);
  const {position:p,uv}=g.attributes;
  const {wall,street,backY,frontY,r}=beam;
  const start=wall+.019,top=backY+r*.90,edge=frontY+r,arc=pi*r*.5;
  const length=Math.hypot(street-start,top-edge);
  for(let i=0;i<=cols;i++){
    const u=i/cols,x=(u-.5)*width;
    const sag=.118+.012*Math.sin(3.7*x+phase)+.009*Math.cos(9*x-.44*phase);
    const ripple=.017*Math.cos(13*x+.81*phase)+.009*Math.sin(7.6*x+1);
    const drop=.226+.018*Math.sin(7.3*x+.59*phase)+.008*Math.cos(11.3*x);
    for(let j=0;j<=rows;j++){
      let y,z,v;
      if(j<=span){
        const t=j/span;
        y=top+(edge-top)*t-sag*Math.sin(t*pi);
        z=start+(street-start)*t;
        v=t*length;
      }else if(j<=span+turn){
        const a=(j-span)*pi/(2*turn);
        y=frontY+r*Math.cos(a);
        z=street+r*Math.sin(a);
        v=length+r*a;
      }else{
        const t=Math.min(1,(j-span-turn)/fall);
        y=frontY-drop*t+(j===rows?.009:0);
        z=street+r+(.021+ripple)*t-(j===rows?.007:0);
        v=length+arc+drop*t+(j===rows?.011:0);
      }
      const k=j*(cols+1)+i;
      p.setXYZ(k,x,y,z);
      uv.setXY(k,u+phase/12,1-v/2.2);
    }
  }
  g.computeVertexNormals();
  return g;
}

// Small bronze reliefs identify the trade from the lane. The raised
// details sit on two pegged planks, suspended from the outer pole.
function shopSign(trade){
  const x=1.47,y=2.55,z=beam.street-.027;
  const wood=[],iron=[],bronze=[];
  for(const side of [-1,1]){
    const u=x+side*.218;
    wood.push(new RoundedBoxGeometry(.57,.172,.043,1,.006).translate(x,y+side*.086,z));
    iron.push(
      board(.026,.654,.013,u,2.715,z-.026),
      new TorusGeometry(.035,.007,6,14).rotateY(pi/2).translate(u,3.069,beam.street-.033),
    );
    for(const row of [-1,1])bronze.push(new CylinderGeometry(.007,.012,.059,8)
      .rotateX(pi/2).translate(u,y+row*.115,z-.005));
  }
  const dot=(u,v,w,h,angle=0)=>bronze.push(new SphereGeometry(1,10,6)
    .scale(w,h,.008).rotateZ(angle).translate(x+u,y+v,z+.022));
  const line=(a,b,c,d,r=.005)=>bronze.push(between([x+a,y+b,z+.022],[x+c,y+d,z+.022],r));
  switch(trade){
    case 'pottery_workshop':
      dot(0,-.022,.082,.086);
      bronze.push(board(.06,.064,.009,x,y+.074,z+.024));
      for(const side of [-1,1])bronze.push(new TorusGeometry(.04,.007,5,16)
        .scale(1,1.15,.73).translate(x+side*.061,y+.037,z+.022));
      line(-.056,.106,.056,.106,.009);
      line(-.034,-.111,.034,-.111,.012);
      break;
    case 'tavern':
      line(0,.06,.033,.118);
      dot(.072,.098,.046,.014,.14);
      for(let j=0;j<4;j++)for(let i=0;i<4-j;i++)
        dot((i-(3-j)/2)*.053,.054-j*.046,.025,.025);
      break;
    case 'olive_press':
      line(-.133,-.09,.105,.076);
      for(const t of [-.075,-.008,.06]){
        dot(t,.7*t+.036,.046,.012,1.35);
        dot(t+.037,.7*t-.017,.041,.011,-.19);
      }
      dot(.133,.095,.042,.012,.55);
      dot(-.061,-.091,.016,.028,-.31);
      dot(.018,-.041,.017,.028,.08);
      break;
    case 'bakery':
      for(const side of [-1,1]){
        line(-side*.023,-.12,side*.072,.102,.004);
        for(let i=0;i<5;i++){
          const u=.022+.012*i,v=-.018+i*.028;
          dot(side*(u+.019),v,.010,.026,-side*.92);
          dot(side*(u-.015),v+.008,.010,.024,side*.22);
        }
        dot(side*.08,.118,.009,.022,-side*.4);
      }
      break;
  }
  return {wood,bronze,iron};
}

export function shopAwning(spec){
  const width=Math.min(spec.w-1.4,6.2),phase=['bakery','olive_press','tavern','pottery_workshop'].indexOf(spec.archetype);
  const {wall,street,backY,frontY}=beam;
  const cloth=awningCloth(width,phase);
  const wood=[],iron=[],rope=[],sign=shopSign(spec.archetype);
  for(const [z,y] of [[street,frontY],[wall,backY]]){
    const radius=z===street?.039:.041;
    wood.push(new CylinderGeometry(radius,radius,width+.24,12).rotateZ(pi/2).translate(0,y,z));
    for(const side of [-1,1])for(const shift of [.016,.03,.044])
      rope.push(new TorusGeometry(radius+.003,.006,4,14).rotateY(pi/2).translate(side*(width/2+shift),y,z));
  }
  // The window openings occupy the wall directly behind the pole ends.
  // Splay both braces from solid plaster beside the lintel instead.
  for(const s of [-1,1]){
    const x=s*1.81;
    iron.push(board(.123,.215,.054,x,2.568,.025));
    for(const v of [-.076,.076])iron.push(between([x,2.568+v,.046],[x,2.568+v,.065],.013,.009));
    wood.push(between([x,2.57,.036],[s*2.345,frontY-.01,street],.047,.036));
    for(const u of [1.17,2.91])iron.push(board(.093,.123,.081,s*u,backY,.033));
  }
  return {cloth,wood,iron,rope,sign};
}

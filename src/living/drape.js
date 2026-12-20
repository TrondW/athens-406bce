// Fitted garments for the five standing scans. X is the body's centre, not
// the middle of its bounding box, which includes any jug, scroll or staff.
// Values are in metres, in the model's bind space after sandal alignment.
import {BufferGeometry, Float32BufferAttribute, MathUtils, Vector3, Quaternion} from 'three/webgpu';
import {sheetTier} from './surface-tier.js';
const {sin,cos,PI,abs,pow,sqrt}=Math;
const {lerp,smoothstep}=MathUtils;
const fits = {
  hero_demosthenes: [-.045,-.065,1.491,1.002,.454,0],
  hero_philosopher: [.072,-.049,1.511,1.012,.47,1],
  hero_sophocles: [.078,-.051,1.524,1.005,.45,2],
  hero_woman_hebe: [.059,-.065,1.395,1.002,.112,3],
  hero_woman_chiton: [-.055,-.053,1.405,.991,.123,4],
};

export function tailor(model) {
  if (!Object.hasOwn(fits,model)) return null;
  const [x,z,shoulder,waist,hem,style]=fits[model], female=style>=3;
  const detailed = style===0 || style===3;
  const p=[],uv=[],pigment=[],idx=[],panels=[];
  const tau=PI*2;
  // Dye and the woven border are interpolated separately from cavity shade.
  const tunic=female?1:0, wrap=female?0:1, gilt=2, leather=3, inset=4;
  // A pin is an isolated component. Interpolation through a dyed hem
  // must never produce a line of metallic pixels.
  const bronze=5, chased=6;
  let mantle=false;
  function panel(cols,rows,point,flip=false) {
    if(cols>=48&&rows>=16)panels.push({start:idx.length,cols,rows,flip,dye:true});
    const offset=p.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [px,py,pz,shade,band]=point(i/cols,j/rows,i,j);
      p.push(x+px,py,z+pz);
      uv.push(.17+.52*i/cols,.25+.56*j/rows);
      pigment.push(shade,mantle?1:0,band);
      if(i===cols||j===rows)continue;
      const a=offset+j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;
      if(flip) idx.push(a,c,b,b,c,d);
      else idx.push(a,b,c,b,d,c);
    }
  }
  const wave = (u,t) => {
    const a=u*16+style+sin(u*5+t*4)*.81;
    return .66*cos(a)+.23*cos(a*2+.48)+.19*sin(u*27+sin(t*3.8+u)*.94);
  };
  // Downward folds open at the hem and gather just below the girdle.
  panel(120,40,(u,t,i,j)=>{
    const a=tau*u, f=wave(a,t), flare=pow(t,.82);
    const y=lerp(waist+.002,hem,t)+(.017*sin(a*3+style)+.011*f)*t*t;
    const swell=sin(PI*pow(t,.61));
    const w=(female?.158:.174)+flare*(female?.089:.054)+swell*.034;
    const d=(female?.126:.135)+flare*(female?.071:.036)+swell*.031;
    const fold=(.008+.016*flare)*f;
    const width=(w+fold)*sin(a);
    const depth=(d+fold)*cos(a);
    const border=j===37 || j===35 ? wrap : j===36&&female ? gilt : tunic;
    return [width-x*(.14+.54*flare),y,depth+.024*flare,.79+.20*f,border];
  },true);
  // At the shoulders, the panels meet at the pins but separate at the neck
  // and the armholes. The overfold hangs loosely above the belt.
  const width=female?.181:.202;
  function chest(u,t,front) {
    const q=u*2-1, k=abs(q), a=q*PI/2;
    const fan=detailed ? (1-t)*sin(3.7*q+5*t)*2.3+sin(t*11-q*6)*.52 : 0;
    const fold=cos(27*q+sin(8*q+style+t*3)*1.12+q*t*3+fan)*.66+.34*sin(41*q+t*2+fan);
    const wrinkle=detailed ? sin(23*t+q*6+sin(7*q+9*t)*1.2)*.55+
      sin(46*t+q*15+.7*cos(q*14-t*13))*.28 + sin(79*q+9*t)*.17 : 0;
    const neck=pow(Math.max(0,1-k/.68),1.7);
    const tip=style===3 ? .032*smoothstep(k,.68,1) :
      style===0 ? (.015+.003*q)*smoothstep(k,.39,.88) : 0;
    const top=shoulder+.012-tip-(front>0?.113:.054)*neck-(detailed?.041:.062)*pow(k,3.2)
      -.008*abs(sin(3.2*q))+(detailed ? .009*sin(q*5.2)+.004*fold : 0);
    const y=lerp(top,waist-.005,t)+sin(PI*t)*(.012*fold-.055*(1-q*q));
    const radius=(female?.148:.153)+.022*sin(PI*t);
    const span=lerp(width*q,sin(a)*radius,smoothstep(t,.09,.91));
    const gather=sin(PI*t);
    const f=fold*(.006+.006*gather)+.009*sin(17*t+q*4)*t*t+.011*wrinkle;
    const open=pow(1-smoothstep(t,0,.164),1.37);
    const chestDepth=(front>0?(female?.156:.14):.146) + .016*gather-.016*t;
    const edge=detailed ? .040+.091*neck+.002*fold : .083*neck+.026+.012*fold*neck;
    const depth=lerp((chestDepth+f)*pow(Math.max(0,cos(a)),.49),edge,open);
    const tuck=detailed ? (1-smoothstep(t,.04,.16))*(1-smoothstep(k,.36,.62)) : 0;
    // The pinned side of Myrto's linen passes *under* the red wrap.
    const under=style===3 ? (1-smoothstep(t,0,.23))*(1-smoothstep(q,-.86,-.52)) :
      style===0 ? smoothstep(q,.27,.67)*(1-smoothstep(t,0,.2)) : 0;
    const gatherEnd=style===0 ? smoothstep(k,.72,1)*(1-smoothstep(t,0,.15)) : 0;
    return [span-.14*x*t+(style===0?-.010:.016)*under,y+.008*tuck-.022*under-.022*gatherEnd,
      (depth-.011*under)*front-.026*open+.009*tuck*front,.82+.18*fold-.14*t**6+.11*wrinkle];
  }
  for(const side of [1,-1]){
    const rows=detailed?58:36;
    panel(92,rows,(u,t,i,j)=>[...chest(u,t,side),!detailed&&j===1 ? wrap : tunic],side>0);
    // A folded, woven facing follows the neckline. The narrow binding is
    // cut separately to stay sharp at normal speaking distance.
    if (detailed) panel(92,10,(u,t,i,j)=>{
      const [px,py,pz,a]=chest(u,t*.031,side);
      const edge=.0026+.0013*cos(2*PI*t);
      return [px,py+edge*(1-t),pz+side*edge,a,j>=3&&j<=5?wrap:j===8?inset:tunic];
    },side>0);
    if(side===1)for(const dir of [-1,1]){
      if (detailed) panel(8,9,(u,t)=>{
        const a=chest(.5+dir*.5,.058*u,1),b=chest(.5+dir*.5,.058*u,-1);
        return [a[0]+dir*.002*sin(t*PI),lerp(a[1],b[1],t)+.006*sin(t*PI),lerp(a[2],b[2],t),.8,tunic];
      },dir>0);
      panel(18,9,(u,t)=>{
        const q=dir*(.43+.57*u);
        const a=chest(.5+q*.5,0,1),b=chest(.5+q*.5,0,-1);
        return [a[0],lerp(a[1],b[1],t)+sin(PI*t)*.006,lerp(a[2],b[2],t),.84,tunic];
      },dir<0);
    }
  }
  // The scroll arm sits forward of the resting arm. Fit each sleeve to
  // its deltoid, let the cloth fall inward below the muscle, then turn
  // the edge back on itself at the blue selvedge.
  if (style === 0) for (const d of [-1,1]) {
    panel(64,26,(u,v,i,j)=>{
      const a=tau*u, t=Math.min(1,v*26/24);
      const fold=.59*cos(8*a+.76*sin(3*a)+t*1.36+d)+.31*sin(13*a+1.8*t)+.13*sin(17*a+5*t);
      const lift=sin(PI*t), round=sqrt(Math.max(0,1-(1-t)**6));
      const crease=.003*sin(7*a+19*t+sin(3*a))*lift;
      const turn=j===25?.003:j===26?.006:0;
      const cx=width-.042+.04*round-.009*t+.003*d;
      const radius=.029+.044*round+.004*lift+fold*.006+crease-turn;
      const crown=shoulder-.021-.014*sin(a)-.008*abs(cos(a))+.003*fold;
      const edge=1.263+.015*cos(a+.29)-.019*sin(a)+.008*cos(3*a+.8)+.006*fold+.008*d;
      const depth=.033+.053*round+.006*lift+.006*fold+crease-turn;
      const tucked=d===1 ? (1-smoothstep(t,0,.38))*(1-smoothstep(sin(a),.04,.78)) : 0;
      return [d*(cx+radius*sin(a)),lerp(crown,edge,t)+(j===26?.009:0)-.026*tucked,
        (depth-.015*tucked)*cos(a)-.019-.012*d+.019*t,.81+.17*fold+crease*14,j===21||j===23?wrap:tunic];
    },d>0);
  }
  // Double-wound dyed belt, with a bronze fastening.
  panel(96,12,(u,t,i,j)=>{
    const a=u*tau, r=.003*sin(PI*t*3)+.0035*wave(a,.1);
    return [(.196+r-(female?.014:0))*sin(a)-x*.14,waist+.037-.074*t+.003*sin(a+style),
      (.17+r-(female?.009:0))*cos(a),.82+.14*cos(t*tau*3), j===2||j===10?gilt:leather];
  },true);
  // Pin to the slope of the local weave. Flatten only the material under
  // the disk so one nearby tall fold cannot lift the whole fastening.
  function fasten(surface,u,t,r){
    const at=(a,b)=>new Vector3().fromArray(surface(a,b,1));
    const center=at(u,t);
    const across=at(u+.045,t).sub(at(u-.045,t));
    const down=at(u,t+.03).sub(at(u,t-.03));
    const n=across.cross(down).normalize();
    if(n.z<0)n.negate();
    // The pin bridges adjacent pleats, so the canted edge of a deep
    // fold contributes less than the overall plane of the chest.
    n.z+=.36;
    n.normalize();
    const local=new Vector3();
    for(let j=0;j<p.length;j+=3){
      if(pigment[j+1]!==Number(mantle)||pigment[j+2]>4.5)continue;
      local.set(p[j]-x,p[j+1],p[j+2]-z).sub(center);
      const distance=local.dot(n);
      if(abs(distance)>.043)continue;
      const radius=local.addScaledVector(n,-distance).length();
      if(radius>=r+.015)continue;
      const compression=(1-smoothstep(radius,r-.004,r+.015))*(1-smoothstep(abs(distance),.025,.043));
      const offset=-distance*compression;
      p[j]+=n.x*offset;
      p[j+1]+=n.y*offset;
      p[j+2]+=n.z*offset;
    }
    const base=p.length;
    boss(0,0,0,r);
    panel(12,2,(u,t)=>[.003*cos(u*tau),.003*sin(u*tau),-.014*(1-t),.58,bronze]);
    const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),n);
    center.addScaledVector(n,r*.32);
    for(let j=base;j<p.length;j+=3){
      local.set(p[j]-x,p[j+1],p[j+2]-z).applyQuaternion(rotation).add(center);
      p[j]=local.x+x;p[j+1]=local.y;p[j+2]=local.z+z;
    }
  }
  function boss(cx,cy,cz,r){
    if(detailed){
      if (style===3 && cy>waist+.15) {
        // Raise each shoulder pin just over the highest pleat under its
        // rim. A short shank joins the bronze field to the cloth beneath.
        let top=cz-.018;
        for(let i=0;i<p.length;i+=3) {
          if (Math.hypot(p[i]-x-cx,p[i+1]-cy)<r+.005)top=Math.max(top,p[i+2]-z);
        }
        const back=cz-.045;
        cz=top+.002;
        panel(12,2,(u,t)=>[cx+.003*cos(u*tau),cy+.003*sin(u*tau),
          lerp(back,cz,t),.58,bronze]);
      }
      // Raised petals and a chased rim sit above a recessed bronze field.
      panel(48,18,(u,t,i,j)=>{
        const a=u*tau, radial=sin(t*PI);
        const relief=(.0014+.0012*cos(a*8))*sin(PI*radial)**2;
        const bead=.0012*sin(PI*radial)**4;
        return [cx+r*cos(a)*radial,cy+r*sin(a)*radial,
          cz+r*.35*cos(t*PI)+relief+bead,.63+.23*cos(8*a),j===6||j===8?chased:bronze];
      },true);
      return;
    }
    panel(24,12,(u,t,i,j)=>{
      const a=u*tau,b=PI*t;
      const ring=1+.08*cos(b*9);
      return [cx+r*cos(a)*sin(b)*ring,cy+r*sin(a)*sin(b)*ring,cz+.42*r*cos(b),.81+.18*cos(a*8),j===4?chased:bronze];
    },true);
  }
  boss(-.056,waist+.002,.152,.03);
  // A woollen himation drawn around the hip and over one shoulder. Each
  // rail follows a different catenary so the folds fan out at the waist.
  const sign=style===3||style===1?-1:1;
  const pinX=sign*(female?.107:.118);
  function rail(u,t,front) {
    const a=sin(t*PI/2)*(.69+.31*smoothstep(t,0,.4)), b=1-cos(t*PI/2);
    const q=2*u-1;
    const dip=female?.236:.316;
    const sag=(u-.42)*dip*sin(t*PI);
    const phase=u*PI*10+1.55*sin(6*t+u*4)+.64*sin(14*t+u*6)+.32*cos(27*t+u*16);
    const crease=detailed ? sin(14*PI*u+5*sin(t*5+u*1.7)+t*11)*.19+sin(11*PI*t+7*u)*.13 : 0;
    const fold=.56*cos(phase)+.23*sin(phase*2-.7)+.18*sin(5*PI*u+4*t)+.12*sin(18*t+12*u)+crease;
    const cy=lerp(shoulder+.013,waist-.012-(style===2?.07:0),a)+.055*sin(PI*t)+.009*sin(12*t+7*u)*sin(PI*t)-sag+q*.055*b;
    const cx=lerp(pinX+sign*q*(style===3?.076:.066),-sign*.199-x*.14,b)+.018*q*sign*sin(PI*t);
    const open=smoothstep(t,-.035,.213);
    const gap=sqrt(Math.max(0,1-(cx/.231)**2));
    const surface=(.213+(detailed?.019:.012)*fold+.012*u)*gap;
    const depth=lerp(detailed?-.003:.003,surface,open)*smoothstep(1-t,0,.22)
      + (style===0 ? .017*smoothstep(t,.01,.13)*(1-smoothstep(t,.21,.49)) : 0);
    const fall=style===3 ? (-.007-.009*u+.003*fold+.037*smoothstep(u,.74,1))*(1-smoothstep(t,0,.27)) : detailed ? (-.006+.013*u+.023*u*u+.003*sin(4*u)+.006*fold)*(1-smoothstep(t,0,.31)) : 0;
    // Allow for both layers of the turned sleeve. The back needs
    // more clearance at the deltoid and at the nape of the neck.
    const shoulderCap=style===0 ? smoothstep(u,.52,.87)*(1-smoothstep(t,.05,.20)) : 0;
    const nape=style===0&&front<0 ? .013*(1-smoothstep(u,.28,.48))*smoothstep(t,0,.045)*(1-smoothstep(t,.06,.18)) : 0;
    const allowance=shoulderCap*(.019+(front<0 ? .023*smoothstep(u,.70,.97) : 0));
    return [cx,cy+nape+.014*shoulderCap+fold*.003-(detailed?.008:.018)*q*q-fall,
      (depth+allowance)*front-.022*(1-open),.79+.20*fold];
  }
  if(style!==4){
    mantle=true;
    for(const side of [1,-1]) {
      panel(56,44,(u,t,i)=>[...rail(u,t,side),i===2||i===52||i===55 ? gilt : i<=2||i===53?inset:wrap],side*sign>0);
    }
    if (detailed) panel(56,8,(u,t,i)=>{
      const a=rail(u,0,1),b=rail(u,0,-1);
      return [a[0],a[1]+.005*sin(PI*t),lerp(a[2],b[2],t),a[3],i===2||i===52||i===55?gilt:wrap];
    },true);
    const pin=rail(.48,style===3?.210:.168,1);
    if(style===0)fasten(rail,.48,.182,.018);
    else boss(pin[0],pin[1]-.003,pin[2]+(detailed?.034:.024),detailed?.018:.025);
  }
  mantle=false;
  for(const dir of [-1,1]) {
    if(dir===sign&&style!==4)continue;
    const a=chest(.5+dir*(style===3?.295:.345),style===3?.165:.108,1);
    if(style===0)fasten(chest,.5+dir*.345,.122,.016);
    else boss(a[0],a[1]-.006,a[2]+.022,.016);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('color',new Float32BufferAttribute(pigment,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  sheetTier(g,panels);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

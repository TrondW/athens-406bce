// The Archaic Attic capital and sphinx Met 11.185d, x are a much
// earlier parallel (ca. 530 BCE). Dimensions of the combined crown
// and the double scrolls follow that example. Survival here in 406,
// colour placement, posture, head, and shaft are conjectural.
// https://www.metmuseum.org/art/collection/search/248501
import {CatmullRomCurve3,Float32BufferAttribute,Vector3} from 'three';
import {MeshBuilder,box,extrudeOutline,surface,tube} from './geom.js';
import {palmetteOutline} from './ornament.js';
import {classicalHead} from '../sculpt/face.js';
import {meshRegion} from '../sculpt/bakeutil.js';
import {felineFoot} from './summit-dedications.js';

// Preserve the overall height and footprint of the roadside monument.
export const shaftHeight=2.9156;
const bed=.686;
const red=[.52,.19,.13],blue=[.17,.26,.38],dark=[.15,.122,.104];

function sweep(m,points,radius,n,around=6){
  const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
  tube(m,(t,p)=>path.getPoint(t).toArray(p),radius,n,around);
}

// Successive elliptical sections. The two curves control the centre
// and radii independently so the shin can narrow above the toes.
function loft(m,rows,n,around=12){
  const axis=new CatmullRomCurve3(rows.map(([x,y,z])=>new Vector3(x,y,z)));
  const girth=new CatmullRomCurve3(rows.map(([,,,a,b])=>new Vector3(a,b,0)));
  const c=new Vector3(),r=new Vector3();
  surface(m,(u,v,out)=>{
    axis.getPoint(v,c);
    girth.getPoint(v,r);
    const a=u*2*Math.PI;
    out[0]=c.x+r.x*Math.sin(a);
    out[1]=c.y;
    out[2]=c.z+r.y*Math.cos(a);
  },around,n,{closedU:true});
}

function wing(m,paint){
  // Carry the carving over the complete wing. Every feather returns
  // into its neighbours and the outermost row closes against the back.
  const edge=pts=>new CatmullRomCurve3(pts.map(([x,y])=>new Vector3(x,y,0)));
  const top=edge([[.154,.327],[.094,.448],[-.017,.554],
    [-.149,.614],[-.227,.668],[-.269,.74]]);
  const bottom=edge([[.146,.254],[.073,.285],[-.046,.334],
    [-.183,.406],[-.301,.552],[-.274,.733]]);
  const a=new Vector3(),b=new Vector3(),steps=13;
  function point(u,v,z){
    top.getPoint(u,a);bottom.getPoint(u,b);
    return [a.x+v*(b.x-a.x),a.y+v*(b.y-a.y),z];
  }
  const fill=(out,p)=>{for(let i=0;i<3;i++)out[i]=p[i]};
  surface(m,(u,v,p)=>{
    const rise=.006*Math.sin(Math.PI*u)*Math.sin(Math.PI*v*9)**2;
    fill(p,point(u,v,.061-rise));
  },steps,18,{flip:true});
  for(let j=0;j<steps;j++){
    const l=j/steps,r=(j+1)/steps;
    for(const v of [0,1]){
      const start=v?r:l,end=v?l:r;
      m.quadP(point(start,v,.061),point(end,v,.061),point(end,v,.121),point(start,v,.121));
    }
  }
  for(const u of [0,1]){
    const start=1-u,end=u;
    m.quadP(point(u,start,.061),point(u,end,.061),point(u,end,.121),point(u,start,.121));
  }
  paint();
  for(let j=0;j<9;j++){
    surface(m,(u,v,p)=>{
      const ridge=(1-(2*v-1)**2)*Math.sin(Math.PI*u);
      fill(p,point(u,(j+v)/9,.121+ridge*(j===0?.016:.009)));
    },steps,4);
    paint(j===0?dark:j%3===2?red:blue);
  }
}

function feline(m,paint){
  m.push().translate(0,bed,0);
  // Seat the belly on the folded hind legs, tapering up to the chest.
  loft(m,[[-.066,.058,0,.026,.013],[-.061,.087,0,.145,.069],
    [-.04,.143,0,.214,.091],[-.019,.207,0,.239,.112],
    [.033,.26,0,.216,.124],[.089,.32,0,.164,.119],
    [.137,.384,0,.096,.088],[.157,.424,-.011,.074,.073],
    [.174,.468,-.017,.051,.064]],16,16);
  const paw=felineFoot().translate(-.34,0,0);
  for(const sign of [-1,1]){
    m.push().scale(1,1,sign);
    for(const x of [-.127,.238]){
      m.push().translate(x,0,.085).scale(.89,.85,.78).merge(paw);
      m.pop();
    }
    loft(m,[[-.151,.035,.085,.024,.025],[-.189,.062,.078,.091,.041],
      [-.197,.12,.078,.098,.061],[-.181,.182,.083,.092,.058],
      [-.154,.240,.071,.064,.042],[-.145,.259,.053,.015,.021]],11);
    loft(m,[[.224,.038,.085,.024,.024],[.21,.112,.087,.026,.028],
      [.181,.191,.086,.039,.038],[.166,.254,.089,.059,.044],
      [.15,.337,.074,.058,.049],[.153,.379,.055,.031,.023]],11);
    paint();
    wing(m,paint);
    m.pop();
  }
  sweep(m,[[-.247,.168,0],[-.306,.12,0],[-.32,.049,.032],[-.288,.022,.113],
    [-.194,.015,.148],[-.066,.021,.147],[.046,.057,.144],[.071,.101,.118],
    [.042,.123,.098],[.017,.121,.082],[.007,.145,.042]],t=>.015-.007*t+.012*t**9,29,7);
  // Turn the face out to the road. Hand-cut locks fall from beneath
  // the back of the hair into the neck and the shoulder.
  const head=meshRegion(classicalHead({seed:530,hair:'wavy',sex:'f',pupils:false}).sdf,
    {min:[-.39,-.65,-.59],max:[.39,.57,.51]},.036);
  m.push().translate(.184,.577,0).rotateY(.43).rotateX(.165);
  m.push().scale(.235,.189,.209).merge(head).pop();
  paint();
  for(const sign of [-1,1])for(let j=0;j<3;j++){
    const x=sign*(.072-.009*j),d=-.01-.031*j;
    sweep(m,[[x*.72,.032,d],[x+.004,-.022,d],[x,-.071,d],
      [x-.008,-.126,d+.008],[x,-.17,d-.009],[x*.53,-.22,d+.01]],
    t=>.013+.0015*Math.cos(t*48),16,5);
  }
  paint(dark);
  m.pop();
  m.pop();
}

function capital(m,paint){
  box(m,[-.35,0,-.208],[.35,.084,.208],.004);
  m.push().translate(0,.084,-.185);
  const edge=[[.274,0],[.278,.108],[.249,.17],[.266,.216],
    [.355,.265],[.408,.314],[.426,.371],[.408,.435],[.36,.492]];
  extrudeOutline(m,[...edge,...edge.slice().reverse().map(([x,y])=>[-x,y])],.37);
  m.pop();
  box(m,[-.45,.576,-.248],[.45,.627,.248],.005);
  box(m,[-.355,.627,-.183],[.355,bed,.183],.004);
  paint();
  for(const s of [-1,1]){
    // Opposed spirals and the rising stem are reliefs on the capital.
    m.push().scale(s,1,1);
    sweep(m,[[.108,.18,.182],[.098,.231,.182],[.09,.291,.182],
      [.125,.373,.182],[.211,.463,.182],[.309,.496,.182]],.012,13);
    for(const [x,y,r,start,dir] of [[.173,.18,.065,Math.PI,1],[.309,.405,.091,Math.PI/2,-1]]){
      tube(m,(t,p)=>{
        const d=r*(1-.924*t),a=start+dir*9.8*t;
        p[0]=x+d*Math.cos(a);p[1]=y+d*Math.sin(a);p[2]=.184;
      },t=>.011-.005*t,26,5);
    }
    paint(red);
    m.pop();
  }
  m.push().translate(0,.345,.18);
  extrudeOutline(m,palmetteOutline(.201,7,36),.013);
  m.pop();
  paint(blue);
}

// An Attic white-ground lekythos at the Getty shows a visitor tying
// fillets around a grave marker. Colours and folds are interpretive.
// https://www.getty.edu/art/collection/object/103W60
export function steleFillet(index){
  const m=new MeshBuilder();
  const station=index%3;
  const knot=[-.139,.017,.157][station],level=[1.77,1.62,1.94][station];
  const slope=[.134,-.096,.051][station];
  const path=[[knot,.191],[.303,.191],[.318,.19],[.322,.183],
    [.322,-.183],[.318,-.19],[.303,-.191],[0,-.191],
    [-.303,-.191],[-.318,-.19],[-.322,-.183],[-.322,.183],
    [-.318,.19],[-.303,.191],[knot,.191]];
  for(let i=0;i<path.length-1;i++){
    const point=(j,t)=>{
      const [x,z]=path[j];
      const w=Math.abs(x-knot)<.01&&z>0?.023:.041;
      const ripple=Math.sign(z)*.0017*(1-t*t);
      return [x,level+t*w+slope*(x-knot)+.074*(.191-z),z+ripple];
    };
    for(const v of [-1,0])m.quadP(point(i,v),point(i+1,v),point(i+1,v+1),point(i,v+1));
  }
  for(const s of [-1,1]){
    const length=.524+.095*station+.086*s;
    surface(m,(u,v,p)=>{
      const j=2*u-1,w=.013+.024*Math.sin(v*Math.PI*.66);
      p[0]=knot+s*(.065*(1-Math.exp(-11*v))+.029*v)+j*w+.014*Math.sin(v*6);
      p[1]=level+.012-length*v-.011*j*v;
      p[2]=.191+.021*Math.sin(Math.PI*Math.min(v*1.76,1))+.026*v+
        .008*(1-j*j)+.009*j*Math.sin(6*v);
    },4,14);
  }
  return m.geometry();
}

export function funeraryGuardian(){
  const shaft=new MeshBuilder();
  for(const [w,d,b,t] of [[.89,.74,0,.24],[.65,.51,.24,.44],
    [.443,.296,.44,.61],[.32,.189,.61,shaftHeight]]){
    box(shaft,[-w,b,-d],[w,t,d],.006);
  }
  const m=new MeshBuilder(),colours=[];
  const paint=([r,g,b]=[1,1,1])=>{
    while(colours.length<m.count*3)colours.push(r,g,b);
  };
  capital(m,paint);
  feline(m,paint);
  const crown=m.geometry();
  crown.setAttribute('color',new Float32BufferAttribute(colours,3));
  return {pillar:shaft.geometry(),crown};
}

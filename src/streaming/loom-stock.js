import {BoxGeometry,BufferGeometry,CatmullRomCurve3,CylinderGeometry,LatheGeometry,PlaneGeometry,
  TorusGeometry,TubeGeometry,Vector2,Vector3} from 'three';
import {workCloth} from './work-cloth.js';

function thread(points,r,n=18){
  return new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),n,r,5);
}
const ring=(r,t)=>new TorusGeometry(r,t,5,24).rotateX(Math.PI/2);

// The rear hem, bend over the rail and hanging front are a single
// continuous piece. Give the two samples different lengths and pleats.
function swatch(width,drop,phase){
  const g=new PlaneGeometry(1,1,26,30);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i)-.5,j=Math.round(30*(1-uv.getY(i)));
    const angle=Math.PI*Math.min(1,Math.max(0,(j-6)/8));
    const f=j<6?(6-j)/6:Math.max(0,(j-14)/16);
    const length=j<6?.31:drop;
    const bend=.033+.002*Math.sin(16*u+phase);
    const fold=.031*Math.sin(22*u+phase+f*.7)+.017*Math.sin(37*u-.8*f);
    const edge=.041*Math.sin(7*u+phase)-.013*Math.cos(20*u);
    p.setXYZ(i,u*width*(1-.083*f),bend*Math.sin(angle)-f*(length+edge),
      -bend*Math.cos(angle)+f*(fold+(j<6?-.02:.034)));
    uv.setY(i,j<6?.31*f+.104:j<14?.033*(Math.PI-angle):-length*f);
  }
  g.computeVertexNormals();
  return g;
}

// Split the woven hem out of the same grid. The madder and saffron
// picks inherit one set of normals and can never float off a pleat.
function wovenHem(cloth){
  const field=[],hem=[];
  for(let i=0;i<cloth.index.count;i+=6){
    const corner=cloth.index.getX(i);
    const row=Math.floor(corner/27),column=corner%27;
    const pick=row===28||row===26&&column%3!==0;
    for(let j=0;j<6;j++)(pick?hem:field).push(cloth.index.getX(i+j));
  }
  const band=new BufferGeometry();
  for(const [key,attr] of Object.entries(cloth.attributes))band.setAttribute(key,attr);
  band.setIndex(hem);
  cloth.setIndex(field);
  return band;
}

export function sampleRail(wallZ){
  const x=2.704,y=2.58,z=wallZ+.201;
  const timber=[new CylinderGeometry(.028,.028,1.48,12).rotateZ(Math.PI/2).translate(x,y,z)];
  for(const dx of [-.655,.655]){
    timber.push(new BoxGeometry(.072,.104,.235).translate(x+dx,y-.052,wallZ+.1175));
  }
  const long=swatch(.659,1.13,1.22).translate(x-.246,y,z);
  const short=swatch(.406,.814,-1.3).translate(x+.346,y,z);
  const fringe=[];
  for(let i=1;i<26;i++){
    const p=new Vector3().fromBufferAttribute(long.attributes.position,30*27+i);
    const h=.055+.011*Math.sin(i*3.8);
    fringe.push(thread([p.toArray(),[p.x+.004,p.y-.012,p.z],
      [p.x-.008,p.y-h,p.z+.008]],.0038,4));
  }
  return {timber,long,short,fringe,madder:wovenHem(long),saffron:wovenHem(short)};
}

// A flaring wool basket with rush bands. Keep its footprint within the
// basket's original reserve. The loose wool is clustered above the rim.
export function woolBasket(){
  const section=[[0,0],[.115,0],[.119,.014],[.134,.162],[.167,.314],
    [.196,.384],[.199,.39],[.181,.39],[.15,.314],[.113,.151],[0,.12]];
  const reed=[new LatheGeometry(section.map(([r,y])=>new Vector2(r,y)),32)];
  const bands=[[.119,.014],[.135,.165],[.167,.312],[.195,.379],[.198,.395]]
    .map(([r,y])=>ring(r,.008).translate(0,y,0));
  for(let i=0;i<18;i++){
    const g=thread([[.118,.012,0],[.136,.17,0],[.166,.31,0],[.196,.386,0]],.004,6);
    reed.push(g.rotateY(i*Math.PI/9));
  }
  // A soft bed of loose wool bears on the inside of the basket, so the
  // hanks lie just at the rim and the bottom cannot be seen through them.
  const loose=new CylinderGeometry(.129,.104,.152,19).translate(0,.192,0);
  const coils=[];
  for(const [x,y,z,tilt] of [[0,.318,0,0],[-.052,.409,.035,.44],[.064,.432,-.04,-.58]]){
    for(let i=0;i<7;i++){
      const v=(i-3)/3;
      coils.push(ring(.066-.012*v*v,.011).scale(1.42,1,1).rotateX(.09*Math.sin(i))
        .translate(0,v*.044,0).rotateZ(tilt).translate(x,y,z));
    }
  }
  return {reed,bands,coils,loose};
}

// A strip of linen left across the lid under two tied bolts. The first
// layer rests on the chest, and the second on the first layer of cloth.
export function chestStock(){
  const linen=[workCloth(.452,.481,.397,2.7).translate(-.186,0,.281)];
  const rolls=[],ties=[];
  for(const [x,z,r,w] of [[-.188,-.082,.084,.452],[.284,.032,.107,.318]]){
    const y=r+(x<0?.007:0);
    rolls.push(new CylinderGeometry(r,r,w,22).rotateZ(Math.PI/2).translate(x,y,z));
    for(const side of [-1,1]){
      ties.push(ring(r+.001,.005).rotateZ(Math.PI/2).translate(x+w*.29*side,y,z));
      // A visible, nested roll at either end of the bolt.
      for(let n=1;n<=3;n++)linen.push(ring(n*r*.256,.003)
        .rotateZ(Math.PI/2).translate(x+side*w*.5,y,z));
    }
  }
  return {linen,rolls,ties};
}

export function workingLoom(z,deck,basket){
  const [bx,dz,,s]=basket;
  // Run the live weft through a peg on the near side of the right stile.
  // Keep the falling yarn close to the work and clear of the walking lane.
  const feed=thread([[.262,.946,z+.021],[.54,.846,z+.085],[.919,.825,z+.123],
    [1.218,.953,z+.116],[1.261,.968,z+.117],[1.30,.926,z+.144],
    [1.423,.676,z+.369],[bx,deck+s*.428,z+dz]],.0055,42);
  const peg=new CylinderGeometry(.016,.016,.113,10).rotateX(Math.PI/2).translate(1.25,.947,z+.101);
  // A wooden weaving sword stowed against the opposite upright. It hangs
  // from the same peg as its cord rather than standing on the blade.
  const hook=new CylinderGeometry(.018,.018,.108,10).rotateX(Math.PI/2).translate(-1.25,1.68,z+.108);
  const cord=thread([[-1.332,1.468,z+.112],[-1.27,1.671,z+.113],
    [-1.246,1.7,z+.113],[-1.215,1.662,z+.113],[-1.293,1.458,z+.112]],.006);
  const grip=new CylinderGeometry(.023,.025,.205,9).translate(-1.312,1.377,z+.112);
  const blade=new BoxGeometry(.077,.813,.019,1,6,1);
  const p=blade.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    p.setX(i,p.getX(i)*(y<-.4?.12:y>.4?.63:1));
  }
  blade.computeVertexNormals();
  blade.translate(-1.312,.869,z+.112);
  return {feed,cord,timber:[peg,hook,grip,blade]};
}

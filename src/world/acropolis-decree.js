// A study for the existing west-court stele. The excerpt names the stone
// and the cost of setting it up. Letter spacing, architecture and offerings
// are conjectural, not a facsimile or a proposed findspot.
// IG I³ 40, lines 57–61, normalized to unspaced capitals, with restorations.
// https://www.atticinscriptions.com/inscription/IGI3/40?text_type=greek
import {BufferAttribute, Mesh, ShapeUtils, Vector2} from 'three';
import {MeshBuilder, box, ellipsoid, extrudeOutline, lathe, tube} from '../arch/geom.js';
import {rosette} from '../arch/ornament.js';
import {decreeBase} from './summit-votives.js';
import {mulberry32} from '../core/rng.js';

const words='ΤΟ ΔΕ ΦΣΕΦΙΣΜΑ ΤΟΔΕ ΚΑΙ ΤΟΝ ΗΟΡΚΟΝ ΑΝΑΓΡΑΦΣΑΙ ΑΘΕΝΕΣΙ ΜΕΝ ΤΟΝ ΓΡΑΜΜΑΤΕΑ ΤΕΣ ΒΟΛΕΣ ΕΣΤΕΛΕΙ ΛΙΘΙΝΕΙ ΚΑΙ ΚΑΤΑΘΕΝΑΙ ΕΣ ΠΟΛΙΝ ΤΕΛΕΣΙ ΤΟΙΣ ΧΑΛΚΙΔΕΟΝ';
const letters=words.replaceAll(' ','');
const columns=15, pitch=.053, lead=.065, front=.16, top=2.23;
const gridWidth=pitch*columns, bottom=top-lead*(letters.length/columns);

// Connected stroke endpoints on a nine-unit grid. Each stroke tapers
// towards both ends so the chisel can leave little bridges at corners.
const alphabet={
  Α:'1135597591 3575', Β:'11151969877515 75836111', Γ:'111989',
  Δ:'11599111', Ε:'8919151181 1565', Η:'111519 919599 1595',
  Θ:'143171949779391714 4555', Ι:'5159', Κ:'111519 991591', Λ:'115991',
  Μ:'1119549991', Ν:'11199199', Ο:'143171949779391714', Π:'11199991',
  Ρ:'11151969877515', Σ:'9919551191', Τ:'195999 5159',
  Φ:'51535859 58171453949758', Χ:'115599 195591',
};

// Clip each stroke at the bisector of its junction with the next. Separate
// the cutouts by a sliver of stone so that even acute letters triangulate.
function grooves(letter,point,width){
  const rays={};
  const strokes=[];
  for(const path of alphabet[letter].split(' ')){
    for(let i=2;i<path.length;i+=2){
      const a=path.slice(i-2,i),b=path.slice(i,i+2);
      const axis=point(b).sub(point(a)).normalize();
      (rays[a]??=[]).push(axis);
      (rays[b]??=[]).push(axis.clone().negate());
      strokes.push([a,b,axis]);
    }
  }
  return strokes.map(([a,b,axis])=>{
    const n=new Vector2(-axis.y,axis.x);
    const length=point(b).distanceTo(point(a));
    const w=Math.min(width,length*.34);
    function corner(key,u,side){
      let t=rays[key].length>1?.17:1.12;
      for(const v of rays[key]){
        const d=1-u.dot(v);
        if(d>.0001)t=Math.max(t,side*n.dot(v)/d);
      }
      return point(key).addScaledVector(u,Math.min(.479*length,w*t+.00014)).addScaledVector(n,side*w);
    }
    const back=axis.clone().negate();
    return [point(a).addScaledVector(axis,.00012),corner(a,axis,-1),corner(b,back,-1),
      point(b).addScaledVector(back,.00012),corner(b,back,1),corner(a,axis,1)];
  });
}

function inscription(m,colors,rnd) {
  const x0=-gridWidth/2;
  for(let i=0;i<letters.length;i++){
    const x=x0+(i%columns)*pitch,y=top-(1+Math.floor(i/columns))*lead;
    const bounds=[[x,y],[x+pitch,y],[x+pitch,y+lead],[x,y+lead]].map(a=>new Vector2(...a));

    const sx=.0038+rnd()*.00038,sy=.00464+rnd()*.00045;
    const ox=x+pitch*.5+(rnd()-.5)*.0024,oy=y+lead*.5+(rnd()-.5)*.0028;
    const cuts=grooves(letters[i],pair=>new Vector2(ox+(Number(pair[0])-5)*sx,
      oy+(Number(pair[1])-5)*sy),.00215+.00064*rnd());
    const tris=ShapeUtils.triangulateShape(bounds,cuts);
    const rim=[...bounds,...cuts.flat()];
    const base=m.count;
    for(const p of rim)m.v(p.x,p.y,front,0,0,1);
    for(const [a,b,c] of tris)m.t(base+a,base+b,base+c);
    // Each groove has a valley and two differently lit sides. Leave no
    // plane underneath the carving. It stays solid at grazing angles.
    for(const cut of cuts){
      const depth=.0018+rnd()*.0011;
      const a=cut[1].clone().lerp(cut[5],.5);
      const b=cut[2].clone().lerp(cut[4],.5);
      const valley=[a,a,b,b,b,a];
      const tint=.12+.14*rnd();
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        const p=cut[j],q=cut[k],u=valley[j],v=valley[k];
        const start=m.count;
        const P=[p.x,p.y,front],Q=[q.x,q.y,front],U=[u.x,u.y,front-depth];
        if(u===v)m.triP(P,Q,U,[.55,0,0,0]);
        else m.quadP(P,Q,[v.x,v.y,front-depth],U,[.55,0,0,0]);
        for(let n=start;n<m.count;n++){
          const gain=n-start<2?tint+.23:tint*.46;
          colors[n]=[gain,gain*.79,gain*.58];
        }
      }
    }
  }
}

export function decreeGeometry(){
  const m=new MeshBuilder(),colors=[],rnd=mulberry32(406018);
  const shade=(rgb,draw)=>{
    const first=m.count;
    draw();
    for(let i=first;i<m.count;i++)colors[i]=rgb;
  };
  const course=(w,d,y0,y1,b=.007,aux=null)=>box(m,[-w,y0,-d],[w,y1,d],b,aux);
  // Keep the existing 1.42 × .96 m footprint and silhouette.
  course(.71,.48,-.26,.302,.018,[.28,.15,.1,0]);
  course(.667,.452,.302,.37,.009);
  course(.529,.226,.37,.431,.006,[.16,.1,.02,0]);
  course(.511,.198,.431,.457,.005);
  box(m,[-.48,.457,-front],[.48,2.64,front],.009,null,{pz:false});
  const panel=(x1,y1,x2,y2)=>m.quadP([x1,y1,front],[x2,y1,front],[x2,y2,front],[x1,y2,front]);
  panel(-.471,.466,.471,bottom);
  panel(-.471,top,.471,2.631);
  panel(-.471,bottom,-gridWidth/2,top);
  panel(gridWidth/2,bottom,.471,top);
  inscription(m,colors,rnd);
  course(.492,.175,2.64,2.667,.004,[.32,.05,0,0]);
  course(.516,.194,2.667,2.71);
  course(.567,.229,2.71,2.783,.009);
  course(.545,.213,2.783,2.819,.004);
  m.push().translate(0,2.819,-.18);
  extrudeOutline(m,[[-.532,0],[.532,0],[0,.36]],.36);
  m.pop();
  const rake=Math.atan2(.36,.532);
  for(const side of [-1,1]){
    m.push().translate(0,3.181,0).rotateZ(-side*rake);
    box(m,[side<0?-.683:-.013,-.008,-.22],[side<0?.013:.683,.043,.22],.004);
    m.pop();
    m.push().translate(side*.229,2.428,front-.001);
    rosette(m,.105,9,{detail:'low'});m.pop();
  }
  m.push().translate(0,2.936,.178);
  rosette(m,.091,11,{detail:'low'});m.pop();
  // An olive crown propped against the stone and a pair of small vessels.
  offerings(m,shade,rnd);
  const geo=m.geometry();
  const tint=new Float32Array(m.count*3);
  for(let i=0;i<m.count;i++)tint.set(colors[i]??[1,1,1],i*3);
  geo.setAttribute('color',new BufferAttribute(tint,3));
  return geo;
}

export function acropolisDecree(material,ground){
  const stele=new Mesh(decreeGeometry(),material);
  stele.name='acropolis:decree';
  const {pos:[x,z],rot}=decreeBase;
  stele.position.set(x,ground(x,z)-.12,z);
  stele.rotation.y=rot;
  stele.castShadow=stele.receiveShadow=true;
  return stele;
}

function offerings(m,shade,rnd){
  // Tangent to the ledge at six o'clock, tilted back towards the shaft.
  // A pair of unequal twigs overlap at the top of the crown.
  const first=m.count;
  m.push().translate(-.128,.582,.272).rotateX(-.466);
  const branch=(a,k=0)=>[
    (.229+.003*Math.sin(6*a))*Math.sin(a),
    -(.234+.003*Math.sin(5*a))*Math.cos(a),
    .006*Math.cos(6*a+k)+.003*Math.sin(17*a)
  ];
  for(const side of [-1,1]){
    shade([.175,.107,.044],()=>tube(m,(t,p)=>{
      const q=branch(side*t*3.28);
      for(let j=0;j<3;j++)p[j]=q[j];
    },t=>.0068-.0046*t,30,5));
    for(let i=0;i<37;i++){
      const a=side*(.117+(i+rnd()*.36)*.081);
      const q=branch(a);
      const twist=(i%2===0?1:-1)*(.44+.55*rnd());
      const length=.062+.034*rnd(),w=.007+.006*rnd();
      const age=rnd();
      const leaf=age<.23?[.42,.412,.21]:[.086+age*.09,.118+age*.116,.044+age*.03];
      m.push().translate(...q).rotateZ(a-side*Math.PI/2+twist).rotateX(.04+rnd()*.37).rotateY(rnd()*1.17-.53);
      // Folded, double-sided blades. The underside catches a silver edge.
      const A=[0,0,0],B=[-w,length*.43,.006],C=[0,length*.54,.002],
        D=[w,length*.43,.005],E=[.005*(rnd()-.5),length,.009];
      shade(leaf,()=>{
        m.triP(A,C,B);m.triP(B,C,E);m.triP(A,D,C);m.triP(C,D,E);
      });
      shade([.32,.36,.22],()=>{
        m.triP(B,C,A);m.triP(E,C,B);m.triP(C,D,A);m.triP(E,D,C);
      });
      if(i%6===1)shade([.084,.071,.038],()=>{
        m.translate(.008,.011,.003);ellipsoid(m,.0078,.012,.0072,7,4);
      });
      m.pop();
    }
  }
  // Narrow dyed wool ties falling from the crossed twigs.
  shade([.39,.05,.019],()=>{
    m.push().translate(0,.231,.012);ellipsoid(m,.029,.022,.022,9,5);m.pop();
    for(const side of [-1,1]){
      let last;
      for(let i=0;i<=16;i++){
        const t=i/16,y=.23-(side<0?.168:.254)*t;
        const x=side*t*.059+.011*Math.sin(8*t),z=.017+.056*t+.012*Math.sin(t*6);
        const strip=[[-.016+x,y,z-.008*Math.sin(6*t)],[.016+x,y,z+.009*Math.sin(6*t)]];
        if(last){
          m.quadP(last[0],strip[0],strip[1],last[1]);
          m.quadP(last[1],strip[1],strip[0],last[0]);
        }
        last=strip;
      }
    }
  });
  m.pop();
  // Seat the lowest blade on the ledge, with the back just touching
  // the upright. The projection of the rim on the ledge stays inside it.
  const coords=m.P.array;
  let low=Infinity,rear=Infinity;
  for(let i=first*3;i<coords.length;i+=3){
    low=Math.min(low,coords[i+1]);
    rear=Math.min(rear,coords[i+2]);
  }
  for(let i=first*3;i<coords.length;i+=3){
    coords[i+1]+=.369-low;
    coords[i+2]+=front-.001-rear;
  }
  const slip=[.043,.028,.021],clay=[.54,.182,.059];
  m.push().translate(.322,.37,.34);
  shade(slip,()=>lathe(m,[[.001,0],[.054,0],[.056,.012],[.041,.022],[.046,.034],
    [.101,.065],[.118,.085],[.116,.09],[.108,.088],[.097,.071],[.04,.045],[.001,.04]],24));
  shade(clay,()=>lathe(m,[[.111,.076],[.116,.081]],24));
  m.pop();
  m.push().translate(.57,.37,.313).rotateY(.33);
  shade(clay,()=>lathe(m,[[.001,0],[.057,0],[.057,.013],[.048,.023],[.066,.046],[.071,.126],
    [.064,.162],[.029,.188],[.026,.246],[.038,.261],[.037,.272],[.023,.272],[.019,.244],[.014,.21],[.001,.207]],22));
  shade(slip,()=>{
    for(const y of [.063,.079,.125])lathe(m,[[.068+(y-.063)*.06,y],[.069+(y-.063)*.06,y+.006]],22);
    lathe(m,[[.0265,.215],[.027,.246],[.039,.26],[.038,.2723],[.02,.2723]],22);
    tube(m,(t,p)=>{
      p[0]=.024+.04*t+.043*Math.sin(Math.PI*t);
      p[1]=.241-.085*t+.021*Math.sin(2*Math.PI*t);p[2]=0;
    },.009,11,6);
  });
  m.pop();
}

import {BufferGeometry,Float32BufferAttribute,CatmullRomCurve3,CylinderGeometry,LatheGeometry,PlaneGeometry,TorusGeometry,
  TubeGeometry,Vector2,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {hangingCup} from './painter-bench.js';
import {antefix} from './workshop-craft.js';

const turn=(pairs,count)=>new LatheGeometry(pairs.map(p=>new Vector2(...p)),count).rotateX(Math.PI/2);
const cord=(pts,r,n=14)=>new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),n,r,6);
const plank=(w,h,d,x,y,z,r=.004)=>new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z);

// Work in the face of the room lining. Keep both the support and its
// contents in this frame so rotations carry the pegs and cords together.
function rail(width,height,xs,r){
  const board=plank(width,height,.055,0,0,.025);
  const pegs=xs.map(x=>turn([[0,.034],[r*1.4,.034],[r*1.38,.056],[r,.064],
    [r,.136],[r*1.36,.141],[r*1.26,.149],[r*.8,.153],[0,.153]],10).translate(x,0,0));
  const heads=[-1,1].map(s=>new CylinderGeometry(.007,.011,.009,9)
    .rotateX(Math.PI/2).translate(s*(width*.5-.042),0,.055));
  return {board,pegs,heads};
}

// Pass a gathered fold around a peg, then let the two ends of the same
// mantle fall to different lengths. The woven border uses real rows of
// the fabric so it follows every pleat without a second layer of faces.
function mantle(x,phase,length,distant=false){
  const points=[],uv=[],cloth=[],border=[],edges=[];
  // Concentrate the cross sections at the support and the woven hem.
  // Between them the folds fall almost vertically under their own weight.
  // The paired costumes are behind a chest. Retain the woven borders
  // while spending fewer vertices on the middle of each hanging fold.
  const sections=distant?[0,.069,.142,.547,.789,.896,.947,1]:
    [0,.025,.069,.142,.294,.547,.789,.896,.947,1];
  const cols=distant?12:18,rows=sections.length-1,arc=distant?4:6;
  for(const side of [-1,1]){
    const start=points.length/3;
    for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
      const u=col/cols,t=sections[row];
      const fold=Math.sin(21*u+.65*t+phase)+.36*Math.sin(34*u-2*t+side);
      const width=.045+.158*(1-Math.exp(-4*t))+.033*t;
      const gather=1-Math.exp(-8*t);
      const x0=x+.028*t*Math.sin(phase+t)+side*(.017+width*u-.041*gather);
      const drop=length*(side<0?.84:1)-.22*u+.029*Math.cos(8*u+phase);
      const y=-t*drop-.015*t*fold;
      const z=.084+.049*u+.032*t+fold*(.004+.024*Math.sqrt(t))+.029*side*gather;
      points.push(x0,y,z);
      uv.push(.5+.5*side*u,1-t);
      if(!row||!col)continue;
      const n=start+row*(cols+1)+col;
      const group=row===rows-1||col===cols-1?border:cloth;
      const a=n-cols-2,b=n-cols-1;
      if(side===-1)group.push(a,b,n,a,n,n-1);
      else group.push(n,b,a,n-1,n,a);
      if(row===rows)edges.push(...(side<0?[n-1,n]:[n,n-1]));
      if(col===1)edges.push(...(side<0?[a,n-1]:[n-1,a]));
      if(col===cols)edges.push(...(side<0?[n,b]:[b,n]));
    }
  }
  // The underside of this fold touches the 14 mm peg. Join the
  // longitudinal edges of each pleat to both ends of the arch.
  const left=0,right=(rows+1)*(cols+1);
  let prev=left;
  for(let i=1;i<=arc;i++){
    const base=i===arc?right:points.length/3;
    const angle=Math.PI*i/arc;
    for(let j=0;j<=cols;j++){
      if(i<arc){
        const u=j/cols,r=.017+.045*u;
        const z=(1-i/arc)*points[3*j+2]+i/arc*points[3*(right+j)+2];
        points.push(x-r*Math.cos(angle),.014*Math.sin(angle)+.028*u*Math.sin(angle),z);
        uv.push(.5+u*(i/arc-.5),1);
      }
      if(j){
        const a=prev+j-1,b=base+j-1;
        (j===cols-1?border:cloth).push(a,b,a+1,b,b+1,a+1);
        if(j===1)edges.push(b,a);
        if(j===cols)edges.push(a+1,b+1);
      }
    }
    prev=base;
  }
  // Give the wool a turned edge and continuous normals through the
  // coloured bands. Keep both sides physically separate at grazing angles.
  const n=points.length/3,geo=new BufferGeometry();
  const back=points.map((v,i)=>i%3===2?v-.003:v);
  geo.setAttribute('position',new Float32BufferAttribute([...points,...back],3));
  geo.setAttribute('uv',new Float32BufferAttribute([...uv,...uv],2));
  for(const faces of [cloth,border])faces.push(...faces.map(j=>j+n).reverse());
  for(let i=0;i<edges.length;i+=2){
    const a=edges[i],b=edges[i+1];
    cloth.push(a,b,b+n,b+n,a+n,a);
  }
  geo.setIndex([...cloth,...border]);
  geo.computeVertexNormals();
  function surface(faces){
    geo.setIndex(faces);
    return geo.toNonIndexed();
  }
  return {body:surface(cloth),border:surface(border)};
}

// Rotate about both fastenings. The first vertex to touch the plaster
// determines the angle, including the lifted side of the hat brim.
function restOnWall(parts,y,z){
  let angle=Math.PI*.5;
  for(const g of parts){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const drop=y-p.getY(i),d=p.getZ(i)-z;
      const r=Math.hypot(drop,d);
      if(drop<=0||r<z)continue;
      angle=Math.min(angle,Math.asin(z/r)+Math.atan2(d,drop));
    }
  }
  for(const g of parts)g.translate(0,-y,-z).rotateX(angle).translate(0,y,z);
}

// A low straw crown with a bound edge. Give the flexible brim a slight
// rise on the two sides and let its cord bear on the same turned peg.
function sunHat(x,phase){
  const y=-.288,z=.09;
  const brim=turn([[0,-.002],[.082,-.002],[.131,-.011],[.19,-.018],
    [.201,-.017],[.204,-.013],[.2,-.006],[.17,-.005],[.124,-.002],
    [.108,.008],[.103,.046],[.095,.077],[.083,.093],
    [.061,.102],[.039,.108],[.015,.112],[0,.113]],40);
  const p=brim.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),k=Math.hypot(u,v);
    const lift=Math.max(0,k-.12)*(.28*Math.sin(3*Math.atan2(v,u)+phase)+.18);
    p.setZ(i,p.getZ(i)+lift);
  }
  brim.computeVertexNormals();
  const band=turn([[.109,.007],[.11,.012],[.108,.022],[.104,.024],[.103,.011],[.109,.007]],36);
  const tie=cord([[-.106,y+.049,z+.013],[-.139,y+.144,z+.021],
    [-.026,-.006,.11],[-.014,.012,.11],[0,.018,.11],[.014,.012,.11],
    [.026,-.006,.11],[.139,y+.144,z+.021],[.106,y+.049,z+.013]],.005,36);
  brim.translate(x,y,z);
  band.translate(x,y,z);
  restOnWall([brim,band],y+.049,z+.013);
  return {brim,band,tie:tie.translate(x,0,0)};
}

// Two performance mantles and a straw hat left beside the chest.
export function costumePegs(){
  const xs=[-.57,0,.57];
  return {timber:rail(1.458,.094,xs,.014),hat:sunHat(xs[2],1.91),
    scarlet:mantle(xs[0],2.26,1.43,true),gold:mantle(xs[1],.47,1.17,true)};
}

export function entrancePegs(spec){
  const props={
    'house-of-nikias':[1.94,1.92,.92,'linen','hat'],
    'choragos-house-south':[2.16,1.96,1.14,'madder'],
    'weavers-house':[2.63,1.79,1.01,'saffron'],
    'tripods-kapeleion':[2.17,1.84,.86,'hat','madder'],
    'olive-press-house':[-2.14,1.87,0,'hat'],
    'sculptors-atelier':[1.97,1.91,0,'palmette'],
    'pottery-of-euphronios':[2.42,1.82,0,'vessel'],
    'bakery-of-kriton':[2.68,1.83,0,'sieve'],
  }[spec.id];
  if(!props)return null;
  const [x,y,length,...loads]=props,phase=spec.x*.82+spec.z*.11;
  const xs=loads.length===1?[0]:[-.271,.271];
  const timber=rail(loads.length===1?.462:.924,.084,xs,.014);
  const rack={x,y,timber};
  for(const [i,item] of loads.entries()){
    if(item==='hat')rack.hat=sunHat(xs[i],phase);
    else if(item==='sieve')rack.sieve=sieve();
    else if(item==='palmette'||item==='vessel')rack.tablet=drawingBoard(item);
    else rack.mantle={...mantle(xs[i],phase,length),item};
  }
  return rack;
}

function sling(w,y,z){
  return cord([[-w,y,z],[-w,y+.024,z+.014],[-.026,-.006,.109],
    [-.014,.013,.109],[0,.019,.109],[.014,.013,.109],[.026,-.006,.109],
    [w,y+.024,z+.014],[w,y,z]],.005,36);
}

function sieve(){
  const y=-.357;
  const hoop=turn([[.196,.058],[.208,.058],[.213,.062],[.213,.139],
    [.211,.146],[.201,.146],[.196,.141],[.196,.058]],44).translate(0,y,0);
  const mesh=[];
  for(const x of [-1,1])mesh.push(new TorusGeometry(.212,.004,5,44).translate(0,y,.102+x*.028));
  for(let i=-20;i<=20;i++){
    const u=i*.0096,len=2*Math.sqrt(.199**2-u*u);
    mesh.push(new CylinderGeometry(.00165,.00165,len,4,1,true).translate(u,y,.075),
      new CylinderGeometry(.00165,.00165,len,4,1,true).rotateZ(Math.PI/2).translate(0,y+u,.078));
  }
  restOnWall([hoop,...mesh],y+.176,.125);
  return {hoop,mesh,tie:sling(.109,y+.176,.125)};
}

// A chalked board hangs by its two upper corners. Repeat the stone
// worker's actual setting-out lines at full scale. The pottery carries
// a smaller study of the neck, belly and handles of a storage jar.
function drawingBoard(kind){
  const stone=kind==='palmette';
  const w=stone?.41:.332,h=stone?.536:.442;
  const y=-.164-h/2;
  const board=plank(w,h,.022,0,y,.072);
  const face=plank(w-.039,h-.04,.004,0,y,.084,.001);
  const ink=[];
  if(stone){
    const {guide}=antefix('layout');
    for(const g of guide)ink.push(g.translate(0,-.681,.009));
  }else{
    const stroke=pts=>ink.push(cord(pts.map(([x,v])=>[x,y+v,.086]),.0029,22));
    for(const s of [-1,1]){
      stroke([[s*.045,-.174],[s*.031,-.139],[s*.073,-.075],
        [s*.094,.023],[s*.077,.057],[s*.034,.087],[s*.031,.16],[s*.049,.172]]);
      stroke([[s*.048,.077],[s*.066,.126],[s*.061,.142],[s*.031,.136]]);
    }
    for(const [r,v] of [[.046,-.175],[.089,-.011],[.094,.019],[.048,.172]])
      stroke([[-r,v],[.004,v-.003],[r,v]]);
  }
  restOnWall([board,face,...ink],-.177,.074);
  return {board,face,ink,tie:sling(w*.37,-.177,.074)};
}

export function potteryRack(){
  const r=.009;
  const timber=rail(.99,.074,[-.34,-.02,.30],r);
  const painted=hangingCup(-.34,r),clay=hangingCup(-.02,r);
  // The two ends of one cord pass through the pierced upper corners.
  const tie=cord([[.217,-.094,.074],[.217,-.082,.081],[.272,-.012,.095],
    [.29,.009,.096],[.30,.014,.096],[.31,.009,.096],[.328,-.012,.095],
    [.383,-.082,.081],[.383,-.094,.074]],.005,28);
  const plaque=plank(.24,.30,.019,.30,-.22,.065,.006);
  const face=new PlaneGeometry(.216,.271).translate(.30,-.22,.0755);
  return {timber,painted,clay,plaque,tie,face};
}

// A short rule sits on two lipped cleats above the measuring bows.
// The clay samples hang from their own pins so the gauges can swing free.
export function measuringRack(){
  const samples=[-.293,-.108],x=.258;
  const timber=rail(1.02,.095,[...samples,x],.009);
  const scale=plank(.764,.049,.021,-.027,.1005,.04);
  const cleats=[-.337,.283].flatMap(cx=>[
    plank(.032,.052,.039,cx,.05,.038),
    plank(.032,.018,.076,cx,.067,.052),
    plank(.032,.04,.014,cx,.078,.079)
  ]);
  const marks=Array.from({length:39},(_,i)=>{
    const h=i%4===0?.025:i%2===0?.016:.010;
    return new PlaneGeometry(.003,h).translate(-.388+.019*i,.124-h*.5,.051);
  });
  const pieces=samples.map((cx,i)=>{
    const top=i===0?-.14:-.17;
    const tile=plank(.127,.153,.019,cx,top-.0765,.084,.007);
    const tie=cord([[cx-.046,top-.016,.091],[cx-.046,top+.002,.097],
      [cx-.013,0,.11],[cx-.009,.010,.11],[cx,.013,.11],[cx+.009,.010,.11],
      [cx+.013,0,.11],[cx+.046,top+.002,.097],[cx+.046,top-.016,.091]],.004,28);
    return {tile,tie};
  });
  const arms=[-1,1].map(s=>{
    const z=.091+s*.012;
    return cord([[x,0,z],[x+s*.031,-.042,z],[x+s*.105,-.219,z],
      [x+s*.087,-.324,.091],[x+s*.043,-.372,.091],[x+s*.025,-.374,.091]],.012,22);
  });
  const collar=turn([[.010,.075],[.019,.075],[.023,.078],[.023,.104],
    [.021,.116],[.018,.118],[.010,.118],[.010,.075]],16).translate(x,-.001,0);
  return {timber,gauges:{scale,cleats,marks,pieces,arms,collar}};
}

function apron(phase){
  const cloth=new PlaneGeometry(1,1,28,20);
  const {position:p}=cloth.attributes;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),t=.5-p.getY(i);
    const fold=23*u+.65*Math.cos(7*u+phase)+.83*t+phase;
    const gather=1-Math.exp(-4*t);
    const w=.052+.253*gather+.074*t;
    const x=-.44+w*u+.019*t*Math.sin(4*t+phase);
    const hem=.778+.051*Math.sin(phase)+.038*Math.sin(8*u+phase*.5)+.009*Math.sin(fold);
    const y=-.037-t*hem-.01*t*Math.cos(12*u+phase);
    const z=.102-.021*t+(.005+.026*gather)*Math.sin(fold)+.009*t*Math.cos(37*u-phase);
    p.setXYZ(i,x,y,z);
  }
  cloth.computeVertexNormals();
  // A small fabric loop bears on the peg through the gathered top.
  const loop=new TorusGeometry(.031,.006,6,20).translate(-.44,-.011,.102);
  return {cloth,loop};
}

function hempCoil(){
  const turns=[];
  for(let i=0;i<4;i++){
    const pts=[];
    const rx=.082+.004*Math.sin(i*4),ry=.129+i*.006;
    for(let j=0;j<16;j++){
      const t=j*Math.PI/8;
      pts.push(new Vector3(.44+rx*Math.sin(t)*(1-.29*Math.cos(t)),
        .022+ry*(Math.cos(t)-1),.076+i*.018+.006*Math.sin(2*t)));
    }
    turns.push(new TubeGeometry(new CatmullRomCurve3(pts,true),24,.008,6,true));
  }
  const tail=cord([[.44,-.272,.13],[.49,-.252,.13],[.522,-.182,.126],
    [.538,-.24,.115],[.526,-.363,.118],[.531,-.40,.12]],.008,18);
  return {turns,tail};
}

export function dipper(){
  const ring=new TorusGeometry(.029,.0055,6,18).translate(-.15,-.0095,.105);
  const handle=new CylinderGeometry(.006,.009,.37,9).translate(-.15,-.221,.105);
  const bowl=turn([[0,0],[.022,.003],[.041,.011],[.053,.023],[.061,.036],
    [.057,.04],[.048,.026],[.036,.016],[.021,.009],[0,.006]],20)
    .scale(1,1.18,1).translate(-.15,-.465,.081);
  return {ring,handle,bowl};
}

export function herbBundle(phase=0){
  const tie=new TorusGeometry(.031,.006,6,18).translate(.15,-.011,.109);
  const binds=[tie],stems=[],leaves=[];
  for(const y of [-.061,-.078])binds.push(new TorusGeometry(.017,.005,5,12)
    .rotateX(Math.PI/2).translate(.15,y,.109));
  for(let i=0;i<7;i++){
    const a=i*2.4+phase;
    const point=(r,y)=>[.15+r*Math.cos(a),y,.109+r*Math.sin(a)];
    const stem=cord([point(.011,-.034),point(.012,-.079),point(.041,-.18),point(.067,-.29-.047*Math.sin(2*a))],.003,6);
    stems.push(stem);
    // Each pair of curled leaves originates on the same drooping stem.
    // Use the olive texture's midrib and keep the outline in the mesh.
    for(let j=0;j<9;j++){
      const root=stem.parameters.path.getPointAt(.27+.089*j);
      const yaw=a+Math.sin(3*i+j)+Math.PI*(j%2),width=.006+.002*Math.cos(i+4*j);
      const blade=new PlaneGeometry(1,1,3,2);
      const {position:p,uv}=blade.attributes;
      for(let k=0;k<p.count;k++){
        const t=p.getX(k)+.5,q=2*p.getY(k),curve=Math.sin(t*Math.PI);
        p.setXYZ(k,.033*t,-t*(.025+.01*Math.sin(i+j))+.007*curve+.003*Math.abs(q)*curve,
          (width*curve+.0003)*q);
        uv.setXY(k,.078+.844*t,.5+.056*(t-.5)-q*(.012+.217*curve));
      }
      blade.computeVertexNormals();
      blade.rotateX(.48*Math.sin(yaw*2)).rotateY(yaw).translate(root.x,root.y,root.z);
      leaves.push(blade);
    }
  }
  return {binds,stems,leaves};
}

export function workshopRack({phase=0,hasHerbs=true,hasRope=true,hasUtensil=false}={}){
  const timber=rail(1.18,.105,[-.44,-.15,.15,.44],.014);
  return {timber,linen:apron(phase),coil:hasRope?hempCoil():null,
    ladle:hasUtensil?dipper():null,herbs:hasHerbs?herbBundle(phase):null};
}

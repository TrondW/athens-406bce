// The creation of Pandora on the face of the east-room pedestal.
// Stevens, Hesperia 24 (1955), pp. 255–261, gives a possible count and
// field dimensions. The sequence, poses and division of gold and ivory are
// interpretive. The Pergamon fragment informs the central group. A chariot
// at the left and a departing rider at the right frame the divine assembly.
import * as T from 'three';

// Cast, centre X, height, yaw, lean, maximum width, mirror, projection, turn of face, optional ground level.
// Vary both the spacing and the turns in each conversation. The three
// attendants left of Pandora turn to her while Athena leans in from right.
const floor=-.351;
const assembly=[
  [8,-3.512,.60,1.10,-.13,.38,1,.061,1.04],  // Helios
  [6,-3.265,.45,-.14,.22,.48,1,.081,0,-.32],
  [2,-2.796,.527,.96,-.066,.342,1,.076,.59],
  [4,-2.467,.663,1.23,-.047,.264,1,.085,1.31],
  [3,-2.213,.626,-.83,-.048,.236,1,.076,-.52],
  [5,-1.831,.387,1.46,.042,.478,-1,.089,-1.1],
  [1,-1.496,.595,1.19,-.052,.341,1,.066,1.04],
  [4,-1.185,.672,.64,-.052,.264,1,.083,1.24],
  [3,-.932,.645,-.83,-.041,.239,-1,.062,.983],
  [3,-.687,.611,.79,-.024,.212,1,.091,.755],
  [3,-.399,.642,1.21,-.111,.215,1,.087,1.26],
  [3,0,.667,.05,0,.251,1,.097,.045],          // Pandora
  [0,.365,.697,.82,.052,.354,-1,.085,-.941],  // Athena
  [4,.722,.678,1.11,.036,.273,-1,.077,-1.19],  // Hephaistos
  [2,1.081,.539,1.26,-.038,.326,-1,.092,-1.05],
  [8,1.472,.672,.918,.014,.478,-1,.076,-.625],
  [3,1.823,.641,1.282,.065,.248,-1,.081,-1.27],
  [4,2.133,.672,.35,.038,.265,-1,.073,-.665],
  [0,2.465,.662,1.084,.02,.348,1,.081,-.95],
  [2,2.837,.512,.879,.078,.359,-1,.091,-.9],
  [3,3.101,.635,-.767,-.042,.218,-1,.078,.81],
  [6,3.462,.486,.094,-.098,.485,1,.074,0],
  [3,3.412,.407,-.77,.054,.169,-1,.094,-.92,-.145], // Selene
];
const smooth=T.MathUtils.smoothstep;

// Preserve the contour of the far arm by setting it in lower relief. Key
// the back into the panel, leaving the feet on the same carved ledge.
function compress(source,[id,x,height,yaw,lean,width,mirror,projection,turn,y=floor]){
  const g=source.clone();
  g.rotateY(yaw);
  if(id!==6){
    g.computeBoundingBox();
    const p=g.attributes.position;
    const min=g.boundingBox.min.y,range=g.boundingBox.max.y-min;
    for(let i=0;i<p.count;i++){
      const t=(p.getY(i)-min)/range;
      const curve=t*t-.5*t;
      const u=p.getX(i)+range*lean*(.5-t+curve*.25);
      p.setX(i,u);
    }
  }else g.rotateZ(lean);
  g.computeBoundingBox();
  const size=g.boundingBox.getSize(new T.Vector3());
  const w=Math.min(width,height*size.x/size.y);
  g.center();
  g.scale(mirror*w/size.x,height/size.y,projection/size.z);
  if(mirror<0){
    const a=g.index.array;
    for(let i=0;i<a.length;i+=3){
      const t=a[i];a[i]=a[i+1];a[i+1]=t;
    }
  }
  g.translate(x,y+height/2,projection/2);
  g.computeVertexNormals();
  const {position,normal}=g.attributes;
  for(let i=0;i<position.count;i++){
    const cut=smooth(-normal.getZ(i),.23,.63);
    const front=.013+position.getZ(i)*.86;
    position.setZ(i,front-(front+.004)*cut);
  }
  g.computeVertexNormals();
  return g;
}

// Keep a common vertex normal across the border between the two inlays.
function gilt(id,t,x){
  switch(id){
    case 0: case 1: return t>.86 || (t>.279 && t<.775 && Math.abs(x)<.129);
    case 2: return t<.763;
    case 3: return t<.855;
    case 4: return t<.815;
    case 5: return t<.323;
    case 6: return false;
    case 8: return t<.535 && t>.41;
  }
}

// Small forward-facing relief heads preserve the profile of the nose, the
// brow and chin. Bands on the vertex rings separate the gilt crown from
// the ivory without cutting the figure along a lighting discontinuity.
function reliefGrid(rows,columns,sample){
  const p=[],f=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=columns;c++){
    p.push(...sample(r,c));
    const i=r*(columns+1)+c;
    if(c&&r)f.push(i-columns-2,i-columns-1,i,i-columns-2,i,i-1);
  }
  const g=new T.BufferGeometry();
  g.setIndex(f);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.computeVertexNormals();
  return g;
}

const profile=[
  [-.98,.29,.43,.05],[-.86,.52,.77,.065],[-.68,.69,.83,.08],
  [-.53,.78,.87,.055],[-.41,.85,.91,.31],[-.35,.89,.94,.37],
  [-.043,.947,.85,.27],[.123,.985,1.02,.103],
  [.36,1.05,1.03,.04],[.51,1.04,.978,.015],
  [.756,.90,.838,0],[.965,.61,.545,0],[1.083,.14,.13,0],
];
function portrait(add,g,pose){
  const [id,x,H]=pose,turn=pose[8],base=pose[9]??floor;
  const rider=base!==floor;
  const R=rider?.027:id===5?.036:.041;
  const p=g.attributes.position;
  const y=base+H-R*(id<=1?2.28:1.03);
  // Locate the cast head independently of the raised hand of Helios.
  let lo=Infinity,hi=-Infinity,z=0;
  for(let i=0;i<p.count;i++){
    if(Math.abs(p.getY(i)-y)>.028 || id===8&&Math.abs(p.getX(i)-x)>.074)continue;
    lo=Math.min(lo,p.getX(i));hi=Math.max(hi,p.getX(i));
    z=Math.max(z,p.getZ(i));
  }
  const X=(lo+hi)/2,centre=z-R*.24;
  const c=Math.cos(turn),s=Math.sin(turn);
  for(let i=0;i<p.count;i++){
    const dx=p.getX(i)-X,dy=p.getY(i)-y;
    const amount=.42*smooth(dy/R,-1.4,-.41)*(1-smooth(Math.abs(dx)/R,1,1.46));
    p.setX(i,X+dx*(1-amount));
    p.setZ(i,p.getZ(i)*(1-amount));
  }
  // Tight spacing around the turn of the nose. Sparse towards the ears.
  const rings=[-2.87,-2.24,-1.55,-1.05,-.55,-.169,0,.169,.55,1.05,1.55,2.24,2.87];
  const mask=reliefGrid(profile.length-1,rings.length-1,(r,j)=>{
    const [h,w,d,nose]=profile[r],a=rings[j];
    const t=Math.sin(a)*w;
    const eye=(r===6 && Math.abs(a)===.55)?.13:0;
    const u=Math.cos(a)*d+(j===6?nose:0)-eye;
    const hair=r>7&&r<12?(j%2===0?.076:-.043):0;
    return [X+R*.90*(t*c+u*s)*(1+hair),y+h*R,
      centre+R*.685*(u*c-t*s)*(1+hair)];
  });
  add(mask,(i)=>i>=8*rings.length,true);
}

function robe(add,g,pose,index){
  const [id,x,H,yaw]=pose;
  if((id!==3 || pose[9]!==undefined) && !(id===0 && pose[6]===-1))return;
  // A folded garment flares from the waist. The tips of the channels
  // change course as the weight shifts from one leg to the other.
  const count=18,step=x===0?1:.93;
  const lean=(id===0?.046:.014)*Math.sin(yaw);
  const hem=x+lean*.24;
  const p=g.attributes.position;
  const bounds=[];
  for(let i=0;i<=6;i++){
    const t=i/6,y=floor+.006+t*H*.57;
    let z=0;
    for(let j=0;j<p.count;j++){
      if(Math.abs(p.getY(j)-y)<.064&&Math.abs(p.getX(j)-x)<.064)z=Math.max(z,p.getZ(j));
    }
    bounds.push(z);
  }
  const skirt=reliefGrid(6,count,(i,j)=>{
    const t=i/6;
    const a=(j/count-.5)*Math.PI;
    const offset=.075*Math.sin(index*.94+j*.7);
    const wave=.042*Math.sin(j*2.39+t*1.31);
    const w=step*(.117-.046*t-.012*Math.sin(2*Math.PI*t));
    const depth=Math.min(.104,bounds[i]+.017);
    const fold=(.903+(j%2===0?.093:-.075)+wave)*Math.cos(a);
    return [hem+w*Math.sin(a+offset)+lean*t,
      floor+.005+H*t*.55+.005*Math.sin(a*6+index)*(1-t),
      depth*fold*(1-.44*smooth(t,.74,1))-.0015];
  });
  add(skirt,true);
}

function attributes(add){
  function fillet(points,radius=.005,steps=12){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(path,steps,radius,5,false),true);
  }
  function rod(x,y,length,angle,r,z){
    add(new T.CylinderGeometry(r,r,length,7,1,true).rotateZ(angle).translate(x,y,z),true);
  }
  function boss(x,y,z,r){
    add(new T.SphereGeometry(r,8,5).scale(1,1,.65).translate(x,y,z),true);
  }

  // A four-spoked wheel, rail, reins and bridle give the rising sun a
  // different silhouette to the retiring moon at the opposite end.
  const wx=-3.56,wy=-.253;
  add(new T.TorusGeometry(.089,.009,6,28).translate(wx,wy,.087),true);
  rod(wx,wy,.178,.34,.006,.087);
  rod(wx,wy,.178,Math.PI/2+.34,.006,.087);
  boss(wx,wy,.088,.017);
  fillet([[-3.69,-.133,.058],[-3.47,-.141,.067],[-3.43,-.235,.075],[wx,wy,.086]],.009);
  fillet([[-3.36,.127,.06],[-3.248,.081,.064],[-3.107,.049,.064]],.0035,8);
  fillet([[-3.17,.105,.036],[-3.144,.058,.064],[-3.105,.044,.064],[-3.10,.069,.035]],.004,7);
  for(let i=-3;i<=3;i++){
    const a=i*.44;
    add(new T.ConeGeometry(.012,i%2?.048:.062,6,1,true)
      .rotateZ(a).translate(-3.497-.056*Math.sin(a),.208+.056*Math.cos(a),.043),true);
  }
  add(new T.TorusGeometry(.055,.008,6,15,Math.PI*1.24)
    .rotateZ(Math.PI*.88).translate(3.423,.279,.031),true);
  fillet([[3.44,.127,.073],[3.524,.028,.061],[3.664,.029,.053]],.004,9);
  // The gift of a veil runs from an attendant's hand over Pandora to
  // Athena. Carve a rolled edge and a gathering of cloth beneath it.
  const cloth=new T.CatmullRomCurve3([
    [-.341,.086,.086],[-.248,.037,.077],[-.156,.069,.057],
    [-.074,.245,.038],[-.045,.312,.046],[0,.331,.053],
    [.049,.303,.045],[.087,.217,.043],[.146,.094,.063],[.234,.091,.091]
  ].map(p=>new T.Vector3(...p)));
  const veil=reliefGrid(4,36,(i,j)=>{
    const t=j/36,v=i/4,p=cloth.getPoint(t);
    const w=.012+.031*(1-Math.cos(4*Math.PI*t));
    return [p.x,p.y-w*(1-v),p.z-(1-v)*.026+(i%2?-.01:0)];
  });
  add(veil,true);
  add(new T.TubeGeometry(cloth,35,.0055,5,false),true);
  fillet([[-.049,.207,.032],[-.019,.199,.085],[.019,.199,.085],[.047,.207,.032]],.005,9);
  boss(0,.195,.087,.013);
  boss(.235,.092,.086,.026);
  fillet([[-.053,.064,.061],[-.046,.024,.087],[.022,.019,.093],[.064,.036,.060]],.006,10);
  for(const [x,y,tilt] of [[-1.36,.034,-.23],[2.576,.071,.212]]){
    const roundel=reliefGrid(5,19,(i,j)=>{
      const a=Math.PI*2*j/19;
      const k=1-.198*i;
      return [x+.047*k*Math.cos(a),y+.093*k*Math.sin(a),.064+.026*(1-k*k)];
    });
    roundel.translate(-x,-y,0).rotateZ(tilt).translate(x,y,0);
    add(roundel,true);
    boss(x,y,.091,.012);
  }
  rod(-3.664,-.18,.098,.18,.006,.062);
  fillet([[-3.68,-.23,.064],[-3.599,-.245,.07],[-3.405,-.218,.057]],.007,6);
  // The outer pair wear diagonal mantles caught at one shoulder.
  for(const [x,hand] of [[-3.53,-1],[1.51,1]]){
    const mantle=reliefGrid(8,12,(i,j)=>{
      const t=i/8,u=j/12;
      const top=.147+.024*hand-.163*u;
      const sweep=.018*Math.sin(t*4+u);
      return [x+(hand*.022+.013)*t+(.104-.059*t)*(u*2-1)+sweep-.005,
        -.207+(top+.207)*t+.04*u*u,
        (.085-.014*t)*Math.sin(Math.PI*u)+.012*(j%2)];
    });
    add(mantle,true);
  }
  rod(1.69,-.003,.688,0,.007,.074);
  boss(1.69,.339,.074,.014);
}

export function pandoraRelief(figures){
  const batches=Array.from({length:2},()=>({position:[],normal:[],index:[]}));
  function add(g,material,wholeBand=false){
    const idx=g.index.array, {position,normal}=g.attributes;
    const tags=new Uint8Array(position.count);
    if(typeof material==='function'){
      for(let i=0;i<position.count;i++)tags[i]=+material(i);
    }else tags.fill(+material);
    const remap=batches.map(()=>new Int32Array(tags.length).fill(-1));
    for(let i=0;i<idx.length;i+=3){
      if(position.getZ(idx[i])<0 && position.getZ(idx[i+1])<0 && position.getZ(idx[i+2])<0)continue;
      const style=tags[idx[i]]+tags[idx[i+1]]+tags[idx[i+2]]>=(wholeBand?3:2)?1:0;
      const batch=batches[style],map=remap[style];
      for(let j=i;j<i+3;j++){
        const n=idx[j];
        if(map[n]<0){
          map[n]=batch.position.length/3;
          batch.position.push(position.getX(n),position.getY(n),position.getZ(n));
          batch.normal.push(normal.getX(n),normal.getY(n),normal.getZ(n));
        }
        batch.index.push(map[n]);
      }
    }
  }
  assembly.forEach((pose,i)=>{
    const id=pose[0],source=figures[id],g=compress(source,pose);
    if(id!==6)portrait(add,g,pose);
    robe(add,g,pose,i);
    const p=source.attributes.position;
    let min=Infinity,max=-Infinity;
    for(let j=0;j<p.count;j++){
      min=Math.min(min,p.getY(j));
      max=Math.max(max,p.getY(j));
    }
    g.computeVertexNormals();
    add(g,j=>gilt(id,(p.getY(j)-min)/(max-min),p.getX(j)/(max-min)));
  });
  attributes(add);
  function geometry(batch){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(batch.position,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(batch.normal,3));
    g.setIndex(batch.index);
    return g;
  }
  return {gold:geometry(batches[1]),ivory:geometry(batches[0])};
}

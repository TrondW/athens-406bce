import {BufferAttribute, BoxGeometry, CylinderGeometry, LatheGeometry, TorusGeometry, TubeGeometry,
  CatmullRomCurve3, Vector2, Vector3, Shape, ExtrudeGeometry, BufferGeometry,
  Float32BufferAttribute, DodecahedronGeometry, Quaternion} from 'three/webgpu';
import {quarryBlank} from './rough-marble.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {press,atelier,wheel} from './workshop-layout.js';
import {timberBoard} from './timber-fittings.js';

const pi=Math.PI;
const box=(w,h,d,x,y,z)=>new RoundedBoxGeometry(w,h,d,1,Math.min(.012,Math.min(w,h,d)*.09)).translate(x,y,z);
const lathe=(profile,x,y,z,n=28)=>new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),n).translate(x,y,z);
const ring=(r,t,x,y,z)=>new TorusGeometry(r,t,5,36).rotateX(pi/2).translate(x,y,z);
const cord=(points,r,segments,loop=false)=>new TubeGeometry(
  new CatmullRomCurve3(points.map(p=>new Vector3(...p)),loop),segments,r,6,loop);

// The mill scoop fits in the strip of clear timber outside the bedstone.
export function mealScoop(){
  const bowl=lathe([[0,0],[.026,0],[.038,.007],[.047,.024],[.048,.037],
    [.045,.038],[.042,.031],[.032,.014],[.021,.008],[0,.008]],0,0,0,20)
    .scale(1,1,1.28);
  const handle=lathe([[0,.041],[.011,.046],[.013,.063],[.009,.126],
    [.012,.16],[.009,.17],[0,.174]],0,0,0,10)
    .rotateX(pi/2+.091).translate(0,.027,0);
  const place=g=>g.rotateY(-.29).translate(-.437,0,.113);
  return {bowl:place(bowl),handle:place(handle)};
}

// Fan of bundled switches, with their cut ends on the floor. Shearing
// by height preserves the foot and places the upper end against the wall.
export function whiskBroom(x,y,z,yaw,reach,lean){
  const height=1.23;
  const place=g=>{
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=p.getY(i)/height;
      p.setX(i,p.getX(i)+lean*t+.007*Math.sin(Math.PI*t));
      p.setZ(i,p.getZ(i)-t*(reach-.013));
    }
    g.computeVertexNormals();
    return g.rotateY(yaw).translate(x,y,z);
  };
  const handle=place(lathe([[0,.16],[.014,.16],[.016,.265],[.014,.52],
    [.015,.731],[.013,1.12],[.013,height],[0,height]],0,0,0,8));
  const switches=[],bindings=[];
  for(let n=0;n<43;n++){
    const a=n*2.39996,dist=Math.sqrt((n+.3)/43);
    const base=n%4===0?0:.006*(1+Math.sin(4.84*n)),tip=.276+.013*Math.sin(13*n);
    const twig=new CylinderGeometry(.004,.007+.002*Math.sin(n*4.7),1,4,2,true);
    const p=twig.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=.5+p.getY(i),bend=(1-t)**1.82;
      const width=.022+dist*(.009+.101*bend),depth=.018+dist*(.009+.027*bend);
      p.setXYZ(i,p.getX(i)+Math.cos(a)*width,base+(tip-base)*t,p.getZ(i)+Math.sin(a)*depth);
    }
    switches.push(place(twig));
  }
  for(const [h,r] of [[.199,.044],[.211,.04],[.222,.037],[.248,.034]]){
    const wrap=new TorusGeometry(r,.005,4,16).rotateX(pi/2);
    bindings.push(place(wrap.scale(1,1,.84).translate(0,h,0)));
  }
  return {handle,switches,bindings};
}

// A low serving bowl and a hearth cauldron use the same bronze vessel.
// On the hearth the iron tripod carries the bowl directly. All three feet
// finish level, including on the tall, splayed version over the coals.
export function lebes(x,y,z,scale,yaw,raised=false){
  const mount=g=>g.scale(scale,scale,scale).rotateY(yaw).translate(x,y,z);
  const lift=raised?.20/scale:0;
  const bowl=mount(lathe([[0,.050],[.052,.054],[.09,.068],[.125,.091],
    [.16,.112],[.181,.132],[.196,.153],[.207,.175],[.213,.196],
    [.216,.217],[.215,.234],[.208,.25],[.193,.278],[.198,.284],[.205,.286],
    [.207,.291],[.204,.295],[.196,.297],[.186,.295],[.181,.285],
    [.174,.257],[.169,.235],[.156,.202],[.14,.177],[.119,.153],
    [.089,.134],[.048,.123],[0,.12]],0,lift,0,36));
  const handles=[];
  for(const side of [-1,1]){
    // The upper arc of each ring hangs over a headed pin.
    const pin=lathe([[.011,.189],[.016,.207],[.016,.215],[.007,.222],
      [.007,.241],[.013,.244],[.013,.248],[.008,.252],[0,.253]],0,0,0,14);
    handles.push(mount(pin.rotateZ(-side*pi/2).translate(0,lift+.25,0)),
      mount(new TorusGeometry(.042,.007,8,24).rotateY(pi/2).translate(side*.231,lift+.222,0)));
  }
  const h=lift+.088,collar=mount(new TorusGeometry(.145,.013,10,36).rotateX(pi/2).translate(0,h,0));
  const legs=[];
  for(let i=0;i<3;i++){
    const leg=lathe([[0,0],[.017,0],[.017,.007],[.012,.016],
      [.01,h-.02],[.013,h-.012],[.013,h],[0,h]],0,0,0,10);
    const p=leg.attributes.position;
    for(let j=0;j<p.count;j++)
      p.setX(j,p.getX(j)+.145+(raised?.135:.024)*(1-p.getY(j)/h));
    leg.computeVertexNormals();
    legs.push(mount(leg.rotateY(2*pi*i/3)));
  }
  return {bowl,handles,collar,legs};
}

// A pleated dust cover over an existing storage-jar lid. The fired lip and
// lid knob carry the fabric. Draw the folds in tightly at the neck, then
// let the loose corners spread back out over the shoulder.
export function jarCover(x,z,scale,phase){
  const profile=[
    [.337,.881,.031,.031],[.298,.914,.019,.014],[.269,.946,.006,0],
    [.259,.969,0,0],[.271,.999,.004,0],[.315,1.027,.012,0],
    [.334,1.047,.009,0],[.337,1.069,.007,0],[.332,1.089,.005,0],
    [.299,1.09+.037/scale,.004,0],[.267,1.09+.046/scale,.002,0],
    [.151,1.09+.051/scale,.001,0],[.053/scale,1.09+.087/scale,0,0],
    [.038/scale,1.09+.089/scale,0,0],[0,1.09+.089/scale,0,0],
  ];
  const cloth=lathe(profile,0,0,0,64),p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){
    const [r,y,depth,drop]=profile[i%profile.length];
    const a=Math.PI*2*Math.floor(i/profile.length)/64;
    const fold=.68*Math.sin(13*a+phase)+.32*Math.cos(8*a-2*phase);
    const radius=scale*(r+depth*(.75+fold));
    const corner=.5+.5*Math.cos(4*a+phase);
    p.setXYZ(i,x+radius*Math.sin(a),scale*(y-drop*corner),z+radius*Math.cos(a));
  }
  cloth.computeVertexNormals();
  const ties=[.964,.978].map(y=>ring(.267*scale,.008*scale,x,y*scale,z));
  const knot=(u,y,r)=>[x+scale*(Math.sin(phase)*r+Math.cos(phase)*u),
    y*scale,z+scale*(Math.cos(phase)*r-Math.sin(phase)*u)];
  for(const sign of [-1,1])ties.push(cord([
    knot(-sign*.026,.971,.264),knot(sign*.012,.963,.277),knot(sign*.008,.978,.283),
    knot(-sign*.018,.95,.298),knot(-sign*.046,.88,.385),knot(-sign*.052,.791+.026*sign,.414),
  ],.007*scale,16));
  return {cloth,ties};
}

// Lever and hanging weights, following the press type depicted on an
// archaic Attic skyphos (MFA 99.525). The shop, scale, load and arrangement
// are a reconstruction. The woven packs are dry in the summer setting.
export function olivePress(){
  const {z,pivot,weight}=press;
  const bed=.52, pitch=.075, packs=7, cover=bed+pitch*packs;
  const slope=-.11, beamH=.25, contact=cover+.085+.16;
  // The half-height in the vertical section increases with beam pitch.
  const beamY=x=>contact+(beamH/2+.08)*(Math.hypot(1,slope)-1)+beamH/2+slope*x;
  const timber=[],cedar=[],stone=[],worn=[],rope=[],cloth=[],clay=[],dark=[],woodEnd=[];
  const shadows=[[0,0,z,1.79,1.79],[0,0,z+.88,.72,.72],[weight,0,z,1.33,.93]];
  // Low dressed stone drum with an annular runoff groove and an open
  // spout draining into a separate two-handled settling bowl.
  stone.push(lathe([[0,0],[.546,0],[.55,.04],[.526,.055],[.514,.352],[.50,.364],[0,.364]],0,0,z));
  worn.push(lathe([[0,.364],[.57,.364],[.596,.389],[.602,.471],[.593,.474],
    [.56,.476],[.534,.478],[.49,.478],[.47,.511],[.456,bed],[0,bed]],0,0,z,42));
  worn.push(new LatheGeometry([[.559,.47],[.59,.47],[.601,.5],[.601,.535],[.586,.55],[.56,.54],[.559,.47]]
    .map(v=>new Vector2(...v)),42,.146,pi*2-.292).translate(0,0,z));
  const spill=(w,h,d,y,x)=>new BoxGeometry(w,h,d).rotateX(.081).translate(x,y,z+.71);
  worn.push(spill(.19,.058,.35,.432,0),spill(.037,.082,.35,.492,-.076),spill(.037,.082,.35,.492,.076));
  clay.push(lathe([[0,0],[.12,0],[.126,.034],[.161,.049],[.23,.137],[.256,.254],[.264,.271],[.262,.285],
    [.235,.285],[.228,.267],[.20,.14],[.117,.06],[0,.052]],0,0,z+.88));
  for(const sign of [-1,1]){
    const x=.225*sign;
    clay.push(cord([[x,.19,z+.79],[1.34*x,.231,z+.82],[1.34*x,.231,z+.94],[x,.19,z+.97]],.018,10));
  }

  // The face of each pack stays flat under load. Compress the side wall
  // and its bindings together so they follow the same uneven perimeter.
  for(let i=0;i<packs;i++){
    const x=.008*Math.cos(i*1.53), cz=z+.005*Math.sin(i*1.7), y=bed+i*pitch, r=.401+.011*Math.sin(i*2.24);
    const shape=g=>{
      const p=g.attributes.position;
      for(let k=0;k<p.count;k++){
        const a=Math.atan2(p.getX(k),p.getZ(k)),h=p.getY(k);
        const bulge=.008*Math.sin(3*a+2.3*i)+.004*Math.sin(7*a-1.7*i);
        const scale=1+bulge/r;
        const sag=.003*Math.sin(5*a+i)*Math.sin(pi*Math.min(1,h/pitch));
        p.setXYZ(k,x+scale*p.getX(k),y+h+sag,cz+scale*p.getZ(k));
      }
      return g;
    };
    cloth.push(shape(lathe([[0,0],[r-.024,0],[r-.004,.012],[r,.034],[r-.003,.061],[r-.024,pitch],[0,pitch]],0,0,0,36)));
    for(const dy of [.015,.035,.055])rope.push(shape(ring(r-(dy===.035?.002:.008),.008,0,dy,0)));
    dark.push(shape(ring(r-.022,.005,0,.073,0)));
    // Tuck both ends into the fibre. Reverse the stitch across short
    // stretches of worn edging to show a few hand-laced repairs.
    const bind=(a,lean,extra=0)=>{
      const path=[[.009,-.019],[.017,.001],[.034,.009+extra],[.055,.004],[.066,-.019]].map(([h,dr])=>{
        const theta=a+lean*(h-.037);
        return new Vector3((r+dr)*Math.sin(theta),h,(r+dr)*Math.cos(theta));
      });
      rope.push(shape(new TubeGeometry(new CatmullRomCurve3(path),5,.0042,3)));
    };
    const count=32+i%4;
    for(let j=0;j<count;j++){
      const a=(j+.36*i+.08*Math.sin(2.7*j+i))*2*pi/count;
      const repair=(i===2&&j<=2)||(i===5&&j>=27&&j<=30);
      bind(a,repair?1.92:.67+.43*Math.sin(1.3*j+.56*i));
      if(repair)bind(a,-1.92,.003);
    }
  }
  cedar.push(new CylinderGeometry(.436,.436,.085,36).translate(0,cover+.0425,z));
  timber.push(new CylinderGeometry(.08,.08,.46,18).rotateX(pi/2).translate(0,cover+.165,z));

  // Anchor post and pivot pin, with stone shoes under both cheeks.
  for(const sign of [-1,1]){
    const cz=z+sign*.225;
    stone.push(box(.5,.29,.43,pivot,.145,cz),box(.426,.12,.355,pivot,.35,cz));
    timber.push(timberBoard(.285,1.78,.188,pivot,1.3,cz,.012));
    cedar.push(timberBoard(.35,.085,.226,pivot,2.145,cz,.085*.09));
    for(const dy of [.51,.558,1.86,1.91])cedar.push(timberBoard(.312,.036,.214,pivot,dy,cz,.036*.09));
    shadows.push([pivot,0,cz,.84,.78]);
  }
  const angle=Math.atan(slope);
  const beam=timberBoard(4.48,beamH,.237,0,0,0,.018).rotateZ(angle).translate(.48,beamY(.48),z);
  timber.push(beam);
  for(const sign of [-1,1]){
    woodEnd.push(new BoxGeometry(.006,beamH-.014,.225).rotateZ(angle)
      .translate(.48+sign*2.24*Math.cos(angle),beamY(.48)+sign*2.24*Math.sin(angle),z));
  }
  cedar.push(new CylinderGeometry(.065,.065,.807,16).rotateX(pi/2).translate(pivot,beamY(pivot),z));
  for(const sign of [-1,1]){
    woodEnd.push(new CylinderGeometry(.053,.053,.013,12).rotateX(pi/2).translate(pivot,beamY(pivot),z+sign*.405));
  }
  // Paired sling loops cradle separate weights. Flat turns keep the
  // ropes clear of the stone faces and bind them to the timber above.
  for(const sign of [-1,1]){
    const x=weight+sign*.209;
    const top=.53+.066*sign,bottom=top-.375;
    const high=beamY(x)+beamH*.5*Math.hypot(1,slope)+.017;
    worn.push(box(.358,.375,.413,x,top-.1875,z));
    // The beam slopes but the underside of each weight is level. Rest
    // the rope on both solids, with a straight run across each surface.
    for(const dx of [-.091,.091]){
      const y=high+slope*dx;
      const side=[[.079,y],[.109,y-.002],[.132,y-.017],[.136,y-.047],
        [.136,y-.27],[.136,y-.375],[.175,(y-.375+top)/2],
        [.221,top+.022],[.224,top-.026],[.224,bottom+.036],
        [.221,bottom+.006],[.203,bottom-.012],[.177,bottom-.017]];
      const path=[[0,y],...side,[0,bottom-.017],...side.reverse().map(([d,h])=>[-d,h])];
      rope.push(cord(path.map(([d,h])=>[x+dx,h,z+d]),.018,48,true));
    }
    // Three turns bind all four strands. An elliptical tie left the
    // corners outside the binding and floated in the centre of the sling.
    const corners=[];
    for(const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
      const start=Math.atan2(b,a)-pi/4;
      for(let j=0;j<=3;j++){
        const t=start+j*pi/6;
        corners.push([a*.091+.029*Math.cos(t),b*.136+.029*Math.sin(t)]);
      }
    }
    for(const dy of [.299,.325,.351])
      rope.push(cord(corners.map(([dx,dz])=>[x+dx,high-dy,z+dz]),.012,28,true));

  }
  return {
    materials:{palePoros:stone,wellheadWornRim:worn,hempRope:rope,linenSack:cloth,terracottaPot:clay,
      darkTimber:timber,cedar,splitWoodEnd:woodEnd,darkRecess:dark},
    shadows,
  };
}

// Residue from past pressings in the porous stone, clay and woven packs.
// The summer press stays dry. Keep the original surface gloss and relief.
const stainedFinishes=new WeakMap();
export function pressWear(group,mats){
  const stone=mats.wellheadWornRim,clay=mats.terracottaPot;
  const absorbent=new Set([stone,clay,mats.linenSack,mats.hempRope]);
  const clamp=x=>Math.max(0,Math.min(1,x));
  for(const mesh of group.children){
    const {geometry:g,material:m}=mesh;
    if(!mesh.isMesh||mesh.isInstancedMesh||!absorbent.has(m))continue;
    const p=g.attributes.position;
    const paint=new BufferAttribute(new Uint8Array(p.count*3).fill(255),3,true);
    let used=false;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)-press.z,y=p.getY(i);
      if(Math.abs(x)>.61||z<-.61||z>1.15||y>1.05)continue;
      const r=Math.hypot(x,z);
      let stain;
      if(m===stone){
        // The groove is darkest at the foot of the lip. Runoff leaves
        // the crest, outside of the drum and both counterweights pale.
        const basin=clamp((r-.452)*23)*clamp((.609-r)*29)*clamp((y-.43)*27)*clamp((.542-y)*16);
        const chute=z>.533&&Math.abs(x)<.103&&y>.424&&y<.49;
        stain=chute ? .47+.9*(z-.53) : basin*.8;
      }else if(m===clay){
        // Keep the exterior, the foot and both handles the colour of fired clay.
        const d=Math.hypot(x,z-.88);
        if(d>.21||y<.05||d>.12+(y-.06)*1.06)continue;
        stain=.77-.26*clamp((y-.06)/.08);
      }else{
        if(r>.43||y<.5199)continue;
        const layer=(y-.52)/.075;
        const imprint=.5+.5*Math.cos(2*pi*layer);
        const patch=.5+.5*Math.sin(16*x+9*z+2*Math.sin(26*z)+Math.cos(4*layer));
        stain=(.23+.21*imprint+.38*patch)*(1-.043*layer);
        if(m===mats.hempRope)stain*=.76;
      }
      const fleck=.94+.1*Math.sin(22*x+35*y-17*z)+.08*Math.sin(83*x+66*z+12*y);
      const amount=clamp(stain*fleck);
      if(amount<.01)continue;
      paint.setXYZ(i,1-.67*amount,1-.69*amount,1-.83*amount);
      used=true;
    }
    if(!used)continue;
    g.setAttribute('color',paint);
    if(!stainedFinishes.has(m))stainedFinishes.set(m,Object.assign(m.clone(),{vertexColors:true}));
    mesh.material=stainedFinishes.get(m);
  }
}

// Acropolis Museum Ακρ. 3392 supplies the reference scale, number of leaves
// and arrangement of volutes. The curves here are an original reconstruction.
// Independent ribs let a partly cut block show the layout beneath the carving.
export function antefix(stage){
  const stone=[],guide=[],leaves=[];
  const blank=stage==='layout',cut=stage==='carving';
  const base=.163, front=.077, step=pi/13;
  const outline=new Shape();
  outline.moveTo(-.145,.032);
  outline.lineTo(.145,.032);
  outline.lineTo(.145,base);
  if(blank){
    outline.lineTo(.166,base);
    outline.lineTo(.166,.487);
    outline.lineTo(-.166,.487);
    outline.lineTo(-.166,base);
  }else{
    for(let i=0;i<=78;i++){
      const a=i*pi/78;
      const r=1-.03*Math.pow(Math.cos(13*a),4);
      outline.lineTo(.165*r*Math.cos(a),base+.322*r*Math.sin(a));
    }
  }
  outline.lineTo(-.145,base);
  outline.closePath();
  const body=new ExtrudeGeometry(outline,{depth:.14,bevelThickness:.003,bevelSize:.003,bevelSegments:2});
  stone.push(body.translate(0,0,front-.143),box(.34,.043,.24,0,.0215,0),box(.303,.021,.183,0,.051,0));
  const direction=(phi,r,d)=>[.163*Math.sin(phi)*r,base+.327*Math.cos(phi)*r,front+d];
  for(let leaf=-6;leaf<=6;leaf++){
    const angle=leaf*step;
    const draw=blank||(cut&&leaf>1);
    if(draw){
      guide.push(cord([.17,.38,.72,.943].map(t=>direction(angle,t,.0004)),.0017,9));
      continue;
    }
    const p=[],uv=[],indices=[];
    const rows=15,cols=10;
    for(let row=0;row<=rows;row++){
      const t=row/rows;
      const width=.43*Math.pow(Math.sin(t*pi),.29);
      for(let col=0;col<=cols;col++){
        const u=2*col/cols-1, phi=angle+step*width*u;
        const relief=.003+Math.sin(pi*t)**.47*(.024+.014*Math.abs(u))*(1-u**6);
        const d=row===0||row===rows||!col||col===cols ? -.001 : relief;
        p.push(...direction(phi,.114+t*.886,d));
        uv.push((leaf+6+col/cols)/13,t);
        if(row&&col){
          const i=row*(cols+1)+col;
          if(row>1)indices.push(i-cols-2,i-cols-1,i);
          if(row<rows)indices.push(i-cols-2,i,i-1);
        }
      }
    }
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(p,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    leaves.push(g);
    stone.push(g);
  }
  // Two scrolls rising to the heart of the fan.
  for(const sign of [-1,1]){
    const draw=blank||(cut&&sign>0);
    const points=[[0,.205,front+.001],[sign*.023,.144,front+(draw?.001:.012)]];
    for(let i=0;i<30;i++){
      const phi=pi+.32+i*.303;
      const r=.052-.00142*i;
      points.push([sign*(.078+Math.cos(phi)*r),.116+Math.sin(phi)*r,front+(draw?.0004:.009)]);
    }
    (draw?guide:stone).push(cord(points,draw?.0016:.012,58));
  }
  if(!blank)stone.push(new CylinderGeometry(.026,.032,.038,18).rotateX(pi/2).translate(0,.182,front+.012));
  return {stone,guide,leaves};
}

// A wooden level stored over the unfinished blocks. Two wall pegs
// carry the legs. The suspended weight clears the scale on the crosspiece.
export function plumbFrame(wallZ){
  const timber=[],cedar=[],bronze=[],red=[],rope=[];
  const x=-1.18,top=2.591,fall=1.044,run=.568,z=wallZ+.056;
  const angle=Math.atan2(run,fall),slope=run/fall;
  const pin=(x,y,r,length,depth)=>new CylinderGeometry(r,r,length,12)
    .rotateX(pi/2).translate(x,y,wallZ+depth);
  const scaleY=top-.648;
  for(const sign of [-1,1]){
    const arm=box(.073,Math.hypot(run,fall)+.073,.042,0,0,0);
    cedar.push(arm.rotateZ(sign*angle).translate(x+sign*run/2,top-fall/2,z));
    const y=top-.384;
    const support=x+sign*((top-y)*slope-(.0365+.022)/Math.cos(angle));
    bronze.push(pin(support,y,.022,.11,.054),pin(support,y,.03,.011,.11),
      pin(x+sign*(top-scaleY)*slope,scaleY,.012,.061,.087));
  }
  timber.push(box(.834,.076,.031,x,scaleY,z+.036));
  for(let i=-7;i<=7;i++){
    const h=i===0?.065:i%3===0?.035:.018;
    red.push(new BoxGeometry(.005,h,.002).translate(x+i*.019,scaleY+.035-h*.5,z+.052));
  }
  bronze.push(pin(x,top,.019,.135,.088),pin(x,top,.025,.012,.161));
  const bobY=top-.882;
  const bob=lathe([[0,0],[.036,.058],[.036,.067],[.022,.092],[.014,.096],[.013,.118],[0,.118]],
    x,bobY,z+.088,16);
  bronze.push(bob);
  const length=top-bobY-.109;
  rope.push(new CylinderGeometry(.004,.004,length,7).translate(x,top-length/2,z+.088),
    new TorusGeometry(.021,.005,6,16).translate(x,top,z+.088));
  return {timber,cedar,bronze,red,rope};
}

export function carvingBench(wallZ=-4.19){
  const {floor,z,benchWidth,benchDepth}=atelier;
  const timber=[],cedar=[],marble=[],iron=[],poros=[],guide=[],clay=[],pigment=[];
  const shadows=[],top=.94;
  for(const sign of [-1,1]){
    const x=.754*sign;
    poros.push(box(.438,.181,.82,x,floor+.0905,z),
      box(.376,.57,.75,x,floor+.466,z),box(.434,.069,.805,x,floor+.7855,z));
    shadows.push([x,floor,z,.97,1.23]);
  }
  for(let i=-1;i<=1;i++)timber.push(timberBoard(benchWidth,.1,benchDepth/3-.004,0,top-.05,z+i*benchDepth/3,.1*.09));
  for(const [stage,x,dz,yaw] of [['layout',-.707,-.13,.38],['finished',-.112,.069,-.092],['carving',.544,-.04,-.25]]){
    const {stone,guide:sketch}=antefix(stage);
    const pose=g=>g.rotateY(yaw).translate(x,top,z+dz);
    marble.push(...stone.map(pose));
    guide.push(...sketch.map(pose));
    shadows.push([x,top,z+dz,.55,.44,yaw]);
  }

  // A hammer, points and flat chisels are lying on the bench beside the
  // cut pieces. Give each tool a supported resting face.
  const turn=(g,x,dz,yaw)=>g.rotateY(yaw).translate(x,top,z+dz);
  iron.push(turn(box(.122,.049,.053,0,.0245,0),-.79,.162,.37));
  cedar.push(turn(new CylinderGeometry(.014,.021,.225,9).rotateX(pi/2)
    .translate(0,.022,.115).rotateX(Math.atan(.008/.2275)),-.79,.162,.37));
  shadows.push([-.79,top,z+.162,.23,.16,.37]);
  // Lay an octagonal face of each shaft flat on the wood. Follow the
  // taper from butt to shoulder and pitch the flat edge to the plank.
  const flat=Math.cos(pi/8),pitch=Math.atan(.003*flat/.182);
  for(const [i,x] of [.25,.494,.743].entries()){
    const yaw=.84-i*.36, dz=.298-i*.016;
    const pose=g=>turn(g.rotateX(pitch).translate(0,.0125*flat*Math.cos(pitch),0),x,dz,yaw);
    const taper=(rt,rb,h)=>new CylinderGeometry(rt,rb,h,8,1,false,pi/8).rotateX(pi/2);
    iron.push(pose(taper(.011,.014,.182)));
    if(i===0)iron.push(pose(taper(.002,.011,.047).translate(0,0,.112)));
    else iron.push(pose(box(.027,.008,.044,0,.004-.0125*flat+.132*Math.tan(pitch),.11)));
    shadows.push([x,top,z+dz,.066,.32,yaw]);
  }
  // Red layout pigment and a second shallow pan of powdered ochre.
  for(const [x,dz,fill] of [[-.407,-.212,guide],[.896,-.153,pigment]]){
    clay.push(lathe([[0,0],[.044,0],[.061,.028],[.057,.036],[.05,.032],[.043,.014],[0,.014]],x,top,z+dz,16));
    fill.push(new CylinderGeometry(.05,.047,.01,12).translate(x,top+.021,z+dz));
    shadows.push([x,top,z+dz,.182,.182]);
  }

  // Keep the threshold clear. Chips cluster around the recently cut
  // scroll and drop from the working edge, thinning toward the doorway.
  let seed=3392;
  const unit=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  // Seat each flake on a face, never on a vertex. Keep its full
  // footprint away from open plank joints, tools and earlier flakes.
  const obstacles=iron.map(g=>{g.computeBoundingBox();return g.boundingBox});
  const flakes=[],seat=new Quaternion(),goldenAngle=pi*(3-Math.sqrt(5));
  for(let i=0;i<126;i++){
    const onBench=i<32;
    const a=unit()*pi*2, r=unit()**2;
    const cx=onBench?.715+.22*Math.cos(a)*r:.42+1.1*Math.cos(a)*r;
    const centerZ=onBench?z+.215+.036*Math.sin(a)*r:.41+.744*Math.sin(a)*r;
    const scale=(onBench?.014:.031)*(.25+unit()**2);
    const sx=.7+unit(),sy=.25+unit()*.46,sz=.5+unit();
    const radius=scale*Math.max(sx,sz);
    const chip=new DodecahedronGeometry(scale);
    if(!i)seat.setFromUnitVectors(new Vector3().fromBufferAttribute(chip.attributes.normal,0),new Vector3(0,-1,0));
    chip.applyQuaternion(seat).scale(sx,sy,sz).rotateY(a);
    chip.computeBoundingBox();
    // Search a spiral around the original point until it fits.
    for(let k=0;k<512;k++){
      const reach=(onBench?.008:.015)*Math.sqrt(k),turn=a+goldenAngle*k;
      const x=cx+Math.cos(turn)*reach,cz=centerZ+Math.sin(turn)*reach;
      if(onBench){
        if(x-radius<.33||x+radius>benchWidth/2-.012||
           cz-radius<z+benchDepth/6+.012||cz+radius>z+benchDepth/2-.012)continue;
        if(obstacles.some(({min,max})=>x+radius>min.x&&x-radius<max.x&&
          cz+radius>min.z&&cz-radius<max.z))continue;
      }else if(cz-radius<z+.412||cz+radius>1.24||Math.abs(x)+radius>1.6)continue;
      if(flakes.some(f=>f.onBench===onBench&&
        (f.x-x)**2+(f.cz-cz)**2<(f.radius+radius+.001)**2))continue;
      flakes.push({x,cz,radius,onBench});
      marble.push(chip.translate(x,(onBench?top:floor)-chip.boundingBox.min.y,cz));
      break;
    }
  }
  // Spare rough blanks on timber sleepers at the back of the court.
  for(const sign of [-1,1]){
    timber.push(timberBoard(2.84,.148,.152,-1.52,floor+.074,-3.45+sign*.204,.012));
  }
  for(let i=0;i<5;i++){
    const x=-2.555+i*.512;
    marble.push(quarryBlank(.476,.37,.64,x,floor+.333,-3.45,107+i));
    if(i===0||i===1||i===4)marble.push(quarryBlank(.442,.336,.604,x,floor+.686,-3.45,214+i));
    shadows.push([x,floor,-3.45,.82,1.15]);
  }
  const frame=plumbFrame(wallZ);
  timber.push(...frame.timber);
  cedar.push(...frame.cedar);
  guide.push(...frame.red);
  return {materials:{palePoros:poros,marbleTrim:marble,cedar,darkTimber:timber,
    pigmentRed:guide,pigmentOchre:pigment,wroughtIron:iron,terracottaPot:clay,
    bronze:frame.bronze,hempRope:frame.rope},shadows};
}

// Low hand-turned trochos. Wheel dimensions and material are conjectural.
// See E. Hasaki, Ancient Greek Potters' Wheels (CAMWS, 2010).
export function pottersWheel(){
  const {x,z,top,radius:r}=wheel;
  const stone=[lathe([[0,0],[.238,0],[.239,.056],[.215,.078],[.176,.079],[.174,.111],[0,.111]],x,0,z)];
  const timber=[lathe([[0,.087],[.106,.087],[.106,.124],[.078,.14],[.068,.343],
    [.096,.348],[.096,top-.059],[0,top-.059]],x,0,z)];
  const head=lathe([[0,-.101],[.126,-.101],[.151,-.085],[r-.044,-.085],
    [r-.004,-.071],[r,-.057],[r,-.014],[r-.008,-.004],[r-.02,0],[0,0]],x,top,z,48);
  // A thumb-compressed foot, lifted shoulder and rounded lip. Keep the
  // wall thickness through the turn and carry each throwing line through
  // the seam. The high shoulder is still slightly off centre on the wheel.
  const profile=[[0,0],[.105,0],[.107,.004],[.105,.009],[.096,.014],[.09,.022]];
  const n=96;
  const rise=f=>.029+f*.30;
  const body=f=>.089+.079*Math.pow(Math.sin(pi*f),1.24)*(1.16-.35*f)-.005*f;
  for(let i=0;i<=n;i++)profile.push([body(i/n),rise(i/n)]);
  profile.push([.085,.335],[.09,.34],[.091,.345],[.089,.349],[.085,.351],
    [.08,.350],[.076,.347],[.074,.343],[.073,.336]);
  for(let i=n;i>=0;i-=2)profile.push([body(i/n)-.012,rise(i/n)]);
  profile.push([.053,.023],[0,.021]);
  const vase=lathe(profile,x,top,z,64);
  // Parameterise by arc length, so the slip has the same scale on both
  // sides of the lip despite the sparser sampling of the inner wall.
  const length=[0];
  for(let i=1;i<profile.length;i++)
    length.push(length[i-1]+Math.hypot(profile[i][0]-profile[i-1][0],profile[i][1]-profile[i-1][1]));
  const {position:pos,uv}=vase.attributes;
  for(let i=0;i<pos.count;i++){
    uv.setY(i,length[i%profile.length]/length.at(-1));
    const dx=pos.getX(i)-x,dz=pos.getZ(i)-z,a=Math.atan2(dz,dx);
    const h=Math.max(0,pos.getY(i)-top),f=h/.351;
    const w=Math.max(0,Math.min(1,(h-.026)*40,(.339-h)*40));
    const ridge=w*(.00125*Math.sin(273*h+2*Math.sin(34*h)+a)+.00042*Math.cos(553*h+a));
    const radius=Math.hypot(dx,dz)+ridge+.0022*f*Math.sin(a*2+.67);
    pos.setXYZ(i,x+radius*Math.cos(a)+.003*f*f,
      top+h+.0018*f**5*Math.sin(a*3),z+radius*Math.sin(a));
  }
  vase.computeVertexNormals();
  // Average the coincident normals at the wrapped seam after shaping.
  const normals=vase.attributes.normal, stride=profile.length;
  for(let i=0;i<stride;i++){
    const j=i+64*stride;
    const v=new Vector3().fromBufferAttribute(normals,i)
      .add(new Vector3().fromBufferAttribute(normals,j)).normalize();
    for(const k of [i,j])normals.setXYZ(k,v.x,v.y,v.z);
  }
  const curls=[];
  // Uneven bands of wet slip dragged under the hand. Flatten the ends
  // and vary the width as the disc carries excess material around.
  for(const [base,start,turn,width] of [[.107,.22,6.29,.024],[.135,1.26,4.3,.012],
    [.16,2.56,4.97,.006],[.181,.93,2.5,.014],[.208,3.68,1.89,.006]]){
    const ribbon=new TorusGeometry(base,.001,6,64,turn);
    const p=ribbon.attributes.position;
    for(let i=0;i<p.count;i++){
      const f=(i%65)/64,a=start+f*turn,t=pi*2*Math.floor(i/65)/6;
      const q=.07+.93*Math.sin(pi*f)**.54;
      const r=base+.008*f+.003*Math.sin(a*3)+
        width*q*(.81+.16*Math.sin(a*7)+.08*Math.cos(a*11))*Math.cos(t);
      p.setXYZ(i,x+r*Math.sin(a),top+.00135*q*(1+Math.sin(t)),z+r*Math.cos(a));
    }
    ribbon.computeVertexNormals();
    curls.push(ribbon);
  }
  // Shaved ribbons thin towards each broken end and curl over themselves.
  for(const [a,d,size,turn] of [[.22,.259,.033,6.86],[.63,.29,.016,3.52],[2.08,.243,.041,5.51]]){
    const curl=new TorusGeometry(size,.004,6,28,turn);
    const p=curl.attributes.position;
    for(let i=0;i<p.count;i++){
      const f=(i%29)/28,u=a+f*turn,t=pi*2*Math.floor(i/29)/6;
      const w=.001+.004*Math.sin(f*pi)**.48;
      const r=size*(.38+.83*f)+Math.cos(t)*w*.62;
      p.setXYZ(i,x+d*Math.cos(a)+r*Math.sin(u),
        top+w*(1+Math.sin(t))+.008*(1-f)**4,z+d*Math.sin(a)+r*.76*Math.cos(u));
    }
    curl.computeVertexNormals();
    curls.push(curl);
  }
  return {stone,timber,head,vase,curls};
}

// Successive rectangular sections run from the outer foot up the sides
// and down the inner funnel. The bottom is an annulus, open to the bedstone.
export function hopperStone(){
  const path=[[.226,.166,0],[.23,.17,.005],[.23,.17,.14],[.225,.165,.145],
    [.182,.133,.145],[.177,.128,.141],[.139,.009,.018],[.139,.009,0]];
  const points=[];
  const sections=path.map(([a,b,y])=>[[-a,y,-b],[a,y,-b],[a,y,b],[-a,y,b]]);
  for(const [i,lower] of sections.entries()){
    const upper=sections[(i+1)%sections.length];
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      points.push(...lower[j],...upper[j],...upper[k],...lower[j],...upper[k],...lower[k]);
    }
  }
  const stone=new BufferGeometry();
  stone.setAttribute('position',new Float32BufferAttribute(points,3));
  stone.computeVertexNormals();
  // A partial load, with the end of the feed slit still visible. Low
  // frequency variation is in the sloped surface, kernels catch rim light.
  const kernels=[],surface=[],idx=[];
  function fill(t,s){
    const y=.02+.083*Math.sin(t*pi)**.83+.018*(1-t)-.005*s*s;
    const width=.009+.97*Math.max(y-.018,0);
    return [-.139+.211*t,y,width*s];
  }
  for(let i=0;i<=28;i++){
    for(let j=0;j<=8;j++){
      surface.push(...fill(i/28,j/4-1));
      const k=i*9+j;
      if(i&&j)idx.push(k-10,k,k-1,k-10,k-9,k);
    }
  }
  const mound=new BufferGeometry();
  mound.setAttribute('position',new Float32BufferAttribute(surface,3));
  mound.setIndex(idx);
  mound.computeVertexNormals();
  for(let i=0;i<184;i++){
    const angle=i*2.39996;
    const [x,y,z]=fill((i+.4)/184,((i*.618034)%1-.5)*1.83);
    kernels.push(new DodecahedronGeometry(.0021,0).scale(2,.86,1).rotateY(angle*1.63)
      .translate(x,y+.0006,z));
  }
  return {stone,grain:[mound,...kernels]};
}

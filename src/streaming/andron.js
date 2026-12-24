// The two fictional households share an architectural type. Keep the
// furnishings anchored to the rear wall as the depth of each court varies.
import {Color,DataTexture,RedFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,BoxGeometry,BufferGeometry,Float32BufferAttribute,Quaternion,CatmullRomCurve3,CylinderGeometry,ExtrudeGeometry,LatheGeometry,PlaneGeometry,Shape,SphereGeometry,TorusGeometry,TubeGeometry,Vector2,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function andronPlan(id){
  if(id==='choragos-house-south')return {
    rehearsal:true, wall:'choragos', tableX:-.53, lampX:-2.08, lampDepth:1.62, couchX:-.41,
    entrance:{jar:[.92,3.24,-.28],basket:[-.96,3.34,.31,.91]},
    hangings:[[-1.11,.77,1.96],[1.11,.77,1.96]],
  };
  return {
    rehearsal:false, wall:'andron_courtyard', tableX:-.06, lampX:1.81, lampDepth:2.13, couchX:.04,
    entrance:{jar:[-.92,3.45,.42],basket:[.89,3.29,-.45,.84]},
    hangings:[[.06,1.52,1.92]],
  };
}

// Keep both the walk model and the furniture relative to the same plaster.
// The rehearsal court leaves its flanks open. Costumes and a musician's
// stool take the place of the two side couches in the dining household.
export function andronSeating(spec){
  const {rehearsal,couchX}=andronPlan(spec.id);
  const hw=spec.w/2-.46,back=.46-spec.d/2;
  const couches=[{x:couchX,z:back+.88,ry:.02,hasThrow:!rehearsal}];
  if(!rehearsal)couches.push(
    {x:-hw+.96,z:back+2.36,ry:Math.PI/2-.03,hasThrow:false},
    {x:hw-.96,z:back+2.42,ry:-Math.PI/2+.04,hasThrow:true});
  const plants=rehearsal?[]:[[-3.08,-1.86,1.55,1.06],[3.04,-1.94,-.92,.92]];
  const stool=rehearsal?[-2.96,back+1.38,-.46]:[-1.42,back+2.38,.68];
  const chest=rehearsal?[3.39,back+.76,1.36,.63,.59,-.085]:null;
  return {couches,plants,stool,chest};
}

// Measured at the working surface of small_wooden_table_01. The turned
// knobs stand 9 mm above its flat boards and cannot support the crockery.
export const supperTable={yaw:-.06,scale:.84,height:.7110573};

const turn=(profile,count)=>new LatheGeometry(profile.map(p=>new Vector2(...p)),count);

// A shallow carved rosette within a bead-and-cove border. The small
// bronze pins repeat the motif at both ends of the altar bolsters.
export function rosette(radius){
  const profile=[[0,.154],[.09,.15],[.15,.126],[.183,.071],[.212,.052],
    [.247,.082],[.348,.096],[.554,.091],[.67,.073],[.714,.044],[.74,.019],
    [.77,.025],[.818,.065],[.872,.081],[.918,.071],[.975,.042],[1,-.017]];
  const g=turn(profile.reverse(),radius<.07?32:64),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const index=profile.length-1-i%profile.length;
    if(index<5||index>10)continue;
    const a=Math.atan2(p.getX(i),p.getZ(i)),t=(index-5)/5;
    const ridge=(.5+.5*Math.cos(8*a))**.73;
    const h=p.getY(i)+Math.sin(t*Math.PI)*(.114*ridge-.051);
    const stretch=1+.064*Math.sin(t*Math.PI)*(ridge-.77);
    p.setXYZ(i,p.getX(i)*stretch,h,p.getZ(i)*stretch);
  }
  g.rotateX(Math.PI/2).scale(radius,radius,radius);
  g.computeVertexNormals();
  return g;
}

// The detached lid offsets the centre of the opening in wicker_basket_02.
// Keep the basket's own tilted floor beneath the rolls and folded linen.
export function basketContents(rehearsal){
  if(!rehearsal){
    const liner=turn([[0,.02704],[.036,.02704],[.089,.057],[.112,.118],
      [.127,.242],[.134,.293],[.136,.316],[.131,.328],[.122,.316],
      [.11,.303],[.103,.301],[0,.301]],36);
    const {position:p,uv}=liner.attributes;
    for(let i=0;i<p.count;i++){
      const a=2*Math.PI*uv.getX(i),y=p.getY(i),r=Math.hypot(p.getX(i),p.getZ(i));
      const t=Math.min(1,r/.12),f=.011*Math.sin(8*a)+.029*Math.cos(5*a+y*8);
      const x=p.getX(i)*(1+t*f),z=p.getZ(i)*(1+t*f);
      const fold=Math.max(0,y-.301)*.58*Math.sin(9*a-.71);
      p.setXYZ(i,x-.117,y+fold,z+.019);
    }
    liner.computeVertexNormals();
    const fruit=[['food_pomegranate_01',-.176,.029,.3],
      ['food_apple_01',-.068,.077,1.1],['food_apple_01',-.085,-.047,-.68]];
    return {liner,fruit,top:.301};
  }
  const rolls=[],cords=[];
  for(const [x,y,z,h,r,lean] of [
    [-.178,.04014,-.029,.55,.036,.08],[-.071,.03523,-.029,.47,.039,-.05],
    [-.071,.03437,.066,.63,.036,-.09],[-.178,.03104,.066,.512,.035,.04]]){
    const mount=g=>g.rotateZ(lean).translate(x,y,z);
    const lip=[[0,0],[r,0],[r,h-.005],[r-.001,h]];
    for(let i=1;i<=4;i++){
      lip.push([r-.005*i+.002,h-.002],[r-.005*i,h-.0005*i]);
    }
    lip.push([r-.022,h-.004],[r-.022,h-.073],[0,h-.073]);
    const sheet=turn(lip,22);
    const {position:p,uv}=sheet.attributes;
    for(let i=0;i<p.count;i++){
      const a=uv.getX(i)*Math.PI*2;
      const rise=Math.max(0,(p.getY(i)-h+.04)/.04);
      p.setY(i,p.getY(i)+rise*(.0022*Math.sin(4*a+h)+.0016*Math.cos(3*a+lean)));
    }
    sheet.computeVertexNormals();
    rolls.push(mount(sheet));
    for(const offset of [0,.0055])cords.push(mount(new TorusGeometry(r+.001,.0028,5,18)
      .rotateX(Math.PI/2+lean*.27).translate(0,h-.084+offset,0)));
  }
  return {rolls,cords};
}

// A handed sole, a heel sling and two flat thongs. Trace all the
// straps back to their holes in the sole even when the shoe is empty.
export function sandal(side){
  const mirror=x=>side*x;
  const outline=[[-.022,.143],[.027,.129],[.054,.081],[.047,.011],[.037,-.058],
    [.034,-.116],[.001,-.14],[-.033,-.12],[-.032,-.066],[-.023,-.007],
    [-.034,.041],[-.041,.091]];
  const path=new CatmullRomCurve3(outline.map(([x,z])=>new Vector3(mirror(x),-z,0)),true);
  const shape=new Shape(path.getPoints(38).map(p=>new Vector2(p.x,p.y)));
  const sole=new ExtrudeGeometry(shape,{depth:.011,bevelSegments:2,
    bevelThickness:.002,bevelSize:.002,steps:1}).rotateX(-Math.PI/2).translate(0,.002,0);
  // The sole touches at heel and ball and curls up at the toes.
  const p=sole.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+3.3*Math.max(0,p.getZ(i)-.094)**2);
  sole.computeVertexNormals();
  const strap=(points,heel=false)=>{
    const path=new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(mirror(x),y,z)));
    const belt=new TubeGeometry(path,16,1,8);
    const vertices=belt.attributes.position;
    for(let i=0;i<=16;i++){
      const root=path.getPointAt(i/16),along=path.getTangentAt(i/16);
      const up=heel?new Vector3(0,1,0):new Vector3(0,0,-side);
      const normal=along.clone().cross(up).normalize();
      const across=normal.clone().cross(along);
      for(let j=0;j<=8;j++){
        const a=Math.PI*j/4;
        const v=root.clone().addScaledVector(normal,.0024*Math.cos(a)).addScaledVector(across,.008*Math.sin(a));
        vertices.setXYZ(i*9+j,v.x,v.y,v.z);
      }
    }
    belt.computeVertexNormals();
    return belt;
  };
  const straps=[
    strap([[-.032,.012,.069],[-.026,.046,.066],[.008,.054,.056],[.043,.042,.047],[.044,.012,.045]]),
    strap([[-.019,.012,-.017],[-.015,.043,-.008],[.01,.060,.008],[.038,.047,.016],[.040,.012,.018]]),
    strap([[-.024,.008,-.068],[-.034,.04,-.097],[-.028,.046,-.125],[0,.044,-.137],
      [.027,.039,-.124],[.035,.034,-.095],[.026,.008,-.067]],true),
  ];
  return {sole,straps};
}

export function sandals(cx,y,cz,yaw){
  const sole=[],straps=[],shadows=[];
  for(const side of [-1,1]){
    const shoe=sandal(side),u=side*.095,v=-side*.025-.01;
    const x=cx+u*Math.cos(yaw)+v*Math.sin(yaw),z=cz-u*Math.sin(yaw)+v*Math.cos(yaw);
    const a=yaw-.06-side*.2;
    const mount=g=>g.rotateY(a).translate(x,y,z);
    sole.push(mount(shoe.sole));
    straps.push(...shoe.straps.map(mount));
    shadows.push([x,y,z,.16,.355,a]);
  }
  return {sole,straps,shadows};
}

// Cast arm and drip tray. The bronze meets the backplate below the
// rivet and turns up underneath the lamp, beside the wall hanging.
export function lampBracket(){
  const plate=new RoundedBoxGeometry(.086,.231,.023,1,.008).translate(0,-.104,.0115);
  const tray=turn([[0,-.045],[.023,-.041],[.056,-.016],[.074,-.008],
    [.073,.004],[.066,.005],[.061,0],[.046,0],[0,0]],24).translate(0,0,.179);
  const arm=new TubeGeometry(new CatmullRomCurve3([
    [0,-.16,.014],[0,-.16,.070],[0,-.137,.14],[0,-.094,.173],[0,-.04,.179],
  ].map(p=>new Vector3(...p))),12,.014,8);
  const studs=[-.188,-.018].map(y=>new CylinderGeometry(.008,.011,.011,10)
    .rotateX(Math.PI/2).translate(0,y,.027));
  return [plate,arm,tray,...studs];
}

// The bearing surface is a continuous dish. Flutes stop at the bead
// mouldings on either side of the centre grip.
export function lampStand(){
  const profile=[[0,.022],[.119,.016],[.142,0],[.166,0],[.167,.014],
    [.149,.026],[.146,.034],[.13,.04],[.075,.063],[.061,.08],
    [.06,.1],[.049,.112],[.039,.12],[.044,.132],[.04,.145],
    [.037,.151],[.032,.212],[.029,.69],[.03,.744],[.043,.756],
    [.044,.765],[.039,.777],[.044,.812],[.053,.827],[.049,.839],
    [.04,.848],[.04,.86],[.032,.87],[.028,.923],[.026,1.298],
    [.031,1.355],[.044,1.364],[.046,1.38],[.042,1.389],[.053,1.416],
    [.118,1.459],[.133,1.477],[.141,1.504],[.136,1.51],[.126,1.51],
    [.115,1.50],[0,1.50]];
  const g=turn(profile,48);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
    if((y>.15&&y<.75)||(y>.86&&y<1.36)){
      const flute=1-.054*Math.cos(12*Math.atan2(z,x));
      p.setXYZ(i,x*flute,y,z*flute);
    }
  }
  g.computeVertexNormals();
  return g;
}

// Small bronze for the household cupboard. The body turns in profile
// on a stepped foot, with the disk and paired brows facing the room.
export function votiveOwl(){
  const oval=(x,y,z,w,h,d)=>new SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z);
  const cast=[turn([[0,0],[.077,0],[.078,.011],[.072,.016],[.059,.019],
    [.06,.024],[0,.024]],24)];
  const body=[new SphereGeometry(1,18,12).scale(.057,.092,.058)
    .rotateX(.31).translate(0,.136,-.005)];
  for(const side of [-1,1]){
    body.push(new CylinderGeometry(.016,.009,.054,8).translate(side*.025,.054,-.013));
    for(let i=-1;i<=1;i++){
      const toe=new TubeGeometry(new CatmullRomCurve3([
        new Vector3(side*.025,.033,-.013),new Vector3(side*.025+.006*i,.034,.003),
        new Vector3(side*.025+.012*i,.026,.017),
      ]),5,.004,5);
      body.push(toe);
    }
    body.push(new SphereGeometry(1,14,9).scale(.021,.087,.037)
      .rotateX(.61).translate(side*.046,.123,-.019));
    for(let i=0;i<4;i++)body.push(new SphereGeometry(1,8,6)
      .scale(.005,.058,.008).rotateX(.55+i*.047)
      .translate(side*(.059-.001*i*i),.107-.005*i,-.015-.014*i));
    cast.push(new TorusGeometry(.021,.004,6,18).translate(side*.028,.222,.065),
      oval(side*.028,.222,.066,.009,.01,.008));
  }
  cast.push(...body.map(g=>g.rotateY(-.56)),oval(0,.214,.012,.074,.059,.061),
    new CylinderGeometry(.013,.001,.037,8).rotateX(-.297).translate(0,.2,.075));
  const brow=[[-.064,.245,.041],[-.036,.251,.064],[0,.234,.078],
    [.036,.251,.064],[.064,.245,.041]].map(p=>new Vector3(...p));
  cast.push(new TubeGeometry(new CatmullRomCurve3(brow),16,.005,6));
  return cast;
}

// Suspend the cloth from the rod at regular intervals. Sag is zero at
// each ring. Folds spread towards the hem and clear the plaster behind.
export function wallHanging(w,h,phase){
  const bays=w>1?6:4,cols=bays*8,rows=16;
  const cloth=new PlaneGeometry(w,h,cols,rows);
  const p=cloth.attributes.position;
  const rod=new CylinderGeometry(.024,.024,w+.196,14).rotateZ(Math.PI/2);
  const pins=[],rings=[],fringe=[];
  for(const sign of [-1,1]){
    const x=sign*(w/2+.054);
    pins.push(new CylinderGeometry(.013,.016,.09,10).rotateX(Math.PI/2)
      .translate(x,-.036,-.023));
    pins.push(new CylinderGeometry(.027,.027,.012,12).rotateX(Math.PI/2)
      .translate(x,-.036,-.06));
  }
  for(let i=0;i<=bays;i++)
    rings.push(new TorusGeometry(.028,.004,6,16).rotateY(Math.PI/2)
      .translate((i/bays-.5)*w,0,0));
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,t=j/rows,a=Math.PI*u*bays;
    const pinch=Math.sin(a);
    const sag=.023*pinch*pinch*(1-t)**2;
    const wave=.028*Math.sin(2*a+phase+t*.81)+.015*Math.cos(a+.32*t);
    const depth=.011*pinch*(1-t)+wave*Math.sqrt(t)+.021*t*t;
    const hem=.016*Math.sin(a+phase)+.014*(u-.5);
    const x=(u-.5)*w*(1-.035*Math.sin(t*Math.PI))+.009*t*Math.sin(a+phase);
    const y=-.028-t*h-sag+t*hem;
    p.setXYZ(j*(cols+1)+i,x,y,depth);
    if(j!==rows||i===0||i===cols)continue;
    const tip=new Vector3(x,y,depth);
    const dir=new Vector3(.009*Math.sin(i+phase),-.069-.012*Math.cos(i*4),.007*Math.sin(i*2));
    const tassel=new CylinderGeometry(.0045,.0025,dir.length(),5);
    const mid=tip.addScaledVector(dir,.5);
    tassel.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,-1,0),dir.normalize()));
    fringe.push(tassel.translate(mid.x,mid.y,mid.z));
  }
  cloth.computeVertexNormals();
  return {cloth,rod,pins,rings,fringe};
}

export const sideTable={x:2.08,inset:1.18,yaw:-.18,w:.66,d:.46,height:.5825};

// Make the rolls and fittings in the frame of the tabletop. The carrying
// rods project beyond the ends of the papyrus but stay over the boards.
export function sideTableParts(rehearsal){
  const {height:h,w,d}=sideTable;
  const box=(w,h,d,x,y,z,r=.002)=>new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z);
  const deck=box(w,.045,d,0,h-.0225,0,.005);
  const legs=[];
  for(const x of [-.266,.266])for(const z of [-.166,.166])
    legs.push(box(.05,h-.045,.05,x,(h-.045)/2,z,.003));
  const rolls=[],rods=[];
  const r=.022;
  for(const [x,y,z] of [[-r,0,-.022],[r,0,.019],[0,r*Math.sqrt(3),-.004]]){
    const roll=(radius,length,segments)=>new CylinderGeometry(radius,radius,length,segments)
      .rotateX(Math.PI/2).translate(x-.174,h+r+y,z);
    rolls.push(roll(r,.28,24));
    rods.push(roll(.0075,.315,10));
  }
  const cedar=[
    box(.225,.097,.158,.134,h+.0485,-.103,.003),
    box(.232,.022,.164,.134,h+.108,-.103,.003),
  ];
  const bronze=[box(.026,.05,.009,.134,h+.084,-.02)];
  for(const x of [.059,.209]){
    bronze.push(box(.009,.004,.162,x,h+.121,-.103,.001),
      box(.009,.034,.004,x,h+.106,-.021,.001));
  }
  const dark=[];
  if(rehearsal){
    // A framed writing tablet with a bronze stylus across the wax.
    cedar.push(box(.248,.014,.154,.119,h+.007,.102));
    dark.push(box(.226,.004,.132,.119,h+.016,.102,.001));
    bronze.push(new CylinderGeometry(.0035,.0035,.17,8).rotateZ(Math.PI/2)
      .rotateY(.4).translate(.119,h+.0215,.102));
  }else{
    // Low raised rim and a flat handle joined radially to the mirror.
    const seat=g=>g.rotateY(-.15).translate(.034,h+.006,.096);
    bronze.push(seat(new CylinderGeometry(.078,.077,.012,36)),
      seat(new TorusGeometry(.075,.0025,6,36).rotateX(Math.PI/2).translate(0,.006,0)),
      seat(new CylinderGeometry(.014,.011,.14,12).rotateZ(-Math.PI/2)
        .scale(1,.427,1).translate(.144,0,0)));
  }
  return {deck,legs,rolls,rods,cedar,bronze,dark};
}

// The cut drum itself carries the upper collar. A second cylinder inside
// it used to fill the flutes in, leaving irregular streaks of flat stone.
export function wellhead(x,z){
  const base=turn([[.464,0],[.464,.073],[.458,.082],[.43,.116],[.396,.169],
    [.396,.177],[.411,.181],[.419,.196],[.416,.211],[.405,.22],[.394,.222]],40);
  const head=turn([[.38,.488],[.395,.49],[.404,.50],[.405,.515],[.397,.526],
    [.388,.529],[.401,.549],[.422,.584],[.426,.616]],40);
  const drum=turn([[.394,.222],[.392,.246],[.381,.462],[.38,.488]],120);
  const {position:p,normal:n}=drum.attributes;
  for(let i=0;i<p.count;i++){
    const j=Math.floor(i/4),row=i%4;
    const angle=j*Math.PI/60;
    // Six samples per flute. At each end, fit the 120-point ring
    // exactly against the forty straight edges of the collar.
    const edge=Math.cos(Math.PI/40)/Math.cos(((j%3)-1.5)*Math.PI/60);
    const r=Math.hypot(p.getX(i),p.getZ(i));
    const radius=row===0||row===3?r*edge:r-.018*Math.abs(Math.sin(angle*10));
    p.setXYZ(i,radius*Math.sin(angle),p.getY(i),radius*Math.cos(angle));
  }
  drum.computeVertexNormals();
  for(let i=0;i<4;i++){
    const j=p.count-4+i;
    const line=new Vector3().fromBufferAttribute(n,i)
      .add(new Vector3().fromBufferAttribute(n,j)).normalize();
    n.setXYZ(i,line.x,line.y,line.z);
    n.copyAt(j,n,i);
  }
  const lip=turn([[.426,.616],[.4275,.634],[.4199,.642],[.2983,.642],
    [.2869,.612],[.285,.25]],40);
  const move=part=>part.translate(x,0,z);
  return {bodyGeos:[base,drum,head].map(move),rimGeos:[move(lip)]};
}

// Lay three turns along the curve of the worn stone rim. Each turn
// follows the one below it, and the free end bends over the inner lip.
export function wellRope(x,z){
  const point=(angle,r,y)=>new Vector3(x+r*Math.cos(angle),y,z+r*Math.sin(angle));
  const path=[];
  for(let i=0;i<=96;i++){
    const a=i*Math.PI/16;
    const step=Math.floor(i/32)+Math.max(0,(i%32-26)/6);
    path.push(point(.69+.335*Math.sin(a),.357-.044*Math.cos(a),.653+.0215*step));
  }
  path.push(point(.745,.281,.701),point(.77,.259,.664),
    point(.77,.248,.61),point(.76,.241,.52),point(.736,.232,.398));
  return new TubeGeometry(new CatmullRomCurve3(path),174,.011,7);
}

export function symposiumService(cx,y,cz){
  const {yaw}=supperTable,c=Math.cos(yaw),s=Math.sin(yaw);
  const place=(x,z,foot,rise=0)=>({x:cx+c*x+s*z,y:y+rise,z:cz-s*x+c*z,foot});
  const service={
    krater:place(-.117,-.022,.099),
    pitcher:place(.350,-.114,.056),
    kylix:place(-.372,.098,.043),
    skyphos:place(.374,.129,.036),
    lamp:place(-.387,-.111,.040),
    plate:place(.151,.083,.081),
  };
  const shadows=Object.values(service).map(({x,y,z,foot})=>[x,y,z,3*foot,3*foot]);
  // One shared plate with its hollow about seven millimetres above the
  // boards under each fruit. Leave a sliver of air between the skins.
  const pomegranate=place(.102,.095,.047,.008);
  const apple=place(.202,.071,.045,.008);
  return {...service,pomegranate,apple,shadows};
}

// A wooden lyre between paired hangings. Modelled on the silhouette of
// the festival relief. Measurements are local to the house, with the back
// plaster at wallZ. The instrument hangs by its yoke from two bronze pegs.
export function wallLyre(wallZ){
  const wood=[],bronze=[],strings=[];
  const point=(x,y,d)=>new Vector3(x,y,wallZ+d);
  const shell=(rx,ry,rz,x,y,z)=>new SphereGeometry(1,22,14).scale(rx,ry,rz).translate(x,y,z);
  wood.push(shell(.317,.192,.097,0,2.084,wallZ+.114));
  bronze.push(shell(.277,.146,.026,0,2.086,wallZ+.19));
  for(const side of [-1,1]){
    const path=new CatmullRomCurve3([
      point(side*.213,2.065,.115),point(side*.332,2.254,.116),
      point(side*.329,2.54,.12),point(side*.274,2.786,.129),point(side*.33,3.049,.145),
    ]);
    wood.push(new TubeGeometry(path,22,.035,10));
    bronze.push(shell(.041,.056,.041,side*.33,3.049,wallZ+.145));
    bronze.push(new CylinderGeometry(.014,.014,.166,10).rotateX(Math.PI/2)
      .translate(side*.168,2.888,wallZ+.08));
  }
  wood.push(new CylinderGeometry(.026,.026,.787,14).rotateZ(Math.PI/2)
    .translate(0,2.925,wallZ+.14));
  wood.push(new CylinderGeometry(.019,.019,.351,12).rotateZ(Math.PI/2)
    .translate(0,2.089,wallZ+.213));
  for(let i=-3;i<=3;i++){
    const a=point(i*.036,2.089,.232),b=point(i*.064,2.925,.183);
    const axis=b.clone().sub(a);
    const string=new CylinderGeometry(.0026,.0026,axis.length(),5);
    const slope=Math.hypot(axis.x,axis.y);
    string.rotateX(Math.atan2(axis.z,slope)).rotateZ(-Math.atan2(axis.x,axis.y));
    strings.push(string.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2));
    bronze.push(new CylinderGeometry(.012,.012,.089,7).rotateX(Math.PI/2)
      .translate(b.x,b.y,wallZ+.145));
  }
  return {wood,bronze,strings};
}

// A repeat covers roughly forty centimetres of wool. The two threads
// trade places at each crossing. Vary their dye independently of the
// height of the weave so the larger patches do not read as embossing.
export function dyedWool(){
  const n=256,level=205,tau=2*Math.PI;
  const yarn=new Uint8ClampedArray(n*n*4),relief=new Uint8ClampedArray(n*n);
  let seed=1238;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5;
  const warp=Float32Array.from({length:64},random);
  const weft=Float32Array.from({length:64},random);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n,u=tau*(x+.5)/n,v=tau*(y+.5)/n;
    const a=64*u+.47*Math.sin(5*v+u),b=64*v+.58*Math.sin(3*u-v);
    const crossing=.5+.5*Math.sin(a*.5)*Math.sin(b*.5);
    const height=-crossing*Math.cos(a)-(1-crossing)*Math.cos(b);
    const thread=warp[x>>2]*crossing+weft[y>>2]*(1-crossing);
    const patch=Math.sin(3*u+v+1.4*Math.cos(2*v))+Math.cos(4*v-3*u+Math.sin(4*u));
    const nap=random();
    const light=level+16*height+41*thread+10*patch+35*nap;
    yarn[4*i]=yarn[4*i+1]=yarn[4*i+2]=light;
    yarn[4*i+3]=255;
    relief[i]=128+64*height+41*nap;
  }
  const map=new DataTexture(new Uint8Array(yarn.buffer),n,n);
  const bumpMap=new DataTexture(new Uint8Array(relief.buffer),n,n,RedFormat);
  for(const texture of [map,bumpMap]){
    texture.wrapS=texture.wrapT=RepeatWrapping;
    texture.minFilter=LinearMipmapLinearFilter;
    texture.magFilter=LinearFilter;
    texture.generateMipmaps=true;
    texture.needsUpdate=true;
  }
  return (tint,roughness)=>({map,bumpMap,bumpScale:.00055,roughness,
    color:new Color(tint).multiplyScalar(255/level)});
}

// Shared crown in the frame of the couch. The folded mantle rests on
// this surface and the two pillows compress the wool at the head.
export function cushionHeight(x,z){
  const u=(x-.04)/.85,v=z/.36;
  const load=Math.exp(-(((x+.62)/.22)**2+(z/.23)**2));
  return .852-.0182*u*u-.0234*v*v+.007*Math.sin(5.2*u+2.1*v)-.013*load;
}

// Separate the yarn colours only after smoothing the common surface.
// Each triangle goes into one of the two existing wool draws.
function borders(g,row,trim){
  const main=[],edge=[],ix=g.index.array;
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    const low=Math.min(row[a],row[b],row[c]),high=Math.max(row[a],row[b],row[c]);
    (high!==low&&trim.includes(low)?edge:main).push(a,b,c);
  }
  g.clearGroups();
  return [g.setIndex(main),g.clone().setIndex(edge)];
}

export function klineCovers(phase){
  // The wool casing draws in at the stitched join. Positive levels are
  // measured above the platform, negative ones below the curved crown.
  const profile=[[.625,0],[.661,.88],[.704,.86],[.718,.93],[-.044,1],[0,0]];
  const rows=profile.length-1;
  const pad=new BoxGeometry(2,2,2,8,rows,4);
  const p=pad.attributes.position,levels=[],joins=new Map();
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getZ(i),row=levels[i]=Math.round((p.getY(i)+1)*rows/2);
    // The six UV charts are separate, but the stuffing rounds the edges.
    const side=Math.abs(b)===1,end=Math.abs(a)===1;
    if((side&&end)||((side||end)&&(row===0||row===rows))){
      const key=[a,row,b].join(',');
      if(!joins.has(key))joins.set(key,[]);
      joins.get(key).push(i);
    }
    const [h,full]=profile[row];
    const ripple=.003*Math.sin(8*a+3*b+phase+.29*row)+.002*Math.cos(15*a+5*b+phase);
    const corner=Math.abs(a*b)**13;
    const x=.04+a*(.85+.073*full-.024*corner+full*ripple);
    const z=b*(.354+.041*full-.022*corner+full*ripple);
    const y=row===0?h:h<=0?cushionHeight(x,z)+h:h+.0025*Math.sin(11*a+6*b+phase);
    p.setXYZ(i,x,y,z);
    // Each side keeps its own chart. Keep thread size constant over
    // the long rail, the ends and the broad upper surface.
    const face=pad.attributes.normal;
    pad.attributes.uv.setXY(i,phase+2.5*(face.getX(i)?z:x),2.5*(face.getY(i)?z:y));
  }
  pad.computeVertexNormals();
  const n=pad.attributes.normal;
  for(const indices of joins.values()){
    const normal=new Vector3();
    for(const i of indices)normal.add(new Vector3().fromBufferAttribute(n,i));
    normal.normalize();
    for(const i of indices)n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  const [cushion,seam]=borders(pad,levels,[2]);

  // The valance is pinned through the cloth into the rail at five bronze
  // studs. The cloth sags between them and opens out towards a woven hem.
  const drops=[0,.159,.193,.213];
  const skirt=new BoxGeometry(1.8,1,.004,10,drops.length-1,1);
  const v=skirt.attributes.position,bands=[];
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),row=bands[i]=Math.round((.5-v.getY(i))*(drops.length-1));
    const t=drops[row]/.213,gather=Math.sin(x*Math.PI/.36)**2;
    const wave=Math.sin(7*x+phase+t)+.46*Math.sin(11*x+phase-1.7*t);
    const y=.599-drops[row]-.012*gather+t*(.005*wave-.007*x);
    const z=.433+v.getZ(i)+.005*gather+t*(.007+.0048*wave);
    v.setXYZ(i,x,y,z);
    const face=skirt.attributes.normal;
    skirt.attributes.uv.setXY(i,phase+2.5*(face.getX(i)?z:x),2.5*(face.getY(i)?z:y));
  }
  skirt.computeVertexNormals();
  const [valance,hem]=borders(skirt,bands,[1]);
  return {wool:[cushion,valance],trim:[seam,hem]};
}

// A folded mantle at the foot of the sponsor's couch. The first rows
// follow the stuffed mattress. The cloth turns out over the timber rail
// before the free folds open and gravity pulls the fringe down.
export function rehearsalMantle(offset=.127,width=.654){
  const rows=[];
  for(let j=0;j<=12;j++)rows.push([-.31+.05*j,null,0]);
  rows.push([.343,.844,.12],[.389,.831,.2],[.424,.802,.36],
    [.452,.764,.51],[.465,.716,.65],[.47,.666,.78],[.472,.62,.88],
    [.475,.564,1],[.476,.514,1],[.476,.453,1],[.475,.402,1],
    [.475,.388,1],[.475,.372,1],[.475,.334,1],[.475,.318,1],[.475,.304,1]);
  const across=42, points=[],uv=[],triangles=[[],[],[]];
  for(const [r,[z,y,fall]] of rows.entries()){
    for(let j=0;j<=across;j++){
      const u=j/across,phase=6.2831853*u;
      const pleat=.011*Math.sin(phase*3+.5*z)+.006*Math.sin(phase*5-1.8*z);
      const x=offset+width*u+.043*z+.012*Math.cos(phase*2)*fall;
      const crown=cushionHeight(x,z);
      const lift=.0019+.0145*Math.abs(Math.sin(phase*2.5+z*3))**5;
      const drop=.04*(u-.5)+.017*Math.sin(phase*1.5+.9)+.47*pleat;
      points.push(x,y===null?crown+lift:y+lift*(1-fall)+drop*fall,z+pleat*fall);
      uv.push(u,1-r/(rows.length-1));
      if(!j||!r)continue;
      const i=r*(across+1)+j,a=i-across-2;
      const edge=Math.min(j,across+1-j),hem=rows.length-r;
      const stripe=edge===2||hem===2||hem===4?1:hem===3?2:0;
      triangles[stripe].push(a,i-1,i,a,i,a+1);
    }
  }
  const result=triangles.map(indices=>{
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    return geo;
  });
  // Compute normals across all stripes before splitting by yarn colour.
  const surface=result[0].clone();
  surface.setIndex(triangles.flat());
  surface.computeVertexNormals();
  for(const g of result)g.setAttribute('normal',surface.getAttribute('normal'));
  const fringe=[];
  for(let j=1;j<across;j+=2){
    const tip=new Vector3().fromArray(points,3*((rows.length-1)*(across+1)+j));
    const down=tip.clone().add(new Vector3(.009*Math.sin(j),-.059-.009*Math.cos(2*j),.003));
    const axis=down.clone().sub(tip);
    const thread=new CylinderGeometry(.003,.006,axis.length(),5);
    thread.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()));
    const centre=tip.lerp(down,.5);
    fringe.push(thread.translate(centre.x,centre.y,centre.z));
  }
  return {blue:result[0],saffron:result[1],red:result[2],fringe};
}

import {BoxGeometry,DataTexture,MeshStandardNodeMaterial,RepeatWrapping,LinearFilter,LatheGeometry,Vector2,Vector3,
  LinearMipmapLinearFilter,RedFormat,RGFormat,RGBAFormat,SRGBColorSpace} from 'three/webgpu';

// On the wheel a film of water remains in the finger marks. Vary its
// gloss around a turn as well as up the wall. The broad throwing lines
// are modelled, so this map only adds the finer dragging of the clay.
export function throwingClay(){
  const w=256,h=192,rg=new Uint8ClampedArray(2*w*h);
  let seed=791;
  for(let x=0;x<w;x++){
    const a=(x+.5)*2*Math.PI/w;
    const bend=.36*Math.sin(a*3)+.71*Math.cos(a);
    for(let y=0;y<h;y++){
      const v=(y+.5)/h,i=2*(y*w+x);
      const wipe=Math.sin(29*v+a+.7*Math.sin(41*v+2*a));
      const line=Math.sin(297*v+2*Math.cos(18*v)+bend);
      const drag=Math.sin(83*v+bend+2.5*wipe);
      const grit=((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)-.5;
      rg[i]=128+line*26+drag*9+grit*36;
      rg[i+1]=158+wipe*22+drag*16+line*12+grit*17;
    }
  }
  const marks=new DataTexture(new Uint8Array(rg.buffer),w,h,RGFormat);
  marks.wrapS=RepeatWrapping;
  marks.minFilter=LinearMipmapLinearFilter;
  marks.magFilter=LinearFilter;
  marks.generateMipmaps=true;
  marks.needsUpdate=true;
  return new MeshStandardNodeMaterial({name:'Wet throwing clay',color:0x8b6d56,
    metalness:0,roughness:.64,roughnessMap:marks,bumpMap:marks,bumpScale:.00064});
}

// The first strip remains the ordinary potters' clay. The larger storage
// jars use three other firings on the same sheet. Leave room beyond the
// rim to carry the surface down the dark interior of the neck.
const baseRows=384,jarRows=256,bodyRows=192,insideRows=48,gutter=8;
const firingTints=[[185,104,66],[194,129,86],[151,79,54]];
const jarStart=i=>baseRows+2*gutter+i*jarRows;

// U wraps around the vessel. Wheel marks run across the lathe chart,
// with a gentle wobble at the join. Firing clouds affect only the colour,
// while small pits in the body affect both reflectance and bump height.
export function firedClay(){
  const w=512,h=baseRows,rows=jarStart(firingTints.length);
  const rgb=new Uint8ClampedArray(w*rows*4),relief=new Uint8ClampedArray(w*rows);
  let seed=3731;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const ease=t=>t*t*(3-2*t);
  function noise(nx,ny){
    const field=Float32Array.from({length:nx*(ny+1)},()=>2*random()-1);
    return (u,v)=>{
      const x=nx*u,y=ny*v,i=Math.floor(x),j=Math.floor(y);
      const a=j*nx+i,b=j*nx+(i+1)%nx;
      const t=ease(x-i),s=ease(y-j);
      return (field[a]*(1-t)+field[b]*t)*(1-s)+(field[a+nx]*(1-t)+field[b+nx]*t)*s;
    };
  }
  const firing=noise(6,4),smudge=noise(18,12),grain=noise(77,61),wobble=noise(4,11);
  const marks=Float32Array.from({length:64},()=>random());
  for(let y=0;y<h;y++){
    const v=(y+.5)/h;
    const shade=-16*(1-ease(Math.min(1,v*4)))+6*v;
    const phase=52*v+Math.sin(13*v)*.34+Math.cos(43*v)*.24;
    for(let x=0;x<w;x++){
      const u=(x+.5)/w,p=x+y*w;
      const cloud=firing(u,v),speckle=grain(u,v);
      const a=phase+.136*wobble(u,v),i=Math.floor(a);
      const line=Math.sin(a*2*Math.PI)*(.35+.65*marks[i]);
      const dust=random()-.5,grit=random();
      const chip=grit>.997?42:grit<.006?-37:0;
      const tone=shade+smudge(u,v)*5+speckle*4+dust*14+chip+line*4;
      rgb[4*p]=174+tone+cloud*16;
      rgb[4*p+1]=91+tone*.86+cloud*11;
      rgb[4*p+2]=59+tone*.69+cloud*7;
      rgb[4*p+3]=255;
      relief[p]=128+line*29+speckle*10+chip*1.3+dust*24;
    }
  }
  for(let y=h;y<jarStart(0);y++){
    rgb.copyWithin(y*w*4,(h-1)*w*4,h*w*4);
    relief.copyWithin(y*w,(h-1)*w,h*w);
  }
  for(const [n,tint] of firingTints.entries()){
    for(let y=0;y<jarRows;y++){
      const v=(y+.5-gutter)/bodyRows;
      const inner=Math.min(1,Math.max(0,(v-1)*bodyRows/insideRows));
      const level=Math.max(0,v>1?1-inner:v);
      const line=Math.min(h-1,Math.floor(level*h));
      const lip=1-ease(Math.min(1,Math.abs(v-.994)*52));
      const shade=1-.79*ease(Math.min(1,inner*4.6));
      for(let x=0;x<w;x++){
        const u=(x+.5)/w,p=x+(jarStart(n)+y)*w,q=(x+n*137)%w+line*w;
        const a=(u+.317*n)%1;
        const cloud=firing(a,level),mottle=smudge(a,level);
        const fleck=rgb[4*q]-174;
        const dust=1-ease(Math.max(0,Math.min(1,(level+.064*mottle)*6)));
        // Finger impressions in the two applied clay cords. Break up
        // the spacing slightly and leave one batch with plain ridges.
        const band=v+.0032*wobble(a,level);
        const distance=Math.min(Math.abs(band-.312),Math.abs(band-.682));
        const join=1-ease(Math.min(1,distance*81));
        const scallop=n===1?0:join*Math.cos(2*Math.PI*(u*(n?47:56)+.19*mottle));
        // Uneven reduction in the kiln and traces of liquid running
        // down from the lip leave broader stains than the wheel lines.
        const stain=Math.max(0,smudge(a,.06+.08*level)-.22)*Math.max(0,level-.55)*98;
        const burn=Math.max(0,-cloud+.19*mottle-.33)*42;
        const light=fleck*.74+cloud*12+mottle*9+lip*14+scallop*18+join*7-stain;
        rgb[4*p]=(tint[0]+light-burn-25*dust)*shade;
        rgb[4*p+1]=(tint[1]+light*.85-burn*.48+5*dust)*shade;
        rgb[4*p+2]=(tint[2]+light*.64-burn*.24+17*dust)*shade;
        rgb[4*p+3]=255;
        relief[p]=relief[q]+scallop*52+join*14;
      }
    }
  }
  function texture(pixels,format){
    const tex=new DataTexture(new Uint8Array(pixels.buffer),w,rows,format);
    tex.repeat.y=h/rows;
    tex.wrapS=RepeatWrapping;
    tex.minFilter=LinearMipmapLinearFilter;
    tex.magFilter=LinearFilter;
    tex.anisotropy=4;
    tex.generateMipmaps=true;
    tex.needsUpdate=true;
    return tex;
  }
  const map=texture(rgb,RGBAFormat);
  map.colorSpace=SRGBColorSpace;
  return new MeshStandardNodeMaterial({name:'Attic fired clay',map,
    bumpMap:texture(relief,RedFormat),bumpScale:.0017,roughness:.76});
}

// Small loom weights use the plain buff firing. Stay between the
// two bands on the existing clay sheet and vary the cut around the body.
export function loomWeightFinish(g,seed){
  const {position,uv}=g.attributes;
  let bottom=Infinity,top=-Infinity;
  for(let i=0;i<position.count;i++){
    bottom=Math.min(bottom,position.getY(i));
    top=Math.max(top,position.getY(i));
  }
  const first=jarStart(1)+gutter;
  const start=.38+.021*Math.sin(3.5*seed);
  for(let i=0;i<uv.count;i++){
    const t=(position.getY(i)-bottom)/(top-bottom);
    const v=(first+bodyRows*(start+.24*t))/baseRows;
    uv.setXY(i,uv.getX(i)+.382*seed,v);
  }
  return g;
}

// Leave the lip level to take a separate clay cover. Two raised bands
// mark the joins of the clay coils. A hollow profile keeps the neck and
// the inside of the vessel visible when looking down into an open jar.
export function storageJar(x,y,z,scale){
  const profile=[[0,0],[.149,0],[.158,.008],[.165,.029],[.24,.12],[.307,.219],
    [.351,.310],[.363,.327],[.371,.333],[.372,.342],[.368,.348],
    [.373,.370],[.397,.451],[.410,.54],[.408,.626],[.39,.71],
    [.39,.735],[.393,.742],[.388,.752],[.376,.756],[.36,.79],
    [.317,.846],[.27,.90],[.252,.948],[.25,.98],[.262,1.006],
    [.308,1.034],[.324,1.05],[.327,1.069],[.320,1.086],[.306,1.09],
    [.233,1.09],[.220,1.076],[.214,1.049],[.202,.98],[.21,.933],
    [.233,.878],[.294,.809],[.35,.685],[.365,.56],[.339,.395],
    [.277,.245],[.188,.148],[.131,.077],[0,.067]];
  const n=36;
  const g=new LatheGeometry(profile.map(p=>new Vector2(...p)),n);
  const {position,normal,uv}=g.attributes;
  const seed=x*8.31-z*3.75;
  const count=firingTints.length;
  const firing=((Math.round(.91*x)+Math.round(1.73*z))%count+count)%count;
  const first=jarStart(firing)+gutter;
  for(let i=0;i<position.count;i++){
    const v=position.getY(i),u=uv.getX(i);
    const angle=Math.PI*2*u;
    const f=1+(.012*Math.sin(3*angle+seed)+.006*Math.cos(5*angle+v*5))
      *Math.sin(Math.PI*v/1.09);
    position.setXYZ(i,position.getX(i)*f,v,position.getZ(i)*f);
    const row=i%profile.length>31?bodyRows+insideRows*(1-v/1.09):bodyRows*v/1.09;
    uv.setXY(i,u+.5*Math.sin(seed),(first+row)/baseRows);
  }
  g.computeVertexNormals();
  // Match the normals at the duplicated edge of the UV chart.
  for(let i=0;i<profile.length;i++){
    const j=i+n*profile.length;
    const avg=new Vector3().fromBufferAttribute(normal,i)
      .add(new Vector3().fromBufferAttribute(normal,j)).normalize();
    for(const k of [i,j])normal.setXYZ(k,avg.x,avg.y,avg.z);
  }
  return g.scale(scale,scale,scale).translate(x,y,z);
}

// Give broken pottery a wall several millimetres thick, with matching
// inner and outer curves and an exposed edge along the fracture.
export function sherd(seed,width,yaw){
  const g=new BoxGeometry(1,1,1,8,1,3),{position:p,uv}=g.attributes;
  const radius=width*(.69+.25*Math.sin(3*seed));
  const thickness=.006+.003*Math.sin(seed)**2;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i),side=p.getY(i);
    const bend=u*width/radius;
    const cut=.62+.25*Math.cos(4*u+seed)+.057*Math.sin(29*u+seed);
    const z=width*(v*cut+.19*u*Math.sin(seed)+.049*Math.sin(9*u+seed));
    const ragged=.05*Math.sin(11*v+seed)*Math.abs(2*u)**4;
    const r=radius-side*thickness;
    p.setXYZ(i,r*Math.sin(bend)+width*ragged,radius-r*Math.cos(bend),z);
    uv.setXY(i,.5+u*.27+.35*Math.sin(seed),.52+z*1.7);
  }
  g.computeVertexNormals();
  g.rotateX((seed%5===2?Math.PI:0)+.076*Math.sin(13*seed)).rotateY(yaw);
  g.computeBoundingBox();
  return g.translate(0,-g.boundingBox.min.y,0);
}

export function kilnWasters(){
  const neck=new LatheGeometry([[.091,0],[.083,.014],[.067,.032],[.048,.059],
    [.045,.098],[.048,.113],[.062,.12],[.059,.134],[.052,.14],[.042,.14],
    [.038,.129],[.036,.085],[.041,.058],[.059,.027],[.081,0],[.091,0]]
    .map(p=>new Vector2(...p)),28);
  const p=neck.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)),y=p.getY(i);
    const chip=Math.sin(5*a)+.54*Math.cos(11*a);
    p.setY(i,y+.01*chip*Math.max(0,1-y/.026));
  }
  neck.computeVertexNormals();
  neck.rotateX(1.769).rotateY(-.69);
  neck.computeBoundingBox();
  neck.translate(.022,-neck.boundingBox.min.y,-.028);
  const terra=[neck],clay=[],char=[];
  for(const [i,[x,z,width,angle]] of [
    [-.193,.054,.118,1.2],[-.157,-.053,.092,-.42],[-.084,-.155,.121,-.96],
    [.032,-.167,.104,.47],[.135,-.104,.096,.53],[.162,.048,.157,1.1],
    [.044,.159,.091,-.22],[-.081,.225,.125,.25],[-.187,.174,.081,-.26],
    [-.286,.148,.057,.79],[-.331,-.036,.081,.55],[-.312,-.14,.097,.94],
    [.191,.174,.057,-.78],[.086,.262,.038,-.13],[-.179,-.217,.067,.46],
    [.302,.151,.091,.34],[.29,-.024,.076,1.45]
  ].entries()){
    const target=i%7===4?char:i%5===2?clay:terra;
    target.push(sherd(23+i,width,angle).translate(x,0,z));
  }
  return {terra,clay,char};
}

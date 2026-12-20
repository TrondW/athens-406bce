// Oven and kiln masonry in the local frame of the chamber. Positive Z
// points out through the mouth. Material groups are shared with the room.
import {ExtrudeGeometry,Shape,CylinderGeometry,BufferAttribute,BufferGeometry,DodecahedronGeometry,LatheGeometry,
  PlaneGeometry,Vector2,DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,SRGBColorSpace} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

function dressed(w,h,d,x,y,z,bevel=.009){
  return new RoundedBoxGeometry(w,h,d,1,bevel).translate(x,y,z);
}

// The scan is 1.329 units long. Vary the length of each arc, then fit the
// stone to its chord, allowing a joint at both ends. Alternate which end
// faces the viewer to break the repeated profile of the windward face.
export function fieldstoneRing(stew){
  const stones=[],count=stew?10:11;
  const arc=Math.PI*2/count,phase=stew?.37:.89;
  const seams=Array.from({length:count+1},(_,i)=>arc*(i+.097*Math.sin(phase+arc*i*3)));
  for(let i=0;i<count;i++){
    const a=(seams[i]+seams[i+1])/2,span=seams[i+1]-seams[i];
    const r=(stew?.425:.378)+.012*Math.cos(i*3.71+phase);
    const scale=2*r*Math.sin(span/2)/1.405;
    const ry=-a+Math.PI*(i%2-.5)+.24*Math.sin(i*7.15+phase);
    stones.push({x:r*Math.cos(a),y:0,z:r*Math.sin(a),ry,scale});
  }
  return stones;
}

// Each end ring and its cap share the same radial distortion. Keep the
// centre of each fan on the axis to avoid cracks at the split ends.
export function charredBillet(r,len,bend,seed){
  const g=new CylinderGeometry(r*.78,r*1.10,len,12,9);
  const {position:p,normal,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const t=y/len+.5,u=Math.atan2(z,x);
    const grain=1+.134*Math.sin(3*u+seed*1.7+6.5*t)+.094*Math.cos(5*u-9.5*t+seed);
    const pinch=1-.154*Math.sin(t*Math.PI);
    const split=1-.31*Math.max(0,-Math.sin(u));
    const a=grain*pinch*split;
    const end=Math.hypot(x,z)*.29*Math.pow(2*t-1,6)*Math.sin(3*u+seed*3.1);
    p.setXYZ(i,x*a+bend*Math.sin(t*Math.PI),y+end,z*a+bend*.65*Math.cos(t*4.1+seed));
    // The cool ends sample the outer bark, clear of the glowing middle
    // of the texture. Both cap fans otherwise glow along a diameter.
    if(Math.abs(normal.getY(i))>.99)uv.setY(i,(y>0?.84:0)+uv.getY(i)*.16);
  }
  g.computeVertexNormals();
  return g;
}

// The grey dust forms a thin rim over darker burned fuel. Project it
// across the whole mound, including the centre where lathe UVs pinch.
function bedFinish(ash,embers){
  ash.computeBoundingBox();
  const {min,max}=ash.boundingBox;
  const {position:p,uv}=ash.attributes;
  for(let i=0;i<p.count;i++)
    uv.setXY(i,(p.getX(i)-min.x)/(max.x-min.x),(p.getZ(i)-min.z)/(max.z-min.z));
  for(const [i,coal] of embers.entries()){
    const v=coal.attributes.uv;
    const offset=(i*.618034)%1;
    for(let j=0;j<v.count;j++)v.setX(j,v.getX(j)+offset);
  }
}

// Keep the emitting seams of the coals distinct from the cool crust.
// Wind the marks all the way round each lump so a UV seam cannot light
// up. The two small maps are shared by the fires in all six rooms.
export function cinderMaps(){
  const size=96;
  const ash=new Uint8ClampedArray(size*size*4),heat=new Uint8ClampedArray(ash.length);
  let seed=51;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,i=4*(x+y*size),a=2*Math.PI*u;
    const r=2*Math.hypot(u-.5,v-.5);
    const grit=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
    const clump=Math.cos(52*v+Math.sin(28*u))*Math.sin(57*u+44*v);
    const rim=Math.max(0,Math.min(1,(r+.057*clump-.51)*2.42));
    const dust=26+32*rim+9*clump+grit*24+(grit>.47?16:0);
    ash[i]=dust;ash[i+1]=dust*.95;ash[i+2]=dust*.89;ash[i+3]=255;
    const vein=Math.sin(3*a+15*v+Math.cos(4*a-8*v));
    const shell=Math.cos(21*v+Math.sin(7*a+11*v)+.62*vein);
    const hot=Math.max(0,Math.min(1,.55+.37*vein+.31*shell+grit*.23));
    heat[i]=72+215*hot;heat[i+1]=51+197*hot*hot;heat[i+2]=hot*134;heat[i+3]=255;
  }
  function texture(bytes){
    const tex=new DataTexture(new Uint8Array(bytes.buffer),size,size);
    tex.colorSpace=SRGBColorSpace;
    tex.magFilter=LinearFilter;
    tex.minFilter=LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
    tex.needsUpdate=true;
    return tex;
  }
  const glow=texture(heat);
  glow.wrapS=RepeatWrapping;
  return {dust:texture(ash),glow};
}

// A single tapered mound falls away to the bedding under the stones.
// Keep the raised coals close to the centre, with fine clinker and slivers
// of blackened wood visible against the grey ash along the circumference.
export function openHearth(stew){
  const radius=stew?.463:.413,phase=stew?.61:1.84;
  const ash=new LatheGeometry([[0,0],[radius,0],[radius*.94,.014],
    [radius*.8,.041],[.287,.055],[.221,.066],[.165,.072],
    [.127,.077],[.089,.079],[.04,.082],[0,.082]].map(v=>new Vector2(...v)),56);
  const p=ash.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i);
    const f=1+.051*Math.cos(21*x+phase)*Math.sin(30*z+phase)+.017*Math.cos(65*z-57*x);
    const variation=.004*Math.sin(70*x-57*z)*Math.cos(41*z+phase);
    p.setXYZ(i,x*f,h===0?0:h+variation,z*f);
  }
  ash.computeVertexNormals();
  const embers=[],charcoal=[];
  let seed=stew?39:63;
  const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  for(let i=0;i<142;i++){
    const a=phase+i*2.39996+.22*(random()-.5);
    const f=Math.sqrt((i+.5)/142)*(.88+.19*random()),r=.286*f;
    const hot=random()<.27&&f<.81;
    const size=(.042-.026*f)*(.72+.66*random());
    const g=new DodecahedronGeometry(size).scale(.94+.7*random(),.54,.51+.39*random());
    g.rotateY(a*2.74).rotateZ((random()-.5)*.5);
    g.translate(r*Math.cos(a),.085-.031*f*f,r*Math.sin(a));
    (hot?embers:charcoal).push(g);
  }
  // The shorter billets leave room for the splayed legs of the lebes.
  // Lay the upper pair across both lower logs, with their ends staggered.
  const fuel=[];
  const yaw=stew?-.767:-.35;
  for(const [i,[x,y,z,angle,tilt,len,r]] of [
    [-.077,.114,-.008,.14,-.03,.36,.036],
    [.067,.110,.008,-.094,.024,.338,.032],
    [.008,stew?.1671:.1655,-.066,1.45,stew?.054:.0425,.337,.031],
    [-.004,stew?.1578:.1581,.061,1.74,.1135,.354,.035]
  ].entries()){
    const stick=charredBillet(r,len*(stew?1:1.19),.008,i*7+3);
    fuel.push(stick.rotateX(Math.PI/2+tilt).rotateY(angle)
      .translate(x,y,z).rotateY(yaw));
  }
  bedFinish(ash,embers);
  return {ash,embers,charcoal,fuel};
}

// The baker rests the peel on the corner of the hearth. Shape the blade
// before solving for both contacts. Its leading edge is thin enough to
// slide under a loaf and the rounded shoulders taper into the handle.
export function breadPeel(radius,height){
  const tilt=.225,z=.97;
  const outline=new Shape();
  outline.moveTo(-.103,0);
  outline.quadraticCurveTo(-.154,0,-.154,.056);
  outline.lineTo(-.154,.309);
  outline.bezierCurveTo(-.154,.42,-.027,.377,-.027,.486);
  outline.lineTo(.027,.486);
  outline.bezierCurveTo(.027,.377,.154,.42,.154,.309);
  outline.lineTo(.154,.056);
  outline.quadraticCurveTo(.154,0,.103,0);
  outline.closePath();
  const blade=new ExtrudeGeometry(outline,{depth:.018,bevelSize:.003,
    bevelThickness:.003,bevelSegments:2,curveSegments:6}).translate(0,0,-.009);
  const p=blade.attributes.position;
  for(let i=0;i<p.count;i++){
    const f=Math.max(0,1-p.getY(i)/.095);
    if(p.getZ(i)<0)p.setZ(i,p.getZ(i)+.017*f);
  }
  blade.computeVertexNormals();
  blade.rotateZ(tilt);
  blade.computeBoundingBox();
  const y=-blade.boundingBox.min.y;
  const handleR=.023;
  // The slab has a 12 mm bevel at the top, so bear just below its crest.
  const x=radius*1.2+(height+.081-y)*Math.tan(tilt)+handleR/Math.cos(tilt);
  const handle=new LatheGeometry([[0,.385],[.011,.385],[.022,.437],[.025,.48],
    [handleR,.57],[handleR,1.24],[.018,2.18],[.02,2.29],[.024,2.305],
    [.024,2.32],[.018,2.328],[0,2.328]].map(pt=>new Vector2(...pt)),12);
  const flour=new PlaneGeometry(.263,.311).translate(0,.189,.0125);
  blade.translate(x,y,z);
  for(const geometry of [handle,flour])geometry.rotateZ(tilt).translate(x,y,z);
  return {blade,handle,flour,x,z};
}

// Open clay rim above the existing throat of each chamber. Keep the
// soot-blackened lining separate from the fired lip and the plaster dome.
export function flueCollar(radius,kiln){
  const lip=kiln?.37:.32, neck=kiln?.31:.26, top=kiln?.18:.15;
  const turn=profile=>new LatheGeometry(profile.map(([r,y])=>new Vector2(r*radius,y)),42);
  const clay=turn([[neck,.022],[neck+.017,.055],[lip-.026,top-.049],
    [lip-.013,top-.041],[lip-.003,top-.036],[lip,top-.026],
    [lip-.002,top-.011],[lip-.009,top-.003],[lip-.024,top],
    [.221,top-.005],[.204,top-.018],[.196,top-.032],[.196,.04]]);
  const lining=turn([[.196,.04],[.188,-.053],[.17,-.206],[0,-.222]]);
  return {clay,lining};
}

// The intrados and extrados share radial joints. Rectangular bricks spaced
// on the arch left holes facing the light and intersected at the springing.
export function stokingArch(radius,domeH,kiln){
  const projection=radius*(kiln?1.14:1.02), depth=kiln?.98:.66;
  const front=projection+depth*.5, span=radius*(kiln?.68:.72);
  const inner=span*.52-.095, outer=inner+.19;
  const spring=Math.min(.68,domeH*.52)*(kiln?.54:.62);
  const bricks=[],lining=[],stone=[];
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++){
      const h=spring/3;
      bricks.push(dressed(.19,h,depth,sign*(inner+.095),h*(i+.5),projection,.005));
    }
  }
  function wedge(a,b,innerR,outerR,d,z){
    const section=new Shape();
    section.moveTo(innerR*Math.cos(a),.82*innerR*Math.sin(a));
    section.lineTo(outerR*Math.cos(a),.82*outerR*Math.sin(a));
    const steps=Math.max(4,Math.ceil((b-a)*12));
    for(let i=1;i<=steps;i++){
      const t=a+(b-a)*i/steps;
      section.lineTo(outerR*Math.cos(t),.82*outerR*Math.sin(t));
    }
    for(let i=steps;i>=0;i--){
      const t=a+(b-a)*i/steps;
      section.lineTo(innerR*Math.cos(t),.82*innerR*Math.sin(t));
    }
    section.closePath();
    return new ExtrudeGeometry(section,{depth:d,bevelThickness:.004,bevelSize:.003,bevelSegments:1})
      .translate(0,spring,z-d);
  }
  for(let i=0;i<11;i++){
    const arc=Math.PI/11;
    bricks.push(wedge(i*arc+.011,(i+1)*arc-.011,inner,outer,depth,front+.004*Math.sin(i*7)+(i===5?.014:0)));
  }
  // Recess mortar between the voussoirs and blacken the inner barrel.
  lining.push(wedge(0,Math.PI,inner+.006,outer-.012,depth-.03,front-.017));
  const back=projection+.029, length=front-back-.026;
  lining.push(wedge(0,Math.PI,inner-.012,inner+.001,length,front-.023));
  for(const side of [-1,1])
    lining.push(dressed(.012,spring,length,side*(inner-.004),spring/2,front-.023-length/2,.002));
  // A continuous backing keeps light out of the masonry. The glowing
  // coal bed sits against this face, clear of the opening and lintel.
  lining.push(dressed(inner*2+.018,spring+.006,.126,0,spring/2,back-.063,.002));
  lining.push(new CylinderGeometry(inner+.012,inner+.012,.126,36,1,false,0,Math.PI)
    .rotateX(Math.PI/2).rotateZ(Math.PI/2).scale(1,.82,1).translate(0,spring,back-.063));
  // Extend the hearth under the projecting jambs as far as the stoker.
  stone.push(dressed(outer*2+.147,.11,depth+.084,0,-.053,projection+.004));
  return {bricks,lining,stone,front,back,spring,inner,outer,kiln};
}

// Blacken the sheltered faces of the arch. Mortar and bevels between
// bricks would otherwise take the full unshadowed light from the coals.
// The plaster above the crown catches the ascending smoke on its curve.
export function firingSoot(dome,{bricks,spring,inner,outer},yaw){
  const count=g=>g.index?.count??g.attributes.position.count;
  const colors=new BufferAttribute(new Uint8Array(3*bricks.reduce((n,g)=>n+count(g),count(dome))),3,true);
  const c=Math.cos(yaw),s=Math.sin(yaw),clamp=t=>Math.max(0,Math.min(1,t));
  let cursor=0;
  for(const [j,g] of [dome,...bricks].entries()){
    const {position:p,normal:n}=g.attributes;
    const variation=.954+.045*Math.cos(j*8.23);
    for(let k=0;k<count(g);k++){
      const i=g.index?.getX(k)??k;
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      let value;
      if(!j){
        const u=c*x-s*z,v=s*x+c*z;
        const rise=y-spring-.82*outer;
        const drift=u+.043*Math.sin(9*y)+.022*Math.cos(27*y);
        const plume=Math.exp(-((drift/.32)**2+(rise/.36)**2));
        value=1-.65*plume*clamp(v*3);
      }else{
        const dy=Math.max(0,y-spring)/.82;
        const r=Math.hypot(x,dy);
        const radial=(x*n.getX(i)+dy*n.getY(i))/r;
        const face=clamp((Math.max(radial,n.getZ(i))-.76)/.21);
        const rim=clamp((r-inner)/(outer-inner));
        value=variation*(.048+face*(.51+.44*rim));
      }
      colors.setXYZ(cursor++,value,value,value);
    }
  }
  return colors;
}

// An irregular ash lip and a shallow bed of coals inside the masonry.
// Emit only from hot pieces between the darker chunks of charcoal.
export function coalBed({back,front,inner,kiln}){
  const z=.5*(back+front),rx=inner*.893,rz=(front-back)*.464;
  const ash=new LatheGeometry([[0,0],[1,0],[.954,.009],[.826,.019],
    [.706,.023],[.48,.031],[0,.035]].map(pt=>new Vector2(...pt)),32);
  const p=ash.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i),h=p.getY(i);
    const grain=Math.sin(23*u+9*v)*Math.cos(17*v-3*u);
    p.setXYZ(i,u*rx*(1+.045*grain),.002+h*(1+.17*grain),z+v*rz*(1+.049*grain));
  }
  ash.computeVertexNormals();
  const embers=[],charcoal=[];
  for(let i=0;i<53;i++){
    const a=i*2.39996,f=Math.sqrt((i+.5)/53);
    const hot=i%3===1&&i<44;
    const size=(hot?.026:.039)*(.86+.217*Math.sin(i*4.11));
    const piece=new DodecahedronGeometry(size);
    piece.scale(1.08,.55,.78).rotateY(a*1.7)
      .translate(rx*.82*Math.cos(a)*f,(hot?.0324:.034)+(1-f)*.015,z+rz*.71*Math.sin(a)*f);
    (hot?embers:charcoal).push(piece);
  }
  bedFinish(ash,embers);
  // The wider oven and deeper kiln spread the coals differently. Seat
  // each lower billet on two lumps and bridge both with the upper pair.
  // Heights and pitches allow 0.7 mm of penetration into the soft char.
  const seats=kiln?[[.0808,.0508],[.0789,.0414],[.1212,.1657],[.1294,-.0051]]:
    [[.0823,.0514],[.0820,.0499],[.1231,.1579],[.1320,.0126]];
  const logs=[[.031,.337,-.014,-.048,.11],[.028,.292,.012,.043,-.068],
    [.023,.246,-.047,-.009,1.18],[.019,.211,.085,-.006,-1.33]];
  const fuel=logs.map(([r,len,x,dz,angle],i)=>{
    const [y,tilt]=seats[i];
    return charredBillet(r,len,.011,3+i*7).rotateZ(Math.PI/2+tilt)
      .rotateY(angle).translate(x,y,z+dz);
  });
  return {ash,charcoal,embers,z,fuel};
}

// A separate bronze pan fits between the altar bolsters. Give the small
// libation bowl a raised centre and a foot ring clear of the pan.
export function altarFire(){
  const turn=points=>new LatheGeometry(points.map(p=>new Vector2(...p)),36);
  const dish=turn([[0,.017],[.01,.016],[.021,.004],[.024,0],[.03,0],[.032,.004],
    [.05,.009],[.067,.019],[.068,.022],[.066,.024],[.052,.015],[.03,.009],
    [.022,.01],[.013,.019],[0,.022]]).translate(-.116,0,.233);
  const pan=turn([[0,.008],[.093,.008],[.101,0],[.119,0],[.124,.004],
    [.121,.011],[.121,.015],[.139,.024],[.172,.043],[.198,.068],
    [.207,.072],[.208,.078],[.206,.081],[.197,.081],[.186,.071],
    [.164,.053],[.134,.033],[.107,.022],[0,.022]]);
  const ash=turn([[0,.022],[.107,.022],[.131,.032],[.158,.05],
    [.146,.056],[.122,.058],[.091,.065],[.045,.072],[0,.074]]);
  const p=ash.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)>.05){
    const x=p.getX(i),z=p.getZ(i);
    p.setY(i,p.getY(i)+.003*Math.sin(101*x-26*z)*Math.cos(97*z+41*x));
  }
  ash.computeVertexNormals();
  const embers=[],charcoal=[];
  for(let i=0;i<36;i++){
    const a=2.39996*i,f=Math.sqrt((i+.5)/36),r=.124*f;
    const hot=(i%4===1||i%7===0)&&i<31;
    const size=(hot?.019:.025)*(1+.22*Math.sin(7*i));
    const coal=new DodecahedronGeometry(size).scale(1.1,.57,.775).rotateY(a*2.4);
    coal.translate(r*Math.cos(a),.078-.016*f*f,r*Math.sin(a));
    (hot?embers:charcoal).push(coal);
  }
  const fuel=[];
  for(const [i,[x,y,z,yaw,tilt,len]] of [
    [-.021,.083,-.057,1.34,.03,.196],
    [.022,.081,.033,1.75,-.04,.226],
    [-.036,.107,-.007,.22,.008,.208],
    [.046,.105,-.018,-.23,.04,.181]
  ].entries()){
    const stick=new CylinderGeometry(.013,.016,len,9,6);
    const v=stick.attributes.position;
    for(let j=0;j<v.count;j++){
      const h=v.getY(j),a=Math.atan2(v.getX(j),v.getZ(j));
      const radial=1+.14*Math.sin(5*a+34*h+i)+.09*Math.cos(4*a+65*h);
      const end=.007*Math.cos(4*a+i)*Math.pow(h*2/len,6);
      v.setXYZ(j,v.getX(j)*radial+.005*Math.cos(h*20+i),h+end,v.getZ(j)*radial);
    }
    stick.computeVertexNormals();
    fuel.push(stick.rotateX(Math.PI*.5+tilt).rotateY(yaw).translate(x,y,z));
  }
  for(const piece of [pan,ash,...embers,...charcoal,...fuel])piece.translate(0,0,-.044);
  bedFinish(ash,embers);
  return {pan,dish,ash,embers,charcoal,fuel};
}

// A dry, open wood store beneath the oven. Rounds rest in the hollows of
// the preceding course. Expose split faces, bark and uneven grain on the
// cut ends, keeping each end a few centimetres behind the stone sill.
export function breadOvenBase(radius,height){
  const stone=[],lining=[],bark=[],wood=[];
  const width=radius*2.28, depth=radius*2.15, front=depth/2, vault=.88;
  const span=radius*1.14, pier=(width-span)/2, rise=height*.72;
  const sideX=(width+span)/4, z=front-vault/2, sill=.055;
  stone.push(dressed(width,height,depth-vault,0,height/2,-vault/2));
  for(const sign of [-1,1]){
    // Alternating joints and a small batter across the three courses.
    const rows=[0,.208,.416,rise];
    for(let i=0;i<3;i++){
      const h=rows[i+1]-rows[i], shift=.012*Math.cos(i*2+sign);
      stone.push(dressed(pier,h,vault+shift,sign*sideX,rows[i]+h*.5,z+shift*.5,.011));
    }
    stone.push(dressed(pier-.146,height-rise,vault,sign*(sideX+.073),(height+rise)/2,z));
  }
  stone.push(dressed(span+.292,height-rise,vault+.04,0,(height+rise)/2,z+.02,.012),
    dressed(span,sill,vault+.03,0,sill/2,z+.015),
    dressed(radius*2.40,.091,radius*2.28,0,height+.0455,0,.012));
  // A soot-darkened inner face under the lintel. The orange light above
  // the slab should not make the rear of the unlit wood store shine.
  lining.push(dressed(span,rise-sill,.02,0,(rise+sill)/2,front-vault+.01,.003));
  for(const sign of [-1,1])lining.push(dressed(.012,rise-sill,vault-.068,
    sign*(span/2-.005),(rise+sill)/2,z-.034,.002));

  const r=.071;
  let seed=331;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const count=Math.floor((span-.087)/(r*2));
  for(let tier=0;tier<4;tier++){
    for(let i=0;i<count-tier;i++){
      if(tier===3&&i>1)break;
      const x=(i-(count-1-tier)/2)*2*r;
      const y=sill+r*(1+Math.sqrt(3)*tier);
      const end=front-.027-random()*.14, length=.54+random()*.117;
      oakRound(x,y,r,end,length,random,bark,wood);
    }
  }
  return {stone,lining,bark,wood,front,span,rise,sill};
}


// A split check, slanted end grain and an irregular band of bark on each
// round. The same contact geometry works on a threshold or in the vault.
function oakRound(x,y,r,end,length,random,bark,wood){
  const n=24,angle=random()*Math.PI*2, nick=1+Math.floor(random()*11)*2;
  // Retain the bearing points on the sill and adjacent rounds.
  // A shallow radial check runs towards the heartwood.
  const section=new Shape();
  for(let j=0;j<n;j++){
    const t=j*2*Math.PI/n;
    const edge=(j%2===0?1:.90+.10*random())*r;
    const a=Math.sin(t)*edge, b=Math.cos(t)*edge;
    if(j===0)section.moveTo(a,b);
    else section.lineTo(a,b);
    if(j===nick){
      section.lineTo(a*.43,b*.43);
      section.lineTo(a+.004*Math.cos(t),b-.004*Math.sin(t));
    }
  }
  section.closePath();
  const round=new ExtrudeGeometry(section,{depth:length,bevelEnabled:false});
  // Caps and bark have disjoint faces. Keep both in existing room
  // batches so the stacks do not add material switches.
  const {position:p,uv}=round.attributes;
  const cut=nick*2*Math.PI/n,radial=(.396+.061*Math.sin(angle))/r;
  const c=Math.cos(cut)*radial,s=Math.sin(cut)*radial;
  const offset=.056*Math.cos(angle);
  const barkStart=round.groups.find(g=>g.materialIndex===1).start;
  for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getY(j);
    if(p.getZ(j)>length/2)p.setZ(j,length+.073*u+.004*Math.sin(115*v+angle));
    // Align the darkest check with the notch, then rotate the whole
    // round. The bark follows the stem, even on a log turned in plan.
    if(j<barkStart)uv.setXY(j,.5+c*u-s*v,.5+s*u+c*v+offset);
    else uv.setXY(j,-3.57+.78*(u+v)+4*offset,.55*p.getZ(j)+angle);
  }
  round.computeVertexNormals();
  round.rotateZ(Math.floor(random()*6)*Math.PI/3).translate(x,y,end-length);
  for(const {start,count,materialIndex} of round.groups){
    const g=new BufferGeometry();
    for(const [name,attr] of Object.entries(round.attributes)){
      const {itemSize:k,array}=attr;
      g.setAttribute(name,new attr.constructor(array.slice(start*k,(start+count)*k),k));
    }
    (materialIndex?bark:wood).push(g);
  }
}

export function firewoodStack(cols,tiers,length,seed){
  const bark=[],wood=[],r=.057;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let tier=0;tier<tiers;tier++){
    const y=r*(1+Math.sqrt(3)*tier);
    for(let i=0;i<cols-tier;i++){
      const x=(2*i-cols+1+tier)*r;
      const len=length*(.87+.13*random());
      const end=len/2+.064*(random()-.5);
      oakRound(x,y,r,end,len,random,bark,wood);
    }
  }
  return {bark,wood};
}

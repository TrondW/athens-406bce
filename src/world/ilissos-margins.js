// The river is a draped ribbon lifted above the DEM. Fit the margins to
// those exact vertices: a second sampling of the channel leaves seams at
// the bends. The wet toe projects into the water, while the dry shoulder
// sinks below the terrain. Work in short sections for frustum culling.
import {standable} from './ground.js';
import {declareFinish} from '../materials/finish.js';
import {BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,
  Object3D,InstancedMesh,Color,DataTexture,LinearFilter,Vector3} from 'three/webgpu';
import {getPbrSet} from '../materials/pbr_textures.js';
import {species} from '../plants/species.js';
import {mulberry32,RNG} from '../core/rng.js';
import {agraiAbutment} from '../city/agrai.js';
import {ilissosBoulders} from './ilissos-boulders.js';
import {filterStaticInstances} from './tree-batches.js';

// Thin, two-sided blades transmit skylight. Preserve the twist of each
// leaf while biasing its lighting toward the top of the whole clump.
export function sedgeLight(g){
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
    const dx=p.getX(i),dz=p.getZ(i),r=Math.hypot(dx,dz)||1;
    const x=.61*dx/r+.22*n.getX(i),z=.61*dz/r+.22*n.getZ(i);
    const y=.61+.36*Math.max(0,n.getY(i)),s=1/Math.hypot(x,y,z);
    n.setXYZ(i,x*s,y*s,z*s);
  }
  return g;
}

// Conjectural mixed sedges. Keep the original seventeen outer tips
// and use fewer sections where a leaf stands straight. The twelve
// slender new blades grow inside that envelope. For the Ilissos fringe.
export function ilissosSedge(){
  const rng=new RNG('Ilissos sedge'),plant=species.sedge;
  const positions=[],colors=[],uv=[],indices=[];
  const foot=new Color(plant.sheath),straw=new Color(plant.straw);
  function section(x,y,z,t,w,angle,colour){
    const k=positions.length/3;
    for(const side of w?[-1,1]:[0]){
      positions.push(x-Math.sin(angle)*w*side,y,z+Math.cos(angle)*w*side);
      const gain=1+.14*side;
      colors.push(colour.r*gain,colour.g*gain,colour.b*gain);
      uv.push((side+1)*.5,t);
    }
    if(t>0)indices.push(k-2,k-1,k);
    if(t>0&&w)indices.push(k-1,k+1,k);
  }
  for(let i=0;i<17;i++){
    const outer=Math.sqrt(i/17),angle=i*2.4+rng.range(-.27,.27);
    const width=rng.range(.013,.021),twist=rng.range(-.94,.94);
    const rise=rng.range(.87,1.28)*(1-.35*outer);
    const spread=rng.range(.64,1.24)*outer+.098;
    const age=outer*outer*rng.random();
    const green=new Color(rng.pick(plant.leaf));
    for(const t of i<6?[0,.68,1]:[0,.41,.75,1]){
      const r=.021+.11*outer+spread*t*(.12+.88*t);
      const y=rise*t*(2.19-1.22*t-.48*outer*t*t)-(t?0:.085);
      const w=t===1?0:width*(.95+.35*t-t*t);
      const tint=foot.clone().lerp(green,Math.min(1,2.4*t)).lerp(straw,age*t*t);
      section(Math.cos(angle)*r,y,Math.sin(angle)*r,t,w,angle+t*twist,tint);
    }
    if(i<5)continue;
    const a=angle+.56+.31*twist;
    for(const t of [0,.62,1]){
      const r=.057+spread*t*(.19+.33*t);
      const y=t?rise*t*(1.38-.58*t+.09*twist):-.085;
      const tint=foot.clone().lerp(green,Math.min(1,t*1.6)).lerp(straw,.28*age*t);
      section(Math.cos(a)*r,y,Math.sin(a)*r,t,width*(1-t*t)*.87,a-t*twist,tint);
    }
  }
  // A single old fruiting spike. Its two strips share a narrow axis
  // all the way from the soil through the leaning brown tip.
  const stem=new Color(plant.stem);
  for(const angle of [0,Math.PI/2]){
    section(0,-.085,0,0,.009,angle,foot);
    section(.096,.781,.052,.76,.008,angle,stem);
    section(.116,.843,.06,.89,.018,angle,new Color(plant.fruit[0]));
    section(.145,.914,.063,1,0,angle,new Color(plant.fruit[1]));
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return sedgeLight(g);
}

// The outer gravel sits just above the ground, then dips below it.
// Light the join on the bank slope so the hidden skirt cannot cast a
// bright rim. Reuse the terrain samples from fitting both shoulders.
function bankLight(geometry,rows,start,last){
  const n=geometry.attributes.normal,old=last?.attributes.normal;
  const across=new Vector3(),along=new Vector3(),v=new Vector3();
  const difference=(out,a,b)=>out.set(a[0]-b[0],a[4]-b[4],a[2]-b[2]);
  for(const side of [0,1]){
    const bank=rows[side],base=side*n.count/2;
    for(let i=base;i<base+n.count/2;i+=6){
      const j=start+(i-base)/6;
      difference(across,bank[j][5],bank[j][4]);
      difference(along,bank[Math.min(bank.length-1,j+1)][4],bank[Math.max(0,j-1)][4]);
      across.cross(along).normalize();
      if(across.y<0)across.negate();
      if(across.y<.1)continue;
      // The hidden vertical return below water would give a bright,
      // continuous rim to the toe. Light the exposed shingle along the
      // shallow face between the toe and crest, even on narrow bars.
      v.fromBufferAttribute(n,i+1).lerp(along.fromBufferAttribute(n,i+2),.69);
      v.y=Math.max(v.y,.79);
      v.normalize();
      n.setXYZ(i+1,v.x,v.y,v.z);
      v.fromBufferAttribute(n,i+4).lerp(across,.85).normalize();
      n.setXYZ(i+4,v.x,v.y,v.z);
      n.setXYZ(i+5,across.x,across.y,across.z);
    }
    // Triangles on either side of a culling cut still share one bank.
    if(old)for(let j=0;j<6;j++){
      const i=(side+1)*old.count/2-6+j,k=base+j;
      v.fromBufferAttribute(n,k).add(along.fromBufferAttribute(old,i)).normalize();
      old.setXYZ(i,v.x,v.y,v.z);
      n.setXYZ(k,v.x,v.y,v.z);
    }
  }
}

export function ilissosMargins(p,soil){
  const n=p.count/2,chunk=48,sections=[];
  const rng=mulberry32(416083);
  // The two banks vary independently, so patches of gravel pinch the
  // channel from alternating sides. Retain open water down the middle.
  const rows=[[],[]];
  for(let i=0;i<n-1;i++){
    const steps=p.getX(i*2)>310&&p.getX(i*2)<805?5:2;
    for(let j=0;j<steps+(i===n-2?1:0);j++){
      const t=j/steps;
      for(const side of [0,1]){
        const sample=k=>{
          const a=2*i+k;
          return ['getX','getY','getZ'].map(f=>p[f](a)*(1-t)+p[f](a+2)*t);
        };
        const [x,y,z]=sample(side),[u,v,w]=sample(1-side);
        const d=Math.hypot(x-u,z-w),dx=(x-u)/d,dz=(z-w)/d;
        const spread=.5+.27*Math.sin(x*.19+z*.27+side*5)+.23*Math.sin(z*.68+x*.13+side);
        const tongue=Math.max(0,Math.sin(x*.63+z*.43+side*3.5))**3;
        const ripple=.5+.29*Math.sin(x*2.13+z*.41)+.21*Math.sin(x*.47-z*2.78);
        const width=.14+.97*spread*spread+.18*rng()+tongue*1.07+.38*ripple;
        const rise=.026+.071*spread+.026*rng();
        const reach=.67+1.11*spread+.38*rng()+.49*ripple;
        const tint=.77+.26*rng();
        const point=(a,dy,shade,terrain=false)=>{
          const X=x+a*dx,Z=z+a*dz,bed=soil(X,Z);
          const Y=terrain?bed+dy:y+(y-v)*a/d+dy;
          return [X,Y,Z,shade*tint,bed];
        };
        rows[side].push([
          point(-width-.27,-.18,.28),
          point(-width*.77,.018,.43),
          point(-width*.25,rise,.65),
          point(.14*ripple+.017,.019+rise*.35,.68),
          point(reach*.5,.015+.028*rng(),.71,true),
          point(reach,-.073,.73,true),
        ]);
      }
    }
  }
  for(let start=0;start<rows[0].length-1;start+=chunk*3){
    const pos=[],colors=[],uv=[],moisture=[],indices=[];
    for(const side of [0,1]){
      const bank=rows[side];
      for(let i=start;i<=Math.min(start+chunk*3,bank.length-1);i++){
        const row=bank[i];
        for(let j=0;j<row.length;j++){
          const [x,y,z,a]=row[j],k=pos.length/3;
          pos.push(x,y,z);
          // Filter both ends into exposed bed material. The darkest
          // stain wicks unevenly above the water before the dry crest.
          const cover=j===0?0:j<4?1:j===5?0:.20+.14*Math.sin(x*4.16+z*1.89);
          const damp=j===1 ? .91 : j===2 ? .46+.29*Math.sin(.94*x-1.24*z)+.21*Math.cos(2.7*x+.53*z) : 0;
          colors.push(a*1.04*(1-.32*damp),a*.98*(1-.22*damp),a*.87*(1-.17*damp),cover);
          // Let the gravel follow sub-metre lobes of the bar. Both
          // sections share the same mapping at every culling boundary.
          const drift=.038*Math.sin(x*2.39+z*1.46),silt=.029*Math.cos(z*3.31-x*1.78);
          uv.push((x*.91-z*.39)*.39+drift,(x*.39+z*.91)*.39+silt);
          moisture.push((j+.5)/row.length,.5);
          if(i>start&&j>0){
            const b=k-row.length;
            if(side===0)indices.push(b-1,k-1,k,b-1,k,b);
            else indices.push(b-1,k,k-1,b-1,b,k);
          }
        }
      }
    }
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new Float32BufferAttribute(colors,4));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setAttribute('uv1',new Float32BufferAttribute(moisture,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    bankLight(geo,rows,start,sections.at(-1));
    geo.computeBoundingSphere();
    sections.push(geo);
  }
  return sections;
}

// The six samples per cross section are indexed on the same diagonal
// for each bank. Interpolate the drawn triangle, including changes in
// grade between stations, for every stone and every plant.
function bankPoint(rows,slot,across,along){
  const sample=read=>{
    const a=read(slot),b=read(slot+1),c=read(slot+6),d=read(slot+7);
    return across>along?a*(1-across)+b*(across-along)+d*along:
      a*(1-along)+c*(along-across)+d*across;
  };
  return {x:sample(k=>rows.getX(k)),y:sample(k=>rows.getY(k)),z:sample(k=>rows.getZ(k))};
}

// Little shoals at the outer edge of a bar.
export function ilissosShinglePositions(g){
  const rows=g.attributes.position,n=rows.count/2;
  const stones=[];
  for(const side of [0,1])for(let i=side*n;i<(side+1)*n-6;i+=6){
    const x=rows.getX(i);
    if(x<462||x>652)continue;
    const rng=mulberry32(Math.floor((x+rows.getZ(i))*71515));
    const spread=Math.hypot(x-rows.getX(i+3),rows.getZ(i)-rows.getZ(i+3));
    const count=(spread>1.4?3:0)+Math.floor(1.86*rng());
    for(let j=0;j<count;j++){
      const v=rng(),slot=i+(v<.17?0:v<.69?1:v<.87?2:3),u=slot===i?.81+.19*rng():rng(),t=rng();
      const point=(across,along)=>bankPoint(rows,slot,across,along);
      const stone={...point(u,t),size:.023+.151*rng()**3,
        angle:rng()*Math.PI,grey:.56+.54*rng(),flat:.43+.33*rng()};
      stones.push(stone);
      // Smaller grains collect on the sheltered side of a larger stone.
      // Fit them to the same triangle pair without reseeding the shoal.
      if(stone.size>.11){
        const fines=mulberry32(Math.floor(stone.x*12027+stone.z*1037));
        const fragments=[];
        for(let k=0;k<8&&fragments.length<3;k++){
          const p=point(fines(),fines());
          const gap=Math.hypot(p.x-stone.x,p.z-stone.z)-stone.size;
          if(gap<.03||gap>.23||fragments.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<.083))continue;
          fragments.push({...p,size:.023+fines()*.026,angle:fines()*Math.PI,
            grey:.76+.52*fines(),flat:.51+.22*fines()});
        }
        stones.push(...fragments);
      }
    }
  }
  return stones;
}

// Low wet sedges occupy broken shelves above the waterline. Leave the
// ford and stair landings bare and give each rock a gap for its crown.
export function ilissosFringe(g,rocks,pieces){
  const rows=g.attributes.position,n=rows.count/2,clumps=[];
  for(const side of [0,1])for(let i=side*n;i<(side+1)*n-6;i+=6){
    const x=rows.getX(i+3),z=rows.getZ(i+3);
    if(x<480||x>655||Math.abs(x-560.12)<4.5)continue;
    const rng=mulberry32(Math.floor((x+z)*93643));
    const growth=.5+.29*Math.sin(.96*x+.29*z)+.21*Math.cos(.63*x-1.19*z);
    if(growth<.46||rng()<.23)continue;
    const count=1+Math.floor(4*growth*rng());
    for(let j=0;j<count;j++){
      const u=.14+.71*rng(),t=(j+rng())/count;
      const p=bankPoint(rows,i+3,u,t);
      const size=(.09+.39*growth)*(.58+.55*rng());
      const gap=.06+.38*size;
      if(agraiAbutment(p.x,p.z,size+.26)||
         rocks.some(b=>(p.x-b.x)**2+(p.z-b.z)**2<(b.rad*1.46+gap)**2)||
         pieces.some(b=>b.size>.067&&(p.x-b.x)**2+(p.z-b.z)**2<(b.size+gap*.53)**2))continue;
      clumps.push({...p,size,yaw:Math.PI*2*rng(),height:size*(.64+.58*rng()),
        tint:rng()<.39?0xe5efbf:0xedffe8});
    }
  }
  return clumps;
}

// Water-worn pebbles, with a flattened, offset crown and a dark skirt
// below the gravel. Retain one smooth, indexed form for each bar.
function riverStone(){
  const point=[],color=[],indices=[],n=9;
  const random=mulberry32(406084);
  for(let i=0;i<n;i++){
    const a=(i+random()*.28)*2*Math.PI/n;
    const x=Math.cos(a)*(.91+.17*random()),z=Math.sin(a)*(.84+.2*random());
    const k=3*i,next=3*((i+1)%n);
    point.push(x,-.71,z,x*.94,.28+.19*random(),z*.91,
      x*.56-.071,.71+.11*x+.084*random(),z*.55+.053);
    const grain=.87+.21*random();
    color.push(.29,.27,.25,.89*grain,.88*grain,.84*grain,grain,grain,grain);
    for(let j=0;j<2;j++)indices.push(k+j,k+j+1,next+j,next+j,k+j+1,next+j+1);
    indices.push(k+2,3*n,next+2);
  }
  point.push(.018,.91,.06);
  color.push(1.07,1.04,1);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(point,3));
  g.setAttribute('color',new Float32BufferAttribute(color,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function addIlissosMargins(group,positions,soil){
  const {map,normalMap}=getPbrSet('gravel_floor');
  // One texel per cross-section vertex. Let the damp toe catch the
  // grazing sun while the dusty shoulder scatters it like the upland soil.
  const ramp=[85,94,177,232,241,247];
  const roughnessMap=new DataTexture(new Uint8Array(ramp.flatMap(r=>[r,r,r,255])),ramp.length,1);
  roughnessMap.channel=1;
  roughnessMap.minFilter=roughnessMap.magFilter=LinearFilter;
  roughnessMap.needsUpdate=true;
  const mat=new MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.99,vertexColors:true,alphaHash:true});
  mat.name='ilissos-gravel-earth';
  declareFinish(mat,{kind:'mapped'});
  mat.normalScale.set(.34,.34);
  const pebble=riverStone(),stone=new MeshStandardMaterial({vertexColors:true,roughness:.56});
  stone.name='ilissos-wet-shingle';
  const sedge=ilissosSedge(),leaves=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.94});
  leaves.name='ilissos-bank-sedge';
  leaves.userData.groundFlora=true;
  const rocks=[...ilissosBoulders(474,661)];
  const pose=new Object3D(),color=new Color();
  for(const geometry of ilissosMargins(positions,soil)){
    const mesh=new Mesh(geometry,mat);
    mesh.name='ilissos-gravel-margin';
    standable(mesh).userData.tread='gravel';
    mesh.receiveShadow=true;
    group.add(mesh);
    const pieces=ilissosShinglePositions(geometry);
    if(!pieces.length)continue;
    const clumps=ilissosFringe(geometry,rocks,pieces);
    if(clumps.length){
      const growth=new InstancedMesh(sedge,leaves,clumps.length);
      growth.name='ilissos-bank-sedges';
      growth.userData.castShadow=false;
      growth.receiveShadow=true;
      for(const [i,{x,y,z,size,height,tint,yaw}] of clumps.entries()){
        // Thread each root through the gravel and into the earth under
        // the coverage transition. Extend the leaves past the top layer.
        const base=Math.min(y-.015,soil(x,z)-.004);
        pose.position.set(x,base,z);
        pose.rotation.y=yaw;
        pose.scale.set(size,height+(y-.015-base)*2.4,size);
        pose.updateMatrix();
        growth.setMatrixAt(i,pose.matrix);
        growth.setColorAt(i,color.setHex(tint));
      }
      growth.computeBoundingSphere();
      filterStaticInstances(growth,.08,false,57);
      group.add(growth);
    }
    const bar=new InstancedMesh(pebble,stone,pieces.length);
    bar.name='ilissos-wet-shingle';
    bar.userData.staticPlacements=true;
    for(const [i,{x,y,z,angle,size,grey,flat}] of pieces.entries()){
      pose.position.set(x,y,z);
      pose.rotation.y=angle;
      pose.scale.set(size,size*flat,size*.69);
      pose.updateMatrix();
      bar.setMatrixAt(i,pose.matrix);
      const tint=[0x95846e,0x857c6f,0x736658,0x998973][Math.floor(angle*4/Math.PI)];
      bar.setColorAt(i,color.setHex(tint).multiplyScalar(grey));
    }
    bar.computeBoundingSphere();
    bar.castShadow=bar.receiveShadow=true;
    group.add(bar);
  }
  return {mat,stone,pebble};
}

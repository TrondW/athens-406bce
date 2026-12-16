// The river is a draped ribbon lifted above the DEM. Fit the margins to
// those exact vertices: a second sampling of the channel leaves seams at
// the bends. The wet toe projects into the water, while the dry shoulder
// sinks below the terrain. Work in short sections for frustum culling.
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,IcosahedronGeometry,
  Object3D,InstancedMesh,Color,DataTexture,LinearFilter} from 'three/webgpu';
import {getPbrSet} from '../materials/pbr_textures.js';
import {mulberry32} from '../core/rng.js';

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
        const width=.18+1.04*spread*spread+.31*rng()+tongue*1.18;
        const rise=.03+.09*spread+.04*rng();
        const reach=.49+1.17*spread+.68*rng();
        const tint=.85+.29*rng();
        const point=(a,dy,shade,terrain=false)=>{
          const X=x+a*dx,Z=z+a*dz,bed=soil(X,Z);
          const Y=terrain?bed+dy:y+(y-v)*a/d+dy;
          return [X,Y,Z,shade*tint];
        };
        rows[side].push([
          point(-width-.27,-.18,.28),
          point(-width*.77,.018,.43),
          point(-width*.25,rise,.65),
          point(0,.045+rise*.64,.79),
          point(reach*.46,.022+.042*rng(),.83,true),
          point(reach,-.073,.88,true),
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
          colors.push(a*1.07,a*.97,a*.85);
          uv.push((x*.91-z*.39)*.56,(x*.39+z*.91)*.56);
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
    geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setAttribute('uv1',new Float32BufferAttribute(moisture,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    sections.push(geo);
  }
  return sections;
}

// Little shoals at the outer edge of a bar. Ground each piece against
// the triangle mesh, including the change in grade between stations.
export function ilissosShinglePositions(g){
  const rows=g.attributes.position,n=rows.count/2;
  const stones=[];
  for(const side of [0,1])for(let i=side*n;i<(side+1)*n-6;i+=6){
    const x=rows.getX(i);
    if(x<462||x>652)continue;
    const rng=mulberry32(Math.floor((x+rows.getZ(i))*71515));
    const spread=Math.hypot(x-rows.getX(i+3),rows.getZ(i)-rows.getZ(i+3));
    const count=(spread>1.4?4:0)+Math.floor(1.6*rng());
    for(let j=0;j<count;j++){
      const v=rng(),slot=i+(v<.08?0:v<.7?1:2),u=rng(),t=rng();
      const sample=read=>{
        const a=read(slot),b=read(slot+1),c=read(slot+6),d=read(slot+7);
        return u>t?a*(1-u)+b*(u-t)+d*t:a*(1-t)+c*(t-u)+d*u;
      };
      stones.push({x:sample(k=>rows.getX(k)),y:sample(k=>rows.getY(k)),z:sample(k=>rows.getZ(k)),
        size:.023+.151*rng()**3,angle:rng()*Math.PI,grey:.56+.54*rng(),flat:.43+.33*rng()});
    }
  }
  return stones;
}

export function addIlissosMargins(group,positions,soil){
  const {map,normalMap}=getPbrSet('gravel_floor');
  // One texel per cross-section vertex. Let the damp toe catch the
  // grazing sun while the dusty shoulder scatters it like the upland soil.
  const ramp=[111,148,204,232,241,247];
  const roughnessMap=new DataTexture(new Uint8Array(ramp.flatMap(r=>[r,r,r,255])),ramp.length,1);
  roughnessMap.channel=1;
  roughnessMap.minFilter=roughnessMap.magFilter=LinearFilter;
  roughnessMap.needsUpdate=true;
  const mat=new MeshStandardMaterial({map,normalMap,roughnessMap,roughness:.99,vertexColors:true});
  mat.name='ilissos-gravel-earth';
  mat.normalScale.set(.46,.46);
  const pebble=new IcosahedronGeometry(1,0),stone=new MeshStandardMaterial({roughness:.76});
  stone.name='ilissos-wet-shingle';
  const pose=new Object3D(),color=new Color();
  for(const geometry of ilissosMargins(positions,soil)){
    const mesh=new Mesh(geometry,mat);
    mesh.name='ilissos-gravel-margin';
    mesh.receiveShadow=true;
    group.add(mesh);
    const pieces=ilissosShinglePositions(geometry);
    if(!pieces.length)continue;
    const bar=new InstancedMesh(pebble,stone,pieces.length);
    bar.name='ilissos-wet-shingle';
    for(const [i,{x,y,z,angle,size,grey,flat}] of pieces.entries()){
      pose.position.set(x,y,z);
      pose.rotation.y=angle;
      pose.scale.set(size,size*flat,size*.69);
      pose.updateMatrix();
      bar.setMatrixAt(i,pose.matrix);
      bar.setColorAt(i,color.setHex(0x887c67).multiplyScalar(grey));
    }
    bar.computeBoundingSphere();
    bar.castShadow=bar.receiveShadow=true;
    group.add(bar);
  }
}

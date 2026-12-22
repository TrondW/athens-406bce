// The two tilled plots outside the Dipylon. Each plant owns its shoots and
// fruit, but all vines share the same four batches before spatial culling.
import * as T from 'three/webgpu';
import {species} from '../plants/species.js';
import {RNG} from '../core/rng.js';
import {heightAt} from '../world/athens_heightfield.js';
import {terrainSurface} from '../world/ground-dressing.js';

const up = new T.Vector3(0, 1, 0);
const tau = Math.PI * 2;
const {vine} = species;

let leafTexture;
export function grapeLeafMap() {
  if(leafTexture)return leafTexture;
  // Conjectural late-summer shoot. The same four folded leaves meet
  // the cane at (.5,0) on the trellis, porch and vineyard alike.
  const size=512,pixels=new Uint8Array(4*size*size);
  for(let i=0;i<pixels.length;i+=4){
    pixels[i]=181;pixels[i+1]=184;pixels[i+2]=163;
  }
  // Current-year stem and petioles add coverage. The ribs change only
  // the colour within an existing blade, fading toward its teeth.
  function vein([x,y],[u,v],r,tip,stem=false){
    const dx=u-x,dy=v-y,inv=1/(dx*dx+dy*dy);
    const left=Math.max(0,Math.floor(Math.min(x,u)-r-1)),right=Math.min(size,Math.ceil(Math.max(x,u)+r+1));
    const base=Math.max(0,Math.floor(Math.min(y,v)-r-1)),end=Math.min(size,Math.ceil(Math.max(y,v)+r+1));
    for(let j=base;j<end;j++)for(let i=left;i<right;i++){
      const a=i+.5-x,b=j+.5-y,t=Math.min(1,Math.max(0,(a*dx+b*dy)*inv));
      const d=Math.sqrt((a-t*dx)**2+(b-t*dy)**2),w=r+t*(tip-r);
      const gain=Math.min(1,w+.5-d);
      if(gain<=0)continue;
      const k=4*(j*size+i);
      if(stem){
        pixels[k]=208+30*gain;pixels[k+1]=155+49*gain;pixels[k+2]=96+21*gain;
        pixels[k+3]=Math.max(pixels[k+3],Math.round(255*gain));
      }else if(pixels[k+3]){
        const light=gain*(1-.43*t);
        pixels[k]=Math.min(255,pixels[k]+69*light);
        pixels[k+1]=Math.min(255,pixels[k+1]+37*light);
        pixels[k+2]=Math.min(255,pixels[k+2]+14*light);
      }
    }
  }
  function blade(x,y,tilt,scale,age,narrow){
    const c=Math.cos(tilt),s=Math.sin(tilt),unit=size*scale;
    const at=(a,b)=>[x*size+unit*(c*a*narrow+s*b),y*size+unit*(c*b-s*a*narrow)];
    const node=at(0,0),shape=[],ribs=[];
    // Start in the petiolar sinus. Expand the same five lobe tips as
    // the polygonal vines. Each side has its own tooth spacing.
    for(const sign of [-1,1]){
      const [A,B,C,D,E]=sign<0?vine.outline.slice(1,6):vine.outline.slice(5).reverse();
      const side=(a,b)=>[a*sign,b];
      const half=[[0,0],side(.09,-.149),side(.29,-.209),side(.435,-.16),A,
        side(.586,.07),side(.559,.171),B,side(.61,.238),C,
        side(.653,.495),side(.51,.546),D,side(.268,.676),side(.16,.786),E];
      const points=[node];
      for(const end of [A,C,E])if(end!==E||sign<0)ribs.push([node,at(...end),1.54,.29]);
      for(let i=1;i<half.length;i++){
        const [a,b]=half[i-1],[e,f]=half[i];
        const span=Math.hypot(e-a,f-b);
        const n=Math.max(1,Math.round(span*(7.6+.7*sign+age)));
        const axis=i<=7?A:i<=12?C:E;
        for(let j=0;j<n;j++){
          const step=(j+.57+.11*Math.sin(5*i+2*j+x*18))/n;
          const d=(i===1 ? .003 : .034+.013*Math.sin(x*36+i*4+j))/span;
          const u=a+(e-a)*step+sign*(f-b)*d,v=b+(f-b)*step-sign*(e-a)*d;
          const tooth=at(u,v);
          points.push(tooth,at(a+(e-a)*(j+1)/n,b+(f-b)*(j+1)/n));
          // A secondary vein branches from the nearest main rib.
          const t=Math.min(.89,Math.max(.08,(u*axis[0]+v*axis[1])/(axis[0]**2+axis[1]**2)-.23));
          ribs.push([at(axis[0]*t,axis[1]*t),tooth,.79,.24]);
        }
      }
      shape.push(...(sign<0?points:points.reverse()));
    }
    // Integrate the horizontal span in each pixel at two heights.
    // There is no canvas dependency when a terrain worker runs this.
    const rows=[];
    for(let i=1;i<shape.length;i++){
      const [x0,y0]=shape[i-1],[x1,y1]=shape[i];
      if(y0===y1)continue;
      const top=Math.min(y0,y1),bottom=Math.max(y0,y1);
      for(let j=Math.max(0,Math.ceil(2*top-.5));j+.5<2*bottom&&j<2*size;j++){
        (rows[j]??=[]).push(x0+(x1-x0)*((j+.5)*.5-y0)/(y1-y0));
      }
    }
    const area=new Float32Array(size);
    for(let j=0;j<rows.length;j+=2){
      if(!rows[j]&&!rows[j+1])continue;
      area.fill(0);
      let low=size,high=0;
      for(const row of [rows[j],rows[j+1]]){
        if(!row)continue;
        row.sort((a,b)=>a-b);
        for(let k=0;k<row.length;k+=2){
          const l=Math.max(0,row[k]),r=Math.min(size,row[k+1]);
          low=Math.min(low,Math.floor(l));high=Math.max(high,r);
          for(let i=Math.floor(l);i<r;i++)area[i]+=.5*(Math.min(r,i+1)-Math.max(l,i));
        }
      }
      for(let i=low;i<high;i++){
        if(!area[i])continue;
        const k=4*(j/2*size+i),a=(i+.5-node[0])/unit,b=(j/2+.5-node[1])/unit;
        const u=(a*c-b*s)/narrow,v=b*c+a*s;
        const fold=18*Math.cos(5*Math.atan2(u,v+.01))+.8*Math.sin(91*v-13*u);
        const grain=4*Math.sin(32*u+9*v)*Math.cos(44*v-17*u)+3*Math.cos(84*u+32*v);
        const value=185+30*v+20*u+fold+grain;
        const rim=age*Math.max(0,Math.abs(u)*3+v-1.43);
        pixels[k]=Math.min(255,value+40*age+79*rim);
        pixels[k+1]=Math.min(255,value+6-15*age-32*rim);
        pixels[k+2]=Math.min(255,value-3-49*age-38*rim);
        pixels[k+3]=Math.max(pixels[k+3],Math.round(255*area[i]));
      }
    }
    for(const rib of ribs)vein(...rib);
  }
  const joint=(x,y)=>[size*x,size*y];
  // The first point sits on the cane. Each later point bears a leaf.
  const nodes=[[.50,0],[.502,.145],[.486,.269],[.51,.408],[.502,.575]];
  // Blade socket, angle, size, sun ageing and breadth.
  const leaves=[[.326,.175,-1.52,.224,.94,.89],[.651,.319,1.26,.296,.32,1],
    [.331,.479,-.909,.296,.19,.96],[.532,.665,.258,.305,.11,.86]];
  for(let i=1;i<nodes.length;i++)
    vein(joint(...nodes[i-1]),joint(...nodes[i]),3.36-i*.29,3.07-i*.29,true);
  for(let i=0;i<leaves.length;i++){
    const a=leaves[i];
    vein(joint(...nodes[i+1]),joint(a[0],a[1]),1.97,1.39,true);
    blade(...a);
  }
  // Thin stalks need a little weight below the .35 cutoff during
  // filtering. Follow the off-centre shoot. Leave the upper right
  // corner clear even when only two rows of texels remain.
  const guard=[[0,128,160,352,86],[128,256,128,384,83],[256,479,96,352,83]];
  for(const [start,end,left,right,alpha] of guard){
    for(let j=start;j<end;j++)for(let i=left;i<right;i++){
      const k=4*(j*size+i)+3;
      pixels[k]=Math.max(pixels[k],alpha);
    }
  }
  const map=new T.DataTexture(pixels,size,size);
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  leafTexture=map;
  return map;
}

// Loose clods and hoe marks around the old wood. The broken outer
// edge lets the same undisturbed soil run through the walking aisles.
function cultivatedSoil(){
  const w=256,h=128,rng=new RNG(406957);
  const pixels=new Uint8Array(4*w*h);
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>t*t*(3-2*t);
  const noise=Float32Array.from({length:4096},()=>rng.range(-1,1));
  function grit(x,z){
    const a=Math.floor(x),b=Math.floor(z);
    const u=smooth(x-a),v=smooth(z-b);
    const k=(a+64*b)&4095;
    return (1-v)*((1-u)*noise[k]+u*noise[(k+1)&4095])
      +v*((1-u)*noise[(k+64)&4095]+u*noise[(k+65)&4095]);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w-.5,v=(y+.5)/h-.5;
    const drift=grit(x/34,y/27),clod=grit(x/5,y/4),grain=rng.range(-1,1);
    const furrow=grit(x/21,y/3.2+drift*1.17);
    const d=Math.hypot(2*u,v);
    const root=1-smooth(clamp((d-.045)/.18));
    const apron=1-smooth(clamp((Math.hypot(u,v+.052*drift)-.18+.117*drift+.062*clod)/.32));
    const fade=smooth(clamp((.49-Math.max(Math.abs(u),Math.abs(v)))*10));
    const light=(1+.19*drift+.31*clod+.19*furrow+.14*grain)*(1-.53*root);
    const j=(y*w+x)*4;
    pixels[j]=89*light;pixels[j+1]=67*light;pixels[j+2]=47*light;
    pixels[j+3]=255*fade*Math.max(root*.90,apron*clamp(.62+.32*furrow+.22*clod));
  }
  // A few exposed pale stones and darker crevices between the clods.
  for(let i=0;i<148;i++){
    const [u,v]=rng.disk(),cx=w*(.5+.44*u),cy=h*(.5+.4*v);
    if(Math.hypot(2*u,v)<.21)continue;
    const r=rng.range(.74,2.6),light=rng.range(.69,1.18);
    for(let y=Math.ceil(cy-r);y<cy+r;y++)for(let x=Math.ceil(cx-r);x<cx+r;x++){
      const d=(x-cx)**2+1.4*(y-cy)**2;
      if(d>r*r)continue;
      const j=4*(y*w+x),value=light*(.83+.42*(y-cy)/r);
      pixels[j]=151*value;pixels[j+1]=127*value;pixels[j+2]=98*value;
      pixels[j+3]=Math.max(pixels[j+3],176*(1-.46*d/(r*r)));
    }
  }
  const map=new T.DataTexture(pixels,w,h);
  map.name='Kerameikos cultivated soil';
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

function vineyardSoil(roads) {
  // The tilled patches and meadow are draped on coarser grids than the
  // terrain. Use the top triangle in the actual planting position.
  const terrain = roads?.parent?.getObjectByName('terrain-core-2400m-0');
  const ground = terrainSurface(terrain?.geometry.attributes.position, heightAt);
  const patches = ['outer-meadow-patch', 'vineyard-loam-main', 'vineyard-loam-west']
    .map(name => roads?.getObjectByName('kerameikos-'+name)).filter(Boolean);
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
  return (x,z) => {
    const y = ground(x,z);
    ray.ray.origin.set(x, 500, z);
    const hit = ray.intersectObjects(patches, false)[0];
    if (hit && hit.point.y >= y) return {point: hit.point, normal: hit.face.normal};
    return {point: new T.Vector3(x,y,z), normal: up};
  };
}

function plantingRows() {
  const rng = new RNG(406901);
  const rows = [];
  for (let row = 0; row < 16; row++) {
    const west = row >= 12, n = row % 12;
    const start = west ? -808 : -681 + 2*Math.sin(n*.82);
    const end = west ? -781 : -610 - rng.range(0,8);
    const line = [];
    for (let x = start + rng.range(0,3); x < end; x += rng.range(2.18,3.14)) {
      const bend = Math.sin(.091*x + n*.39) * 1.08 + rng.range(-.22,.22);
      const z = west ? -826-n*5.2-(x+798)*.13+bend : -840-n*3.2-(x+670)*.354+bend;
      // Leave the stone enclosure, farm courtyard, terrace edges and a
      // curving cross-path unplanted. Gaps also interrupt the pole runs.
      if (!west && (z < -891.5 || z > -838 ||
          Math.hypot(x+666,z+848) < 8.4 || Math.hypot(x+650,z+842) < 11.8 ||
          Math.abs(x+638+(z+863)*.31) < 1.65)) continue;
      line.push({x,z});
    }
    rows.push(line);
  }
  return rows;
}

export function buildVineyard(roads) {
  const rng = new RNG(406915), litter = new RNG(406937), soil = vineyardSoil(roads);
  const earth=new RNG(406958);
  const result = new T.Group();
  result.name = 'Kerameikos:vineyards';
  const canes = [], leaves = [], fruit = [], contacts = [];
  const dummy = new T.Object3D();
  function add(batch, pigment) {
    dummy.updateMatrix();
    batch.push({matrix: dummy.matrix.clone(), color: pigment});
  }
  function cane(a, b, radius, tint) {
    const dir = new T.Vector3().subVectors(b, a);
    dummy.position.lerpVectors(a, b, .5);
    dummy.scale.set(radius, dir.length()+radius*.45, radius);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    add(canes, new T.Color(tint).multiplyScalar(rng.range(.78,1.13)));
  }

  function bunch(p) {
    const ripe = rng.random();
    const shade = new T.Color(vine.grape[2]).lerp(new T.Color(vine.grape[0]), ripe);
    if (ripe < .12) shade.set(vine.unripe);
    const stalk = p.clone().add(new T.Vector3(.018,-.087,.028));
    cane(p, stalk, .005, vine.stalk);
    const offset = rng.random()*tau, size = rng.range(.016,.022);
    for (let i = 0; i < 7; i++) {
      const ring = Math.floor(i/3);
      const angle = offset + tau * (i/3 + ring/6);
      const r = size * (.8-.12*ring) * (ring < 2 ? 1 : 0);
      dummy.position.set(stalk.x + r*Math.cos(angle), stalk.y - size*(1.32*ring+.09*(i%3)), stalk.z + r*Math.sin(angle));
      dummy.rotation.set(0, angle, .18);
      dummy.scale.set(size, 1.16*size, size);
      add(fruit, shade.clone().multiplyScalar(rng.range(.79,1.19)));
    }
  }

  for (const line of plantingRows()) {
    let previous = null;
    const rowTint = rng.random(), yaw = line[0].x < -750 ? .14 : .34;
    const along = new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const across = new T.Vector3(-along.z,0,along.x);
    for (const {x,z} of line) {
      const {point: base, normal} = soil(x,z);
      const growth = rng.range(.71,1.25) * (rng.chance(.09) ? .63 : 1);
      const pole = base.clone().add(new T.Vector3(rng.range(-.09,.09),rng.range(1.03,1.39),rng.range(-.12,.12)));
      const foot = base.clone().addScaledVector(up,-.19);
      cane(foot, pole.clone().addScaledVector(up,rng.range(.11,.32)), rng.range(.035,.053), 0x886342);
      if (previous && previous.distanceTo(pole) < 3.6 && rng.chance(.86)) {
        cane(previous, pole, rng.range(.019,.03), 0x805935);
      }
      previous = pole;

      // Old stock leans into the stake. Short knuckled arms carry fresh
      // growth to either side, with bunches hanging from the lower nodes.
      dummy.position.copy(base).addScaledVector(up,.009);
      dummy.quaternion.setFromUnitVectors(up,normal);
      dummy.rotateY(yaw+earth.range(-.29,.29)+(earth.chance(.5)?Math.PI:0));
      dummy.scale.set(rng.range(1.45,2.26),1,rng.range(.82,1.38));
      const moisture=earth.range(.64,1.32)+.12*Math.sin(.59*x+.17*z);
      add(contacts,new T.Color(1,.97,.91).multiplyScalar(moisture));
      // Let a few fallen sprigs curl against the same triangle as the root.
      const loose = litter.chance(.49) ? litter.int(1,3) : 0;
      for (let i = 0; i < loose; i++) {
        const size = litter.range(.16,.34);
        dummy.position.copy(base).addScaledVector(up,.01);
        dummy.quaternion.setFromUnitVectors(up,normal);
        dummy.rotateY(litter.range(0,tau));
        dummy.translateZ(litter.range(.08,.55));
        dummy.rotateX(-Math.PI/2);
        dummy.scale.set(size,size,.04);
        add(leaves,new T.Color(litter.pick(vine.fallen)));
      }
      const root = foot.clone().addScaledVector(along,rng.range(.14,.33));
      const knee = base.clone().addScaledVector(along,rng.range(.11,.29)).addScaledVector(up,.39);
      const fork = base.clone().lerp(pole,rng.range(.57,.77));
      cane(root, knee, .067, vine.wood);
      cane(knee, fork, .049, 0x47301e);
      const shade = new T.Color(vine.leaf[0]).lerp(new T.Color(vine.leaf[4]),.42*rowTint + .58*rng.random());
      for (const sign of [-1,1]) {
        const arm = fork.clone().addScaledVector(along,sign*rng.range(.65,1.08)*growth)
          .addScaledVector(up,rng.range(.03,.34)).addScaledVector(across,rng.range(-.26,.26));
        cane(fork, arm, .028, 0x56371f);
        for (let j = 0; j < 3; j++) {
          const start = fork.clone().lerp(arm,(j+rng.range(.55,1))/3);
          const tip = start.clone().addScaledVector(across,rng.range(-.48,.48))
            .addScaledVector(up,rng.range(.22,.76)*growth).addScaledVector(along,sign*rng.range(-.25,.28));
          cane(start,tip,.008,0x68612e);
          if (rng.chance(.081*growth)) bunch(start.clone().lerp(tip,.14));
          const count = Math.round(rng.range(5,10)*growth);
          const phase = rng.random()*tau;
          for (let i = 0; i < count; i++) {
            const t = (i+rng.random())/count;
            const angle = i*2.4 + phase;
            const size = rng.range(.39,.68)*(1-.22*t)*Math.sqrt(growth);
            dummy.position.lerpVectors(start,tip,t);
            dummy.rotation.set(rng.range(.81,2.83),angle,rng.range(-.57,.57),'YXZ');
            // Broader lower leaves shelter the fruit. New shoots emerge
            // gold at their tips and present a narrower profile.
            dummy.scale.set(size*(1.22-.29*t),size*(1.17-.22*t),size*(.87+.24*Math.sin(angle)));
            const tint = rng.chance(.037) ? new T.Color(vine.autumn) : shade.clone();
            tint.r*=.94+.42*t*t;
            tint.b*=.9+.23*t;
            add(leaves,tint.multiplyScalar((.60+.77*t)*rng.range(.75,1.28)));
          }
        }
      }
    }
  }

  function batch(name, instances, geometry, material, cast = false) {
    const mesh = new T.InstancedMesh(geometry, material, instances.length);
    mesh.name = 'Kerameikos:'+name;
    mesh.castShadow = mesh.userData.castShadow = cast;
    mesh.receiveShadow = true;
    instances.forEach(({matrix,color}, i) => {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color);
    });
    if (material.transparent) mesh.renderOrder = 2;
    result.add(mesh);
  }
  const timber = new T.CylinderGeometry(.73,1,1,5,1,true);
  // Seal just the exposed cut end. The butt is sunk in soil or another cane.
  const index = Array.from(timber.index.array);
  timber.setIndex([...index,0,1,2,0,2,3,0,3,4]);
  batch('canes',canes,timber,new T.MeshStandardNodeMaterial({name:'vine-timber',roughness:.91}),true);
  const blade = new T.PlaneGeometry(1,1,2,1).translate(0,.5,0);
  const pos = blade.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i,Math.abs(pos.getX(i))*.23 - .13*pos.getY(i));
  blade.computeVertexNormals();
  batch('vine-leaves',leaves,blade,new T.MeshStandardNodeMaterial({
    name:'grape-leaf',map:grapeLeafMap(),alphaTest:.35,side:T.DoubleSide,roughness:.87,
  }),true);
  const berry = new T.IcosahedronGeometry(1);
  berry.setAttribute('normal',berry.attributes.position.clone());
  batch('grapes',fruit,berry,new T.MeshStandardNodeMaterial({roughness:.67}));
  batch('vine-roots',contacts,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshStandardNodeMaterial({
    map:cultivatedSoil(),roughness:.96,transparent:true,depthWrite:false,
  }));

  return result;
}

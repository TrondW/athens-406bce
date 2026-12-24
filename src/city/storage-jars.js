// Storage pithoi, scaled to the original stalls and cart beds. Compare
// Acropolis Museum, node 23425, for the ring foot, applied neck ring and
// broad lip. The larger capacities, lugs and fitted covers are interpretive.
import {declareFinish} from '../materials/finish.js';
import {declareRole} from '../core/roles.js';
import {
  Color, DataTexture, FrontSide, Float32BufferAttribute, InstancedMesh, LatheGeometry,
  LinearFilter, LinearMipmapLinearFilter, MeshStandardNodeMaterial, Object3D,
  CubicBezierCurve3, QuadraticBezierCurve3, RGFormat, RepeatWrapping, TubeGeometry, Vector2, Vector3,
} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';
import {offerings,paintedSlip} from '../living/offerings.js';

const tau=2*Math.PI;
const tones=[0xbd7047,0xd48e5d,0xb36240,0xc3805b,0xbb7356].map(c=>new Color(c));

// Brighten rubbed lips, darken the interior, and let firing marks move
// slightly around the outer wall. The foot stays on the support plane.
function throwClay(profile,segments,chips){
  const g=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),segments);
  const p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const [radius,y,light=1,band=0,exposed=0]=profile[i%profile.length];
    const sector=Math.floor(i/profile.length)%segments,a=tau*sector/segments;
    // A small flake has come off the exposed arris. Pull the top down
    // into the break, leaving the seat and the inner sealing edge intact.
    // Use the wrapped sector for both copies of the texture seam.
    const cut=exposed*(chips?.[sector]??0);
    // Small repeated impressions in the applied clay coils, interrupted
    // by the join. Pressure varies as the strip crosses the shoulder.
    const pressure=band*(.5+.5*Math.cos(13*a+Math.sin(a)*.61))**2;
    const offset=1+.0055*Math.sin(3*a+3*y)+.0038*Math.cos(5*a-4*y)-.019*pressure-.054*cut;
    const ripple=radius>0?.00165*Math.sin(a*2-y)*Math.min(1,y/.03):0;
    p.setXYZ(i,p.getX(i)*offset,y+ripple-.010*cut,p.getZ(i)*offset);
    const scorch=.15*Math.max(0,Math.sin(2*a+4*y))**3;
    const fire=light*(1-scorch-.24*pressure+.063*Math.sin(a*5+y*18)+.051*Math.cos(y*71));
    const dust=Math.max(0,.21-y)*radius*2;
    colors.push(fire*(1+.18*cut),fire*(.92+dust+.37*cut),fire*(.91+dust+.53*cut));
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  // LatheGeometry splits the UV seam, but light should travel around it.
  const n=g.attributes.normal;
  const seam=new Vector3(),opposite=new Vector3();
  for(let i=0;i<profile.length;i++){
    const j=segments*profile.length+i;
    seam.fromBufferAttribute(n,i).add(opposite.fromBufferAttribute(n,j)).normalize();
    n.setXYZ(i,seam.x,seam.y,seam.z);
    n.setXYZ(j,seam.x,seam.y,seam.z);
  }
  return g;
}

function pithosParts(capped){
  // The covered stores have a second, combed cordon. Cut the recesses
  // into the profile so that the raised clay catches the side light.
  const girdle=capped?[
    [.326,.415,.94],[.326,.427,.41],[.337,.438,1.14,.86],[.329,.448,.48],
    [.332,.49,.96],[.33,.531,.39],[.341,.54,.88,.6],[.343,.558,1.2,1],[.329,.566,.43],
  ]:[
    [.326,.414],[.332,.497],[.33,.531,.6],[.341,.54,.95,.18],[.343,.558,1.11,1],[.329,.566,.61],
  ];
  const body=turnedVessel([
    [0,.014,.29],[.111,.014,.31],[.126,0,.42],[.146,0,.46],[.15,.021,.74],[.148,.035,.85],
    [.171,.064],[.228,.127],[.273,.212],[.308,.316],...girdle,
    [.323,.593],[.307,.635],[.265,.699],[.198,.759,.94],[.185,.765,.75],
    [.193,.774,.79],[.193,.785,1.07,.75],[.181,.794,.81],[.181,.839,.79],
    [.208,.843,.72],[.223,.851,.88],[.225,.872,1.03,0,1],[.215,.881,1.11,0,.92],
    [.17,.882,1.07],[.158,.874,.83],[.156,.853,.6],[.156,.781,.48],
    [.185,.738,.32],[.266,.668,.22],[.305,.529,.17],[.285,.314,.18],
    [.226,.164,.21],[.115,.051,.17],[0,.048,.17],
  ],27,capped?{0:.75,6:.41,13:1,22:.64}:{3:1,10:.35,18:.8});
  const parts=[body];
  for(const sign of [-1,1]){
    const curve=new QuadraticBezierCurve3(new Vector3(.293*sign,.618,-.068),
      new Vector3(.408*sign,.765,0),new Vector3(.293*sign,.618,.068));
    const lug=new TubeGeometry(curve,12,.023,7);
    const {position,uv,normal}=lug.attributes,paint=[];
    for(let i=0;i<position.count;i++){
      // The folded strip is pressed flat at both ends and narrows
      // towards the grip. Dark slip gathers under the thumb.
      const t=uv.getX(i),arc=Math.sin(t*Math.PI),angle=tau*uv.getY(i);
      const root=(1-arc)**2;
      // Bury the open end ring between the two faces of the shoulder.
      const swell=t===0||t===1?-.017:.014*root+.002*Math.sin(2*angle+sign*t*2);
      position.setXYZ(i,position.getX(i)+normal.getX(i)*swell,
        position.getY(i)+normal.getY(i)*swell,position.getZ(i)+normal.getZ(i)*swell);
      const shade=.35+.72*arc-.17*Math.exp(-(((arc-.48)/.12)**2));
      paint.push(shade,shade*(.88+.075*arc),shade*(.81+.115*arc));
      // Keep the wheel grain at clay scale on the smaller handholds.
      uv.setXY(i,uv.getY(i),.24+t*.25);
    }
    lug.setAttribute('color',new Float32BufferAttribute(paint,3));
    parts.push(lug);
  }
  if(capped){
    const lid=turnedVessel([[0,.866,.3],[.151,.881,.54],[.204,.882,.35],
      [.208,.895,.61,0,.64],[.205,.906,1.12,0,1],[.18,.913,.88],[.145,.921,1.08],[.047,.938,1.02],
      [.027,.947,.51],[.023,.971,.62],[.041,.981],[.043,.995,1.08],[.03,1.002,1.02],[0,1.002]],27,
      {2:.93,8:.68,16:.86,24:.33});
    const {position,uv}=lid.attributes;
    for(let i=0;i<position.count;i++){
      const radius=Math.hypot(position.getX(i),position.getZ(i));
      uv.setY(i,.57-radius+.73*(position.getY(i)-.88));
    }
    parts.push(lid);
  }
  return parts;
}

export function pithosGeometry(capped){
  const parts=pithosParts(capped);
  const {position,uv,color}=parts[0].attributes;
  for(let i=0;i<position.count;i++){
    // Give the whole belly the throwing texture's full vertical resolution.
    // Keep the grain continuous over the lip and back down inside the jar.
    const y=position.getY(i),angle=uv.getX(i)*tau;
    uv.setY(i,y/.89);
    const flare=Math.max(0,Math.sin(3*angle+5*y)+.34*Math.cos(7*angle-14*y));
    const dark=capped&&((y>.763&&y<.796)||(y>.84&&y<.856));
    const fire=1-.22*flare*flare;
    color.setXYZ(i,color.getX(i)*fire*(dark?.42:1),
      color.getY(i)*fire*(dark?.29:1),color.getZ(i)*fire*(dark?.32:1));
  }
  const g=mergeGeometries(parts,false);
  if(!capped)g.scale(1.07,.93,1.07);
  return g;
}

// Let the olive-branch slip follow the wheel, not the spacing of the lathe
// rings. Leave the inside and the applied shoulder lugs in plain dark slip.
export function paintedPithos(){
  const [body,...lugs]=pithosParts(false);
  const {position,uv,normal}=body.attributes;
  for(let i=0;i<position.count;i++){
    const radial=position.getX(i)*normal.getX(i)+position.getZ(i)*normal.getZ(i);
    const t=radial<0&&uv.getY(i)>.5?.98:Math.max(.008,Math.min(.992,position.getY(i)/.882));
    uv.setY(i,t/offerings.length);
  }
  for(const lug of lugs){
    const {uv}=lug.attributes;
    for(let i=0;i<uv.count;i++)uv.setY(i,.98/offerings.length);
  }
  const geometry=mergeGeometries([body,...lugs],false).scale(1.07,1.155,1.07);
  return glazed(geometry,0xc57040,0x302220,'pottery:olive-branch-pithoi');
}

function glazed(geometry,clay,glaze,name){
  const color=geometry.attributes.color;
  for(const [key,tint] of [['earth',clay],['slip',glaze]]){
    const c=new Color(tint),a=color.clone();
    for(let i=0;i<a.count;i++){
      a.setXYZ(i,c.r*color.getX(i),c.g*color.getY(i),c.b*color.getZ(i));
    }
    geometry.setAttribute(key,a);
  }
  geometry.deleteAttribute('color');
  const material=paintedSlip();
  material.name=name;declareFinish(material,{kind:'pottery'});
  return {geometry,material};
}

function turnedVessel(profile,segments,chips){
  const g=throwClay(profile,segments,chips),n=profile.length;
  const {normal}=g.attributes;
  for(let i=0;i<normal.count;i+=n){
    normal.setXYZ(i,0,-1,0);
    normal.setXYZ(i+n-1,0,1,0);
  }
  // Each lathe pole needs a single triangle per sector.
  const tris=[];
  for(let k=0;k<segments;k++)for(let j=0;j<n-1;j++){
    const a=k*n+j,b=a+n;
    if(j)tris.push(a,b,a+1);
    if(j<n-2)tris.push(b,b+1,a+1);
  }
  g.setIndex(tris);
  return g;
}

// Profile and handles measured on ceramic_pot. A shallow rebate below
// the rim seats the cover. Keep the tips of both lugs inside the body.
export function coveredPot(){
  const profile=[
    [0,.006,.41],[.248,0,.48],[.292,.034,.68],[.319,.073,.86],[.322,.096,.9],
    [.318,.263],[.31,.267,1.06],[.272,.275,.86],[.259,.301,.88],[.26,.372,.92],
    [.281,.396,.76],[.278,.4,.26],[.286,.407,.88],[.26,.418,1.11],[.233,.406,.91],
    [.088,.407,.66],[.093,.455,1.03],[.051,.479,1.12],[0,.463,.89],
  ];
  const body=turnedVessel(profile,20),parts=[body];
  for(const sign of [-1,1]){
    const path=new CubicBezierCurve3(new Vector3(.281*sign,.209,-.084),
      new Vector3(.431*sign,.212,-.104),new Vector3(.431*sign,.212,.104),
      new Vector3(.281*sign,.209,.084));
    const grip=new TubeGeometry(path,8,.03,6),colors=[],{uv,normal}=grip.attributes;
    const tris=Array.from(grip.index.array),end=normal.count-7;
    for(let j=1;j<5;j++)tris.push(0,j,j+1,end,end+j+1,end+j);
    grip.setIndex(tris);
    const n=new Vector3();
    for(const [i,t] of [[0,0],[end,1]]){
      const tangent=path.getTangentAt(t);
      for(let j=i;j<i+7;j++){
        n.fromBufferAttribute(normal,j).addScaledVector(tangent,t?1:-1).normalize();
        normal.setXYZ(j,n.x,n.y,n.z);
      }
    }
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),light=.53+.47*Math.sin(Math.PI*u);
      colors.push(light,light*.93,light*.89);
    }
    grip.setAttribute('color',new Float32BufferAttribute(colors,3));
    parts.push(grip);
  }
  return mergeGeometries(parts,false);
}

// Turn the profile measured from ceramic_vase_02. The decimated scan
// opens at the shoulder and lip. A continuous inside wall, foot and base
// close those splits. Use a banded and a wave-decorated interpretation.
export function shelfVase(wave){
  const profile=[
    [0,.011,.33],[.18,.011,.46],[.191,0,.51],[.206,0,.64],[.214,.036,.82],
    [.23,.117,.94],[.253,.263],[.265,.398],[.265,.492],[.256,.539],
    [.23,.581],[.171,.64,.92],[.167,.662,.81],[.18,.724,.89],
    [.19,.744],[.203,.755,1.12],[.192,.759,1.08],[.179,.753,.89],
    [.155,.663,.48],[.16,.645,.39],[.211,.579,.28],[.242,.536,.19],
    [.249,.407,.16],[.226,.256,.14],[.183,.063,.12],[0,.039,.12],
  ];
  const g=turnedVessel(profile,22),n=profile.length;
  const {position,uv}=g.attributes;
  const style=wave?3:1;
  for(let i=0;i<position.count;i++){
    const j=i%n;
    // Keep the inside dark and the reserved stripes level around the belly.
    const t=j>=17?.987:.014+.972*position.getY(i)/.761;
    uv.setY(i,(style+t)/offerings.length);
  }
  const jar=glazed(g,wave?0xbc6941:0xc67950,0x2b211e,wave?'pottery:market-wave':'pottery:market-bands');
  jar.material.side=FrontSide;
  return jar;
}

export function earthenware(){
  // A hand drawn up through wet clay leaves overlapping shallow ridges.
  // R is relief, G is how much sheen the burnisher left between pores.
  // A full turn covers about twice the height. Both channels mip together.
  const w=512,h=256,bytes=new Uint8ClampedArray(2*w*h),rnd=mulberry32(406);
  for(let row=0;row<h;row++){
    const pull=row+.81*Math.sin(.153*row)+.38*Math.sin(.362*row);
    for(let x=0;x<w;x++){
      const a=tau*x/w;
      const t=pull+.53*Math.cos(2*a+row*.037)+.26*Math.sin(5*a-row*.12);
      const pressure=.74+.26*Math.sin(3*a+.093*row);
      const rib=pressure*(42*Math.sin(.87*t)+17*Math.cos(1.78*t)) + 11*Math.sin(.42*t);
      const grit=rnd()-.5,pit=rnd()<.036?1:0,k=2*(row*w+x);
      bytes[k]=131+rib+51*grit-68*pit;
      bytes[k+1]=221-.48*rib+26*grit+56*pit-13*Math.cos(3*a+.16*row);
    }
  }
  const grit=new DataTexture(new Uint8Array(bytes.buffer),w,h,RGFormat);
  grit.name='Thrown clay relief and burnish';
  grit.wrapS=RepeatWrapping;
  grit.generateMipmaps=true;
  grit.minFilter=LinearMipmapLinearFilter;
  grit.magFilter=LinearFilter;
  grit.needsUpdate=true;
  const clay=new MeshStandardNodeMaterial({vertexColors:true,roughness:.79,roughnessMap:grit,bumpMap:grit,bumpScale:.0023});
  clay.name='pottery:market-pithoi';declareFinish(clay,{kind:'pottery',variant:'storageJar'});
  return clay;
}

export function storageJars(first,second,material=earthenware()){
  const batches=[[],[]],meshes=[];
  for(const item of first)batches[item.quaternion||item.sc<=.75?1:0].push(item);
  batches[1].push(...second);
  for(const [style,items] of batches.entries()){
    if(!items.length)continue;
    const mesh=new InstancedMesh(pithosGeometry(style===1),material,items.length);
    mesh.name='agora:storage-pithoi-'+(style?'sealed':'open');
    declareRole(mesh,{shadow:'street',cull:'furniture'});
    mesh.receiveShadow=true;
    mesh.castShadow=true;
    const pose=new Object3D();
    for(const [i,item] of items.entries()){
      const {x,y,z,rx=0,ry=0,rz=0,sc=1,sx=sc,sy=sc,sz=sc}=item;
      pose.position.set(x,y,z);
      if(item.quaternion)pose.quaternion.copy(item.quaternion);
      else pose.rotation.set(rx,ry,rz);
      pose.scale.set(sx,sy,sz);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      const index=Math.abs(Math.floor(x*43+z*71))%tones.length;
      mesh.setColorAt(i,tones[index]);
    }
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
    meshes.push(mesh);
  }
  return meshes;
}

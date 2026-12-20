// Small traces of work set aside at a house entrance. The trades and
// vessels have parallels in Athens, the addresses are an interpretation.
// Marble workshop SW of the Agora: https://www.ascsa.edu.gr/uploads/media/hesperia/147456.pdf#page=1
// Attic wool baskets: https://www.metmuseum.org/art/collection/search/247286
// Trefoil jug form: https://www.metmuseum.org/art/collection/search/253540
import {
  BoxGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, InstancedMesh,
  LatheGeometry, MeshStandardMaterial, Object3D, TubeGeometry, CatmullRomCurve3,
  Vector2, Vector3, DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter,
} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hashString, mulberry32} from '../core/rng.js';
import {roadWidthAt} from './athens_master_plan.js';
import {streetSegments} from './house-approaches.js';
import {filterStaticInstances} from '../world/tree-batches.js';

// Reuse the stair mesh's exact dimensions. Work from the second tread
// downwards, clear of both the landing and the taller cheek stones.
export function doorstep(flight, deme, ground) {
  if(!flight || flight.steps<2)return;
  const {x,y,z,rotY,width,rise,tread,landing,steps}=flight;
  const stone=deme==='industrial_district';
  const hill=deme==='melite_koile'||deme==='kollytos';
  if(!stone&&!hill&&deme!=='kydathenaion'&&deme!=='skambonidai')return;
  const random=mulberry32(hashString('sill:'+x.toFixed(3)+','+z.toFixed(3)));
  if(random()>(stone ? .72 : .42))return;
  const kind=stone&&random()<.76?'marble':random()<(hill ? .28 : .72)?'wool':'pitcher';
  const side=random()<.5?-1:1;
  const index=1+Math.floor(random()*Math.min(steps-1,4));
  const outward=landing+(index-.5)*tread;
  const across=side*(width*.5-.171);
  const c=Math.cos(rotY),s=Math.sin(rotY);
  const cx=x+across*c+outward*s,cz=z-across*s+outward*c,cy=y-index*rise;
  for(const dx of [-.15,.15])for(const dz of [-.15,.15]){
    if(ground(cx+dx,cz+dz)>cy-.025)return;
  }
  // Keep the handle along the step. No object extends into the next
  // tread or into the central 1.1 metres of a minimum-width flight.
  return {x:cx,y:cy,z:cz,rotY:rotY+(side<0&&kind!=='marble'?Math.PI:0)+(random()-.5)*.42,
    scale:.84+.16*random(),tint:.69+.30*random(),kind};
}

// Lidded or handled water jars stood on a flat base. Keep the set to
// one side of the door, against the stone socle and inside the outer
// coping. The frontages with projecting counters use their own wares.
export function terraceGoods(arch,t,doorX,ground){
  if(![0,1,3,4,5,9,16,17].includes(arch))return [];
  const random=mulberry32(hashString('water:'+t.x.toFixed(2)+','+t.z.toFixed(2)));
  const broad=arch===3||arch===9;
  if(!broad&&random()>.29)return [];
  const side=doorX>0?-1:1,c=Math.cos(t.rotY),s=Math.sin(t.rotY);
  const halfWidth=t.scaleX*.5-.9,front=t.scaleZ*.5-.9;
  const offset=side*(halfWidth*(.27+.31*random()));
  if(Math.abs(offset-doorX)<2.2)return [];
  const items=[];
  function place(kind,u,v,scale,radius){
    const x=t.x+c*u+s*v,z=t.z-s*u+c*v,y=t.y-.02;
    if(v+radius>t.scaleZ*.518-.42||Math.abs(u)+radius>halfWidth-.36)return;
    for(const du of [-radius,radius])for(const dv of [-radius,radius])
      if(ground(x+du,z+dv)>y-.035)return;
    items.push({kind,x,y,z,rotY:t.rotY+(random()-.5)*.59,scale,
      tint:.72+.33*random(),support:t,radius});
  }
  place('hydria',offset,front+.487,.89+.18*random(),.245);
  if(items.length&&(broad||random()<.61))
    place(random()<.59?'pitcher':'wool',offset+side*(.43+.14*random()),
      front+.397+random()*.1,.96+random()*.16,.15);
  return items;
}

// Index the solved houses and retaining terraces once, after all parcels
// have been placed. Account for the actual road width even at junctions.
export function clearDoorsteps(items,houses,terraces,roads,projections=[]){
  const cells=new Map(),segments=streetSegments(roads);
  const padding=items.reduce((largest,p)=>Math.max(largest,p.radius??.155),.155);
  const cell=x=>Math.floor(x/24);
  function index(cx,cz,w,d,rotY,support,terraceOnly=false){
    const s=Math.sin(rotY),c=Math.cos(rotY);
    const sizeX=Math.abs(w*c)+Math.abs(d*s)+padding,sizeZ=Math.abs(w*s)+Math.abs(d*c)+padding;
    const bounds={cx,cz,w,d,c,s,support,terraceOnly};
    for(let i=cell(cx-sizeX);i<=cell(cx+sizeX);i++)for(let j=cell(cz-sizeZ);j<=cell(cz+sizeZ);j++){
      const key=i+256*j;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(bounds);
    }
  }
  for(const h of houses)index(h.cx,h.cz,h.halfW,h.halfD,h.rotY);
  for(const t of terraces)index(t.x,t.z,t.scaleX*.518,t.scaleZ*.518,t.rotY,t);
  for(const p of projections)index(p.cx,p.cz,p.halfW+.16,p.halfD+.16,p.rotY,null,true);
  return items.filter(({x,z,support,radius=.155})=>{
    for(const b of cells.get(cell(x)+256*cell(z))??[]){
      if((support&&b.support===support)||(!support&&b.terraceOnly))continue;
      const a=x-b.cx,h=z-b.cz;
      if(Math.abs(a*b.c-h*b.s)<b.w+radius&&Math.abs(a*b.s+h*b.c)<b.d+radius)return false;
    }
    for(const r of segments){
      if(x<r.minX||x>r.maxX||z<r.minZ||z>r.maxZ)continue;
      const t=Math.max(0,Math.min(1,((x-r.x)*r.dx+(z-r.z)*r.dz)*r.inv));
      if((x-r.x-t*r.dx)**2+(z-r.z-t*r.dz)**2<(roadWidthAt(r.road,x,z)*.5+.32+radius)**2)return false;
    }
    return true;
  });
}

// A shared grain field for colour and fine relief on each of the three
// models. Upper half follows the turned surface in metres, lower half
// keeps the original UVs of handles, offcuts, chips and tufts.
function grain(kind){
  const n=256,data=new Uint8Array(n*n*4),rnd=mulberry32(hashString(kind));
  const tau=2*Math.PI;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+y*n)*4,u=x/n,v=y/n,h=(v-.52)*.68;
    const age=.04*Math.cos(tau*(3*u+v))+.05*Math.cos(tau*(7*u-3*v));
    let k=.86+age+.18*(rnd()-.5);
    if(kind==='marble'){
      const seam=Math.sin(tau*(u*2+v*3)+.38*Math.cos(tau*u*7));
      k-=.14*Math.exp(-44*seam*seam);
      k+=.055*Math.cos(tau*(u*55-v*7));
    }else if(kind==='wool'&&v>.5){
      const warp=tau*u*32,weft=2*Math.PI*(h*108+.11*Math.sin(3*tau*u));
      const crossing=Math.sin(warp*.5)*Math.sin(weft*.5);
      k-=.30*Math.max(0,Math.cos(weft))**4+.23*Math.max(0,Math.cos(warp))**5;
      k+=.14*crossing;
    }else if(kind==='pitcher'&&v>.5){
      const ring=h+.0008*Math.sin(tau*4*u);
      k+=.057*Math.sin(ring*1500);
      const d=Math.min(Math.abs(ring-.072),Math.abs(ring-.139),Math.abs(ring-.192));
      k*=1-.77*Math.exp(-d*d/.000007);
    }
    const value=Math.round(Math.max(0,Math.min(1,k))*255);
    data[i]=data[i+1]=data[i+2]=value;
    data[i+3]=255;
  }
  const map=new DataTexture(data,n,n);
  map.wrapS=RepeatWrapping;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

function tint(geometry, pigment) {
  const p=geometry.attributes.position;
  const colors=new Float32Array(p.count*3),color=new Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const hex=typeof pigment==='function'?pigment(x,y,z,i):pigment;
    // Ground contact and small irregularities in the local colour.
    const k=(.36+.64*Math.min(1,y*31))*(.938+.062*Math.sin(x*196+y*63+z*192));
    color.setHex(hex).multiplyScalar(k).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,geometry.type==='LatheGeometry'?
    .52+p.getY(i)/.68:.02+.45*uv.getY(i));
  return geometry.index?geometry.toNonIndexed():geometry;
}

function turned(rows, count=16) {
  return new LatheGeometry(rows.map(([r,y])=>new Vector2(r,y)),count);
}

// LatheGeometry duplicates the seam for UVs. Recompute after carving or
// pinching, then restore continuity between the first and last meridian.
export function finishTurned(geometry,rows){
  geometry.computeVertexNormals();
  const n=geometry.attributes.normal;
  const a=new Vector3(),b=new Vector3();
  for(let i=0;i<rows.length;i++){
    const j=n.count-rows.length+i;
    a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize();
    n.setXYZ(i,a.x,a.y,a.z);
    n.setXYZ(j,a.x,a.y,a.z);
  }
}

function marble(){
  // A partly fluted sample sitting on an irregular stone offcut.
  const blank=new BoxGeometry(.186,.047,.171).translate(.005,.0235,0);
  const p=blank.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getX(i)<0&&p.getZ(i)>.08)p.setX(i,-.066);
  blank.computeVertexNormals();
  const rows=[[.091,.047],[.095,.050],[.094,.062],[.081,.066],
    [.078,.074],[.075,.176],[.074,.179],[.001,.179]];
  const profile=turned(rows,36);
  const q=profile.attributes.position;
  for(let i=0;i<q.count;i++){
    if(i%rows.length===4||i%rows.length===5){
      const f=(Math.floor(i/rows.length)%3===0||q.getZ(i)<-.018)?1:.914;
      q.setXYZ(i,q.getX(i)*f,q.getY(i),q.getZ(i)*f);
    }
  }
  finishTurned(profile,rows);
  const pieces=[tint(blank,0xb7a78e),tint(profile,(x,y,z)=>y>.068?0xe6d8bc:0xcdbfa6)];
  const rnd=mulberry32(613);
  const edges=[[-.105,-.03],[-.102,.058],[-.078,.099],[-.05,.104],[.07,.104],[.092,.092],[.103,.047],[.112,-.066]];
  for(let i=0;i<8;i++){
    const chip=new IcosahedronGeometry(1,0).scale(.008+.01*rnd(),.004+.006*rnd(),.007+.004*rnd()).rotateY(i*5);
    chip.computeBoundingBox();
    chip.translate(edges[i][0],-chip.boundingBox.min.y,edges[i][1]);
    pieces.push(tint(chip,0xe0d9c2));
  }
  return mergeGeometries(pieces);
}

function pitcher(){
  const rows=[[.059,0],[.065,.005],[.064,.014],[.054,.018],[.069,.025],
    [.093,.058],[.104,.095],[.104,.103],[.103,.108],[.102,.116],[.096,.141],
    [.078,.176],[.050,.206],[.044,.225],[.044,.249],[.052,.278],[.055,.283],
    [.054,.289],[.046,.289],[.044,.28],[.034,.239],[.039,.204],[.001,.188]];
  const body=turned(rows,20),p=body.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const fold=Math.max(0,(y-.234)/.055)*Math.cos(3*Math.atan2(z,-x));
    const k=1+.26*fold;
    p.setXYZ(i,x*k,y+.006*fold,z*k);
  }
  finishTurned(body,rows);
  const handle=new CatmullRomCurve3([[.035,.275,0],[.091,.272,0],[.112,.235,0],
    [.096,.188,0],[.076,.169,0]].map(v=>new Vector3(...v)));
  return mergeGeometries([
    tint(body,(x,y,z,i)=>{
      const row=i%rows.length;
      if(row>19)return 0x39201b;
      if(row<3||row===6||row===9||row>=14)return 0x402720;
      return row<=4?0x9d4e2b:0xc97444;
    }),
    tint(new TubeGeometry(handle,12,.012,6),0x502d21),
  ]);
}

// Vertical pouring handle at the back and a pair of lateral grips.
// Close the mouth below the visible neck for a dark, hollow interior.
function hydria(){
  const rows=[[.083,0],[.091,.009],[.092,.021],[.067,.032],
    [.094,.057],[.126,.112],[.143,.177],[.146,.22],[.145,.234],
    [.141,.253],[.119,.282],[.069,.315],[.056,.329],[.053,.35],
    [.054,.374],[.071,.383],[.073,.396],[.066,.404],[.047,.404],
    [.044,.376],[.044,.334],[.067,.301],[.001,.265]];
  const pieces=[tint(turned(rows,20),(x,y,z,i)=>{
    const j=i%rows.length;
    if(j>18)return 0x321a14;
    if(j<3||j===5||j===8||j===9||j===12||j>14)return 0x4f2d20;
    if(j===6||j===7)return 0xb76539;
    return 0xcf814b;
  })];
  function handle(points,thickness){
    const curve=new CatmullRomCurve3(points.map(v=>new Vector3(...v)));
    pieces.push(tint(new TubeGeometry(curve,10,thickness,6),0x733821));
  }
  for(const s of [-1,1])handle([[s*.123,.204,-.056],[s*.173,.218,-.065],
    [s*.192,.225,0],[s*.173,.218,.065],[s*.123,.204,.056]],.013);
  handle([[0,.274,-.117],[0,.343,-.137],[0,.39,-.116],[0,.395,-.056]],.016);
  return mergeGeometries(pieces);
}

function wool(){
  // A flared kalathos with alternating under/over reed crossings. Loose
  // wool breaks the circular silhouette at the lip.
  const rows=[[.076,0],[.079,.009]];
  for(let i=0;i<16;i++)rows.push([.078+.039*(i/15)**1.35,.016+i*.016]);
  rows.push([.122,.259],[.123,.271],[.112,.272],[.107,.245],[.001,.221]);
  const basket=turned(rows,20),p=basket.attributes.position;
  for(let i=0;i<p.count;i++){
    const row=i%rows.length;
    if(row<2||row>17)continue;
    const k=(row+Math.floor(i/rows.length))%2?1.024:.976;
    p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k);
  }
  finishTurned(basket,rows);
  const pieces=[tint(basket,(x,y,z,i)=>{
    const row=i%rows.length;
    if(row>20)return 0x5d3822;
    if([0,1,5,6,13,18].includes(row))return 0x86432b;
    return (row+Math.floor(i/rows.length))%2?0xe0b275:0x916336;
  })];
  for(let i=0;i<7;i++){
    const a=i*2.4,r=i<5 ? .056 : .027;
    const fleece=new IcosahedronGeometry(1,1).scale(.059,.041,.054).rotateY(a)
      .translate(Math.sin(a)*r,i<5 ? .266 : .293,Math.cos(a)*r);
    const points=fleece.attributes.position;
    for(let k=0;k<points.count;k++){
      const x=points.getX(k),y=points.getY(k),z=points.getZ(k);
      points.setY(k,y+.006*Math.sin(x*140-z*90));
    }
    pieces.push(tint(fleece,[0x765040,0xf7ebd8,0xb4a493,0xd2bea0,0xd9c297,0xe4dbcb,0xe8dac3][i]));
  }
  const spindle=turned([[.004,0],[.005,.065],[.015,.067],[.015,.079],[.005,.081],[.002,.146]],8);
  spindle.rotateZ(-.31).translate(.061,.25,-.01);
  pieces.push(tint(spindle,0x693b23));
  return mergeGeometries(pieces);
}

export function addDoorsteps(root,placements){
  const transform=new Object3D(),dye=new Color();
  for(const [kind,model] of Object.entries({marble,pitcher,wool,hydria})){
    const items=placements.filter(p=>p.kind===kind);
    if(!items.length)continue;
    const geometry=model(),map=grain(kind);
    const material=new MeshStandardMaterial({vertexColors:true,roughness:kind==='pitcher'||kind==='hydria' ? .61 : .86,
      map,bumpMap:map,bumpScale:kind==='wool' ? .002 : .00065});
    material.name='Household crafts '+kind;
    const mesh=new InstancedMesh(geometry,material,items.length);
    mesh.name='neighborhoods:doorsteps-'+kind;
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=58;
    for(const [i,p] of items.entries()){
      transform.position.set(p.x,p.y,p.z);
      transform.rotation.set(0,p.rotY,0);
      transform.scale.setScalar(p.scale);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
      mesh.setColorAt(i,dye.setScalar(p.tint));
    }
    filterStaticInstances(mesh,.05,false,mesh.userData.streetDetailMaxDist);
    root.add(mesh);
  }
}

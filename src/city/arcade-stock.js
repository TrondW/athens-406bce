// The non-enterable ergasterion has an unusually deep open front. Dress it
// in house coordinates, before the ground fit and independent XYZ scales.
// Keep all new solid pieces behind the existing house collider at Z=4.9.
// The hanging cloth is carried on the *outside* of the porch plate.
import {declareWare} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {filterStaticInstances} from '../world/tree-batches.js';

const bench=-1.836, shelf=2.57;
function joinery(m){
  // Cap and uprights on the existing solid counter. Shade its joints with
  // inset edges and give the end grain and the newer boards different values.
  for(let i=-1;i<=1;i++)boxC(m,bench,1.574,3.332+i*.32,4.78,.068,.316,.007,[.81+i*.13,0,0,0]);
  for(const x of [-4.10,-2.68,-1.02,.44]){
    boxC(m,x,1.073,3.807,.132,.946,.086,.009,[.57,0,0,0]);
    for(const y of [.77,1.44])boxC(m,x,y,3.852,.028,.03,.016,.003,[.24,0,0,0]);
  }
  for(let i=0;i<5;i++)boxC(m,bench,.705+i*.18,3.79,4.69,.176,.042,.006,[.65+.18*Math.cos(4*i),0,0,0]);
  // A low trestle sheltered between the right-hand arcade posts.
  for(const x of [shelf-.73,shelf+.73]){
    for(const z of [4.09,4.56])boxC(m,x,.925,z,.09,.65,.094,.009,[.61,0,0,0]);
    boxC(m,x,1.2,4.325,.11,.09,.715,.006,[.71,0,0,0]);
  }
  boxC(m,shelf,.83,4.56,1.46,.084,.071,.005,[.53,0,0,0]);
  for(let i=-1;i<=1;i++)boxC(m,shelf,1.28,4.325+i*.247,1.99,.07,.242,.006,[.78+.15*i,0,0,0]);
  // Fixed brackets meet the face of the shadowed rear wall at z=1.216.
  for(const x of [-3.44,-.68]){
    boxC(m,x,2.17,1.268,.091,.71,.13,.004,[.63,0,0,0]);
    m.push().translate(x,2.228,1.476).rotateX(-.82);
    boxC(m,0,0,0,.068,.05,.62,0,[.68,0,0,0]);
    m.pop();
  }
  boxC(m,-2.06,2.46,1.47,3.78,.08,.535,.006,[.88,0,0,0]);
}

// The third component is fired-clay reflectance. Narrow slipped bands
// follow the thrown profile, so the rims stay legible in a grazing view.
const jar=[[.098,0,.31],[.108,.036,.72],[.085,.058,.52],[.174,.202,.98],
  [.19,.278,.94],[.188,.282,.065],[.185,.304,.077],[.184,.306,.96],
  [.17,.334,1],[.076,.402,.73],[.061,.513,.58],[.095,.525,.105],
  [.092,.553,.083],[.067,.553,.66],[.052,.517,.35],[.041,.392,.043]];
const cup=[[.072,0,.33],[.078,.019,.74],[.053,.043,.41],[.136,.091,.86],
  [.16,.137,.96],[.162,.14,.085],[.162,.164,.09],[.146,.164,.68],
  [.121,.116,.71],[.076,.077,.55],[.043,.069,.39]];
function stock(m,style){
  const loop=new T.TorusGeometry(.075,.014,5,12);
  function vessel(x,y,z,k,yaw,handles,light){
    m.push().translate(x,y,z).rotateY(yaw).scale(k);
    const profile=light?jar:jar.map(([r,h,c])=>[r,h,h>.317||h<.212?c*.108:c]);
    lathe(m,profile,16,{capTop:true,aux:[.048,0,0,0]});
    for(let i=0;i<handles;i++){
      const s=i===0?1:-1;
      m.push().translate(.124*s,.435,0).rotateZ(.58*s).scale(.86,1.41,1)
        .merge(loop,null,[light ? .62 : .068,0,0,0]).pop();
    }
    m.pop();
  }
  function bowls(x,y,z,k,count){
    m.push().translate(x,y,z).scale(k);
    for(let i=0;i<count;i++){
      lathe(m,cup,14,{capTop:true,aux:[.36,0,0,0]});
      m.translate(.003,.083,-.005);
    }
    m.pop();
  }
  // Set alternate firings out in different arrangements. Preserve the
  // central work area and offset each row from the shelf above it.
  const right=style===1;
  const onBench=x=>bench+(right?-x:x);
  vessel(onBench(-1.85),1.608,3.32,1.52,.22,2,right);
  vessel(onBench(-1.20),1.608,3.53,1.04,-.41,1,true);
  bowls(onBench(-.73),1.608,3.22,1.11,style+2);
  if(style!==2)bowls(onBench(.91),1.608,3.52,.94,2);
  vessel(onBench(1.71),1.608,3.25,1.30,-.6,1,style===2);
  vessel(-3.51,2.5,1.466,1.10,-.24,1,true);
  bowls(-2.94,2.5,1.42,.81,2);
  vessel(-1.19,2.5,1.49,1.08,.42,2,true);
  if(style!==1)vessel(-.59,2.5,1.44,.77,.74,0,false);
  const onShelf=x=>shelf+(style===2?-x:x);
  vessel(onShelf(-.56),1.315,4.30,1.62,.19,2,style===2);
  bowls(onShelf(.031),1.315,4.47,1.10,right?4:2);
  vessel(onShelf(.56),1.315,4.23,1.28,-.53,1,style!==2);
  loop.dispose();
}

// The old faceted porch vessels inherited roof tiles and a solid mouth.
// Keep both centres and stay within the same 22 cm scaled radius.
function porch(m){
  const handles=new T.TorusGeometry(.075,.015,6,14);
  for(const [x,z,size] of [[-3.06,5.76,1.15],[2.856,5.82,1.22]]){
    const left=x<0;
    m.push().translate(x,.6,z).rotateY(left ? .37 : -.64).scale(size);
    lathe(m,[[.096,0,.38],[.13,.017,.52],[.127,.045,.96],[.113,.063,.42],
      [.196,.253,.98],[.214,.332,.94],[.219,.395,.84],
      [.218,.417,.081],[.215,.431,.086],[.213,.433,.99],
      [.201,.51,1],[.197,.519,.17],[.186,.548,.09],[.182,.55,.97],
      [.139,.607,.92],[.096,.638,.71],[.089,.72,.91],[.104,.764,1],
      [.13,.781,.12],[.128,.808,.11],[.117,.822,.81],[.093,.819,.62],
      [.072,.748,.27],[.063,.675,.12],[.081,.641,.09],[.125,.585,.05]],
      28,{capTop:true,aux:[.042,0,0,0]});
    for(const sign of [-1,1])m.push().translate(sign*.137,.666,0).rotateZ(sign*.32)
      .scale(.76,1.26,.86).merge(handles,null,[left ? .104 : .66,0,0,0]).pop();
    m.pop();
  }
  handles.dispose();
}

function linen(m,style){
  // Hand-tied linen along a single bay. Tension falls away from each
  // fastening. Continue the wrinkles through the contrasting selvedge.
  const width=style===2?2.73:4.28;
  const centre=style===1?-2.25:2.25;
  const rows=[0,.16,.48,.70,.76,.81,.89,.96,1];
  const stripe=[1,.86,.9,.34,.93,.28,.83,.57];
  function pt(i,t){
    const u=i/48,x=centre+width*(u-.5);
    const slack=Math.sin(Math.PI*u*4)**2,phase=28*u+style;
    const top=3.683-.078*slack;
    const drop=.389+.052*style+.086*slack+.066*Math.sin(phase+.7);
    const fold=.04*Math.cos(phase)+.014*Math.sin(68*u+.5*t);
    return [x,top-drop*t,7.174+(fold+.064)*t+.008*Math.sin(3*t)];
  }
  for(let i=0;i<48;i++){
    for(let j=0;j<rows.length-1;j++){
      const a=rows[j],b=rows[j+1];
      m.quadP(pt(i,a),pt(i,b),pt(i+1,b),pt(i+1,a),[stripe[j],0,0,0]);
    }
    if(i%2===1){
      const p=pt(i,1),q=pt(i+.22,1);
      const tail=([x,y,z])=>[x+.01,y-.047-.018*Math.cos(9*i),z+.006];
      m.quadP(p,tail(p),tail(q),q,[.92,0,0,0]);
    }
  }
}

export function addArcadeStock(root,shops){
  if(!shops?.length)return;
  const sets=[[],[],[]];
  for(const p of shops){
    const seed=Math.sin(27.1*p.x+13.8*p.z)*1459;
    sets[Math.floor((seed-Math.floor(seed))*3)].push(p);
  }
  function batch(kind,list,build,style=0){
    if(!list.length)return;
    const cloth=kind==='linen',wood=kind==='timber';
    const m=new MeshBuilder();
    build(m,style);
    const geo=m.geometry(),{aux}=geo.attributes;
    const c=new Float32Array(aux.count*3),tone=new T.Color();
    for(let i=0;i<aux.count;i++){
      const a=aux.getX(i);
      if(cloth&&a<.5)tone.setHex(0x954326).multiplyScalar(a*2.5);
      else if(!wood&&!cloth&&a<.2)tone.setRGB(.27*a,.41*a,.67*a);
      else tone.setRGB(a,a*.99,a*.98);
      tone.toArray(c,3*i);
    }
    geo.setAttribute('color',new T.BufferAttribute(c,3));
    geo.deleteAttribute('aux');
    ensureStoneUV(geo);
    const mat=declareWare(new T.MeshStandardMaterial({name:'Arcade '+kind,vertexColors:true,
      side:cloth?T.DoubleSide:T.FrontSide,roughness:cloth ? .92 : wood ? .78 : .49}),kind);
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    mesh.name='neighborhoods:arcade-'+kind+'-'+style;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=true;
    mesh.userData.streetDetailMaxDist=55;
    const pose=new T.Matrix4(),scale=new T.Vector3();
    const dyes=cloth?[0xf0cf89,0xdbc9ac,0xfce5b6,0xe3b67b]:
      wood?[0x987053,0xa47859,0x956746,0x886349]:[0xe59e68,0xd08159,0xe7b680,0xc47750];
    for(const [i,p] of list.entries()){
      pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      mesh.setMatrixAt(i,pose);
      mesh.setColorAt(i,tone.setHex(dyes[Math.abs(Math.round(p.x*19+p.z*27))%dyes.length]));
    }
    filterStaticInstances(mesh,.06,true,52,true);
    root.add(mesh);
  }
  batch('timber',shops,joinery);
  batch('pottery',shops,porch,'porch');
  sets.forEach((list,style)=>{
    batch('pottery',list,stock,style);
    batch('linen',list,linen,style);
  });
}

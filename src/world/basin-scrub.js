// Silvery, woody summer plants. The narrow seed spikes, curled outer
// leaves and dark stems share one mesh and the field's wind and fade.
import {Color,DataTexture,LinearFilter,LinearMipmapLinearFilter,InstancedMesh,Object3D} from 'three';
import {brushKit} from './civic-plants.js';
import {linear,species} from '../plants/species.js';
import {RNG} from '../core/rng.js';
import {filterStaticInstances} from './tree-batches.js';

// Two opposing sprays share an opaque point at the centre of the map.
// The same UV lies at each wood joint and on the petioles that grow from
// it. The clear white corner at (0,0) is for untextured stubble blades.
let sprayPixels;
function makeSprayPixels(){
  const w=128,h=2*w,rgba=new Uint8Array(w*h*4);
  // Attachment height, reach, tip height and half-width in shoot lengths.
  const forms=[
    [[.06,-.40,.22,.036],[.10,.56,.30,.053],[.16,-.83,.40,.065],
      [.24,.92,.43,.062],[.33,-.74,.54,.073],[.40,.66,.59,.065],
      [.49,-.51,.68,.052],[.55,.37,.77,.049],[.64,-.24,.84,.033],[.72,.04,.98,.031]],
    [[.05,.40,.21,.041],[.08,-.66,.34,.038],[.13,.81,.36,.047],
      [.20,-.91,.44,.053],[.29,.83,.50,.05],[.36,-.60,.62,.042],
      [.43,.53,.63,.05],[.51,-.45,.72,.04],[.57,.30,.80,.039],
      [.66,-.17,.88,.03],[.76,.02,.98,.029]],
  ];
  const axis=y=>.038*Math.sin(5*y)*(1-y);
  const profiles=forms.map(rows=>rows.map(([base,tip,end,width])=>{
    const start=axis(base),dx=.32*(tip-start),dy=end-base;
    const len=dx*dx+dy*dy;
    return {base,start,width,dx,dy,len,length:Math.sqrt(len),curve:.19*Math.sign(dx),end};
  }));
  for(let j=0;j<h;j++){
    const y=Math.abs((j+.5)/h-.5)/.46,centre=axis(y);
    const row=profiles[j>=w?1:0].filter(f=>y>=f.base-f.width&&y<=f.end+f.width);
    // Feather *outside* the diamond. Without this gutter the last mip
    // averages to .24 alpha and the entire crown disappears at distance.
    const edge=Math.min(y/(.19/.46),(1-y)/(1-.19/.46))+.06;
    for(let i=0;i<w;i++){
      const x=((i+.5)/w-.5)/.44;
      let density=y>.83?-1:.044-.026*y-Math.abs(x-centre),value=.81+.15*y;
      for(const f of row){
        const r=(x-f.start)*.32,s=y-f.base,t=(r*f.dx+s*f.dy)/f.len;
        if(t<=0||t>=1)continue;
        const u=(r*f.dy-s*f.dx)/f.length,span=4*t*(1-t)*f.width;
        const d=u+span*f.curve,inside=span-Math.abs(d);
        if(inside<density)continue;
        density=inside;
        value=.71+.18*t+.16*(d>0?1:0)+.13*Math.max(0,1-Math.abs(d)*240);
      }
      const k=(j*w+i)*4;
      const solid=i<8&&j<8||Math.abs(x)<.024&&y<.015;
      const shade=solid?255:Math.round(255*Math.min(1,density<-.01?.88:value));
      const gutter=Math.abs(x)>edge?.26:0;
      rgba[k]=rgba[k+1]=rgba[k+2]=shade;
      rgba[k+3]=solid?255:Math.round(255*Math.min(1,Math.max(gutter,.5+density*119)));
    }
  }
  return {rgba,w,h};
}

export function scrubSurface(){
  // Share the pixels. Each batch owns and releases its texture handle.
  const {rgba,w,h}=sprayPixels??=makeSprayPixels();
  const map=new DataTexture(rgba,w,h);
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return {map,alphaTest:.35};
}

// Compact phrygana. Different stand colours, droop and heights make
// the pasture sprig distinct from the shorter silver plants in stubble.
export function drySprays(rng,pasture=false){
  const {bud,step,blade,index,finish}=brushKit(true),f=species.scrub;
  // Pasture colours are multiplied by a green instance tint at runtime.
  const reference=linear(f.pasture[4]);
  const pigment=h=>{
    const c=linear(h);
    if(!pasture)return c;
    return c.map((v,i)=>reference[i]?v/reference[i]:v);
  };
  const wood=pigment(f.wood),leaves=f.leaf.map(pigment);
  // Stands include a sun-dried straw tint. Temper the husks with wood
  // so even the top of that range stays within diffuse reflectance.
  const husks=f.spent.map(h=>pigment(h).map((v,i)=>pasture?.46*v+.54*wood[i]:v));
  // The pasture draw scales height alone at its far limit. All axes
  // therefore meet directly below the plant centre, even on a slope.
  const root=pasture?bud([0,-.09,0],0,wood,.46):null;
  const count=pasture?8:10;
  for(let i=0;i<count;i++){
    const a=i*2.4+rng.range(-.23,.23),t=Math.sqrt((i+.3)/count);
    const h=(1-.68*t**4)*rng.range(.88,1.06),d=.35*t,turn=rng.range(-.7,.7);
    const leaf=leaves[rng.int(0,leaves.length-1)];
    // Two diverging sprays grow from a low, woody fork. Their outer
    // shoots lean into the light. Central ones reach above the mound.
    const knee=step([0,0,0],a+turn,d*.65,h*.27);
    const l=bud(step(knee,a,0,0,.012),a+.7,wood,.68);
    const r=bud(step(knee,a,0,0,-.012),a-.6,wood,.93);
    if(pasture){
      const flare=bud(step([0,0,0],a+turn,d*.19,h*.018,-.018),a-.7,wood,.59);
      index.push(root.i,l.i,flare.i,flare.i,l.i,r.i);
    }else{
      const origin=step([0,0,0],a,.081*t,-.071);
      const left=bud(step(origin,a,0,0,.010),a+1,wood,.43);
      const right=bud(step(origin,a,0,0,-.010),a-1,wood,.59);
      index.push(left.i,l.i,right.i,right.i,l.i,r.i);
    }
    if(i>=(pasture?3:4))
      blade(l,a+turn-.68,.316,.114,.09+.5*Math.cos(2.7*a),leaf,.77);
    for(const side of [-1,1]){
      const b=a+side*1.05+turn*.6,lift=side<0?h*.68:h*.93;
      const q=step(knee,b,.083+d*.18,lift*.82-knee[1]);
      const joint=bud(step(q,b,0,0,.011),b+.3,leaf,.73);
      const edge=bud(step(q,b,0,0,-.011),b-.3,leaf,.93);
      index.push(l.i,r.i,joint.i,joint.i,r.i,edge.i);
      const spread=rng.range(.239,.368),w=spread*(pasture?.394:.367);
      blade(side<0?l:r,b+.47,spread,w*1.16,rng.range(-.16,.83),leaf,.71);
      blade(edge,b-.96,spread*.97,w,rng.range(-.54,.22),rng.pick(leaves),.93);
      blade(joint,b+1.61,spread*.83,w,rng.range(-.24,.59),leaf,1.03);
      blade(edge,b+.16,spread*.74,w*.68,rng.range(.64,1.45),rng.pick(leaves),1.11);
      if(side>0&&(i%3===0||i===2)){
        const seed=rng.pick(husks),p=step(q,b,.034,.171);
        const mid=bud(step(p,b,-.017,-.08,.017),b+.8,seed,.89);
        const top=bud(step(p,b,.015,0),b,seed,1.24);
        const tip=bud(step(p,b,-.012,-.06,-.014),b-.6,seed,1.03);
        index.push(edge.i,mid.i,joint.i,edge.i,tip.i,mid.i,mid.i,top.i,tip.i);
      }
    }
  }
  return pasture?finish('',1.02454,.526751):finish('',.730455,.363945);
}

export function scrubShape(){
  return drySprays(new RNG('Attica / dry margin'));
}

export function scrubPatch(geometry,material,tile,roots,vacant){
  const rng=new RNG('Attica / scrub / '+tile.key);
  const rows=[];
  for(const {x,y,z} of roots){
    const bloom=.50+.29*Math.sin(.149*x+.093*z)+.21*Math.cos(.311*x-.192*z);
    if(rng.random()>.034*bloom||y<.32)continue;
    const scale=rng.range(.57,1.36)*(.87+.47*bloom);
    if(!vacant(x,z,.5*scale)||rows.some(p=>(p.x-x)**2+(p.z-z)**2<.55*scale*scale))continue;
    rows.push({x,y,z,scale,bloom});
    if(rows.length===14)break;
  }
  if(!rows.length)return;
  const batch=new InstancedMesh(geometry,material,rows.length),pose=new Object3D(),tone=new Color();
  for(const [i,{x,y,z,scale,bloom}] of rows.entries()){
    pose.position.set(x-tile.x,y,z-tile.z);
    pose.rotation.y=rng.range(0,2*Math.PI);
    pose.scale.set(scale,scale*rng.range(.59,1.21),scale*rng.range(.7,1.08));
    pose.updateMatrix();
    batch.setMatrixAt(i,pose.matrix);
    batch.setColorAt(i,tone.setRGB(1.24-.41*bloom,.85+.22*bloom,.7+.37*bloom));
  }
  batch.name='field-scrub-'+tile.key;
  batch.receiveShadow=true;
  batch.userData.castShadow=false;
  filterStaticInstances(batch,.12,false,20);
  return batch;
}

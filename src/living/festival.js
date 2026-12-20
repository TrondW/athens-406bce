import {dressRehearsal} from './rehearsal.js';
import { votiveCuttings } from './market-garden.js';
// Small, local batches. All ornament is an interpretation of a fictional
// rehearsal. The cloth can move freely below its tie, while stems stay rooted.
import * as THREE from 'three/webgpu';
import {festivalWind} from './festival-wind.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fantasy } from '../data/period.js';

import { offerings, votiveWares } from './offerings.js';
import {oliveGravel} from './olive-gravel.js';
import {market,kidPlacements} from './market.js';
import {garlandGrain} from './garland-stall.js';
import { fillet } from './fillet.js';
import { tripodSites } from '../city/athens_roads.js';
import { prizeIvy } from './prize-ivy.js';

const tau = Math.PI * 2;
const { sin: sn, cos: cs } = Math;
const v = (x,y,z) => new THREE.Vector3(x,y,z);
const slip = 0x241e1c, clay = 0xba5e35, honey = 0xe1a853;
const dye = [0x932e22, 0x204c60, 0xe7b457, 0xf2ddad];
const leaf = [0x495424,0x85934a,0x7b8142,0x425125,0x677034];

function batch(seed) {
  const geos = [], pos = [], color = [], wind = [];
  const rand = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand()*a.length)];
  const c = new THREE.Color();

  function solid(g, shade) {
    const geo = g.index ? g.toNonIndexed() : g;
    const p = geo.attributes.position, rgb = new Float32Array(p.count*3);
    for (let i=0; i<p.count; ++i) {
      const tint = typeof shade === 'function' ? shade(geo.attributes.uv, i) : shade;
      c.setHex(tint).toArray(rgb, 3*i);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    geo.attributes.uv.array.fill(0);
    geos.push(geo);
  }

  function blade(a, b, d, e, tint, root=0, tip=.04) {
    c.setHex(tint);
    for (const point of [a,b,d,a,d,e]) {
      pos.push(...point.toArray());
      color.push(c.r,c.g,c.b);
      wind.push(0, point===a || point===b ? root : tip);
    }
  }

  function spray(root, size, flowers) {
    // A loose bunch of stems. Fold each leaf along the midrib.
    for (let k=0;k<15;k++) {
      const angle = k*2.4, len = size*(.48+rand()*.62);
      const tip = root.clone().add(v(cs(angle)*len, size*(rand()*1.3-.24),sn(angle)*len));
      const mid = root.clone().lerp(tip,.5);
      mid.y += size*.17;
      const side = v(sn(angle)*len*.17,0,-cs(angle)*len*.17);
      const left = mid.clone().add(side), right = mid.clone().sub(side);
      const stem = root.clone().addScaledVector(side,.07);
      mid.y += size*.08;
      blade(root,stem,mid,left, pick(leaf));
      blade(left,mid,tip,tip.clone().addScaledVector(side,.01),pick(leaf),.04,.07);
      blade(root,stem,right,mid,pick(leaf));
      blade(mid,right,tip,tip.clone().addScaledVector(side,.01),pick(leaf),.04,.07);
      if (flowers && k%3===1) {
        const tint = pick(flowers);
        for(let j=0;j<5;j++){
          const a = j*tau/5;
          const p = tip.clone().add(v(cs(a)*.035,.019+rand()*.013,sn(a)*.035));
          const s = v(sn(a)*.019,0,-cs(a)*.019);
          blade(tip.clone().sub(s.multiplyScalar(.35)),tip,p.clone().add(s.multiplyScalar(3)),p.clone().sub(s),tint,.07,.07);
        }
      }
    }
  }

  function garland(a,b,sag,colors=dye) {
    const at = t => {
      const p = a.clone().lerp(b,t);
      p.y -= sag * 4*t*(1-t);
      return p;
    };
    const line = new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>at(i/12)));
    solid(new THREE.TubeGeometry(line,32,.017,5,false),0x7a552d);
    const count = Math.ceil(a.distanceTo(b)*7);
    for (let i=0;i<=count;i++) {
      const p=at(i/count);
      spray(p, .1+rand()*.055, i%4===0 ? [0xeddec6,0xbf4331] : null);
      if(i%7!==3) continue;
      const tint = pick(colors), length = .32+rand()*.68;
      const tangent=b.clone().sub(a);
      tangent.y-=4*sag*(1-2*i/count);
      geos.push(fillet(p,tangent,length,tint).toNonIndexed());
    }
  }

  function pot(x,y,z,h,pattern,growing=false) {
    // Throw a footed jar with returned rim, hollow neck and paired loop handles.
    const profile = [[.13,0],[.17,.02],[.17,.06],[.12,.08],[.15,.17],[.27,.38],[.305,.56],[.30,.64],[.26,.73],[.14,.8],[.13,.94],[.18,.955],[.18,1],[.135,1],[.10,.94],[.11,.81],[.01,.76]];
    const g = new THREE.LatheGeometry(profile.map(([r,t])=>new THREE.Vector2(r*h,t*h)),48);
    solid(g.translate(x,y,z),(uv,i)=>{
      const j = Math.round(uv.getY(i)*(profile.length-1));
      if (j>12) return 0x271810;
      if (j===6 || j===7) return Math.round(uv.getX(i)*48+j)%4===0 ? honey : slip;
      if (j===2 || j===9 || j===12) return slip;
      return pattern && (j<5 || j>9) ? slip : clay;
    });
    for (const side of [-1,1]) {
      const path = [[.132,.902],[.274,.943],[.347,.86],[.284,.665]].map(([a,b])=>v(x+a*h*side,y+b*h,z));
      solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),14,h*.024,6,false),slip);
    }
    if(growing) {
      const at = v(x,y+h*.96,z);
      for(let j=0;j<4;j++) spray(at,.22+rand()*.16,[0xf0dcc0,0xa0362c,0xec8c48]);
    }
  }

  function detail(g){if(g)geos.push(g)}
  function mesh(name, detail=null) {
    if(detail)geos.push(detail);
    if(pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(wind,2));
      g.computeVertexNormals();
      geos.push(g);
    }
    const material = new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.77});
    festivalWind(material);
    if(name==='Agora:garland-stall')garlandGrain(material);
    // A standalone display already owns a single indexed geometry. Keep
    // its shared wind attributes and the lower resolution petal index.
    const m = new THREE.Mesh(geos.length===1?geos[0]:mergeGeometries(geos,false),material);
    m.name=name;
    m.userData.noMerge=true;
    m.userData.streetDetailMaxDist=112;
    m.receiveShadow=m.castShadow=true;
    return m;
  }
  return {rand,solid,blade,spray,garland,pot,mesh,detail};
}

export function sanctuaryGarden(x,z,gateZ=z-6.4) {
  const garden=batch(406);
  for(let i=0;i<74;i++) {
    const a=i*2.4, r=.62+garden.rand()*.91;
    garden.spray(v(x+r*cs(a),.48,z+r*sn(a)),.16+garden.rand()*.22,[0x765aaa,0xa698dc,0xfdf1db]);
  }
  for (const side of [-1,1]) {
    garden.pot(side*2.18,.16,z-4.86,.82,true,true);
    garden.pot(side*2.72,.16,z-4.51,.44,false);
    // Project both pegs beyond the coping. The cord rests on the
    // stems, just inside the enlarged heads, clear of the jamb.
    const anchors=[2.118,5.25].map(u=>{
      const shape=[[.041,0],[.041,.034],[.021,.04],[.021,.214],
        [.045,.223],[.046,.235],[.031,.249],[0,.255]];
      const peg=new THREE.LatheGeometry(shape.map(([r,h])=>new THREE.Vector2(r,h)),12);
      garden.solid(peg.rotateX(-Math.PI/2).translate(u*side,2.108,gateZ-.321),0x61472d);
      return v(side*u,2.145,gateZ-.514);
    });
    garden.garland(...anchors,.48,[0x94392c,0xe8d0a5]);
  }
  return garden.mesh('Pandroseion:offerings');
}

export function buildFestival(floor, world, reeds=null, tripodsGround=null, {animals=true}={}) {
  const group = new THREE.Group();
  group.name = 'Choral rehearsal';
  const street = batch(97);
  function post(b,x,z,h) {
    const base = floor(x,z,b===street?'stall':undefined);
    b.solid(new THREE.CylinderGeometry(.054,.081,h+.32,10).translate(x,base+h*.5-.04,z),0x795132);
    for (const y of [.23,h-.08,h+.06]) b.solid(new THREE.CylinderGeometry(.085,.085,.06,10).translate(x,base+y,z),0xc08c48);
    world.addCylinder({cx:x,cz:z,radius:.09,minY:base,maxY:base+h,tag:'rehearsal:post'});
    return v(x,base+h,z);
  }
  const west=post(street,214.25,56.8,4.35), east=post(street,224.05,57.02,4.68);
  street.garland(west,east,1.02);
  street.garland(east,post(street,224.45,49.36,5.19),.79);
  if(!fantasy) {
    // The pots and stems use the same support. Their existing 21 mm inset
    // includes walking clearance, which the physical surface does not have.
    const seat=tripodsGround ? (x,z)=>tripodsGround(x,z)+.012 : floor;
    group.add(votiveWares(seat));
    group.add(votiveCuttings(seat,offerings));
    for(const [x,z] of [[218.61,54.82],[219.81,55.42]]) {
      const y=floor(x,z);
      world.addCylinder({cx:x,cz:z,radius:.46,minY:y-.1,maxY:y+.68,tag:'rehearsal:pottery',blocksCamera:false});
    }
  }
  if(tripodsGround)street.detail(oliveGravel(tripodsGround,animals?kidPlacements:[]));
  const prize=tripodSites().find(site=>site.prize);
  group.add(street.mesh('Tripods:offerings',prize && prizeIvy(prize)));
  const stage=batch(414);
  const a=post(stage,88.8,98.7,4.2), b=post(stage,97.45,97.65,4.24);
  stage.garland(a,b,.8,[0xe7c173,0xece5d9]);
  if(!fantasy)dressRehearsal(stage,world);
  group.add(stage.mesh('Theatre:fillets'));
  const tributes = ['sisters','patron'].map((ending,i) => {
    const batchEnd=batch(511+i);
    for (const point of [a,b]) {
      const {x,z} = point;
      batchEnd.pot(x+.46,floor(x+.46,z),z,.93,i===1,!i);
      batchEnd.pot(x-.4,floor(x-.4,z),z,.68,true,!i);
    }
    batchEnd.garland(a,b,1.5,i ? [0xd5a339] : [0xb23929,0x345476]);
    // The city streamer owns the mesh's distance culling. Keep story state
    // on its parent so returning to the theatre cannot enable both endings.
    const dedication = new THREE.Group();
    dedication.name = 'Theatre:dedication-' + ending;
    dedication.add(batchEnd.mesh('Theatre:offering-' + ending));
    dedication.visible = false;
    group.add(dedication);
    return dedication;
  });

  const petals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),
    new THREE.MeshStandardNodeMaterial({roughness:.78}),156);
  petals.name='Theatre:petals';
  petals.userData.castShadow=false;
  petals.frustumCulled=false;
  const scatter = Array.from({length:petals.count},(_,i)=>{
    petals.setColorAt(i,new THREE.Color(dye[i%4]));
    return [stage.rand()*10-5,stage.rand()*6-3,stage.rand()*2.4,stage.rand()*tau];
  });
  group.add(petals);
  const dummy = new THREE.Object3D();
  const ground=floor(93.65,101.8);
  let elapsed=10;
  petals.visible=false;
  const goats=animals?[]:null;
  return {
    group, ready: market(group,floor,world,batch,post,reeds,tripodsGround??floor,goats),
    finish(ending, play) {
      tributes[0].visible=ending==='sisters';
      tributes[1].visible=ending==='patron';
      elapsed=play ? 0 : 10;
    },
    update(t,dt) {
      if(goats)for(const kid of goats)if(kid.visible)kid.userData.poseAt(t);
      petals.visible=elapsed<6;
      if (!petals.visible) return;
      elapsed+=dt;
      scatter.forEach(([x,z,wait,phase],i)=>{
        const u=elapsed-wait, f=u*4+phase;
        const y=3.8-u*1.1 + sn(f)*.14;
        dummy.scale.set(.045,.008,.025).multiplyScalar(u>0 && y>0 ? Math.min(1,y*3):0);
        dummy.position.set(93+x+.3*cs(f),ground+y,101+z+.3*sn(f));
        dummy.rotation.set(f,phase+u*3,f*.65);
        dummy.updateMatrix();
        petals.setMatrixAt(i,dummy.matrix);
      });
      petals.instanceMatrix.needsUpdate=true;
    },
  };
}

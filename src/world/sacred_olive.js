import * as THREE from 'three/webgpu';
import {species} from '../plants/species.js';
import { attribute, bumpMap, frontFacing, mix, mx_noise_float, vec3, positionGeometry, positionLocal, smoothstep, time, uv, sin } from 'three/tsl';
import {woundWood} from './olive-bark.js';
import {courtLimbs,growthCurve,sideGrowth,station} from './olive-form.js';
import {oliveSprays} from './olive-sprays.js';
import { mulberry32 } from '../core/rng.js';

// The five side limbs and the root shoulders emerge through an undulating
// bole. Register each bark chart at the closest *outward* ridge. Sliding
// the whole chart preserves both the repeat seam and the grain direction.
// Blend light along that ridge only. The inward crotch stays in shadow.
function dressForks({position,normal,color,uv},body,joints){
  const p=position.array, n=normal.array, tint=color.array;
  const a=new THREE.Vector3(), b=new THREE.Vector3();
  for(const {first,stride,steps,root,primary} of joints){
    let error=Infinity,du=0,dv=0;
    const reach=root ? .115 : primary ? .19 : .155;
    const low=root?steps-5:1, high=root?steps-1:Math.ceil(steps*.29);
    for(let k=first+low*stride;k<first+(high+1)*stride;k++){
      const i=3*k;
      let nearest=-1,d2=reach*reach;
      for(let j=0;j<3*body;j+=3){
        const y=p[i+1]-p[j+1];
        if(y*y>=d2)continue;
        const x=p[i]-p[j],z=p[i+2]-p[j+2];
        const dist=x*x+y*y+z*z;
        if(dist<d2){nearest=j;d2=dist;}
      }
      if(nearest<0)continue;
      a.fromArray(n,i); b.fromArray(n,nearest);
      const facing=a.dot(b);
      if(facing<=0)continue;
      const score=d2/(reach*reach)+1-facing;
      if(score<error){
        error=score;
        du=uv.getX(nearest/3)-uv.getX(k);
        dv=uv.getY(nearest/3)-uv.getY(k);
      }
      const blend=(1-d2/(reach*reach))**2*(primary?Math.sqrt(facing):facing);
      a.lerp(b,.74*blend).normalize().toArray(n,i);
      for(let j=0;j<3;j++)tint[i+j]+=(tint[nearest+j]-tint[i+j])*.78*blend;
    }
    for(let k=first;k<first+(steps+1)*stride;k++)
      uv.setXY(k,uv.getX(k)+du,uv.getY(k)+dv);
  }
}

// Hand-set boughs keep a window onto the west wall through the fork. Sun and
// shadow pass through individual blades instead of crossing billboard planes.
export function sacredOlive(x,z,ground=null) {
  return buildOlive(x,z,ground,false);
}

function buildOlive(x,z,ground,street) {
  const compact=!ground;
  const grade=ground??(()=>.25);
  const sculpt=!street&&!compact;
  const roots=[],limbs=[];
  const rnd = mulberry32(40671);
  const p = [], rgb = [], indices = [], weights = [], seams = [];
  const branchEnds=[],joints=[];
  const crown=street?null:oliveSprays({vertex,indices,wood,compact});
  const shape=mulberry32(58023);
  const c = new THREE.Color();
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const { sin:s, cos:q, PI } = Math;
  const trunkFurrow=(a,seed,along)=>s(a*6+seed+along*4)*.14+q(11*a-along*3)*.087+s(a*3+seed)*.11;
  // Positive V is leaf flexibility. Negative V follows the wood along
  // a bough and U wraps around its circumference. Twigs stay at (0,0).
  function vertex(point,hex,value,v=0,u=0) {
    p.push(point.x+x,point.y,point.z+z);
    c.setHex(hex).multiplyScalar(value);
    rgb.push(c.r,c.g,c.b);
    weights.push(u,v);
    return p.length/3-1;
  }
  let trunk;
  function wood(points, r, end, sides=7, steps=6, leader=false) {
    const primary=sculpt&&sides===17;
    const lateral=sculpt&&(sides===7||sides===6);
    const path=primary||lateral?growthCurve(points):new THREE.CatmullRomCurve3(points);
    // A three-segment shoot needs a much smaller arc-length table than
    // a metre of twisted heartwood. Keep the street sampling unchanged.
    if(!street&&sides<=4)path.arcLengthDivisions=12;
    const { normals, binormals } = path.computeFrenetFrames(steps,false);
    // The upright limb continues the bole, including its grain. Its first
    // visible ring has half as many sides. Retain the smaller street
    // model’s tint stream independently of the added edge samples.
    const samples=sides, phase=rnd()*17;
    const seed=leader?trunk.seed:phase;
    if(leader)sides=22;
    // Secondary branches above the street fork are close enough to see
    // the grain. Give them a UV seam too. Only the fine shoots stay plain.
    const bark=sides>=12||(!compact&&sides>=6);
    const stride=bark?sides+1:sides;
    const repeats=leader?2:Math.max(1,Math.round(PI*(r+end)/1.37));
    const length=path.getLength();
    const axis=[];
    const branch=sides===17;
    const socket=branch&&!primary?station(trunk.axis,(points[0].y-.31)/1.93):null;
    const root=sides===12;
    if(root||branch)joints.push({first:p.length/3,stride,steps,root,primary});
    const join=primary?1:4;
    let turn=0;
    for(let i=0;i<=steps;i++) {
      const t=i/steps, at=path.getPointAt(t);
      axis.push(at);
      if(leader&&i<join){
        for(let k=0;k<samples;k++)rnd();
        continue;
      }
      if(leader&&i===join){
        turn=Math.atan2(trunk.edge.dot(normals[i]),trunk.edge.dot(binormals[i]));
      }
      // Bury the heel inside the trunk, then flare asymmetrically as
      // the branch emerges. Preserve the original axes for all shoots.
      let collar=1;
      if(primary){
        // Differentiate the swelling beside the fork, knots along older
        // wood and the gradual thinning out toward the bearing shoots.
        const ball=(at,w)=>Math.exp(-(((t-at)/w)**2));
        collar=leader ? 1 : .36+.69*THREE.MathUtils.smoothstep(t,0,.159);
        collar+=.095*ball(.37+q(seed)*.08,.07)+.13*ball(.69+s(seed)*.09,.055);
        collar*=1+.036*s(t*17+seed);
      }else if(lateral){
        collar=i===0 ? .37 : 1+.35*Math.exp(-((t-.10)**2)/.012);
      }else if(root)collar=1+(.18+.08*q(seed))*s(PI*t)**2;
      else if(leader)collar=1+.31*Math.exp(-(i-4)*.69);
      else if(socket)collar=[.38,.93,1.08,1.046][i]??1;
      else if(sides===7)collar=i===0 ? .49 : 1+.47*Math.exp(-6*t);
      const size=THREE.MathUtils.lerp(r,end,primary?t**1.16:t)*collar;
      // Follow the bend down into the fork. One straight span from the
      // buried heel to the full-width ring gave the lower branch a ledge.
      const center=socket&&i<3?at.clone().lerp(socket,[1,.36,.09][i]):at;
      if(socket&&i>0&&i<3){
        // Bend the underside down the bole as the two low limbs split.
        // A perpendicular cut across the front limb reads as a sawn end.
        center.y-=i===1 ? .078 : .052;
      }
      const along=leader?1+(primary?t:(i-4)*.055):t;
      const grain=leader?trunk.length+(primary?t*length:.21+(i-4)*length/steps):t*length;
      let firstValue;
      for(let k=0;k<stride;k++) {
        const a=(k%sides)*2*PI/sides;
        // Keep each furrow broad enough to resolve around the ring. In
        // particular, six ridges on twelve sides made sawtooth roots.
        let furrow=primary
          ? s(3*a+seed+along*3.7)*.126+q(5*a-along*3)*.079+s(2*a+seed-along*5)*.158
          : lateral ? s(2*a+seed+t*4)*.105+q(3*a-t*3.5)*.056
          : root ? s(a*3+seed+t*1.8)*.078+q(a*2-t*2)*.061+s(a*5+seed)*.024
          : trunkFurrow(a,seed,along);
        if(primary&&leader){
          // Preserve the bole's ridges at the shared rim. Fine furrows
          // merge as the leader narrows and the ring loses resolution.
          furrow=THREE.MathUtils.lerp(trunkFurrow(a,seed,along),furrow*.72,THREE.MathUtils.smoothstep(t,0,.21));
        }
        const ring=a+(leader?turn+(along-1)*.7:t*.7);
        const flare=primary&&!leader
          ? Math.exp(-8*t)*(.09*s(a*3+seed)-.24*(normals[i].y*s(ring)+binormals[i].y*q(ring)))
          : sides===17&&i<4
          ? (1-i/4)*(.085*s(a*3+seed)-.16*normals[i].y*s(ring)-.16*binormals[i].y*q(ring))
          : 0;
        // Deep longitudinal splits taper into the fork. Give the windward
        // face a rolled lip around a recessed knot and mute the inner wood.
        let relief=0,occlusion=1;
        if(!street&&sides===44){
          const cleft=Math.exp(-14*(1-q(a+.54*along-2.3)))*s(PI*t)**2;
          const spot=Math.hypot(2*s(.5*(a+.43*t-5.34))/.33,(t-.47)/.154);
          const centre=Math.exp(-2.1*spot*spot);
          relief=.118*Math.exp(-12*(spot-1)**2)-.225*centre-.17*cleft;
          occlusion=1-.64*centre-.53*cleft;
        }
        const radius=size*(1+furrow*(branch ? .68 : 1)+flare+relief);
        const pt=center.clone().addScaledVector(normals[i],radius*s(ring))
          .addScaledVector(binormals[i],radius*q(ring));
        if(primary&&!leader){
          // The underside pulls out gradually along the supporting trunk.
          // Retain a narrower shadow crease in the upper side of the fork.
          const below=THREE.MathUtils.smoothstep((at.y-pt.y)/size,-.34,.75);
          const sweep=below*THREE.MathUtils.smoothstep(t,0,.095)*(1-THREE.MathUtils.smoothstep(t,.095,.245));
          pt.y-=sweep*r*.84;
          pt.x-=sweep*r*.26;
        }
        if(root){
          const spread=.21*s(PI*t)**2;
          pt.x+=(pt.x-center.x)*spread;
          pt.z+=(pt.z-center.z)*spread;
          pt.y-=(pt.y-center.y)*.44*spread;
        }
        if(sides===44&&i===0)pt.y=Math.min(pt.y,grade(pt)-.07);
        const value=k===sides ? firstValue : (.79+furrow*1.52)*(k<samples ? .88+rnd()*.24 : 1);
        if(!k)firstValue=value;
        let dark=pt.y<.97 ? .66+.34*THREE.MathUtils.smoothstep(pt.y,.39,.97) : 1;
        if(bark){
          // Sky exposure falls in the crotch of a branch. A buttress
          // root was swept in the opposite direction from its toe.
          const crotch=sides===12?1-t:sides===44||leader?1:t;
          dark*=.64+.36*THREE.MathUtils.smoothstep(crotch,0,.24);
        }
        const pigment=street?0x786855:sides<6?0x847c51:root?0x71624e:0x817665;
        const ix=vertex(pt,pigment,value*dark*occlusion,bark?-1-seed-grain*.59:0,bark?seed+k*repeats/sides:0);
        if(sides===44&&i===steps&&!k)trunk={axis,seed,length,index:ix,count:ix+stride,edge:pt.clone().sub(at)};
        if(k===sides){seams.push(ix-sides,ix);continue;}
        const next=k===stride-1 ? ix+1-stride : ix+1;
        if(leader&&i===join){
          // Stitch each pair of bole edges to one edge of the leader.
          const base=trunk.index+2*k;
          indices.push(base,ix,base+1,base+1,ix,next,base+1,next,base+2);
        }else if(i)indices.push(ix-stride,ix,next-stride,next-stride,ix,next);
      }
    }
    if(!street&&sides!==44&&!root){
      // Bough ends are seen from below. Close the cut inside the new
      // growth with end grain, keeping the bark seam out of its fan.
      const first=p.length/3-stride;
      const cap=vertex(axis.at(-1),0x725a40,.67);
      if(bark){
        for(let k=0;k<sides;k++){
          const point=V().fromArray(p,(first+k)*3);
          point.x-=x;
          point.z-=z;
          vertex(point,0x897055,.79);
        }
      }
      const edge=bark?cap+1:first;
      for(let k=0;k<sides;k++)indices.push(edge+(k+1)%sides,edge+k,cap);
    }
    return axis;
  }

  // The street crown is seen at arm's length. Use opposite pairs with
  // successive nodes at right angles. Keep each pair's foot almost fixed
  // in wind and turn its upper surface towards the sky.
  function shoot(axis,light){
    const spin=rnd()*PI,up=V(0,1,0);
    const tangent=axis.at(-1).clone().sub(axis[0]).normalize();
    const side=tangent.clone().cross(up).normalize();
    const cross=side.clone().cross(tangent);
    for(let j=0;j<18;j++){
      const u=(j+.62+.28*rnd())/18;
      const foot=station(axis,u);
      const a=spin+j*PI*.5+u*.6+(rnd()-.5)*.35;
      const spread=side.clone().multiplyScalar(q(a)).addScaledVector(cross,s(a));
      for(const sign of [-1,1]){
        const size=(.087+.017*rnd())*(1-.16*u*u);
        const stem=spread.clone().multiplyScalar(sign).addScaledVector(tangent,.54+u*.52);
        stem.y*=.84;
        stem.normalize();
        const edge=stem.clone().cross(up).normalize().applyAxisAngle(stem,(rnd()-.5)*1.61);
        const tip=foot.clone().addScaledVector(stem,size);
        const mid=foot.clone().lerp(tip,.49);
        mid.y-=.003+.002*rnd();
        const tone=species.olive.leaf[Math.floor(rnd()*5)];
        const w=size*(.122+.042*rnd());
        const flex=.135+.09*rnd();
        const shade=light*(.75+u*.34);
        const k=vertex(foot,tone,shade*.58,.0001,1);
        vertex(mid.clone().addScaledVector(edge,w),tone,shade,.35*flex,1);
        vertex(tip,tone,shade*1.20,flex,1);
        vertex(mid.addScaledVector(edge,-w),tone,shade*.92,.35*flex,1);
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
    }
  }

  const fork=V(.24,1.96,-.24);
  wood([V(0,.31,0),V(-.11,.7,.04),V(-.16,1.04,.015),V(-.08,1.41,-.12),fork,V(.36,2.24,-.17)],.63,.234,44,22);
  branchEnds.push(indices.length);
  for(let i=0;i<9;i++){
    const a=i*2.4;
    const reach=1.19+.20*q(i*4.31), bend=.17*s(i*1.91);
    const toe=V(q(a+bend)*reach,0,s(a+bend)*reach);
    const ridge=V(q(a+bend*.6)*reach*.76,0,s(a+bend*.6)*reach*.76);
    const knee=V(q(a)*.57,0,s(a)*.64);
    toe.y=grade(toe)-.12;
    // Low, winding toes merge gradually with the verge. Alternate the
    // direction of the bend without perturbing the canopy random stream.
    const drift=.094*q(3.6*i+.65);
    ridge.x-=s(a)*drift;
    ridge.z+=q(a)*drift;
    ridge.y=grade(ridge)-.044+.027*s(i);
    knee.y=grade(knee)+.09;
    // Carry the root heel inside the bole. On the street grade the old
    // last ring could end proud of a furrow with the open tube visible.
    const heel=V(q(a)*.065-.145,1.23,s(a)*.065-.053);
    roots.push(wood([toe,ridge,knee,heel],.019,.17,12,9));
  }
  branchEnds.push(indices.length);
  // Preserve the open view to the west wall between the two lower
  // scaffolds. The sanctuary leader leans out over the bed, away from
  // the passage. The street silhouette is fitted to its stalls and goats.
  const forms=sculpt?courtLimbs(trunk.axis):null;
  const tips=street
    ? [[-2,2.92,.33],[1.65,3.1,1.38],[.72,4.4,-.22],[-1.12,3.63,-1.35],[1.8,3.25,-1.46],[-.46,3.13,1.95]]
    : [[-2.04,3.08,.44],[1.35,3.62,1.63],[.99,4.4,-.38],[-1.32,3.81,-1.42],[2.27,3.07,-1.19],[-.82,2.96,1.94]];
  const scaffold=forms?forms.map(form=>form.points.at(-1)):tips.map(p=>V(...p));
  for(const apex of scaffold) {
    const {x:dx,y:dy,z:dz}=apex;
    let limb;
    if(forms){
      const {points,r,leader}=forms[limbs.length];
      limb=wood(points,r,.028,17,30,leader);
    }else{
      const elbow=V(dx*.58+.12,dy*.57+.54,dz*.45);
      if(!street&&dz>1.9)elbow.set(-.19,2.55,.84);
      const start=fork.clone().add(V(0,-rnd()*.47,0));
      limb=wood([start,elbow,V(dx*.82,dy-.52,dz*.89),apex],.22,street ? .045 : .029,17,12,dy===4.4);
    }
    limbs.push(limb);
    branchEnds.push(indices.length);
    for (let j=0;j<8;j++) {
      const a=street?j*2.4:Math.atan2(dz,dx)+(j%2?1:-1)*(.17+1.84*shape());
      const reach=street?1.12:.57+shape()*.76;
      const lift=street?rnd()*1.1-.2:shape()*.98-.26;
      const bud=apex.clone().add(V(q(a)*reach,lift,s(a)*(street?1.05:reach*.94)));
      const at=.47+j*.073;
      let bough;
      if(sculpt){
        bough=wood(sideGrowth(limb,at,bud,a+2.39*j),.051-.0025*j,.006,7,16);
      }else{
        const start=station(limb,at);
        const middle=start.clone().lerp(bud,.55);
        middle.y-=.18;
        const bend=start.clone().lerp(middle,.38);
        const pull=limb.at(-1).clone().sub(limb[0]).normalize();
        bend.addScaledVector(pull,.069+.027*s(a));
        bend.x+=.041*s(a+dy);
        bend.z+=.053*q(a-dx);
        bough=wood([start,bend,middle,bud],street ? .051 : .044,street ? .009 : .006);
      }
      if(street){
        for(let k=0;k<22;k++){
          const t=k*2.4+j;
          const root=station(bough,k<5?1:.68+.32*rnd());
          const d=V(s(t)*.55,rnd()*.86-.39,q(t)*.55);
          d.multiplyScalar(.65+.52*rnd());
          d.y+=.16;
          const tip=root.clone().add(d);
          const axis=wood([root,root.clone().lerp(tip,.4).add(V(0,.067,0)),tip],.009,.002,3,3);
          shoot(axis,THREE.MathUtils.clamp(.57+(tip.y-2.4)*.25,.54,1.23));
        }
      }else crown.fan(bough,bud.clone().sub(apex));
      branchEnds.push(indices.length);
    }
  }
  if(crown){
    if(!compact)for(const limb of limbs){
      crown.inner(limb);
      branchEnds.push(indices.length);
    }
    if(!compact)woundWood({axis:trunk.axis,positions:p,vertex,indices,x,z});
    crown.renew(roots);
    branchEnds.push(indices.length);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(weights,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Duplicate the texture seam only. Keep light continuous around the ring.
  const normal=g.attributes.normal, a=V(), b=V();
  for(let j=0;j<seams.length;j+=2){
    const start=seams[j], end=seams[j+1];
    a.fromBufferAttribute(normal,start).add(b.fromBufferAttribute(normal,end)).normalize();
    normal.setXYZ(start,a.x,a.y,a.z);
    normal.setXYZ(end,a.x,a.y,a.z);
  }
  dressForks(g.attributes,trunk.count,joints);
  const material=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.88});
  material.userData.olive=true;
  const woodMask=uv().y.lessThan(0).select(1,0);
  material.roughnessNode=uv().y.greaterThan(0).and(frontFacing).select(.57,.88);
  const grain = mx_noise_float(positionGeometry.mul(vec3(37,5,36))).mul(.62)
    .add(mx_noise_float(positionGeometry.mul(vec3(123,24,100))).mul(.38));
  material.vertexColors=false;
  material.colorNode=attribute('color','vec3').mul(mix(1,grain.mul(.44).add(1),woodMask));
  const underside=uv().y.greaterThan(0).and(frontFacing.not());
  material.colorNode=mix(material.colorNode,vec3(.39,.43,.34),underside.select(.30,0));
  material.normalNode=bumpMap(grain.mul(woodMask),.007);
  const phase=time.mul(2.6).add(positionLocal.x.mul(2.3)).add(positionLocal.z);
  const gust=sin(phase).mul(.037).add(sin(phase.mul(2.3)).mul(.013));
  const sway=sin(time.mul(1.31).add(positionLocal.x.mul(.51)).add(positionLocal.z.mul(.38)))
    .mul(.021).mul(smoothstep(1.85,4.9,positionLocal.y));
  material.positionNode=positionLocal.add(vec3(1,.46,.35).mul(sway.add(gust.mul(uv().y.max(0)))));
  const tree=new THREE.Mesh(g,material);
  tree.name='Pandroseion:sacred-olive';
  if(crown)tree.userData.oliveGrowth=crown.stats;
  tree.userData.branchEnds=branchEnds;
  // Cover the longest possible wind excursion in all three axes.
  tree.userData.branchTravel=.05*Math.hypot(1,.46,.35)+.002;
  g.computeBoundingSphere();
  g.boundingSphere.radius+=tree.userData.branchTravel;
  tree.userData.noMerge=true;
  tree.userData.castShadow=tree.castShadow=tree.receiveShadow=true;
  return tree;
}

// Transform each root into the street frame before querying the ground.
// The verge drops 31 cm between outer root tips. Its elevation does
// not follow the walking capsule.
export function streetOlive(ground){
  const x=215.74, z=60.39, y=ground(x,z)-.44, yaw=2.48;
  const scale=new THREE.Vector3(.95,1.04,.93);
  const localY=p=>{
    const dx=p.x*scale.x,dz=p.z*scale.z;
    return (ground(x+dx*Math.cos(yaw)+dz*Math.sin(yaw),z-dx*Math.sin(yaw)+dz*Math.cos(yaw))-y)/scale.y;
  };
  const tree=buildOlive(0,0,localY,true);
  tree.position.set(x,y,z);
  tree.rotation.y=yaw;
  tree.scale.copy(scale);
  tree.name='Tripods:street-olive';
  tree.userData.streetDetailMaxDist=142;
  return tree;
}

// Fallen blades gather along the exposed roots and thin out into the
// wheel path. These details share the existing street vegetation draw.
export function oliveBed(batch,tree,ground){
  const rand=mulberry32(5283);
  const {sin,cos,PI}=Math,{x:cx,z:cz}=tree.position;
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const floor=(x,z)=>v(x,ground(x,z),z);
  const pick=palette=>palette[Math.floor(rand()*palette.length)];
  const litter=[0x877454,0xb1915c,0x75573c,0x937036,0xa89669,0x7a7f52];
  const grass=[0x717044,0x9b8f50,0x695f3a,0x898058,0x6b6a3f];
  for(let i=0;i<150;i++){
    const a=2*PI*rand(),r=.47+rand()**2*1.25;
    const t=a+rand()*.9;
    const x=cx+r*cos(a),z=cz+r*sin(a);
    const half=.025+rand()*.022,w=.005+.006*rand();
    const dx=half*sin(t),dz=half*cos(t);
    const start=floor(x-dx,z-dz),end=floor(x+dx,z+dz),mid=floor(x,z);
    // Reject a blade straddling a lip where the road meets exposed soil.
    if(Math.abs(mid.y-.5*(start.y+end.y))>.004)continue;
    start.y+=.001;
    end.y+=.003+rand()*.008;
    const side=v(-cos(t),0,sin(t)).multiplyScalar(w);
    const left=mid.clone().add(side),right=mid.clone().sub(side);
    left.y=ground(left.x,left.z)+.003;
    right.y=ground(right.x,right.z)+.003;
    batch.blade(start,left,end,right,pick(litter),0,0);
  }
  for(let i=0;i<24;i++){
    const angle=i*2.4,r=.48+rand()*.48;
    const x=cx+r*cos(angle),z=cz+r*sin(angle);
    const height=.065+rand()*.14;
    for(let j=0;j<13;j++){
      const a=j*2.4+i,reach=.02+rand()*.13;
      const base=floor(x+.029*cos(a),z+.029*sin(a));
      base.y-=.012;
      const d=v(cos(a)*reach,0,sin(a)*reach);
      const side=v(-sin(a),0,cos(a)).multiplyScalar(.002+rand()*.003);
      const end=base.clone().add(d);
      end.y+=height*(1.1-reach*4)+rand()*.048;
      const elbow=base.clone().lerp(end,.42);
      elbow.y+=.036;
      const tone=pick(grass);
      const l=elbow.clone().add(side),u=elbow.clone().sub(side);
      batch.blade(base.clone().add(side),base.clone().sub(side),u,l,tone,0,.008);
      side.multiplyScalar(.10);
      batch.blade(l,u,end.clone().sub(side),end.add(side),tone,.008,.021);
    }
  }
}

// From the squares below the rock the crown is a few dozen pixels wide. The
// same mesh then draws a second list at the end of its buffers: every ninth
// blade grown to cover for its neighbours, and wood without the finest twigs.
export const OLIVE_NEAR=70;
export function thinFarOlive(tree){
  const g=tree.geometry,{position:p,uv:w}=g.attributes,index=g.index.array,full=index.length,parent=Uint32Array.from({length:p.count},(_,i)=>i);
  const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};
  for(let t=0;t<full;t+=3)for(const k of [1,2]){const a=find(index[t]),b=find(index[t+k]);if(a!==b)parent[b]=a}
  const parts=new Map();
  for(let t=0;t<full;t+=3){const k=find(index[t]);let q=parts.get(k);if(!q)parts.set(k,q=[]);q.push(t)}
  const from=[],place=[],tail=[];let blade=0;
  for(const list of parts.values()){
    const leaf=list.some(t=>w.getY(index[t])>0||w.getY(index[t+1])>0||w.getY(index[t+2])>0);
    if(!leaf){if(list.length>=36)for(const t of list)tail.push(index[t],index[t+1],index[t+2]);continue}
    if(list.length>2||blade++%9)continue;
    const ids=[...new Set(list.flatMap(t=>[index[t],index[t+1],index[t+2]]))],root=ids.reduce((a,b)=>w.getY(b)<w.getY(a)?b:a),first=p.count+from.length;
    for(const i of ids){from.push(i);place.push(...['getX','getY','getZ'].map(f=>p[f](root)+2.9*(p[f](i)-p[f](root))))}
    for(const t of list)for(let k=0;k<3;k++)tail.push(first+ids.indexOf(index[t+k]));
  }
  for(const [name,a] of Object.entries(g.attributes)){
    const n=a.itemSize,out=new a.array.constructor(a.array.length+n*from.length);out.set(a.array);
    from.forEach((i,k)=>{for(let j=0;j<n;j++)out[a.array.length+n*k+j]=name==='position'?place[3*k+j]:a.array[n*i+j]});
    g.setAttribute(name,new THREE.BufferAttribute(out,n,a.normalized));
  }
  const all=new Uint32Array(full+tail.length);all.set(index);all.set(tail,full);
  g.setIndex(new THREE.BufferAttribute(all,1));g.setDrawRange(0,full);
  tree.userData.farOlive={start:full,count:tail.length};
  const at=new THREE.Vector3(),eye=new THREE.Vector3();
  const choose=(camera)=>{
    at.copy(g.boundingSphere.center).applyMatrix4(tree.matrixWorld);eye.setFromMatrixPosition(camera.matrixWorld);
    const far=at.distanceToSquared(eye)>OLIVE_NEAR**2;g.setDrawRange(far?full:0,far?tail.length:full);
  };
  tree.onBeforeRender=(renderer,scene,camera)=>choose(camera);
  // Called with the eye's camera, then the sun's.
  tree.onBeforeShadow=(renderer,object,camera)=>choose(camera);
  return tree;
}

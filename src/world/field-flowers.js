import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {RNG} from '../core/rng.js';

function surface(){
  const positions=[],normals=[],colours=[],indices=[];
  const tint=new Color();
  function vertex(p,n,hex,light=1){
    positions.push(p.x,p.y,p.z);
    normals.push(n.x,n.y,n.z);
    tint.setHex(hex).multiplyScalar(light);
    colours.push(tint.r,tint.g,tint.b);
    return positions.length/3-1;
  }
  function finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new Float32BufferAttribute(normals,3));
    g.setAttribute('color',new Float32BufferAttribute(colours,3));
    g.setIndex(indices);
    g.computeBoundingSphere();
    return g;
  }
  return {vertex,indices,finish};
}

// Two instanced parts share the same stalk endpoints and wind. Apply
// each plant's flower colour only to its petals, keeping green foliage
// and ochre pollen even on the crimson roadside patches.
export function fieldFlowers(){
  const body=surface(),petals=surface(),rng=new RNG('Attic field flowers');
  const tau=2*Math.PI,up=new Vector3(0,1,0);
  const polar=(a,r,y)=>new Vector3(r*Math.cos(a),y,r*Math.sin(a));
  for(let i=0;i<27;i++){
    const a=i*2.4+rng.range(-.24,.24),outer=Math.sqrt(i/27);
    const run=outer*rng.range(.26,.37),rise=rng.range(.49,.68)*(1-.25*outer);
    const root=polar(a,run*.27,-.072);
    const elbow=polar(a+rng.range(-.36,.36),run*.72,rise*.58);
    const tip=polar(a,run,rise);
    const green=rng.pick([0x768141,0x6f8042,0x70773a,0x84904d]);
    let previous;
    for(const [p,r] of [[root,.0049],[elbow,.0039],[tip,.0027]]){
      const ring=[];
      for(let j=0;j<3;j++){
        const n=polar(a+j*tau/3,1,0);
        ring.push(body.vertex(p.clone().addScaledVector(n,r),n,green,.87));
      }
      if(previous)for(let j=0;j<3;j++){
        const k=(j+1)%3;
        body.indices.push(previous[j],ring[j],previous[k],previous[k],ring[j],ring[k]);
      }
      previous=ring;
    }
    for(let j=0;j<5;j++){
      const t=.26+j*.146;
      const p=t<.58?root.clone().lerp(elbow,t/.58):elbow.clone().lerp(tip,(t-.58)/.42);
      const angle=a+j*2.4,len=rng.range(.07,.115)*(1-.43*t);
      const n=polar(angle,.48,.88).normalize();
      const middle=p.clone().add(polar(angle,len*.48,len*.48));
      const w=polar(angle+Math.PI*.5,len*.138,0);
      const k=body.vertex(p,n,green,.73);
      body.vertex(middle.clone().add(w),n,green,1.04);
      body.vertex(middle.sub(w),n,green,.88);
      body.vertex(p.clone().add(polar(angle,len,rng.range(.22,.54)*len)),n,green,1.18);
      body.indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    const n=polar(a+rng.range(-1.6,1.6),rng.range(.12,1.25),1).normalize();
    const u=new Vector3().crossVectors(n,up).normalize(),v=new Vector3().crossVectors(n,u);
    const r=rng.range(.019,.032),tone=rng.range(.78,1.06);
    const point=(angle,width,lift)=>tip.clone().addScaledVector(n,r*lift)
      .addScaledVector(u,r*width*Math.cos(angle)).addScaledVector(v,r*width*Math.sin(angle));
    const centre=body.vertex(point(0,0,.24),n,0xedb34b);
    const calyx=body.vertex(tip,n,green);
    for(let j=0;j<3;j++)body.indices.push(calyx,previous[(j+1)%3],previous[j]);
    const hub=petals.vertex(tip,n,0xb79e74);
    for(let j=0;j<5;j++){
      const b=a+j*tau/5,lift=rng.range(.29,.66);
      body.vertex(point(b,.31,.06),n,0xb6782e);
      const e=calyx+1+j,f=calyx+1+(j+1)%5;
      body.indices.push(centre,e,f,calyx,f,e);
      const k=petals.vertex(point(b-.67,.61,lift*.43),n,0xddcab6,.88*tone);
      petals.vertex(point(b+.67,.61,lift*.43),n,0xddd5c9,tone);
      petals.vertex(point(b-.32,.97,lift),n,0xede8d8,tone);
      petals.vertex(point(b+.32,1,lift),n,0xf5f1dd,tone);
      petals.indices.push(hub,k,k+1,k,k+2,k+1,k+1,k+2,k+3);
    }
  }
  return {stems:body.finish(),petals:petals.finish()};
}

// Rock caper. Arching shoots, alternate blades and solitary axillary
// flowers. Shoots and filaments are sampled for the shared meadow mesh.
export function caperBush(){
  const {vertex,indices,finish}=surface(),rng=new RNG('Attic rock caper');
  const up=new Vector3(0,1,0),tau=2*Math.PI,flowers=[];
  const ray=(a,y=0)=>new Vector3(Math.cos(a),y,Math.sin(a)).normalize();
  const step=(p,d,r)=>p.clone().addScaledVector(d,r);
  const across=(u,v)=>new Vector3().crossVectors(u,v).normalize();

  // Duplicate the exact node positions at seams. This lets branches and
  // organs keep distinct normals without separating in the meadow wind.
  function ring(p,d,u,r,hex,light,sides=3,tilt=0){
    const v=across(d,u),points=[];
    for(let i=0;i<sides;i++){
      const b=tau*i/sides,n=step(u.clone().multiplyScalar(Math.cos(b)),v,Math.sin(b));
      const q=step(p,n,r);
      points.push({p:q,k:vertex(q,step(n,d,tilt).normalize(),hex,light)});
    }
    return points;
  }
  function join(a,b){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      indices.push(a[i].k,a[j].k,b[i].k,b[i].k,a[j].k,b[j].k);
    }
  }
  function pole(p,d,r,hex,top){
    // Split the apex normal across the incident faces. An axial normal
    // on its own grazes long narrow cones under unequal instance scales.
    const axis=d.clone().multiplyScalar(top?1:-1);
    for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length];
      const side=a.p.clone().lerp(b.p,.5).sub(p).projectOnPlane(axis).normalize();
      const k=vertex(p,side.add(axis).normalize(),hex);
      indices.push(k,top?a.k:b.k,top?b.k:a.k);
    }
  }

  // A rounded margin and glaucous cup, opening out around the midline.
  function blade(p,d,n,l,w,hex,petal){
    const side=across(n,d),cup=petal?.37:.28;
    const k=vertex(p,n,petal?0xd4a767:hex,.53);
    const rim=petal?[[.31,.62],[.7,1],[.94,.54]]:[[.26,.75],[.62,.99],[.9,.58]];
    for(const [t,f] of rim){
      for(const s of [-1,1]){
        const h=cup*w*f*f+l*(petal?.24:.08)*t*t+.08*s*t*w;
        const pt=step(step(step(p,d,t*l),side,s*f*w),n,h);
        const norm=step(step(n,side,-2*s*f*cup),d,(petal?-.4:-.2)*t).normalize();
        vertex(pt,norm,hex,.63+.52*t-.082*s);
      }
    }
    vertex(step(step(p,d,l),n,l*(petal?.24:.11)),n,hex,1.18);
    indices.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,
      k+4,k+3,k+5,k+4,k+5,k+6,k+6,k+5,k+7);
  }

  function axil(p,a,open){
    const d=ray(a,rng.range(1.35,2.8)),u=across(d,up);
    const q=step(p,d,open?.061:rng.range(.029,.043));
    const neck=ring(q.clone().lerp(p,open?.1:.39),d,u,open?.002:.0022,0x829241,.94);
    if(open){
      const foot=ring(step(p,d,.006),d,u,.0017,0x845941,.86);
      pole(p,d,foot,0x916249,false);
      join(foot,neck);
    }else pole(p,d,neck,0x916249,false);
    pole(q,d,neck,0x9fa448,true);
    if(open){
      // The long green gynophore outlasts the corolla.
      const axis=d.clone().lerp(up,.31).normalize();
      const r=ring(step(q,axis,.022),axis,u,.0015,0xa6bd59,1);
      pole(q,axis,r,0x839041,false);
      pole(step(q,axis,.047),axis,r,0xc3bc55,true);
      flowers.push([q,axis,u]);
    }else{
      const size=rng.range(.017,.026);
      const base=ring(step(q,d,.31*size),d,u,.38*size,0x6b7a34,.88,4,-.6);
      const top=ring(step(q,d,.71*size),d,u,.33*size,0x8d9d49,1,4,.45);
      pole(q,d,base,0x72853b,false);
      join(base,top);
      pole(step(q,d,size),d,top,0xb08a5d,true);
    }
  }

  function flower(q,axis,u){
    const v=across(axis,u);
    const radial=b=>step(u.clone().multiplyScalar(Math.cos(b)),v,Math.sin(b));
    const spin=rng.range(0,tau);
    for(let i=0;i<4;i++){
      const d=radial(spin+i*tau/4+rng.range(-.15,.15));
      const tilt=i<2?rng.range(.28,.48):rng.range(-.12,.1);
      const n=step(axis,d,-tilt).normalize();
      blade(q,step(d,axis,tilt).normalize(),n,rng.range(.029,.036),.017,i<2?0xfff7ef:0xf4e4df,true);
    }
    // Uneven fountain of filaments, bending outward under darker anthers.
    for(let i=0;i<12;i++){
      const d=radial(spin+i*2.4),side=across(axis,d);
      const r=rng.range(.007,.028),h=rng.range(.034,.045)-.44*r;
      const mid=step(step(q,axis,h*.66),d,r*.33),tip=step(step(q,axis,h),d,r);
      const k=vertex(q,d,0xffedc9);
      for(const s of [-1,1])vertex(step(mid,side,s*.001),d,0xb06aab);
      for(const s of [-1,1])vertex(step(tip,side,s*.00175),d,0x773575);
      indices.push(k,k+2,k+1,k+1,k+2,k+3,k+3,k+2,k+4);
    }
  }

  // Six sprawling stems and a younger central shoot. Taper each tube
  // around its changing tangent, then vary the roll of alternate blades.
  for(let i=0;i<7;i++){
    const a=i*tau/6+rng.range(-.24,.24),bend=rng.range(-.61,.61);
    const h=[.24,.307,.167,.204,.29,.18,.33][i],reach=i===6?.084:.365-.28*h;
    const arc=[2.11,2.26,2.42,2.38,2.28,1.99,1.55][i];
    const path=[new Vector3(0,-.07,0)];
    for(let j=1;j<=7;j++){
      const t=j/7;
      const p=step(new Vector3(),ray(a+t*bend),reach*t*(.66+.34*t));
      p.y=h*Math.sin(arc*t)+.012*t-.018*(1-t);
      path.push(p);
    }
    let u=ray(a+tau/4),prev;
    for(let j=0;j<=7;j++){
      const p=path[j],t=j/7;
      const d=path[Math.min(j+1,7)].clone().sub(path[Math.max(j-1,0)]).normalize();
      u=u.clone().projectOnPlane(d).normalize();
      const r=ring(p,d,u,.0058-.004*t,j<4?0x8f603f:0x8c7c43,.62+.42*t);
      if(prev){
        join(prev,r);
        const base=r[j%2?0:1].p;
        const angle=a+t*bend+(j%2?1:-1)*rng.range(.94,1.58);
        const dir=ray(angle,rng.range(-.22,.66));
        const n=up.clone().projectOnPlane(dir).normalize().applyAxisAngle(dir,rng.range(-.46,.46));
        const l=rng.range(.048,.059)*(j===7?.86:1);
        blade(base,dir,n,l,l*rng.range(.56,.66),rng.pick([0x446e3c,0x547644,0x60864b,0x688445]));
        if(j===5&&(i===0||i%2))axil(base,angle,true);
        if(j===6&&i%2===0)axil(base,angle,false);
      }
      prev=r;
    }
    const tip=path[7].clone().sub(path[6]).normalize();
    indices.push(...prev.map(({p})=>vertex(p,tip,0x8c7c43)));
  }
  // Keep all four corollas in consecutive runs in the same draw.
  const stages=[indices.length];
  for(const args of flowers){flower(...args);stages.push(indices.length)}
  const g=finish();
  g.userData.caperStages=stages;
  return g;
}

// Rhizopoulou et al. observed evening opening and morning petal loss
// in Athens. These staggered cutoffs approximate that cycle in solar
// time. Reverse scrubbing uses the same branches, even across midnight.
export function caperBloom(geometry,sun){
  const height=sun.x>0?.48:.29;
  const stages=geometry.userData.caperStages;
  const open=Math.max(0,Math.min(stages.length-1,Math.ceil((height-sun.y)/.065)));
  geometry.setDrawRange(0,stages[open]);
}

import {declareRole} from '../core/roles.js';
import {offeringWater,offerings} from './offerings.js';
import {species} from '../plants/species.js';
import {surfaceRelief} from '../materials/relief.js';
import {sheetTier} from './surface-tier.js';
// Small botanical details are built once and stay together in a single
// indexed draw. The stems bend in the breeze. Cut petals remain on the boards.
import * as T from 'three/webgpu';
import { attribute, mx_noise_float, positionGeometry, sin, time, vec3, mix, smoothstep, float, abs, fwidth } from 'three/tsl';

const {cos:c,sin:s,PI}=Math, tau=2*PI;
const v=(x,y,z)=>new T.Vector3(x,y,z), color=hex=>new T.Color(hex);
const up=v(0,1,0);

// Triangular close packing, one layer resting in the hollows of the last.
export function pomegranatePile(){
  const fruit=[], spacing=.078;
  for(let k=0;k<3;k++){
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
      const x=spacing*(i+j*.5+(k===1?.5:0));
      const z=spacing*(j+(k===1?1/3:0))*Math.sqrt(.75);
      if(Math.hypot(x,z)>[.16,.129,.085][k]) continue;
      const q=fruit.length*2.4;
      fruit.push({x,y:.185+spacing*Math.sqrt(2/3)*k,z,radius:.038+.0015*c(q*1.42),q});
    }
  }
  return fruit;
}

export function gardenMesh(tableY,groundY) {
  return plants(tableY,groundY,null);
}

export function votiveCuttings(floor,positions=offerings) {
  const stems=[0,5].map(i=>{
    // Position-only layouts retain the foot profile of the vessel at this slot.
    const [x,z,h,turn,form=offerings[i][4]]=positions[i];
    return offeringWater(floor,[x,z,h,turn,form]);
  });
  return plants(0,0,stems);
}

function plants(tableY,groundY,stems) {
  let seed=406;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const coords=[],pigments=[],wind=[],indices=[],tissue=[],blades=[],sheets=[];
  function point(p,col,amplitude=0,phase=0,transmission=0,across=0,along=0){
    coords.push(p.x,p.y,p.z);
    pigments.push(col.r,col.g,col.b);
    wind.push(phase,amplitude);
    if(!stems){
      tissue.push(transmission);
      blades.push(across,along);
    }
  }
  // Sample a ruled or parametric surface. Smooth normals connect cells
  // within the same petal. Distinct petals never share an edge.
  function grid(rows,cols,sample,closed=false,reverse=false) {
    sheets.push({start:indices.length,rows,cols,wrap:closed,flip:reverse});
    const first=coords.length/3, width=cols+(closed?0:1);
    for(let i=0;i<=rows;i++)for(let j=0;j<width;j++){
      sample(i/rows,j/cols,i,j);
      if(i===rows||j===cols)continue;
      const a=first+i*width+j,b=first+i*width+(j+1)%width;
      if(reverse)indices.push(a,a+width,b,b,a+width,b+width);
      else indices.push(a,b,a+width,b,b+width,a+width);
    }
  }

  function fruit({x,y,z,radius:r,q}){
    const seed=v(222.862+x,tableY+y,59.97+z);
    const axis=v(s(q)*.85,c(3.71*q),c(q)).normalize();
    const side=axis.clone().cross(up).normalize(), other=axis.clone().cross(side);
    const red=color(species.pomegranate.rind[Math.floor(rand()*4)]);
    const yellow=color(species.pomegranate.flush);
    const angle=rand()*tau;
    // Slightly faceted rind and a dimple where the calyx meets the skin.
    grid(14,20,(t,u)=>{
      const a=tau*u, h=PI*(t-.5);
      const rad=r*c(h)*(1+.036*s(5*a+q)*c(h)+.016*s(3*a+h));
      const height=r*(.95*s(h)-.071*s(h)**15);
      const p=seed.clone().addScaledVector(axis,height).addScaledVector(side,rad*c(a)).addScaledVector(other,rad*s(a));
      const flush=.5+.42*s(a-angle)*c(h)+.19*s(h*2+q)+.12*rand();
      const occlusion=T.MathUtils.smoothstep(p.y-tableY,.175,.34);
      point(p,red.clone().lerp(yellow,.62*Math.max(0,flush)**3).multiplyScalar((.46+.54*occlusion)*(.91+.155*rand())),0,-1);
    },true);
    const crown=seed.clone().addScaledVector(axis,.84*r);
    for(let j=0;j<5;j++){
      const a=j*tau/5, end=.009+rand()*.005;
      grid(2,2,(t,u)=>{
        const b=a+(u-.5)*1.3*(1-.96*t);
        const rad=.006+t*t*.005;
        const p=crown.clone().addScaledVector(side,rad*c(b)).addScaledVector(other,rad*s(b)).addScaledVector(axis,t*end);
        point(p,color(species.pomegranate.crown).lerp(color(0xc58a4a),t*.72));
      });
    }
  }
  if(!stems)for(const item of pomegranatePile())fruit(item);

  function bloom(root,axis,size,kind,phase,amplitude,loose=false) {
    const side=axis.clone().cross(v(1,0,0)).normalize();
    const right=axis.clone().cross(side);
    const family=[
      [0x60111c,0xe1321b,0xf5643c,5],
      [0xd6a347,0xf8edca,0xfff9e7,12],
      [0x442856,0x7f5ca5,0xd2a4de,7],
      [0xa6310d,0xef8120,0xfbd158,9],
    ][kind];
    const [throat,pigment,tip,count]=family;
    const cup=loose?.08:.12+.45*rand();
    for(let k=0;k<(loose?1:count);k++){
      const a=phase+(k+.19*rand())*tau/count;
      const radial=side.clone().multiplyScalar(c(a)).addScaledVector(right,s(a));
      const tangent=right.clone().multiplyScalar(c(a)).addScaledVector(side,-s(a));
      const length=size*(.83+.3*rand()),width=length*(kind===0?.71:kind===2?.46:.235);
      const rise=cup*(.69+rand()*.66),tilt=loose?0:rand()*.27-.14;
      grid(5,kind===0?6:4,(t,u)=>{
        const w=2*u-1, span=Math.sqrt(.035+s(PI*t*.92))*width*w;
        const r=length*(.067+.94*t-(kind===0?.079:.12)*t*t*w*w);
        const scallop=.019*s(w*9+phase)*s(a+w*4)*t**4;
        const pleat=.04*s(w*8+a)*t*t+.075*w*w+.03*s(4*t+phase)*w+scallop;
        const y=length*(t*t*rise+pleat+tilt*t-.075*s(PI*t));
        const p=root.clone().addScaledVector(radial,r).addScaledVector(tangent,span).addScaledVector(axis,loose?Math.max(.0001,y):y);
        const tint=color(throat).lerp(color(pigment),T.MathUtils.smoothstep(t,0,.54));
        tint.lerp(color(tip),t*t*(.23+.35*rand())).multiplyScalar(.78+.21*rand()+.09*c(w*14));
        // The thickened root absorbs more than the blade near the edge.
        const thin=(kind===1?.34:kind===2?.24:.29)*(.55+.45*t);
        if(kind===0){
          // Dark basal spots, slightly unequal on the overlapping petals.
          const root=T.MathUtils.smoothstep(t+.14*w*w+.038*c(11*w+a),.13,.46);
          tint.lerp(color(0x2e1022),.94*(1-root));
          tint.multiplyScalar(.89+.078*s(phase+a)+.08*s(4*t+2*a));
        }
        point(p,tint,amplitude,phase,thin,w,t);
      },false,true);
    }
    if(loose)return;
    const radius=size*(kind===1?.221:.175);
    if(stems){
      // A green cup wraps the back of each flower where the angled
      // corolla meets its stalk, visible when looking down at the urn.
      grid(4,8,(t,u)=>{
        const a=tau*u, r=radius*(.34+.93*s(t*1.96));
        const p=root.clone().addScaledVector(side,r*c(a)).addScaledVector(right,r*s(a))
          .addScaledVector(axis,radius*(t-1)*1.14);
        point(p,color(0x43502c).multiplyScalar(.77+.31*t),amplitude,phase);
      },true);
    }
    grid(3,12,(t,u)=>{
      const a=tau*u, r=radius*(1-.955*t*t);
      const p=root.clone().addScaledVector(side,r*c(a)).addScaledVector(right,r*s(a)).addScaledVector(axis,radius*(.25+.92*t+.16*rand()));
      point(p,color(kind===0?0x32181e:0xbf6412).lerp(color(kind===0?0x82482b:0xffce3f),rand()*.88),amplitude,phase);
    },true);
    for(let j=0;j<12;j++){
      const angle=tau*j/12;
      const p=root.clone().addScaledVector(side,radius*c(angle)).addScaledVector(right,radius*s(angle));
      const end=p.clone().addScaledVector(axis,radius*(.79+.56*rand()));
      grid(2,3,(t,u)=>{
        const r=radius*(t===.5?.16:.069);
        const loc=p.clone().lerp(end,t).addScaledVector(side,r*c(tau*u)).addScaledVector(right,r*s(tau*u));
        point(loc,color(t===0?0x5d3821:kind===0?0xba863d:0xffb51c),amplitude,phase);
      },true);
    }
  }

  function bundle(x,y,z,n,spread){
    for(let j=0;j<n;j++) {
      const q=j*2.39996+rand()*.23,phase=q%tau;
      const reach=Math.sqrt((j+.5)/n);
      const base=v(x+spread*s(q)*.27*reach,y,z+spread*c(q)*.27*reach);
      const height=.255+.106*rand()-.139*reach*reach;
      const top=base.clone().add(v(s(q)*reach*spread*.76,height,c(q)*reach*spread*.76));
      const line=top.clone().sub(base).normalize();
      const lean=v(c(q),0,-s(q)),normal=line.clone().cross(lean);
      const bow=rand()*.043-.021;
      const stem=t=>base.clone().lerp(top,t).addScaledVector(lean,s(t*PI)*bow);
      const amp=.008+rand()*.008;
      const dark=color(0x223414),light=color(j%2?0x81903d:0x66823b);
      grid(5,5,(t,u)=>{
        const r=.00172-.00066*t;
        point(stem(t).addScaledVector(lean,r*c(u*tau)).addScaledVector(normal,r*s(u*tau)),
          dark.clone().lerp(light,t*.8),amp*t*t,phase);
      },true);
      for(let k=0;k<4;k++){
        const a=q+k*2.39,h=.073+k*.137+.065*rand();
        const direction=v(s(a),0,c(a)),across=v(c(a),0,-s(a));
        const len=.039+.059*rand(),width=len*(.093+.128*rand());
        grid(5,4,(t,u)=>{
          const w=u*2-1;
          const p=stem(h).addScaledVector(direction,len*t).addScaledVector(across,width*w*(s(t*PI)**.77+.007));
          p.y+=len*(.84*t-.78*t*t+.12*s(PI*t)+.065*w*w+.072*w*s(PI*t+a));
          const tint=dark.clone().lerp(light,(.24+.61*t)*(.78+.21*rand()));
          if(u===.5)tint.lerp(color(0x879647),.28);
          point(p,tint,amp*(h*h+.15*t),phase,u===.5?.105:.21,4+w,t);
        },false,true);
      }
      const axis=line.clone().add(v(.57*rand()-.36,.27*rand()-.21,.75*rand()-.18)).normalize();
      const kind=[0,1,1,2,0,1,2,3,0,1,1,2,0][j%13];
      bloom(top,axis,(kind===0?.029:.018)+rand()*.014,kind,phase,amp);
    }
  }
  function cutting({level,center,boundary},spread,branches,flowering) {
    const v0=level.clone().addScaledVector(up,.054),y=v0.y;
    const leafDark=color(0x182719),leafSun=color(0x828648);
    // The water surface sits below the throat and the lower ends of the
    // stems sit several centimetres below it. The opening stays visible.
    const fill=flowering?.158:.075;
    // A continuous, level surface with a fine raised edge at the clay.
    // Negative phase marks its stationary, glossier vertices in this batch.
    const n=boundary.length,base=coords.length/3;
    point(center,color(0x372d22),0,-1);
    for(let i=0;i<n;i++){
      const inner=base+1+i,next=base+1+(i+1)%n;
      const p=center.clone().lerp(boundary[i],.963);
      p.y=center.y;
      point(p,color(0x251f19),0,-1);
      indices.push(base,inner,next,inner,inner+n,next,next,inner+n,next+n);
    }
    for(const p of boundary)point(p,color(0x171511),0,-1);
    for(let i=0;i<branches;i++){
      const phi=i*2.39996+rand()*.22;
      const lateral=v(c(phi),0,-s(phi));
      const out=v(s(phi),0,c(phi));
      const reach=Math.sqrt((i+.5)/branches);
      const height=spread*(1.19+.53*rand()-.69*reach*reach);
      const foot=v0.clone().addScaledVector(out,fill*.33*reach);
      foot.y-=.102;
      const sway=.005+.006*rand(),phase=phi%tau;
      const stem=t=>foot.clone().addScaledVector(up,(.102+height)*t+.037*s(t*PI))
        .addScaledVector(out,reach*spread*(.4*t+.65*t*t))
        .addScaledVector(lateral,.025*t*s(4*t+phi));
      grid(10,6,(t,u)=>{
        // Keep the projecting stalk legible edge-on against the pale
        // stone. Thicken its neck slightly where it enters the flower.
        const rad=flowering?.0038-.0012*t+.00069*t**8:.0028-.00116*t;
        const p=stem(t).addScaledVector(lateral,rad*c(tau*u)).addScaledVector(out,rad*s(tau*u));
        point(p,color(0x544327).lerp(color(0x858841),t),sway*t*t,phase);
      },true);
      // Paired blades alternate along the shoot. A ridge divides the
      // glossy upper surface, and outer tips droop under their own weight.
      const pairs=flowering?4:6;
      for(let j=0;j<pairs;j++){
        const t=(flowering?.41:.54)+j*(flowering?.119:.085);
        const level=(stem(t).y-y)/height;
        if(level<.03)continue;
        for(const dir of [-1,1]){
          const a=phi+j*1.61+(dir<0?PI:0)+.24*rand();
          const along=v(s(a),0,c(a)),cross=v(c(a),0,-s(a));
          const len=(.041+.039*rand())*(1.15-.33*level);
          const width=len*(.126+.056*rand()),arch=.18+.36*rand(),sag=.21+.28*rand();
          const root=stem(t);
          const tint=leafDark.clone().lerp(leafSun,.15+.37*level+.22*rand());
          grid(6,4,(h,u)=>{
            const w=u*2-1;
            const p=root.clone().addScaledVector(along,len*h)
              .addScaledVector(cross,width*(w*(.008+s(h*PI)**.85)+.27*s(h*PI)));
            p.y+=len*(arch*h-sag*h*h+.12*s(h*PI)+.108*w*s(h*PI+a)*h+.041*Math.abs(w));
            const col=tint.clone().multiplyScalar(.77+.26*h+.19*rand());
            if(u===.5)col.lerp(color(0xb1ac66),.12);
            point(p,col,sway*(t*t+.18*h),phase);
          },false,true);
        }
      }
      if(flowering){
        const axis=up.clone().addScaledVector(out,.38+reach*.94).addScaledVector(lateral,.28*rand()).normalize();
        const kind=[0,1,0,0,1,3,0,1][i%8];
        bloom(stem(1),axis,(kind===0?.034:.017)+.012*rand(),kind,phase,sway);
      }else{
        // Small, uneven groups of ripening berries at the leaf axils.
        for(let j=0;j<3;j++){
          const t=.68+.098*j;
          const p=stem(t).addScaledVector(lateral,j%2?.004:-.004);
          const col=color(rand()<.72?0x493945:0x798443);
          grid(4,6,(f,u)=>{
            const angle=(f-.5)*PI,r=.0045*c(angle);
            point(p.clone().add(v(c(u*tau)*r,.006*s(angle),s(u*tau)*r)),col,sway*t*t,phase);
          },true);
        }
      }
    }
  }

  if(stems) {
    cutting(stems[0],.163,9,false);
    cutting(stems[1],.247,15,true);
  }else{
    bundle(222.421,tableY+.144,59.97,43,.213);
    bundle(221.65,groundY+.469,59.81,26,.165);
    for(const [x,z,kind,angle] of [[222.24,60.16,0,1.52],[222.18,60.131,1,3.6],[222.28,60.188,2,3.1],
      [222.04,60.169,0,2.67],[222.59,60.14,1,.37],[222.603,60.161,1,.8],[221.868,59.905,1,1.57]]){
      bloom(v(x,tableY+.0005,z),up,.025,kind,angle,0,true);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(wind,2));
  if(!stems){
    geo.setAttribute('tissue',new T.Float32BufferAttribute(tissue,1));
    geo.setAttribute('blade',new T.Float32BufferAttribute(blades,2));
  }
  geo.setIndex(indices);
  sheetTier(geo,sheets);
  geo.computeVertexNormals();
  const mat=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide});
  const sway=attribute('uv','vec2');
  const breeze=sin(time.mul(1.3).add(sway.x)).mul(.42).add(sin(time.mul(2.2)).mul(.58));
  mat.positionNode=positionGeometry.add(vec3(.42,.12,1).mul(breeze.mul(sway.y)));
  const pores=mx_noise_float(positionGeometry.mul(510));
  // Negative phase marks stationary surfaces in each draw. Still water
  // picks up the sky at grazing angles. Only fruit has a pitted rind.
  const still=float(1).sub(smoothstep(-.96,-.03,sway.x));
  let relief=pores;
  if(stems){
    mat.roughnessNode=mix(float(.76),float(.13),still);
    relief=pores.mul(still.oneMinus());
  }else{
    const spots=mx_noise_float(positionGeometry.mul(139));
    mat.roughnessNode=mix(float(.76),spots.mul(.119).add(.385),still);
    const freckles=smoothstep(.33,.54,pores).mul(still);
    mat.colorNode=vec3(1).sub(vec3(.32,.48,.53).mul(freckles));
    // Local coordinates follow the bending blade. Petal folds radiate
    // from the throat. A leaf branches out from a raised central rib.
    const blade=attribute('blade','vec2');
    const leaf=smoothstep(1.5,2.5,blade.x),w=blade.x.sub(leaf.mul(4)),t=blade.y;
    const phase=t.mul(5).add(sway.x);
    const fan=w.mul(18).add(sin(phase.add(w.mul(4))).mul(.9));
    const vein=t.mul(33).sub(abs(w).mul(5)).add(sway.x);
    // Suppress frequencies finer than two samples per cycle.
    const band=x=>smoothstep(.6,3.1,fwidth(x)).oneMinus();
    const groove=sin(fan).mul(band(fan)).mul(.74)
      .add(sin(fan.mul(2.7)).mul(band(fan.mul(2.7))).mul(.26));
    const rib=smoothstep(.026,.095,abs(w)).oneMinus().mul(smoothstep(.04,.3,fwidth(w)).oneMinus());
    const veins=sin(vein).mul(band(vein)).mul(.52).add(rib);
    const pattern=mix(groove,veins,leaf).mul(smoothstep(.01,.09,attribute('tissue','float')));
    relief=pores.add(pattern.mul(1.35));
    mat.colorNode=mat.colorNode.mul(vec3(1).add(vec3(.13,.104,.089).mul(pattern)));
  }
  mat.normalNode=surfaceRelief(relief,.000091,.21);
  const mesh=new T.Mesh(geo,mat);
  mesh.name=stems?'Tripods:votive-cuttings':'Tripods:market-garden';
  declareRole(mesh,{thin:125,look:stems?'cuttings':'garden'});
  mesh.userData.noMerge=true;
  mesh.userData.streetDetailMaxDist=65;
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

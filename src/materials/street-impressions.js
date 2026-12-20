// A rolling field of impressions in compacted earth. Both channels are
// scalar distances, not baked colours or lighting. Scuffs press soil in
// (red) and leave ridges and loose windrows (green), so a print catches
// the sun on opposite edges at sunrise and sunset.
import {DataTexture,RGFormat,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';
import {RNG} from '../core/rng.js';

const width=1024,height=2048,ppm=80;
const span=width/ppm,length=height/ppm;
export function streetImpressions(seed=406){
  const data=new Uint8Array(width*height*2),rng=new RNG(seed);
  // Wrap splats, including their spoils, at the exact map boundary.
  function press(x,z,rx,rz,turn,load,lip=.28){
    const c=Math.cos(turn),s=Math.sin(turn);
    x=x*ppm-.5;z=z*ppm-.5;rx*=ppm;rz*=ppm;
    const w=1.24*(Math.abs(c*rx)+Math.abs(s*rz)),h=1.24*(Math.abs(s*rx)+Math.abs(c*rz));
    for(let j=Math.ceil(z-h);j<=z+h;j++)for(let i=Math.ceil(x-w);i<=x+w;i++){
      const u=((i-x)*c-(j-z)*s)/rx,v=((j-z)*c+(i-x)*s)/rz;
      const d=u*u+v*v;
      if(d>1.5)continue;
      const k=2*((j&(height-1))*width+(i&(width-1)));
      const grain=.74+.26*rng.random();
      const inner=Math.min(1,Math.max(0,(1-d)*1.87));
      const rim=Math.max(0,1-Math.abs(d-.97)*2.1);
      data[k]=Math.max(data[k],Math.round(255*load*inner*grain));
      data[k+1]=Math.max(data[k+1],Math.round(255*lip*rim*grain));
    }
  }
  // Each trail has a stride, direction and pace. A walking sole leaves
  // separate pressure under the heel and ball, with drag off the toe.
  for(let i=0;i<28;i++){
    const dir=rng.sign(),stride=rng.range(.53,.80),scale=rng.range(.78,1.13);
    const x0=rng.range(-span/2,span/2),z0=rng.range(0,length);
    const a=rng.range(-.32,.32),drift=rng.range(-.36,.36);
    const n=rng.int(6,19);
    for(let j=0;j<n;j++){
      if(rng.chance(.24))continue;
      const side=j%2?1:-1,step=stride*j;
      const theta=a+.45*drift*Math.cos(.45*step);
      const x=x0+step*Math.sin(a)+drift*Math.sin(step*.45)+side*.095;
      const z=z0+step*Math.cos(a)+rng.gauss(0,.034);
      const yaw=theta+side*.095+rng.gauss(0,.045),size=scale*rng.range(.92,1.07);
      const load=rng.range(.3,.95);
      function mark(dx,dz,w,l,p){
        dx*=size*dir;dz*=size*dir;
        press(x+dx*Math.cos(yaw)+dz*Math.sin(yaw),z+dz*Math.cos(yaw)-dx*Math.sin(yaw),
          w*size,l*size,yaw,p*load,.29*load);
      }
      mark(.002,-.076,.038,.052,.93);
      mark(side*.017,-.007,.026,.059,.47);
      mark(0,.057,.053,.066,1);
      if(rng.chance(.54))mark(-side*.011,.129,.028,.069,.26);
    }
  }
  // Interrupted scrapes from dragging crates, and fans of coarse sweepings.
  for(let i=0;i<75;i++){
    const x=rng.range(-span/2,span/2),z=rng.range(0,length),a=rng.range(-1.35,1.35);
    for(let j=0;j<4;j++)press(x+rng.gauss(0,.09),z+rng.gauss(0,.09),rng.range(.012,.067),
      rng.range(.09,.45),a+rng.gauss(0,.038),rng.range(.08,.35),rng.range(.03,.26));
  }
  for(let i=0;i<280;i++){
    const x=rng.range(-span/2,span/2),z=rng.range(0,length);
    for(let j=0;j<18;j++){
      const u=x+rng.gauss(0,.21),v=z+rng.gauss(0,.39),r=rng.range(.012,.053);
      press(u,v,r,r*rng.range(.61,1.19),rng.range(-2,2),.08,rng.range(.23,.89));
    }
  }
  const map=new DataTexture(data,width,height,RGFormat);
  map.name='Attica · compacted soil and displaced grit';
  map.wrapS=map.wrapT=RepeatWrapping;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

export const impressions=/* glsl */`
  // On streets the chart follows the road in metres, not fractions
  // of the ribbon. At intersections and markets use the city grid.
  #ifdef AF_GRAVEL
    vec2 lane=mat2(.82,.5724,-.5724,.82)*p;
  #else
    vec2 lane=vAfLocal.xy;
  #endif
  vec2 trail=lane+vec2(.22*wash+.065*dust,.46*drift+.21*wash);
  vec2 sole=texture2D(afFootfall,trail/vec2(${span},${length})).rg;
  float dustBed=smoothstep(-.61,.26,dust+.56*drift+.20*spill-.22*pebble);
  float printDepth=sole.r*(.35+.65*dustBed)*(.76+.24*path)*(1.-.58*polish);
  float banked=sole.g*(.56+.44*margin)*(1.-.45*wear);
  // Narrow side paths need an identifiable line of wear even on
  // streets with no carts. Dust blows across it instead of tracing the
  // exact centre or painting a second pair of wheel marks.
  #ifndef AF_GRAVEL
    float walkingLine=abs(lane.x+.52*drift+.41*wash+.30*dust);
    float stream=(1.-smoothstep(.43,1.44,walkingLine))*clamp(.69+.66*drift+.34*stones,.0,1.);
    float runout=smoothstep(.58,.95,edge+.145*stones);
    float washout=runout*clamp(.47+.81*dust+.94*drift+.54*stones,0.,1.);
    float sandLip=runout*smoothstep(.02,.46,.24*stones+.47*dust-.28*drift);
    height+=.014*sandLip+.008*washout-.018*stream-.006*wear;
    diffuseColor.rgb*=1.-.18*stream-.26*washout+.21*sandLip;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.123,.048)*(.95+.52*wash),.31*washout*(1.-wear));
  #endif
  float tread=clamp(.58*wear+.64*printDepth+.37*polish,0.,1.);
  // Wipe the fine pebble glints off compacted lines. The surrounding
  // loose earth, cracks and pressure ridges keep their own specularity.
  float burnish=clamp(.64*tread+.38*polish+.12*hollow,0.,.85);
  vec3 earthTone=mix(vec3(.282,.179,.099),vec3(.414,.311,.195),.53+.63*wash);
  diffuseColor.rgb=mix(diffuseColor.rgb,earthTone*(1.-.4*wet),.56*burnish);
  diffuseColor.rgb*=1.-(.44+.18*wet)*printDepth+.31*banked-.19*rut;
  roughnessFactor=clamp(roughnessFactor-.092*printDepth-.044*burnish+.064*banked,.18,1.);
  height+=.007*banked-.0065*printDepth;
  scan*=1.-.56*burnish;
`;

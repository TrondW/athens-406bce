// Blue and alpha share a texture and mip chain with the two footfall
// channels. They use their own UVs. Blue holds the density of creeping
// ground cover, alpha the relief of individual leaves and seed stalks.
import {RGBAFormat} from 'three';
import {mulberry32} from '../core/rng.js';

export function withMeadow(map){
  const {width:w,height:h,data}=map.image;
  const out=new Uint8Array(w*h*4),random=mulberry32(892406);
  for(let k=0;k<data.length;k+=2){
    out[k*2]=data[k];
    out[k*2+1]=data[k+1];
  }
  // Wrap both tips and roots at the edge of the periodic plot. Work in
  // texels (4 mm) to keep the strokes sharp under the mip filter.
  for(let tuft=0;tuft<8700;tuft++){
    const x=random()*w,z=random()*h,bearing=random()*6.283;
    const wide=random()<.24,light=.36+random()*.64;
    const size=.55+random()*.83;
    for(let i=0;i<11;i++){
      const a=bearing+i*2.4+random()*.62,c=Math.cos(a),s=Math.sin(a);
      const length=(wide?7:12)*size*(.52+random());
      const radius=(wide?2.35:1.02)*(.58+random()*.64);
      const offset=random()*8,bow=(random()-.5)*length*.47;
      const strength=light*(.52+.48*random());
      for(let j=0;j<=length;j++){
        const t=j/length,u=j+offset,v=bow*t*(1-t)*4;
        const px=x+c*u-s*v,pz=z+s*u+c*v;
        const r=radius*(wide?4*t*(1-t):1.-.85*t)+.56;
        const gain=strength*(.44+.56*t);
        for(let k=Math.ceil(-r);k<=r;k++){
          const m=Math.floor(px-s*k),n=Math.floor(pz+c*k);
          const key=((m&(w-1))+w*(n&(h-1)))*4;
          const rib=1-Math.abs(k)/r;
          out[key+2]=Math.max(out[key+2],(107+148*rib)*light);
          out[key+3]=Math.max(out[key+3],(96+159*rib)*gain);
        }
      }
    }
  }
  map.image.data=out;
  map.format=RGBAFormat;
  map.name='Attica · sandal prints, grit, creeping herbs and grass';
  map.needsUpdate=true;
  return map;
}

// The worker samples the same two waves over the alluvial plain. In
// town, small pockets of growth follow the damp outer lip of a footing.
// Trampling and settlements take precedence over both.
export const meadowSurface=/* glsl */`
  float pasture=.5+.31*sin(.19*p.x+.29*p.y+1.42*sin(.32*p.y))+.19*sin(.72*p.y-.45*p.x);
  float lee=smoothstep(.018,.29,chart.r)*(1.-smoothstep(.69,.98,chart.r));
  float shelter=lee*(.52+.48*runoff);
  float swale=.5+.31*sin(.052*p.y-.074*p.x+1.9*seam)+.19*sin(.132*p.x+.075*p.y+.91*tuft);
  // The lee mask comes from planted crowns and actual building edges.
  // Retain green ground in their shade when the exposed grass cures.
  float allotment=.44*pasture+.16*bank+.29*(1.-parched)+(.31+.19*town)*shelter+.36*(swale-.38);
  // Dusty ceremonial courts stay predominantly bare even where the plan
  // has no road stamp. A ragged fringe survives alongside their walls.
  float yard=1.-smoothstep(.69,1.08,min(length((p+vec2(356.,386.))/vec2(86.,94.)),
                                        length((p+vec2(35.,15.))/vec2(182.,102.))));
  yard=max(yard,1.-smoothstep(.55,1.04,min(length((p+vec2(639.,7.))/vec2(58.,50.)),
                                         length((p-vec2(98.,125.))/vec2(46.,58.)))));
  // Both places have a chart of what is walked and what is left alone.
  yard=mix(yard,1.-zone.r,civic);
  vec2 clover=texture2D(arFootfall,mat2(.8,.6,-.6,.8)*p/vec2(6.144,12.288)).ba;
  float grassy=smoothstep(.31,.71,allotment-.18*town+.62*zone.r+.43*patchTone+.18*chips+.153*clover.r);
  float growing=(1.-smoothstep(.025,.45,walked))*(1.-.97*yard)*(1.-cliff)*smoothstep(.5,2.6,pos.y);
  float turf=grassy*growing;
  float newLeaf=clamp(1.14*allotment+.18*lee-.17*parched,.0,1.);
  vec3 herbs=mix(vec3(.204,.178,.044),vec3(.052,.126,.021)+vec3(.0,.043,.011)*shelter,newLeaf);
  // Open civic ground gets no water in August. Only shade keeps it green.
  herbs=mix(herbs,mix(vec3(.335,.262,.128),vec3(.19,.182,.077),.35*newLeaf+.55*lee),.86*civic);
  float litter=clamp(.52+.4*soil.g+.28*clover.r+.53*clover.g+.45*patchTone,.42,1.55);
  land=mix(land,herbs*litter,turf*(.73+.26*clover.r)*(1.-.34*civic));
  slopeDetail*=1.-.61*turf;
  // Filter the blade height before it becomes a one-pixel normal.
  float matRelief=turf*((.0031*clover.g+.0014*clover.r)*fine+.004*patchTone);
`;

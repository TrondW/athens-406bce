// Store the plan in absolute metres, like the streamed strips of stubble.
// Mips replace the stalks with their average cover at grazing distances.
import {DataTexture,RGFormat,RGBAFormat,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {fieldLayout} from './basin-fields.js';
import {getCoreGrid} from './athens_heightfield.js';
import {drawCivicCharts} from './civic-ground.js';
import {drawGreen} from './green-ground.js';

export const coverSpan=8192;
export function fieldCover(){
  const size=getCoreGrid().data?2048:1;
  const data=new Uint8Array(size*size*2);
  const scale=coverSpan/size,offset=coverSpan*.5;
  const count=Math.floor(offset/52);
  if(size>1)for(let i=-count;i<count;i++)for(let j=-count;j<count;j++){
    const plot=fieldLayout(i,j);
    if(!plot)continue;
    const {x,z,tx,tz,bend,tilt,half,breadth,side,wild,start}=plot;
    const ix=Math.floor((x+offset)/scale),iz=Math.floor((z+offset)/scale);
    // The outer, worked earth extends a few metres beyond the grain.
    // Store fallow and standing grain separately. Soil shows through
    // inside the irregular bite cut out by the harvest.
    for(let v=iz-7;v<=iz+7;v++)for(let u=ix-7;u<=ix+7;u++){
      const dx=(u+.5)*scale-offset-x,dz=(v+.5)*scale-offset-z;
      const a=dx*tx+dz*tz;
      const end=Math.abs(a)-half;
      if(end>7)continue;
      const d=side*(dz*tx-dx*tz)-bend*(a/half)**2-a*tilt;
      const edge=Math.abs(d)-breadth;
      if(edge>7)continue;
      const k=(v*size+u)*2;
      const rim=Math.max(end,edge);
      const planted=Math.max(rim,Math.min(start+.16*d-a,d+breadth-2));
      const cut=Math.min(1,Math.max(0,.55-.24*planted));
      const root=Math.min(1,Math.max(0,.9-.14*rim));
      data[k]=Math.max(data[k],Math.round(root*(wild?152:245)));
      data[k+1]=Math.max(data[k+1],Math.round(cut*(wild?0:255)));
    }
  }
  const map=new DataTexture(data,size,size,RGFormat);
  map.generateMipmaps=true;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// Both maps stay fixed during play. Store the finer, smaller camp
// contact chart in the spare two channels without resampling it.
// This frees a texture unit for the moving grass contact map. The Agora
// and summit charts sit in the empty texels below the camp.
export function fieldAtlas(camp){
  const fields=fieldCover(),{data, width}=fields.image;
  const {width:w,height:h,data:pixels}=camp.image;
  const n=Math.max(width,w,h);
  const atlas=new Uint8Array(4*n*n);
  for(let k=0;k<data.length;k+=2){
    atlas[k*2]=data[k];atlas[k*2+1]=data[k+1];
  }
  for(let z=0;z<h;z++)for(let x=0;x<w;x++){
    const k=2*(z*w+x),p=4*(z*n+x);
    atlas[p+2]=pixels[k];atlas[p+3]=pixels[k+1];
  }
  drawCivicCharts(atlas,n);
  drawGreen(atlas,n,()=>{fields.needsUpdate=true});
  fields.image={width:n,height:n,data:atlas};
  fields.format=RGBAFormat;
  fields.name='Attica · barley plots and camp ground';
  fields.needsUpdate=true;
  return fields;
}

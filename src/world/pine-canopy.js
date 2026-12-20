import {DataTexture,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace} from 'three/webgpu';

// The stone pine's outer shoots are much closer together than the
// diameter of an individual branch. At distance, preserve the complete
// parasol along three diameters and one overhead view for the hills.
export function pineFrame({min,max}){
  const cx=(min.x+max.x)/2,cy=(min.y+max.y)/2,cz=(min.z+max.z)/2;
  const width=1.07*Math.max(max.x-min.x,max.z-min.z);
  const height=1.09*(max.y-min.y);
  const views=[[1,0],[.5,Math.sqrt(.75)],[-.5,Math.sqrt(.75)]];
  return {cx,cy,cz,width,height,views};
}

export function pineProfiles(geometry,parts){
  const {position}=geometry.attributes;
  const {cx,cy,cz,width,height,views}=pineFrame(geometry.boundingBox);
  const side=256,n=2*side;
  const data=new Uint8Array(n*n*4);
  // Carry the average albedo of the pine scan through transparent texels
  // so the mip chain does not acquire a dark fringe.
  for(let i=0;i<data.length;i+=4){
    data[i]=75;data[i+1]=99;data[i+2]=51;
  }
  // The atlas sampler leaves .012 UV at the edge of each quadrant.
  const scale=.952*side/width;
  function shoot(k,x,y,r,light){
    const left=k%2*side,top=(k>>1)*side;
    const vertical=k===3?scale:.952*side/height;
    const u=side*.5+x*scale,v=side*.5-y*vertical;
    const rx=r*scale,ry=r*vertical*(k===3?1:.81);
    for(let j=Math.max(4,Math.ceil(v-ry));j<Math.min(side-4,v+ry);j++){
      const t=(j-v)/ry;
      for(let i=Math.max(4,Math.ceil(u-rx));i<Math.min(side-4,u+rx);i++){
        const s=(i-u)/rx,d=s*s+t*t;
        if(d>1)continue;
        // Broken edges retain the fine needle groups at the silhouette.
        const pixel=(j+top)*n+i+left;
        const grain=((Math.imul(pixel,0x45d9f3b)^(pixel<<16))>>>16)/65536;
        if(d>.58+.42*grain)continue;
        const value=light*(1.10-.24*d-.15*t+.24*(grain-.5));
        data[4*pixel]=75*value;
        data[4*pixel+1]=99*value;
        data[4*pixel+2]=51*value;
        data[4*pixel+3]=255;
      }
    }
  }
  for(const part of parts){
    let x=0,y=0,z=0;
    for(const i of part){
      x+=position.getX(i);y+=position.getY(i);z+=position.getZ(i);
    }
    x=x/part.length-cx;y=y/part.length-cy;z=z/part.length-cz;
    const radius=.32+.08*Math.cos(37*x+23*z);
    const light=1.01+.21*y+.17*Math.sin(7*x+9*z);
    for(let k=0;k<views.length;k++)shoot(k,x*views[k][0]+z*views[k][1],y,radius,light);
    shoot(3,x,z,radius*1.43,light);
  }
  const map=new DataTexture(data,n,n);
  map.name='Stone pine profiles';
  map.colorSpace=SRGBColorSpace;
  map.generateMipmaps=true;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return {map};
}

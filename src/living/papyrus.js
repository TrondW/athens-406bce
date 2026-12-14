import {Float32BufferAttribute,LatheGeometry,Vector2,Vector3,Quaternion} from 'three/webgpu';

// Measured in the fitted right hand, after sandal alignment. The old
// cylinder ran across the fingers. This line goes through the space
// bounded by the palm, thumb and curled pads.
const centre=new Vector3(-.11864,.99376,.319);
const axis=new Vector3(-.04261,.44518,.89443).normalize();
const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis);

export function fitGrip(geometry,buffer,signature) {
  const data=new DataView(buffer), {position,normal}=geometry.attributes;
  if(buffer.byteLength<12 || data.getUint32(0)!==0x47525031 ||
      data.getUint32(4,true)!==signature)throw Error('Unmatched hand scan');
  const count=data.getUint32(8,true);
  if(!count||12+11*count!==buffer.byteLength)throw Error('Incomplete hand fit');
  let last=-1;
  // Validate the whole patch before changing either attribute.
  for(let i=12;i<data.byteLength;i+=11){
    const idx=data.getUint16(i,true);
    if(idx<=last||idx>=position.count||idx>=normal.count||
       Math.abs(Math.hypot(data.getInt8(i+8),data.getInt8(i+9),data.getInt8(i+10))-127)>1)
      throw Error('Invalid hand vertex');
    last=idx;
  }
  for(let i=12;i<data.byteLength;i+=11){
    const idx=data.getUint16(i,true);
    position.setXYZ(idx,position.getX(idx)+data.getInt16(i+2,true)*1e-5,
      position.getY(idx)+data.getInt16(i+4,true)*1e-5,position.getZ(idx)+data.getInt16(i+6,true)*1e-5);
    normal.setXYZ(idx,data.getInt8(i+8)/127,data.getInt8(i+9)/127,data.getInt8(i+10)/127);
  }
}

export function copyistRoll(wood=false) {
  // Millimetres. Slight steps at the cut ends catch light between wraps.
  // Keep the central bore open around the turned wooden spindle.
  const end=wood
    ? [[0,152.5],[7.9,152.5],[9.6,151.4],[10.4,149.6],[10.4,147.8],
       [9.5,146.9],[9.5,145.4],[10.4,144.9],[10.4,130.1],[10.7,128.8],[10.7,126]]
    : [[10.6,125.9],[11.1,126.7],[15.7,126.8],[16,126.2],[16.3,126.8],
       [20.2,127.2],[20.6,126.6],[21,127.2],[25,127.1],[25.4,126.6],
       [25.8,127.1],[29.6,127.4],[29.9,126.8],[30.3,127.5],[32.35,127.4],
       [32.95,126.9],[33,126.1],[33,94],[33,63],[33,38],[33,12]];
  const profile=[...end.map(([r,y])=>new Vector2(.001*r,-.001*y)),
    ...end.reverse().map(([r,y])=>new Vector2(.001*r,.001*y))];
  if(!wood)profile.push(profile[0].clone());
  const geometry=new LatheGeometry(profile,wood?18:32);
  const {position,uv}=geometry.attributes;
  const pigment=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    const y=position.getY(i), h=Math.abs(y),angle=uv.getX(i)*Math.PI*2;
    const cut=wood ? h>.145&&h<.148 : h>.125 && h<.1269;
    const grain=1+.034*Math.cos(angle*8)+.021*Math.sin(angle*5+4*y);
    const tone=grain*(cut?.58:1);
    const base=wood?[.16,.058,.019]:[.64,.444,.212];
    for(let j=0;j<3;j++)pigment[3*i+j]=base[j]*tone;
    uv.setY(i,.5+3*y);
  }
  geometry.setAttribute('color',new Float32BufferAttribute(pigment,3));
  geometry.applyQuaternion(rotation);
  geometry.translate(...centre.toArray());
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

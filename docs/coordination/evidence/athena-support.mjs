// Read-only measurement of the shipped sculpture, never an engineering
// calculation or a reconstruction of the lost statue's internal armature.
// Run with --svg and pipe stdout to rsvg-convert for a new timeline image.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {Box3,Ray,Triangle,Vector3} from 'three';
import {readCast,templeCast} from '../../../src/arch/parthenon-cast.js';
import {readFigures} from '../../../src/arch/parthenon-relief.js';
import {victorySeat} from '../../../src/arch/athena-victory.js';
import {sanctuary} from '../../../src/arch/naos.js';

const bytes=id=>readFileSync(new URL('../../../src/data/parthenon-'+id+'.bin',import.meta.url));

// Deliberately wider than the gilt disc. Coordinates are metres from
// the plinth top, in cast space, with positive Z towards the east door.
export const belowPalm=new Box3(new Vector3(-3.20,.001,.68),new Vector3(-2.58,5.20,1.32));
export function intersections(geometry,volume=belowPalm){
  const p=geometry.attributes.position,ix=geometry.index.array,t=new Triangle();
  let hits=0;
  for(let i=0;i<ix.length;i+=3){
    t.setFromAttributeAndIndices(p,ix[i],ix[i+1],ix[i+2]);
    if(volume.intersectsTriangle(t))hits++;
  }
  return hits;
}

export function measure(){
  const cast=readCast(bytes('cast')),full=templeCast(cast,readFigures(bytes('relief')));
  const p=full.attributes.position,ix=full.index.array,seat=victorySeat();
  const first=cast.attributes.position.count-seat.attributes.position.count;
  // Do not silently report on a new packing order. Re-identify the
  // palm and Hebe first if the cast is replaced.
  if(!seat.attributes.position.array.every((v,i)=>v===p.array[3*first+i]))
    throw Error('Recheck the gilt insert in the new cast');
  const hand=[],soles=new Set(),t=new Triangle();
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    if(a>=26381&&a<29279&&b>=26381&&b<29279&&c>=26381&&c<29279)
      hand.push(t.setFromAttributeAndIndices(p,a,b,c).clone());
    for(let k=i;k<i+3;k++){
      const id=ix[k];
      if(id>=30527&&id<36820&&p.getY(id)<5.822)soles.add(id);
    }
  }
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3(),gapMm=[];
  for(const i of soles){
    ray.origin.fromBufferAttribute(p,i);
    let upper=-Infinity;
    for(const face of hand)if(ray.intersectTriangle(face.a,face.b,face.c,false,hit))
      upper=Math.max(upper,hit.y);
    if(!Number.isFinite(upper))throw Error('No palm below sole vertex '+i);
    gapMm.push((ray.origin.y-upper)*1000);
  }
  gapMm.sort((a,b)=>a-b);
  seat.computeBoundingBox();
  cast.computeBoundingBox();
  const result={
    gapMm,
    seatBottomM:seat.boundingBox.min.y,seatTopM:seat.boundingBox.max.y,
    seatCentre:seat.boundingBox.getCenter(new Vector3()).toArray(),
    crestAboveNaveM:cast.boundingBox.max.y+sanctuary.baseHeight,
    volume:{min:belowPalm.min.toArray(),max:belowPalm.max.toArray()},
    intersectingFaces:intersections(full),faces:full.index.count/3,
  };
  seat.dispose();cast.dispose();full.dispose();
  return result;
}

function diagram(m){
  const g=m.gapMm,mid=Math.floor(g.length/2);
  const x=i=>121+730*i/(g.length-1),y=mm=>618-mm*3.09;
  const text=(u,v,size,str,color='#182d35',weight=400)=>
    '<text x="'+u+'" y="'+v+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+str+'</text>';
  const ink='#103c40',clay='#92391b',grey='#435b61';
  const marks=g.map((mm,i)=>'<circle cx="'+x(i)+'" cy="'+y(mm)+'" r="4" fill="'+ink+'"/>');
  const line=(a,b,c,d,color='#c6c8bd')=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+color+'" stroke-width="2"/>';
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="855" font-family="Arial, sans-serif">',
    '<rect width="1500" height="855" fill="#faf7ef"/>',
    text(70,63,23,'ATHENS    /    EAST CHAMBER                                            MODEL STUDY     •     18 DECEMBER 2026',clay,700),
    text(66,142,56,'How Nike sits on Athena’s hand',ink,700),
    text(70,190,27,'The model fills the gap between two casts with a gilt disc. The ancient joint remains unknown.',grey),
    line(70,225,1430,225),text(70,275,23,'Sole above palm without the disc  (mm)',ink,700),
    ...[0,25,50,75,100].flatMap(mm=>[text(60,y(mm)+7,21,mm,grey),line(114,y(mm),868,y(mm))]),
    ...marks,
    ...[0,mid,g.length-1].flatMap(i=>['<circle cx="'+x(i)+'" cy="'+y(g[i])+'" r="7" fill="'+clay+'"/>',
      text(x(i)+(i===0?13:-28),y(g[i])+(i===0?29:-21),23,g[i].toFixed(1),clay,700)]),
    text(106,658,22,'Min',grey),text(445,658,22,'Median',grey),text(819,658,22,'Max',grey),
    text(110,714,22,g.length+' sole vertices, ordered by gap size',grey),
    line(927,263,927,719),
    text(980,277,22,'ABOVE THE PALM',clay,700),
    text(976,340,47,Math.round((m.seatTopM-m.seatBottomM)*1000)+' mm',ink,700),
    text(980,389,24,'Full height of the inserted disc.'),
    text(980,426,24,'Its lower edge enters the palm.'),
    text(980,511,22,'BELOW THE PALM',clay,700),
    text(976,573,46,m.intersectingFaces+' of '+m.faces.toLocaleString('en-US'),ink,700),
    text(980,623,24,'Cast triangles crossing the probe'),
    text(980,659,24,'beneath the disc. No upright'),
    text(980,695,24,'occupies that space in this model.'),
    line(70,754,1430,754),
    text(70,807,21,'Measured on the assembled Athena cast   /   0.62 × 0.64 m probe from 1 mm to 5.20 m above the plinth',grey),
    '</svg>',
  ].join('\n');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const m=measure();
  console.log(process.argv.includes('--svg')?diagram(m):JSON.stringify(m,null,2));
}

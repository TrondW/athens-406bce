// Athena Nike parapet, ca. 410 BCE: a marble screen carved with Victories.
// Bulls led to sacrifice, trophies, Athena seated on a rock and a Victory at her
// sandal are known from the slabs in the Acropolis Museum (Akr. 972-1013;
// R. Carpenter, The Sculpture of the Nike Temple Parapet, 1929; E. Brouskari, 1998).
// Twelve slabs are carved in pipeline/statues/relief.py and drawn by the statue
// gallery. Their poses are ours, and conjectural where slabs are lost; the order,
// the repeats and the turned-round copies are ours too.
import {MeshBuilder,boxC} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {placeStatue} from '../sculpt/gallery.js';
import * as T from 'three';

// Local +Z is the east entrance. The local +X face looks north.
// Read each composition from the outside. A minus turns the slab round.
export const nikeFaces=[
  {side:'west',origin:[0,-.20,-6.64],yaw:Math.PI,length:11.2,
    slabs:['haste','bull1','crest','athena1','trophy1','sandal','-bull2','-haste']},
  {side:'north',origin:[5.74,-.20,.125],yaw:Math.PI/2,length:13.25,
    slabs:['sandal','bull1','trophy1','libation','athena2','turning','spoils','bull2','trophy2','haste']},
  {side:'south',origin:[-5.74,-.20,.125],yaw:-Math.PI/2,length:13.25,
    slabs:['-crest','-bull2','-trophy2','-spoils','-athena1','-turning','-libation','-bull1','-trophy1','-sandal']},
];
const carved=1.40,scale=.945;   // width of a slab as carved, and its size on the wall
const base=-.396;

// Hang the carved slabs on the screen of the bastion.
export function nikeSlabs(group){
  return nikeFaces.flatMap(({origin,yaw,length,slabs})=>slabs.map((name,i)=>{
    const w=length/slabs.length,x=w*(i+.5)-length/2,c=Math.cos(yaw),k=Math.sin(yaw),z=.0205,mirror=name[0]==='-';
    return placeStatue({figure:'nike-'+name.replace('-',''),finish:'painted',parent:group,mirror,scale,size:.9/scale,wide:(w-.002)/(carved*scale),
      x:origin[0]+x*c+z*k,y:origin[1]+base+.010,z:origin[2]-x*k+z*c,ry:yaw});
  }));
}

export function nikeRelief(){
  const m=new MeshBuilder();
  const cols=[];
  const paint=(rgb)=>{
    while(cols.length<m.count*3)cols.push(rgb[0],rgb[1],rgb[2]);
  };
  // The bare screen, seen before the carved slabs load and beyond their reach.
  const slabBlue=[0.24,0.36,0.52];
  const ledgeStone=[0.84,0.77,0.65];
  const corniceRed=[0.66,0.28,0.22];

  for(const {origin,yaw,length,slabs} of nikeFaces){
    m.push().translate(...origin).rotateY(yaw);
    const w=length/slabs.length;
    for(let i=0;i<slabs.length;i++){
      const x=w*(i+.5)-length*.5;
      m.push().translate(x,0,0);
      // Each slab shares a ground line and its full-height vertical
      // joints run up to the sockets of the existing railing.
      boxC(m,0,.045,.006,w-.003,.934,.026,.005); paint(slabBlue);
      boxC(m,0,base-.012,.035,w-.003,.043,.101,.006); paint(ledgeStone);
      boxC(m,0,.488,.015,w-.003,.048,.064,.005); paint(corniceRed);
      m.pop();
    }
    m.pop();
  }
  const g=m.geometry();
  g.deleteAttribute('aux');
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  g.computeVertexNormals();
  ensureStoneUV(g);
  g.computeBoundingBox();
  return g;
}

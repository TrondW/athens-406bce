// A comparison for the sanctuary pavement. See SANCTUARY_EVIDENCE.md.
// De Lara's area and depth are simulation inputs. The two transverse
// curbs and their joint spacing are interpretive. Both aisles already rise
// 40 mm above the floor and the back edge clears the two lamp stands.
import {declareRole} from '../core/roles.js';
import {Group,Mesh,PlaneGeometry} from 'three/webgpu';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sanctuary} from './naos.js';
import {naveWidth} from './parthenon.js';

export const basin=Object.freeze({
  width:naveWidth, length:90/naveWidth, start:4.45,
  level:sanctuary.pavement+.03, rimTop:sanctuary.pavement+.041, rimDepth:.165,
});

export function basinGeometry(){
  const {width,length,start,level,rimDepth,rimTop}=basin;
  const blocks=[];
  for(const [z,cut] of [[start-rimDepth/2,0],[start+length+rimDepth/2,.5]]){
    let left=0;
    for(let j=1;left<width;j++){
      const right=Math.min(width,(j-cut)*width/8);
      const stone=new RoundedBoxGeometry(right-left-.002,.05,rimDepth,2,.003);
      blocks.push(stone.translate((right+left-width)/2,rimTop-.025,z));
      left=right;
    }
  }
  const rim=mergeGeometries(blocks);
  const water=new PlaneGeometry(width,length).rotateX(-Math.PI/2).translate(0,level,start+length/2);
  return {rim,water};
}

export function addBasin(group,stone,finish){
  const parts=basinGeometry();
  const surface=new Mesh(parts.water,finish), rim=new Mesh(parts.rim,stone);
  const bed=new Group();
  bed.name='Parthenon:east-basin';
  surface.name='Parthenon:still-water';
  declareRole(surface,{water:'basin'});
  rim.name='Parthenon:basin-curb';
  surface.userData.noMerge=rim.userData.noMerge=true;
  rim.receiveShadow=rim.castShadow=true;
  bed.add(surface,rim);
  group.add(bed);
  return bed;
}

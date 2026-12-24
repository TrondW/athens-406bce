import {declareFinish} from './finish.js';
import {courtBounds} from '../world/summit-contact.js';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { abs, attribute, cameraViewMatrix, clamp, float, luminance, mix, normalWorldGeometry,
  positionGeometry, positionLocal, smoothstep, texture, transformNormalByViewMatrix, vec2, vec3 } from 'three/tsl';
import { getNodePbrSet, perturbWorldNormal } from './pbr_textures.js';
import { summitPoint, westBay } from '../world/parthenon-axis.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';

// positionLocal includes the instance transform but precedes the floating
// origin shift. Use it for continuous dust deposits, and change the cut of
// the stone across joints with a small amount of block-local coordinates.
// `cut` stones carry their own distance to the joint and grain offset.
export function courtStone(shelter,cut=false) {
  const rock=getNodePbrSet('rock_boulder_dry');
  const dirt=getNodePbrSet('stony_dirt_path');
  const fitted=cut&&attribute('slab','vec3');
  const block=cut?fitted.yz:positionGeometry.xz;
  const p=positionLocal.xz;
  const uv=p.mul(.32).add(block.mul(.17));
  const base=texture(rock.map,uv).rgb;
  const fine=texture(rock.map,vec2(uv.y.negate(),uv.x).mul(3.67)).rgb;
  const grit=texture(dirt.map,p.mul(.58)).rgb;
  const cloud=luminance(texture(dirt.map,p.mul(.071)).rgb);
  const pores=luminance(fine), mineral=luminance(base);
  const tone=clamp(mineral.mul(.99).add(pores.mul(.59)).add(.455),.44,1.31);
  const pits=smoothstep(.058,.23,pores);
  const face=vec3(.395,.34,.264).mul(tone).mul(pits.mul(.33).add(.67));

  // The most walked band leads to the west steps. A rubbed surface is
  // smoother on high points, with the same roughness as the rest in pits.
  const [cx,cz]=summitPoint(westBay,0),[nx,nz]=summitPoint(westBay+1,0);
  const across=p.sub(vec2(cx,cz)).dot(vec2(nx-cx,nz-cz));
  const path=float(1).sub(smoothstep(.67,3.14,abs(across).add(cloud.mul(3))));
  const clean=path.mul(pits).mul(smoothstep(.15,.37,mineral));

  // Narrow sand seams, irregular silt reaching out onto the adjacent
  // stone, and deeper ochre in a few protected corners.
  const d=cut?vec2(fitted.x,.3):vec2(.5).sub(abs(block)).mul(vec2(2.4,1.8));
  const edge=d.x.min(d.y);
  const corner=float(1).sub(smoothstep(.014,.22,d.length()));
  const buildup=smoothstep(.014,.093,cloud.add(pores.mul(.038)));
  const reach=buildup.mul(.17).add(corner.mul(.096)).add(.036);
  const deposit=float(1).sub(smoothstep(.003,reach,edge.add(luminance(grit).mul(.27))));
  const dust=mix(vec3(.206,.138,.082),grit,.46);
  const coating=deposit.mul(.52).add(buildup.mul(.132)).mul(float(1).sub(clean.mul(.64)));
  const contact=smoothstep(.001,.016,edge.add(pores.sub(.31).mul(.015)));
  const wear=clean.mul(.137);
  const wet=WEATHER_UNIFORMS.wetness;
  const material=new MeshStandardNodeMaterial();
  material.name='Acropolis • worn court paving';
  declareFinish(material,{kind:'paving',variant:'court',wear:'court'});
  if(cut)material.vertexColors=true;
  material.colorNode=mix(face,dust,coating).mul(contact.mul(.23).add(.77))
    .mul(float(1).sub(wet.mul(.28)));
  if(shelter){
    const {x,z,width,depth}=courtBounds;
    const mask=texture(shelter,p.sub(vec2(x,z)).div(vec2(width,depth))).r;
    const shade=float(1).sub(mask.mul(.85));
    material.colorNode=material.colorNode.mul(shade);
    material.aoNode=shade;
  }
  const n=texture(rock.normalMap,uv).xy.mul(2).sub(1).mul(float(.49).sub(wear));
  const normal=perturbWorldNormal(normalWorldGeometry,vec3(n.x,0,n.y),.49);
  material.normalNode=transformNormalByViewMatrix(normal,cameraViewMatrix);
  const dry=clamp(float(.75).add(coating.mul(.27)).sub(wear),.57,.95);
  material.roughnessNode=mix(dry,float(.31).add(coating.mul(.12)),wet);
  return material;
}

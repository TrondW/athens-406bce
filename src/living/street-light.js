// Diffuse return from the open side of the Tripods street. Evaluate it
// in world space so a turning character receives light from the same wall.
// Only the two stalls along the street fall inside this footprint.
import { PhysicalLightingModel } from 'three/webgpu';
import { clamp, dot, float, length, normalWorldGeometry, positionWorld, smoothstep, vec2, vec3 } from 'three/tsl';
import { copyistStand } from './market-arrival.js';
import { SKY_UNIFORMS as sky } from '../core/webgpu_sky.js';
import { POST_UNIFORMS as frame } from '../core/webgpu_post.js';

export class StreetLight extends PhysicalLightingModel {
  indirectDiffuse(builder) {
    const n=normalWorldGeometry;
    const street=positionWorld.sub(frame.worldRootOffset);
    const offset=street.xz.sub(vec2(221.4,58.35)).mul(vec2(.34,.205));
    const reach=float(1).sub(smoothstep(.64,1.12,length(offset)));
    const day=smoothstep(-.03,.35,sky.sunDir.y).mul(sky.dayFactor);
    // Direct sunlight dominates around mid-afternoon. The shop awning
    // blocks it when the sun is east of the stall or low in the west.
    const direct=smoothstep(.42,.61,sky.sunDir.y).mul(smoothstep(.1,.62,sky.sunDir.x.negate()));
    const fill=reach.mul(day).mul(float(1).sub(direct.mul(.71)));
    const hemi=dir=>clamp(dot(n,dir).mul(.5).add(.5),0,1);
    const open=vec3(.62,.79,1.06).mul(hemi(vec3(-.61,.79,.04)));
    const paving=sky.groundColor.mul(3.2).mul(hemi(vec3(-.45,-.88,.15)));
    const wall=vec3(.78,.63,.46).mul(hemi(vec3(.62,.10,.77)));
    builder.context.irradiance.addAssign(open.add(paving).add(wall).mul(fill));
    // The copyist stands just past the end of the fabric. The sunlit
    // opening along the avenue lights one cheek, with warmer return
    // from the steps on the door side. Both lobes stay in street space.
    const distance=length(street.xz.sub(vec2(copyistStand.x,copyistStand.z)));
    const corner=smoothstep(.45,1.46,distance).oneMinus().mul(day);
    const lane=clamp(dot(n,vec3(-.69,.40,-.60)).add(.15),0,1);
    const steps=clamp(dot(n,vec3(-.33,-.50,.80)),0,1);
    const skyReturn=vec3(.87,.98,1.12).mul(lane).mul(direct.mul(.51).add(.65));
    const stoneReturn=vec3(.60,.46,.30).mul(steps).mul(direct.mul(.52).add(.48));
    builder.context.irradiance.addAssign(skyReturn.add(stoneReturn).mul(corner));
    super.indirectDiffuse(builder);
  }
}

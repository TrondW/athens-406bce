// A small jug and a shallow dish without handles, for a libation. The forms
// are those of plain Attic ware of the late fifth century (oinochoe, phiale).
import * as THREE from 'three/webgpu';
const clay=()=>new THREE.MeshStandardMaterial({color:0x2a1c16,roughness:.34});
const turned=(pts,n=30)=>{const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),n),clay());m.material.side=THREE.DoubleSide;m.castShadow=m.receiveShadow=true;return m};
export function jug(){
  const m=turned([[.001,0],[.045,0],[.048,.012],[.040,.02],[.078,.07],[.086,.115],[.070,.165],[.034,.20],[.031,.23],[.050,.262],[.044,.262],[.026,.23],[.028,.205]]);
  const h=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.045,.255],[-.075,.285],[-.105,.24],[-.090,.17],[-.074,.155]].map(([x,y])=>new THREE.Vector3(x,y,0))),16,.0085,7),m.material);h.castShadow=true;m.add(h);return m;
}
export const dish=()=>turned([[.001,.018],[.022,.024],[.030,.010],[.080,.022],[.105,.046],[.101,.048],[.076,.029],[.030,.018]]);

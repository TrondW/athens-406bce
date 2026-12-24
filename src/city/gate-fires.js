// Pine torches on the gate towers and the flames of the watch fires, lit
// from dusk. Sentries kept fires and signalled with them (Thucydides 3.22,
// Aristophanes, Birds 1160-1, "beacons on the towers"). Iron holders beside
// the passage are conjectural. The flames come from fire-kit.js.
import {Group,InstancedMesh,Object3D} from 'three/webgpu';
import {HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,gateOutward,gatePlan} from './athens_master_plan.js';
import {kit} from '../world/small-kit.js';
import {fires} from '../materials/fire-kit.js';
import {kitMaterial,surfaced} from '../world/sanctuary-surface.js';

const iron=[.055,.05,.047],pine=[.30,.19,.10],pitch=[.035,.026,.02];
// A bound bundle of split pine in a ring, leaning out from the masonry.
function torch(){
  const k=kit('gate-torch');
  k.rod([0,-.10,-.45],[0,-.10,.22],.018,iron,6);k.rod([0,-.42,-.45],[0,-.13,.18],.013,iron,5);
  k.box(.09,.44,.03,iron,[0,-.24,-.02]);
  for(let i=0;i<9;i++){const a=i*2.4,r=.034*Math.sqrt(i/9);k.rod([r*Math.cos(a),-.42,.14+r*Math.sin(a)],[1.4*r*Math.cos(a),.24,.25+1.4*r*Math.sin(a)],.014,i%3?pine:pitch,5)}
  for(const y of [-.12,.04])k.cord(Array.from({length:7},(_,i)=>{const a=i/6*Math.PI*2;return [.062*Math.cos(a),y,.20+.03*(y+.1)+.062*Math.sin(a)]}),.008,iron,12,4);
  k.turn([[0,-.02],[.05,0],[.062,.06],[.04,.13],[0,.15]],pitch,[0,.14,.245],[],9);
  return k.done();
}
export function gateTorches(ground){
  const spots=[];
  for(const g of HISTORIC_GATES){
    const [x,z]=THEMISTOCLEAN_WALL_RING[g.idx],[a,b]=gateOutward(g.id),{tw,td,offset}=gatePlan(g);
    for(const face of [-1,1])for(const side of [-1,1]){
      const out=face*(td/2+.02),across=side*(offset-tw/2+.75),px=x+a*out+b*across,pz=z+b*out-a*across;
      spots.push({x:px,z:pz,y:ground(px+a*face*.6,pz+b*face*.6)+2.75,yaw:Math.atan2(a*face,b*face)});
    }
  }
  return spots;
}
export function buildGateFires({ground,plan}){
  const group=new Group(),lit=new Group(),o=new Object3D(),torches=gateTorches(ground);group.name='gate-fires';lit.name='gate-fires:flames';
  const holders=new InstancedMesh(surfaced(torch()),kitMaterial(),torches.length);holders.name='gate-torches';
  const watch=plan.filter(p=>p.kind==='watchfire'),flames=[];
  for(const [i,t] of torches.entries()){
    o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.yaw,0);o.updateMatrix();holders.setMatrixAt(i,o.matrix);
    flames.push(['torch',{x:t.x+.26*Math.sin(t.yaw),y:t.y+.22,z:t.z+.26*Math.cos(t.yaw),bowl:.085}]);
  }
  for(const p of watch)flames.push(['hearth',{x:p.x,y:ground(p.x,p.z)+.2,z:p.z,bowl:.42}]);
  lit.add(fires(flames,'gate-flames'));
  holders.computeBoundingSphere();holders.castShadow=holders.userData.castShadow=false;holders.receiveShadow=true;
  group.add(holders,lit);group.userData.lit=lit;
  return group;
}

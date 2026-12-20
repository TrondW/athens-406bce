// Verify a possible windlass station from the outside. Distances are to
// the centre of the crank pin in the model, not anthropometric evidence.
import assert from 'node:assert/strict';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {followGateRoute} from './west-gates-route.js';
import {servicePath} from './household-routes.mjs';

export function stationSection(layout){
  const {arch,house:h}=layout.lots.find(l=>l.id==='lot-2311-1601');
  const {socle,wood}=layout.archetypes[arch];
  const stone=new Mesh(socle,new MeshBasicMaterial({side:DoubleSide}));
  const edge=[.74,.95,1,1.04].map(y=>new Raycaster(new Vector3(3.75,y,2.25),new Vector3(1,0,0))
    .intersectObject(stone,false)[0].point.x);
  const cap=new Raycaster(new Vector3(4.18,1.5,2.25),new Vector3(0,-1,0))
    .intersectObject(stone,false)[0].point.y;
  // Isolate vertices on the end face of the crank grip on the +X side.
  const pos=wood.attributes.position,grip=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(x>3.25&&Math.abs(y-2.127)<.05&&Math.abs(z-2.25)<.05)grip.push(x);
  }
  const tip=Math.max(...grip),rim=Math.min(...edge);
  assert.ok(Math.abs(tip-3.2945)<1e-5);
  return {tip,rim,height:(cap-.70)*h.scaleY,gap:(rim-tip)*h.scaleX};
}

export function crankBounds(h,x,z){
  const s=Math.sin(h.rotY),c=Math.cos(h.rotY);
  const u=(x-h.x)*c-(z-h.z)*s,v=(x-h.x)*s+(z-h.z)*c;
  const dx=u-3.173*h.scaleX,dz=v-2.25*h.scaleZ;
  return {u,v,edge:4.10*h.scaleX-u,post:u-3.2945*h.scaleX,
    reach:Math.hypot(dx,dz),maxReach:Math.hypot(dx,Math.abs(dz)+.253*h.scaleZ),
    low:(2.38-.253-.70)*h.scaleY,high:(2.38+.253-.70)*h.scaleY};
}

export function walkStation({walker,traffic,read,signature,print,walkableHeightAt}){
  const {parcels,network}=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  const layout=prepareNeighborhoodPlan(),id='lot-2311-1601';
  const {house:h}=layout.lots.find(p=>p.id===id);
  const c=Math.cos(h.rotY),s=Math.sin(h.rotY);
  const pos=(u,v)=>[h.x+u*h.scaleX*c+v*h.scaleZ*s,h.z-u*h.scaleX*s+v*h.scaleZ*c];
  const foot=layout.landings.find(p=>p.plotX===h.x&&p.plotZ===h.z&&p.front);
  const stair=layout.stairTiers.find(t=>t.nSteps===6).placements.find(p=>Math.hypot(p.x-h.x,p.z-h.z)<7);
  const end=servicePath(network,parcels.findIndex(p=>p[0]==='lot-2133-2102'),0).at(-1);
  const prefix=[end,[foot.x,foot.z],[stair.x,stair.z],pos(0,4)];
  const saved=walker.playerRadius;
  const section=stationSection(layout);
  assert.ok(Math.abs(section.rim-4.10)<1e-5);
  print({id,rig:signature('/tools/crank-station.mjs'),section,prefix});
  let tick=0;
  try{
    for(const radius of [.42,.52])for(const u of [3.765,3.815,3.875]){
      const line=[...prefix,pos(3,3.83),pos(u,3.56),pos(u,2.25)];
      walker.keys.clear();walker.playerRadius=radius;
      const {advance,record,targets}=followGateRoute(walker,line,.035);
      walker.keys.add('alt');
      let last=0,arrival,margin=Infinity;
      for(let t=0;t<1800;t++){
        walker.update(1/60);traffic?.update(++tick/60,1/60,walker.worldPos,walker.active);
        const {x,z}=walker.worldPos,d=crankBounds(h,x,z);
        if(d.u>2.6)margin=Math.min(margin,d.edge);
        const n=targets.length;
        if(advance())break;
        if(n!==targets.length)last=t;
        if(record.turn===record.ticks)arrival={x,z,...d,floor:walkableHeightAt(x,z)};
        if(t-last>350)break;
      }
      const {ticks,turn,moved,spawn,finish,contacts,air}=record;
      assert.ok(Number.isFinite(margin));
      print({radius,u,line:line.slice(-3),arrival,margin,ticks,turn,moved,spawn,finish,contacts,air,stopped:!!targets.length});
    }
  }finally{walker.keys.clear();walker.playerRadius=saved}
}

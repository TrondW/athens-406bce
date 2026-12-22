// Offline only. Adapted from OpenEmber v0.23.0's campfire_ring_document
// (crates/openember-graph/src/presets/library_fire.rs) and emitter.ember.
// Copyright (c) 2026 The OpenEmber authors, MIT, see LICENSE.
// node tools/openember/bake.mjs <path to openember> <path to v0.23.0 source>
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {temperature} from './temperature.mjs';
const [, , cli, upstream]=process.argv;
const project=JSON.parse(readFileSync(resolve(upstream,'assets/examples/nodes/emitter.ember')));
const {graph}=project.document;
const [sim,shape,emitter,render]=graph.nodes;
const [sourceLink,feedLink,sink]=graph.links;
Object.assign(sim,{grid_resolution:32,frame_rate:32,substeps:2,buoyancy:1.39,vorticity_confinement:4,
  turbulence:3.26,confinement:1.1,pressure_iterations:14,temperature_dissipation:1.16,
  turbulence_seed:406,wind:[.076,0,-.025]});
render.render_resolution=32;
project.document.name='athens';
graph.nodes=[sim,render];
graph.links=[sink];
// Keep the fuel bed compact enough for a bowl. Feed the outer tongues
// inward and leave a gap for air to enter on the windward side.
for(let i=0;i<6;i++){
  const a=6.283185*i/5+.21, r=i===5?0:.227+.041*Math.cos(i*4.2);
  const x=r*Math.sin(a),z=r*Math.cos(a),radius=.108+.016*((7*i)%3);
  const s={...shape,id:graph.next_id++,position:[x,-.95,z],radius,
    falloff:{mode:'radial',distance:.55*radius},noise:{amplitude:.55*radius,frequency:10,seed:17+i}};
  const e={...emitter,id:graph.next_id++,fuel:.75,temperature:2.4+.25*((5*i)%3),
    velocity:[-x*.56,.39+.105*((5*i)%3),-z*.56],velocity_rate:.9,shape:s};
  graph.nodes.push(s,e);
  for(const [src,from,to] of [[sourceLink,s,e],[feedLink,e,sim]]){
    const link=structuredClone(src);
    link.from.node=from.id;
    link.to.node=to.id;
    graph.links.push(link);
  }
}
const dir='out/fire406/bake';
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'/heat.ember',JSON.stringify(project));
const warm=54,frames=80,overlap=10;
const result=JSON.parse(execFileSync(resolve(cli),['render','--format','vdb','--project','heat.ember',
  '--frame',warm+'..'+(warm+frames+overlap-1),'--out','frames','--json'],{
  cwd:dir,env:{...process.env,OPENEMBER_CPU:'1'},stdio:['ignore','pipe','inherit']}));
if(!result.ok||result.frame_count!==frames+overlap)throw Error('Unexpected OpenEmber export');
const fields=result.files.map(f=>temperature(readFileSync(dir+'/'+f.path)));
// 4 × 5 × 4 bricks. Keep the warm-up immediately before frame zero for
// the wrap dissolve. Fractional frames interpolate in the fragment shader.
const data=Buffer.alloc(80*140*80);
for(let i=0;i<frames;i++){
  const a=fields[i+overlap],b=fields[i+overlap-frames];
  const k=Math.max(0,(i+overlap-frames)/overlap);
  const fade=k*k*(3-2*k);
  for(let z=0;z<20;z++)for(let y=0;y<28;y++)for(let x=0;x<20;x++){
    const src=x+6+32*y+1024*(z+6);
    const dst=x+i%4*20+80*(y+Math.floor(i/4)%5*28+140*(z+Math.floor(i/20)*20));
    const t=b?a[src]*(1-fade)+b[src]*fade:a[src];
    data[dst]=Math.round(Math.min(1,Math.max(0,(t-.10)/2.85))*255);
  }
}
writeFileSync('data/openember-hearth.bin',data);

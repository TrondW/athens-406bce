// The Parthenon as built against its printed measures. The numbers are typed from the books, not read from the plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {parthenonBands} from '../pipeline/parthenon-bands.mjs';
import {approaches,buildParthenon,plan} from '../src/arch/parthenon.js';
import {friezeSeat,gableField,metopeFields} from '../src/arch/parthenon-frieze.js';
import {cofferKinds,coffering,parthenonCeiling} from '../src/arch/parthenon-ceiling.js';

const ft=.3048;
const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,what+': '+a.toFixed(4)+' against '+b.toFixed(4));
const stone=new Mesh(buildParthenon(approaches(2,()=>0)).mb.marble.geometry(),new MeshBasicMaterial({side:DoubleSide}));
const hit=(from,to)=>new Raycaster(new Vector3(...from),new Vector3(...to),0,200).intersectObject(stone,false)[0].point;
const east=(x,y)=>hit([x,y,60],[0,0,-1]).z,north=(y,z)=>hit([40,y,z],[-1,0,0]).x;
const gable=gableField(plan);

test('outer order: F. C. Penrose, Principles of Athenian Architecture, 1888, pp. 16-17, feet',()=>{
  const bay=plan.xs[4]-1,face=east(bay,plan.colH+.5),foot=hit([bay,5,face-.2],[0,1,0]).y,top=hit([3,gable.floor+.3,face],[0,-1,0]).y;
  near(2*north(plan.colH+.5,2)/ft,101.341-1.113,.01,'length of the architrave on the fronts');
  near((face-hit([bay,plan.colH+.5,30],[0,0,1]).z)/ft,5.836,.01,'thickness of the architrave');
  near((top-foot)/ft,10.793,.01,'height of the entablature on the fronts');
  near(2*north(top-.3,2)/ft,104.634,.01,'length of the level cornice');
  near((hit([gable.half+1.55,40,2.59],[0,-1,0]).y-foot)/ft,11.118,.01,'height on the flanks with the course under the tiles');
  const {hA,hF,hG,tw,simaH}=plan.outer;
  for(const [value,feet,what] of [[hA,4.425,'architrave'],[hF,4.417,'frieze'],[hG,1.951,'cornice'],[tw,2.766,'triglyph'],[simaH,1.430,'gutter']])
    near(value/ft,feet,.005,what);
});

test('gables: R. Carpenter, Hesperia 2, 1933, pp. 6 and 15, metres; slope and tilt from Penrose p. 16',()=>{
  const floor=hit([3,gable.floor+.3,gable.back+.5],[0,-1,0]).y,under=x=>hit([x,floor+.02,gable.back+.5],[0,1,0]).y-floor;
  near(floor,gable.floor,1e-4,'floor');
  near(under(.1)+.1*gable.slope,3.43,.005,'height at the axis');
  near((under(2)-under(12))/10,6/25,.001,'rise of 6 in 25');
  for(const x of [1,5,9,13])near(under(x),gable.height-x*gable.slope,1e-3,'raking cornice over the field');
  const back=east(4,floor+.4),edge=east(4,floor-.3);
  near(edge-back,.895,.005,'depth of the shelf');
  near(back,gable.back,1e-4,'tympanum');near(edge-back,gable.depth,1e-4,'depth');
  assert.ok(2*gable.half<plan.W-2,'the field is narrower than the stylobate');
});

test('metopes: Penrose p. 17, the fourteen of the east front measure 4.050 to 4.375 ft',()=>{
  const fields=metopeFields(plan),front=fields.filter(f=>f.wall==='east');
  assert.equal(fields.length,92);
  const sum=[4.160,4.066,4.064,4.050,4.282,4.295,4.320,4.375,4.169,4.186,4.195,4.192,4.120,4.121].reduce((a,b)=>a+b);
  near(front.reduce((a,f)=>a+f.width,0)/ft,sum,.2,'all metopes of the east front');
  for(const f of fields)assert.ok(f.width>1.19&&f.width<4.375*ft);
  // The fields on the plan are those in the paint: count 92, same middles.
  const paint=parthenonBands().children.find(o=>o.count===92&&o.material.name==='madder'),m=new Matrix4(),middles=[];
  for(let i=0;i<92;i++){paint.getMatrixAt(i,m);middles.push(new Vector3().setFromMatrixPosition(m));}
  for(const {at,wall,n} of fields)assert.ok(middles.some(p=>p.distanceTo(new Vector3(...at))<.02),wall+' '+n);
});

test('Ionic frieze: A. H. Smith, Catalogue of Sculpture I, 1892, on the frieze, feet and inches',()=>{
  const {x,z,length,foot,top,cut}=friezeSeat(plan);
  near(2*x/ft,69.5,.01,'fronts');near(2*z/ft,191+11/12,.01,'sides');near(length/ft,522+10/12,.02,'all round');
  near((top-foot)/ft,3+4/12,.02,'height');near(cut/ft,2.25/12,.001,'highest relief');
  // The stone keeps a bed for it, a finger deeper than the ground, in the face of the long walls.
  const wall=y=>hit([12.6,y,10],[-1,0,0]).x,bed=wall((foot+top)/2);
  near(wall(foot-.6),x+cut,1e-4,'face of the wall');
  assert.ok(x-bed>.005&&x-bed<.02);
  // Penrose p. 17: architrave and frieze of the porch 6.748 ft high, the architrave 4.840 ft thick.
  near((top-plan.porchTop)/ft,6.748,.005,'order of the porch');near(plan.porchBeam/ft,4.840,.005,'its architrave');
});

test('ceiling: W. B. Dinsmoor Jr., Hesperia 43, 1974, pp. 137-142, coffers in metres; R. Stillwell 1969, p. 238; Penrose p. 17, beams',()=>{
  const C=coffering(plan),lid=plan.wallTop,plain=new MeshBasicMaterial({side:DoubleSide});
  for(const pick of [forms=>forms[0],forms=>forms.at(-1)]){ // the form near by and the one seen from afar
    const all=parthenonCeiling(plan,plain,(at,...forms)=>pick(forms)[0]);
    all.traverse(o=>{if(o.isMesh)o.material=plain;});all.updateMatrixWorld(true);
    const ray=(from,to)=>new Raycaster(new Vector3(...from),new Vector3(...to),0,20).intersectObject(all,true)[0].point,up=(x,z)=>ray([x,12,z],[0,1,0]).y;
    near(C.flank.d,1.236,.001,'slabs of the long sides');
    const count=f=>f.nx*f.nz,sum=list=>list.reduce((n,f)=>n+count(f),0);
    assert.deepEqual([2*count(C.flank),2*sum(C.end),2*sum(C.porch)],[212,72,144]);
    // Opening at the bottom, clear width of the lid between the ovolos, height of the two steps with their ovolos.
    for(const [f,open,clear,deep,x,z] of [[C.flank,.889,.570,.070+.045+.054+.038,C.flank.mid,0],[C.end[1],.836,.567,.053+.039+.041+.0325,(C.end[1].x0+C.end[1].x1)/2,(C.end[1].z0+C.end[1].z1)/2],
      [C.porch[2],.496,.323,.037+.0245+.030+.020,(C.porch[2].x0+C.porch[2].x1)/2-C.porch[2].w/2,(C.porch[2].z0+C.porch[2].z1)/2+C.porch[2].d/2]]){
      const {list}=cofferKinds[f.kind],inside=open-2*list.reduce((t,s)=>t+s.out+s.ledge,.013);
      near(inside,clear,.005,'lid '+f.kind);
      for(const s of [-1,1])for(const e of f.kind==='flank'?[-1,1]:[1]){
        const u=s*(x+f.w/2),v=e*z;
        assert.ok(up(u,v)-lid>deep&&up(u,v)-lid<deep+.08,'depth of '+f.kind+' '+(up(u,v)-lid));
        for(const k of [-1,1]){
          assert.ok(up(u+k*(open/2-.008),v)>lid+.01,'opening of '+f.kind);
          assert.ok(Math.abs(up(u+k*(open/2+.008),v)-lid)<.013,'edge of '+f.kind);
        }
      }
    }
    // Seven beams, the middle one on the axis, 3.750 ft wide with their crowning moulding.
    for(const z of [31.59,-31.59]){
      let runs=0,was=false;
      for(let x=-10.6;x<10.6;x+=.09){const is=up(x,z)<lid-.2;if(is&&!was)runs++;was=is;}
      assert.equal(runs,7);
      const [a,b]=[-1,1].map(s=>ray([s*1.62,lid-.004,z],[-s,0,0]).x);
      near((b-a)/ft,3.750,.02,'beam on the axis');near(a+b,0,1e-6,'axis');
    }
  }
});

// Where grass can stand, how thick and how damp, for the moving chart in
// grass-field.js. Every rule reads the city plan, so a new street, court or
// field clears its own ground. What is really built there cuts the grass off
// more exactly in the shader (../world/solid-ground.js).
import {ANCIENT_ROADS,ANCIENT_STREAMS,CIVIC_EXCLUSIONS,LONG_WALLS,distToPolylineWithTangent,isInsideThemistocleanWall,roadWidthAt} from '../city/athens_master_plan.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {nearFieldPath} from '../city/field-paths.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {isInsideKerameikosFarmOrKilns} from '../world/field-reserves.js';
import {southTread,terraceTread,agoraCover,summitCover,civicCharts,drainDistance} from '../world/civic-ground.js';
import {treadClearance} from '../world/field-stubble.js';
import {atticaGround} from '../world/attica-ground.js';
import {underRoof} from '../city/roofed-rooms.js';
import {placeFloors} from '../city/public-places.js';
import {workYards} from '../city/work-yards.js';
import {openPlaces} from '../city/open-ground.js';
import {placeAt} from '../city/place-index.js';
import {cityPlan} from '../city/city-plan.js';
import {untrodden} from '../city/trodden.js';
import {tilledSward} from '../world/tilled-land.js';
import {publicWells} from '../city/civic-fixtures.js';
import {greenness,dampness} from '../world/green-ground.js';
import {onCrown} from '../materials/ground-layers.js';
import {brookDistance} from '../world/eridanos-bed.js';
import {noise} from '../world/loose-stones.js';

const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const patch=(x,z)=>.5+.25*Math.sin(x*1.7+2.1*Math.sin(z*.8))+.25*Math.sin(z*2.3-1.4*Math.sin(x*1.1));
const streams=Object.values(ANCIENT_STREAMS);

export function grassGround({soil,heightAt,walkableHeightAt,collisionWorld,vacant}){
  const {data,width}=approachTexture().image,scale=width/planSpan;
  const offTread=treadClearance(),walls=Object.values(LONG_WALLS);
  // The Theseion has turf in its court.
  const floors=placeAt(placeFloors().filter(f=>f.id!=='lost-theseion').concat(workYards,openPlaces(),cityPlan().streets.map(({pts:[a,b],width:w})=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return {x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,yaw:Math.atan2(a[1]-b[1],b[0]-a[0]),w:l/2,d:w/2};
  })));
  // Which side of the wall changes slowly. Ask once per 8 m square.
  const town=new Map(),inTown=(x,z)=>{
    const i=Math.floor(x/8),j=Math.floor(z/8),k=i*65536+j;
    if(!town.has(k))town.set(k,isInsideThemistocleanWall(i*8+4,j*8+4));
    return town.get(k);
  };
  // The roads, walls and streams that matter within a 16 m square. The answer
  // is the same as from all of them, at a tenth of the cost.
  const S=16,reach=S*Math.SQRT1_2+.01,away=(x,z,pts)=>distToPolylineWithTangent(x,z,pts,false).dist,squares=new Map();
  const near=(x,z)=>{
    const i=Math.floor(x/S),j=Math.floor(z/S),k=i*65536+j;let q=squares.get(k);
    if(!q){
      const a=(i+.5)*S,b=(j+.5)*S,all=ANCIENT_ROADS.map(r=>[away(a,b,r.pts),r]),least=Math.min(...all.map(r=>r[0]));
      if(squares.size>4000)squares.clear();
      squares.set(k,q={roads:all.filter(r=>r[0]<=least+2*reach).map(r=>r[1]),
        walls:walls.filter(w=>away(a,b,w)<9+reach),streams:streams.filter(s=>away(a,b,s.pts)-s.width/2<15+reach)});
    }
    return q;
  };
  let onWay=false;
  const roadside=(x,z,roads)=>{
    let least=Infinity,road=null;
    for(const r of roads){const d=away(x,z,r.pts);if(d<least){least=d;road=r}}
    onWay=road?.id==='panathenaic_way';
    return least-roadWidthAt(road,x,z)*.5;
  };
  return function sample(x,z,out){
    const y=atticaGround(x,z,soil);
    if(!(y>1.2)){return}
    out[0]=y;
    const ground=heightAt(x,z);
    let cover=1,tall=1,wet=0;
    // The two civic places have a chart of their own.
    let civic=false,lawn=0;
    for(const [name,c] of Object.entries(civicCharts))if(x>c.x&&z>c.z&&x<c.x+c.w&&z<c.z+c.d){
      const [growth,second]=(name==='summit'?summitCover:agoraCover)(x,z);
      const edge=Math.min(1,Math.min(x-c.x,z-c.z,c.x+c.w-x,c.z+c.d-z)/8);
      // Low turf holds wherever the square is not worn, and tall growth only
      // in the corners that nobody crosses.
      const turf=name==='summit'?0:.74*(1-step(.48,.80,second))*step(.25,.6,greenness(x,z));
      cover*=1-edge+edge*Math.max(turf,.62*step(.35,.9,growth)*(1-.6*second));
      tall*=1-.62*edge;civic=true;
      if(name!=='summit')lawn=edge*(1-step(.45,.95,growth));
      // Where ground-layers.js lays the bare rock of the crest open, nothing roots.
      else cover*=1-step(.32,.46,second+.30*(noise(x*.41+23,z*.41+23)-.5)-.22*(noise(x*.083+11,z*.083+11)-.5));
    }
    // Carts and feet keep a road bare to its kerb. Single tufts hold on in the
    // half metre beside it, in the clumps that street-surface.js paints green.
    const here=near(x,z),road=roadside(x,z,here.roads),shoulder=road<.02&&road>-.62;
    if(shoulder){
      cover=.62*step(.38,.66,patch(x*.9,z*.9))*step(-.62,-.12,road)*step(.08,.4,greenness(x,z));tall=.34;lawn=0;
    }
    // Blades lean, so none may root right beside the slabs of the drain.
    if(civic&&drainDistance(x,z)<.10)return;
    const trod=untrodden(x,z);cover*=trod;tall*=.3+.7*trod;
    if(cover<.03)return;
    const orchard=tilledSward(x,z);
    if(orchard!==undefined){if(!orchard)return;cover*=.62*orchard;tall*=.24+.16*orchard}
    // The last tufts lean over the edge of the road and thin out on it.
    if(road<-.45&&!shoulder)return;
    const inside=inTown(x,z);
    if(!shoulder)cover*=step(-.5,inside?.9:1.2,road);
    tall*=.4+.6*step(.4,inside?6:3.2,road);
    const col=Math.floor((x-originX)*scale),row=Math.floor((z-originZ)*scale);
    let lee=0;
    if(col>=0&&col<width&&row>=0&&row<width){
      const k=2*(col+row*width),walked=data[k+1];
      if(walked>26)return;
      cover*=1-walked/27;
      lee=data[k]/255;
      tall*=1-.5*walked/27;
    }
    if(cover<.03||floors(x,z,.25).length||nearFieldPath(x,z,.25)||!offTread(x,z,.12)||touchesBurialPlot(x,z,.3)||underRoof(x,z)||Math.max(southTread(x,z),terraceTread(x,z))>.6)return;
    if(!inside&&isInsideKerameikosFarmOrKilns(x,z,.5))return;
    if(!shoulder&&!vacant(x,z,.22,false,true))return;
    if(Math.abs(ground-y)>.3&&Math.hypot(x,z)<300&&heightAt(x+1,z)-heightAt(x-1,z)<.8)cover*=.5;
    const floor=walkableHeightAt(x,z,'wheel');
    // Far from town the drawn ground has wider triangles than the survey, so
    // ask whether anything lies on the drawn ground there, not on the survey.
    const rural=Math.max(Math.abs(x),Math.abs(z))>1150;
    // The ribbon of the Way lies a hand's breadth above the soil, wider than its plan.
    // So do those of the other roads, whose tufts stand on it, but never on a gutter.
    if(shoulder&&!(floor-ground<.098))return;
    if((shoulder||onWay&&lawn>.2&&road<4)&&Number.isFinite(floor)&&Math.abs(floor-ground)<.15)out[0]=Math.max(y,floor);
    // The drawn soil leaves the survey wherever a bank, a terrace or a seam was shaped. Only what
    // lies on the soil itself keeps grass away; measured against the survey alone, whole swaths
    // of meadow ended there in a clean edge.
    else if(Number.isFinite(floor)&&Math.min(Math.abs(floor-y),Math.abs(floor-ground))>(rural?.12:.05))return;
    for(const w of here.walls){const d=distToPolylineWithTangent(x,z,w).dist;if(d<3.2)return;if(d<9)tall*=.6}
    let bank=Infinity;
    for(const s of here.streams){
      const brook=s===ANCIENT_STREAMS.eridanos?brookDistance(x,z):undefined;
      const d=brook===undefined?distToPolylineWithTangent(x,z,s.pts).dist-s.width/2:brook-.55;
      bank=Math.min(bank,d);
    }
    if(bank<.6)return;
    // Towards the water the sward breaks up into tufts, shorter on the washed earth.
    const washed=step(.4,2.2,bank+1.3*(patch(x*.8,z*.8)-.5));cover*=.25+.75*washed;tall*=.55+.45*washed;
    // One chart says where turf lives, for the soil and for these blades.
    const lush=greenness(x,z),moist=dampness(x,z);
    wet=step(.18,.56,lush+.14*(patch(x*.9,z*.9)-.5))*(.84+.16*moist);
    tall*=1-.34*wet*(1-moist);
    const slope=Math.hypot(heightAt(x+.8,z)-heightAt(x-.8,z),heightAt(x,z+.8)-heightAt(x,z-.8))/1.6;
    // Grass thins as soil washes off the rock.
    cover*=(1-step(.55,1.15,slope))*(1-.86*onCrown(x,z));
    if(cover<.03)return;
    const hit=collisionWorld?.resolveCapsule(x,z,y+.02,.2,.5);
    if(hit?.hitCount&&!/^(traffic|resident):|^person$/.test(hit.hitTag??''))return;
    // Between houses feet, hens and goats keep it short; walls shelter a fringe.
    if(inside&&!civic){
      let held=0;
      for(const e of CIVIC_EXCLUSIONS){const a=(x-e.cx)/e.rx,b=(z-e.cz)/e.rz;if(a*a+b*b<1.2){held=1;break}}
      const open=Math.max(held*(.45+.45*step(.05,.18,slope)),step(.06,.24,slope),.22);
      cover*=Math.min(1,open+.5*lee+.32*wet)*(.30+.70*step(.34,.62,patch(x*.55+9,z*.55)));tall*=Math.min(.22,.12+.3*open)+.10*lee;
      // Water carriers and their animals tread the ground round a well bare.
      for(const w of publicWells){const d=Math.hypot(x-w.x,z-w.z);if(d<26){const k=step(5,26,d);cover*=k;tall*=.25+.75*k}}
    }
    // Many feet and browsing goats keep the square's turf under a hand's breadth.
    // They leave it uneven: bitten flat here, over a finger long a pace farther on.
    tall*=1-(.94-.17*step(.40,.72,patch(x*1.3+5,z*1.1)))*lawn*(1-step(.07,.18,slope));
    out[1]=Math.min(1,cover);out[2]=wet;out[3]=tall;
  };
}

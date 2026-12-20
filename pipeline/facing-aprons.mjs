// Fitted walking lines for the short approaches in athens_neighborhoods.js.
// The public lane only begins beyond the foot of each stair. These links
// are model hypotheses, independent of the archaeological street register.
import {crossesFootprint} from './narrow-passages.mjs';

const north=[27.5,-701.5],south=[-33,535.5],bend=[-31.54,535.964];
// Exterior waiting and turning space. Keep the former full runs clear of
// unrelated through traffic at the two long flights, also when searching
// for narrow diagonal links. These are planning margins, not masonry.
export const apronReserves=[
  // Reserve the former footprints for waiting and turning.
  {cx:141.5165460610358,cz:-636.121870045697,rotY:3.91416,halfW:1.5653936170212766,halfD:0.9550000000000001}, // 1349
  {cx:-747.6767420274692,cz:-619.6833911824136,rotY:9.77045,halfW:1.697872340425532,halfD:1.885}, // 1538
  {cx:-480.2377398102806,cz:182.1006352701897,rotY:2.8104530721693317,halfW:1.697872340425532,halfD:1.42}, // 7497
  {cx:144.2116699631406,cz:324.8177260899919,rotY:2.22164,halfW:1.697872340425532,halfD:1.42}, // 8576
  {cx:-404.51866098671815,cz:341.9124638514792,rotY:4.53974,halfW:1.2544,halfD:1.885}, // 8624
  {cx:-336.2706884863266,cz:570.1707058658329,rotY:5.305936995052127,halfW:1.0246808510638297,halfD:2.5050000000000003}, // 9747
  {cx:124.148412,cz:272.5285023,halfW:1.0246809,halfD:1.885,rotY:.6073303},   // 8028
  {cx:-672.20638,cz:142.7168997,halfW:1.0246809,halfD:1.885,rotY:-2.5378463}, // 6978
];

const west=[-640.25,-606.75],row=[125.5,274.5],corner=[-674.5,146];
const junctions=[
  // New paths from six front landings to existing vertices.
  [141.4628019038169,-636.1770113692651,true,[143.75,-636.25],[[141.32257768571617,-636.8223308007546],[142.2080288280044,-637.7830952868557],[143.75,-636.25]]], // 1349
  [-747.8944735688638,-620.2879800806594,true,[-744.75,-618.5],[[-747.7955805308345,-621.0463468567178],[-745.9177619247994,-621.6694650460275],[-744.75,-618.5]]], // 1538
  [-480.1156894206551,181.7456298302423,true,[-471,180.25],[[-479.4217709738808,181.265133015241],[-477.3116886251635,182.50762372629393],[-471,180.25]]], // 7497
  [144.60150070165074,324.5208557558178,true,[147.75,330.25],[[145.44541921037307,324.50665890279066],[146.51307132385102,325.99115755805406],[147.75,330.25]]], // 8576
  [-405.29159645521923,341.77767541898965,true,[-408.75,352.75],[[-406.29847107208604,342.31265533067733],[-405.36,344.35],[-408.75,352.75]]], // 8624
  [-337.6412104947087,571.0954059872455,true,[-331,572.75],[[-337.90967192469697,571.6987536984441],[-337.2379837853414,572.8194352618607],[-331,572.75]]], // 9747
  // [foot x, foot z, front, lane node, approach from this entrance]
  // The Melite feeder joins an existing bend of 7069, one node beyond
  // its entrance. Keep that turn available from either direction.
  [-672.9126935,141.6927385,true,corner,[[-673.9,140.95],[-674.35,142.2],[-674.25,143.75],corner]],
  [-638.7214129,-605.9827587,true,west],
  [-640.1192821,-604.209161,true,west,[[-639.58,-604.385],[-639.76,-605.32],west]],
  [124.8583916,273.5501255,true,row],
  [122.1425654,273.7598789,true,row,[[122.646973,273.133801],[123.8,274.8],row]],
  [25.94274,-701.02644,false,north],
  [26.79086,-699.99501,true,north,[[26.423427,-700.561652],[27.076083,-701.225210],north]],
  [-32.47442,536.47138,true,south],
  [-31.39913,535.35275,true,south,[bend,[-32.55,535.774],south]],
  [-25.71364,538.03047,true,south,[[-25.59,537.16],[-29.25,536.76],[-30.48,536.183],[-30.75,536.113],bend]],
];

export function facingAprons(landings,grid){
  const matches=new Map(),{cells,cost,at,X,Z,valid,obstacles,ground,gradeLimit}=grid;
  for(const [x,z,front,node,pts] of junctions){
    const id=landings.findIndex(d=>d.front===front&&Math.hypot(x-d.x,z-d.z)<.001);
    if(id<0)throw Error('Recheck fitted stair at '+[x,z]);
    const start=at(...node);
    if(!cells[start]||!Number.isFinite(cost[start])||X(start)!==node[0]||Z(start)!==node[1])
      throw Error('Lost receiving lane at '+node);
    matches.set(id,{start,node,pts});
  }
  // Keep the original lane mouths in the raster pass. The short approaches
  // are fitted below the raster resolution, after the trunks are settled.
  function attach({residentialPaths:paths,routedLandings:ids}){
    // Preserve the three tested receiving turns. Each is part of an
    // ordinary path and must still lead to the same next vertex.
    for(const [id,j,point,turn] of [
  // Keep the local junctions stable when the city changes.
  [1125,64,[143.75,-636.25],[143.5,-636]], // 1349
  [1446,1,[-744.75,-618.5],[-745,-618.25]], // 1538
  [7494,10,[-471,180.25],[-471,188.25]], // 7497
  [8500,2,[147.75,330.25],[146.25,334]], // 8576
  [10581,2,[-408.75,352.75],[-405.25,360.75]], // 8624
  [9692,15,[-331,572.75],[-326.25,580.75]], // 9747
      [7069,1,corner,[-681.75,146.75]],
      [1460,0,west,[-641.75,-612.25]],
      [8028,0,row,[126,274.5]],
    ]){
      const chain=paths[ids.indexOf(id)]?.pts;
      if(chain?.[j]?.join()!==point.join()||chain[j+1]?.join()!==turn.join())
        throw Error('Recheck fitted turn into landing '+id);
    }
    const additions=[];
    for(const [i,{node,pts}] of matches){
      if(!pts){
        const trunk=paths[ids.indexOf(i)]?.pts;
        const head=trunk?.[0];
        if(!head||head[0]!==node[0]||head[1]!==node[1])throw Error('Changed lane mouth '+i);
        // Preserve the two established bends outside the Kollytos row.
        // The new straight raster shortcut grazes a terrace reservation.
        if(node===south){
          const end=trunk.findIndex(([x,z])=>x===-43.75&&z===540.5);
          if(end<1)throw Error('Missing outer bend in Kollytos');
          trunk.splice(1,end-1,[-35.5,535.25],[-40.75,537.5]);
        }
        continue;
      }
      if(ids.includes(i))throw Error('Duplicate fitted start '+i);
      for(let j=1;j<pts.length;j++){
        const [x,z]=pts[j-1],[u,v]=pts[j],d=Math.hypot(u-x,v-z);
        // Require the full 1.08 m strip plus a nose allowance even on
        // paths that the ordinary planning capsule alone would clear.
        for(const b of obstacles){
          const r=Math.hypot(b.halfW,b.halfD)+.55;
          if(b.cx<Math.min(x,u)-r||b.cx>Math.max(x,u)+r||
             b.cz<Math.min(z,v)-r||b.cz>Math.max(z,v)+r)continue;
          if(crossesFootprint(x,z,u,v,b,.548))throw Error('Blocked fitted approach '+[i,j,b.cx,b.cz]);
        }
        const n=Math.ceil(d/.04);
        let y=ground(x,z);
        for(let k=0;k<=n;k++){
          const a=x+(u-x)*k/n,b=z+(v-z)*k/n,h=ground(a,b);
          if(!valid(a,b)||!(h>0)||Math.abs(h-y)>gradeLimit*d/n)throw Error('Bad ground at '+[i,j]);
          y=h;
        }
      }
      additions.push([i,{width:1.08,pts}]);
    }
    for(const [i,path] of additions){
      const after=ids.findIndex(n=>n>i),pos=after<0?ids.length:after;
      ids.splice(pos,0,i);paths.splice(pos,0,path);
    }
  }
  return {matches,attach};
}

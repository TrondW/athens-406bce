// Divides the wide land inside the city wall, behind the last houses, into the
// holdings that src/data/inner-fields.js lists. Run by `tools/open-ground.mjs --wide`,
// which knows what the ground must keep clear of.
//
// The land is found, not listed: every place inside the ring where a circle of
// fifteen metres fits between houses, streets, precincts and steep rock. It falls
// into neighbourhoods some seventy metres wide. Lanes run between those, plots
// inside each lie along the slope or along the wall, and a narrow balk stays
// between two plots. A way for the guard runs along the foot of the wall.
const ROOM=7.5,LEAST=1500,GUARD=12.2,LANE=1.9;
// Ground that stays open for a reason, as [x, z, radius].
const kept=[
  [0,20,330,'the slopes of the Acropolis: precincts, the Peripatos and the Pelargikon, which an oracle wanted unworked (Thuc. 2.17)'],
  [-622,-30,150,'the hill of the Assembly'],
  [-600,-170,95,'the hill of the Nymphs'],
  [-680,-700,95,'the space between the great gates, where processions form'],
];
const f=v=>+v.toFixed(2);
export async function layFields({free,at,X0,Z0,N,heightAt,ring,houses,roads,onPath,master,src,RNG,beyond}){
  // Outside the wall the same rules hold, but only some neighbourhoods are worked, nobody
  // has a hut there, and the track at the foot of the wall runs on past the rest.

  const {onCrown}=await src('materials/ground-layers.js'),{distToPolylineWithTangent:toLine}=master;
  const pos=k=>[X0+k%N+.5,Z0+Math.floor(k/N)+.5],wall=(x,z)=>toLine(x,z,ring,true).dist;
  const grade=(x,z,e=4)=>[(heightAt(x+e,z)-heightAt(x-e,z))/(2*e),(heightAt(x,z+e)-heightAt(x,z-e))/(2*e)];
  // Distance to the nearest cell that is `off`, by two sweeps.
  const reach=off=>{const d=new Float32Array(N*N);for(let k=0;k<N*N;k++)d[k]=off(k)?0:1e6;const q=Math.SQRT2;
    for(let k=N+1;k<N*N;k++)if(d[k])d[k]=Math.min(d[k],d[k-1]+1,d[k-N]+1,d[k-N-1]+q,d[k-N+1]+q);
    for(let k=N*N-N-2;k>=0;k--)if(d[k])d[k]=Math.min(d[k],d[k+1]+1,d[k+N]+1,d[k+N+1]+q,d[k+N-1]+q);return d};
  const usable=new Uint8Array(N*N);
  for(let k=0;k<N*N;k++)if(free[k]){const [x,z]=pos(k);if(!beyond&&kept.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||onCrown(x,z)>.35)continue;if(Math.hypot(...grade(x,z))<.27&&wall(x,z)>14.4)usable[k]=1}
  const inner=reach(k=>!usable[k]),core=reach(k=>inner[k]>=ROOM),land=new Uint8Array(N*N);
  for(let k=0;k<N*N;k++)land[k]=usable[k]&&core[k]<ROOM?1:0;
  // Connected pieces of a useful size.
  const seen=new Uint8Array(N*N),pieces=[];
  for(let s=0;s<N*N;s++)if(land[s]&&!seen[s]){const q=[s];seen[s]=1;for(let i=0;i<q.length;i++)for(const n of [q[i]-1,q[i]+1,q[i]-N,q[i]+N])if(land[n]&&!seen[n]){seen[n]=1;q.push(n)}if(q.length>=LEAST)pieces.push(q)}
  const fields=[],ways=[],owner=new Int16Array(N*N).fill(-1),patches=[];
  for(const cells of pieces){
    const r=new RNG('inner land/'+pos(cells[0]).map(Math.round)),n=Math.max(1,Math.round(cells.length/5200)),base=patches.length;
    let seeds=Array.from({length:n},()=>pos(cells[r.int(0,cells.length-1)]));
    const nearest=(x,z)=>{let a=0,d=1e9,e=1e9,b=-1;for(let i=0;i<n;i++){const q=Math.hypot(x-seeds[i][0],z-seeds[i][1]);if(q<d){e=d;b=a;d=q;a=i}else if(q<e){e=q;b=i}}return [a,b,d,e]};
    for(let turn=0;turn<14;turn++){const sum=seeds.map(()=>[0,0,0]);for(let i=0;i<cells.length;i+=3){const [x,z]=pos(cells[i]),q=sum[nearest(x,z)[0]];q[0]+=x;q[1]+=z;q[2]++}seeds=sum.map((q,i)=>q[2]?[q[0]/q[2],q[1]/q[2]]:seeds[i])}
    const mine=seeds.map(()=>[]),seam=new Map();
    for(const k of cells){const [x,z]=pos(k),[a,b,d,e]=nearest(x,z);mine[a].push(k);
      // Metres to the line half way to the next neighbourhood: the lane.
      const off=n>1?(e*e-d*d)/(2*Math.hypot(seeds[a][0]-seeds[b][0],seeds[a][1]-seeds[b][1])):1e9;
      if(off>LANE)owner[k]=base+a;else if(off<.8){const key=Math.min(a,b)+','+Math.max(a,b);if(!seam.has(key))seam.set(key,[]);seam.get(key).push([x,z])}}
    for(const [key,list] of seam){
      const [a,b]=key.split(',').map(i=>seeds[+i]),l=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=-(b[1]-a[1])/l,tz=(b[0]-a[0])/l,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,along=list.map(([x,z])=>(x-mx)*tx+(z-mz)*tz).sort((p,q)=>p-q);
      const lo=along[0],hi=along.at(-1);if(hi-lo<9)continue;
      // Feet and carts do not run a ruled line. They stay inside the lane.
      const m=Math.max(2,Math.round((hi-lo)/11)),pts=Array.from({length:m+1},(_,i)=>{const t=lo+(hi-lo)*i/m,s=i%m?r.range(-.55,.55):0;return [mx+tx*t-tz*s,mz+tz*t+tx*s]});
      ways.push({w:2.3,pts,lane:true});
    }
    for(let i=0;i<n;i++){
      const [x,z]=seeds[i],[gx,gz]=grade(x,z,22),steep=Math.hypot(gx,gz),near=toLine(x,z,ring,true);
      // Along the contour on a slope, along the wall on level ground.
      const yaw=steep>.06?Math.atan2(-gx,-gz):Math.atan2(-near.tz,near.tx);
      patches.push({x,z,yaw,cells:mine[i],id:base+i,r:new RNG('inner patch/'+Math.round(x)+','+Math.round(z))});
    }
  }
  // Between the worked neighbourhoods some lie open, never two side by side, so every lane leads somewhere.
  if(beyond){const pick=new RNG('outer land'),open=[];for(let i=patches.length-1;i>=0;i--){const {x,z}=patches[i];if(open.some(o=>Math.hypot(o.x-x,o.z-z)<125)||!pick.chance(.9))continue;open.push(patches[i]);patches.splice(i,1)}
    for(let i=ways.length-1;i>=0;i--){const [x,z]=ways[i].pts[ways[i].pts.length>>1];if(!patches.some(o=>Math.hypot(o.x-x,o.z-z)<62))ways.splice(i,1)}}
  // Plots: split the box round a neighbourhood until a piece is a day or two of work.
  for(const p of patches){
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw),{r}=p,local=k=>{const [x,z]=pos(k),a=x-p.x,b=z-p.z;return [c*a-s*b,s*a+c*b]};
    let [a,b,e,g]=[1e9,-1e9,1e9,-1e9];for(const k of p.cells){const [u,v]=local(k);a=Math.min(a,u);b=Math.max(b,u);e=Math.min(e,v);g=Math.max(g,v)}
    const own=(u,v)=>owner[at(p.x+c*u+s*v,p.z-s*u+c*v)]===p.id;
    const split=(a,b,e,g)=>{
      const U=b-a,V=g-e,want=r.range(400,860);
      if(U*V>want&&Math.max(U,V)>15||Math.max(U,V)>2.3*Math.min(U,V)&&Math.max(U,V)>18){const t=r.range(.40,.60),gap=r.chance(.25)?1.5:.6;
        if(U>V*1.05){split(a,a+U*t-gap,e,g);split(a+U*t+gap,b,e,g)}else{split(a,b,e,e+V*t-gap);split(a,b,e+V*t+gap,g)}return}
      // Draw the sides in until the whole plot is on this land.
      for(let turn=0;turn<90&&b-a>7&&g-e>6;turn++){
        const side=(n,at)=>{let bad=0,m=0;for(let i=0;i<=n;i++){m++;if(!own(...at(i/n)))bad++}return bad/m};
        const bad=[side(24,t=>[a,e+(g-e)*t]),side(24,t=>[b,e+(g-e)*t]),side(32,t=>[a+(b-a)*t,e]),side(32,t=>[a+(b-a)*t,g])],most=Math.max(...bad);
        if(!most){let hole=0;for(let i=1;i<16;i++)for(let j=1;j<12;j++)if(!own(a+(b-a)*i/16,e+(g-e)*j/12))hole++;if(!hole)break;(b-a>g-e)?(b-=1):(g-=1);continue}
        const i=bad.indexOf(most);if(i===0)a+=.6;else if(i===1)b-=.6;else if(i===2)e+=.6;else g-=.6;
        if(turn===89)return;
      }
      if(b-a<8||g-e<6.4)return;
      const u=(a+b)/2,v=(e+g)/2,x=p.x+c*u+s*v,z=p.z-s*u+c*v,[gx,gz]=grade(x,z,6);
      fields.push({x,z,yaw:Math.atan2(s,c),w:(b-a)/2,d:(g-e)/2,p,steep:Math.hypot(gx,gz),wall:wall(x,z),house:Math.min(...houses.map(h=>Math.hypot(h.x-x,h.z-z)-Math.hypot(h.w,h.d)*.7))});
    };
    split(a,b,e,g);
  }
  // Who has which plot. Floors first, they want level ground and wind; then the
  // refugees, who "settled along the walls" (Thuc. 2.17); then what a town eats.
  const r=new RNG('inner uses'),gap=(q,list)=>Math.min(1e9,...list.map(o=>Math.hypot(o.x-q.x,o.z-q.z))),of=use=>fields.filter(q=>q.use===use);
  for(const q of [...fields].filter(q=>q.w>8&&q.d>7.6&&q.steep<.09).sort((a,b)=>a.steep-b.steep))if(of('floor').length<3&&gap(q,of('floor'))>170)q.use='floor';
  const huts=[];
  for(const q of [...fields].sort((a,b)=>a.wall-b.wall)){
    if(beyond||q.use||q.steep>.13||q.w<4.9||q.d<4.9||gap(q,of('camp'))<44||q.wall>95&&q.house>40)continue;
    const nu=Math.max(1,Math.floor(2*q.w/9.4)),nv=Math.max(1,Math.floor(2*q.d/9.6)),c=Math.cos(q.yaw),s=Math.sin(q.yaw);q.use='camp';
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      if(nu*nv>3&&r.chance(.16))continue;
      const u=(i-(nu-1)/2)*2*q.w/nu+r.range(-.5,.5),v=(j-(nv-1)/2)*2*q.d/nv+r.range(-.4,.4),turn=(nv>1?(j<nv/2?0:Math.PI):r.chance(.5)?0:Math.PI)+r.range(-.16,.16);
      huts.push([f(q.x+c*u+s*v),f(q.z-s*u+c*v),f(Math.atan2(Math.sin(q.yaw+turn),Math.cos(q.yaw+turn))),f(r.range(.82,1.0))]);
    }
  }
  const mix={near:[['beds',.44],['orchard',.28],['vines',.14],['stubble',.14]],far:[['vines',.27],['stubble',.18],['olives',.20],['beds',.12],['orchard',.12],['fallow',.11]],steep:[['pasture',.50],['olives',.32],['vines',.18]]};
  for(const q of fields)if(!q.use){
    const list=mix[q.steep>.17?'steep':q.house<34?'near':'far'],beside=fields.filter(o=>o.use&&o!==q&&Math.hypot(o.x-q.x,o.z-q.z)<34).map(o=>o.use);
    if(q.w*q.d*4>430&&q.steep<=.17&&gap(q,of('pasture'))>105){q.use='pasture';continue}
    // The same thing three times in a row is a plantation, not a neighbourhood.
    const weigh=list.map(([k,w])=>[k,w*(k==='beds'&&q.steep>.12?0:1)*Math.pow(.45,beside.filter(b=>b===k).length)]);
    let t=r.random()*weigh.reduce((a,[,w])=>a+w,0);q.use=weigh.find(([,w])=>(t-=w)<=0)?.[0]??weigh[0][0];
  }
  // One well serves the gardens of a neighbourhood.
  const wells=[];for(const q of of('beds'))if(gap(q,wells)>46&&q.w>6.5){q.well=1;wells.push(q)}
  // The way of the guard along the wall: nothing may bar the men who run to the towers.
  const isFree=(x,z,p=1)=>{for(let i=-p;i<=p;i++)for(let j=-p;j<=p;j++)if(!free[at(x+i,z+j)])return false;return true},beside=(x,z)=>{if(beyond)return true;for(let q=0;q<6.3;q+=.6)for(const d of [6,10])if(land[at(x+d*Math.cos(q),z+d*Math.sin(q))])return true;return false};
  const side=beyond?-1:1;
  {let run=[];const end=()=>{if(run.length>4)ways.push({w:2.0,pts:run.filter((_,i)=>i%2===0||i===run.length-1),guard:true});run=[]};
    for(let i=0;i<ring.length;i++){const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],l=Math.hypot(u-x,v-z),tx=(u-x)/l,tz=(v-z)/l;
      for(let q=2;q<l;q+=4){const a=x+tx*q-tz*GUARD*side,b=z+tz*q+tx*GUARD*side;if(wall(a,b)<GUARD-1.2)continue;if(isFree(a,b)&&beside(a,b))run.push([a,b]);else end()}}end()}
  // Lanes go on to the guard's way at one end and to a street or a trodden path at the other.
  const street=(x,z)=>onPath(x,z,false)||roads.some(o=>toLine(x,z,o.pts).dist<o.half+.4),ends=[],lanes=ways.filter(w=>w.lane);
  for(const w of lanes)for(const last of [false,true]){
    const p=last?w.pts.at(-1):w.pts[0];
    // Three lanes meet: no end there.
    if(lanes.some(o=>o!==w&&o.pts.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<5))||ends.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<20))continue;
    const d=wall(p[0],p[1]);let more=null;
    if(d<27){const n=toLine(p[0],p[1],ring,true),s=(d-GUARD);let best=null;for(let q=0;q<6.283;q+=.05){const a=p[0]+s*Math.cos(q),b=p[1]+s*Math.sin(q),e=wall(a,b);if(!best||e<best[2])best=[a,b,e]}more=[[best[0],best[1]]]}
    else{
      // Breadth first over free ground.
      const from=at(...p),back=new Map([[from,-1]]),q=[from];let hit=-1;
      for(let i=0;i<q.length&&i<9000;i++){const [x,z]=pos(q[i]);if(i&&street(x,z)){hit=q[i];break}for(const n of [q[i]-1,q[i]+1,q[i]-N,q[i]+N,q[i]-N-1,q[i]+N+1,q[i]-N+1,q[i]+N-1])if(!back.has(n)){const [a,b]=pos(n);if(Math.hypot(a-p[0],b-p[1])<60&&(free[n]||onPath(a,b,false)||street(a,b))&&owner[n]<0){back.set(n,q[i]);q.push(n)}}}
      if(hit>=0){const line=[];for(let k=hit;k!==-1;k=back.get(k))line.push(pos(k));line.reverse();more=line.filter((_,i)=>i&&(i%4===0||i===line.length-1))}
    }
    if(!more)continue;ends.push(p);ways.push({w:1.7,pts:[p,...more]});
  }
  fields.sort((a,b)=>a.x-b.x||a.z-b.z);
  const count={};for(const q of fields){const c=count[q.use]??=[0,0];c[0]++;c[1]+=Math.round(4*q.w*q.d)}
  console.log(pieces.map(p=>{const [x,z]=pos(p[p.length>>1]);return `${p.length} m2 at ${Math.round(x)},${Math.round(z)}`}).join('\n'));console.log(fields.length,'plots',JSON.stringify(count),huts.length,'huts',ways.length,'ways');
  if(beyond)return `// Written by tools/open-ground.mjs --outside (rules in tools/inner-fields.mjs). The strip
// at the outer foot of the city wall: a trodden track, plots and lanes, all conjectural.
// Rows as in data/inner-fields.js.
export const outerFields=[\n${fields.map(q=>'  '+JSON.stringify([q.use,f(q.x),f(q.z),f(q.yaw),f(q.w),f(q.d),...q.well?[1]:[]])).join(',\n')}\n];
export const outerWays=[\n${ways.map(w=>'  '+JSON.stringify([w.w,w.pts.map(p=>p.map(f))])).join(',\n')}\n];
`;
  return `// Written by tools/open-ground.mjs --wide (rules in tools/inner-fields.mjs). The land
// inside the city wall behind the last houses. Every plot, lane, well and hut is conjectural.
// Plots: [use, x, z, turn, half length, half depth, 1 with a well]. Ways: [width, line].
// Huts of country people: [x, z, turn of the door, scale].
export const innerFields=[\n${fields.map(q=>'  '+JSON.stringify([q.use,f(q.x),f(q.z),f(q.yaw),f(q.w),f(q.d),...q.well?[1]:[]])).join(',\n')}\n];
export const innerWays=[\n${ways.map(w=>'  '+JSON.stringify([w.w,w.pts.map(p=>p.map(f))])).join(',\n')}\n];
export const innerHuts=${JSON.stringify(huts)};
`;
}

// Extra residents for offline filming only (`?crowd=film`). They come from the
// same figures, roads and clearance test as the city's own crowd, and use
// their own random stream, so the ordinary city is unchanged.
function stream(seed){
  return ()=>{
    seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
const women=new Set([3,4,8,9]);

// Open ground where people gathered: centre, radius and number of groups.
export const gatherings=[
  [-366,-478,24,16],[-355,-455,32,24],[-340,-380,38,30],[-290,-340,28,18],[-375,-335,24,14],
  [-320,-430,30,22],[-420,-530,16,8],
  [-88,-24,17,12],[-52,-30,15,9],[-8,-34,14,8],[42,-8,13,7],
  [-446,-446,9,5],[-449,-462,7,3],
  [96,146,22,14],[-664,-770,18,10],[-700,-810,18,10],
];

export function filmCrowd(agents,canPlaceAt,{seed=406}={}){
  const random=stream(seed),people=[0,1,2,3,4,6,8,9],first=agents.length;
  const pick=not=>{let a;do a=people[Math.floor(random()*people.length)];while(a===not);return a};
  for(const a of agents.slice()){
    if(a.kind!=='walker')continue;
    // Fall in between two of the existing walkers, on the other side.
    agents.push({...a,archIdx:pick(a.archIdx),u:(a.u+.37/60+random()*.012)%1,
      dir:random()<.5?1:-1,speed:a.speed*(.87+.24*random()),
      laneOffset:-a.laneOffset*.8+(random()-.5)*.7,phase:random()*Math.PI*2,scale:.93+random()*.14});
  }
  // The ramp to the Propylaea has no road of its own in the city's crowd.
  const pts=[[-234,-2.8],[-150,-20.9]],total=Math.hypot(84,18.1);
  const pre={road:{id:'film_ramp',pts,width:10},cum:[0,total],total,closed:false};
  for(let i=0;i<34;i++)agents.push({kind:'walker',archIdx:pick(-1),pre,u:(i+random())/34,dir:i%3?1:-1,
    speed:(.8+.3*random())/total,laneOffset:(random()-.5)*8,phase:random()*Math.PI*2,scale:.93+random()*.14,strideAmp:1});
  // Errands: straight walks over open ground. The city's wanderers circle a
  // fixed point, which reads as gliding on film. Each gets somewhere to go.
  const still=agents.filter(a=>a.kind!=='walker'&&a.kind!=='wander'&&a.x!==undefined&&a.fixedY===undefined);
  const free=(x,z)=>canPlaceAt(x,z,.9)&&!still.some(s=>Math.abs(s.x-x)<1.1&&Math.abs(s.z-z)<1.1);
  const errand=(x,z,least,most)=>{
    for(let i=0;i<10;i++){
      const a=random()*Math.PI*2,sx=Math.cos(a),sz=Math.sin(a),half=[0,0];
      for(const [k,sign] of [[0,-1],[1,1]])while(half[k]<most/2&&free(x+sign*sx*(half[k]+1),z+sign*sz*(half[k]+1)))half[k]++;
      const total=half[0]+half[1];
      if(total<least)continue;
      const pts=[[x-sx*half[0],z-sz*half[0]],[x+sx*half[1],z+sz*half[1]]];
      return {road:{id:'film_errand',pts,width:1},cum:[0,total],total,closed:false};
    }
    return null;
  };
  const walk=(pre,extra={})=>({kind:'walker',archIdx:pick(-1),pre,u:.12+random()*.76,dir:random()<.5?1:-1,errand:true,
    speed:(.85+.45*random())/pre.total,laneOffset:0,phase:random()*Math.PI*2,scale:.93+random()*.14,strideAmp:1,...extra});
  for(let i=0;i<agents.length;i++){
    const a=agents[i];
    if(a.kind!=='wander')continue;
    const pre=errand(a.cx,a.cz,9,30);
    if(pre){agents[i]=walk(pre,{archIdx:a.archIdx===5?0:a.archIdx,scale:a.scale});continue}
    agents[i]={...a,kind:'circle',x:a.cx,z:a.cz,yaw:a.phase,strideAmp:0};still.push(agents[i]);
  }
  const taken=[];
  const clear=(x,z,gap)=>canPlaceAt(x,z,gap)&&taken.every(([a,b])=>(a-x)**2+(b-z)**2>gap*gap);
  for(const [cx,cz,radius,count] of gatherings)for(let g=0;g<count;g++){
    let x=0,z=0,found=false;
    for(let i=0;i<14&&!found;i++){
      const a=random()*Math.PI*2,d=Math.sqrt(random())*radius;
      x=cx+Math.cos(a)*d;z=cz+Math.sin(a)*d;found=clear(x,z,2.3);
    }
    if(!found)continue;
    const n=random()<.3?4:random()<.55?3:2,r=[0,0,.5,.62,.8][n],turn=random()*Math.PI*2,group=[];
    let last=-1;
    for(let i=0;i<n;i++){
      const a=turn+i/n*Math.PI*2+(random()-.5)*.2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
      if(!clear(px,pz,.8))continue;
      last=pick(last);group.push([px,pz]);
      agents.push({kind:'circle',isPaired:true,archIdx:last,x:px,z:pz,
        yaw:Math.atan2(x-px,z-pz)+(random()-.5)*.3,phase:random()*Math.PI*2,scale:.92+random()*.14,strideAmp:0,
        carriedProp:random()<.3?(women.has(last)?(random()<.6?'basket':'amphora'):random()<.5?'staff':'scroll'):null});
    }
    taken.push(...group);still.push(...group.map(([x,z])=>({x,z})));
  }
  // Under the roof of the stoa, and picking in the vineyard before the gate.
  for(const [cx,cz,n] of [[-398.5,-493,3],[-396.5,-487,2],[-399.5,-480.5,3],[-401,-475,2],[-399,-466,3]])for(let i=0;i<n;i++){
    const a=cz+i/n*Math.PI*2,r=n>2?.72:.5;
    agents.push({kind:'circle',isPaired:true,archIdx:pick(-1),x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,yaw:Math.atan2(-Math.cos(a),-Math.sin(a)),
      phase:random()*Math.PI*2,scale:.94+random()*.12,strideAmp:0,carriedProp:null});
  }
  for(const [i,[x,z]] of [[-640.6,-857],[-636.4,-860.4],[-630.9,-856.1],[-633.4,-864.3],[-626.4,-859.9],[-628.9,-864.9],[-622.6,-858.6]].entries())
    agents.push({kind:'circle',archIdx:[3,0,8,4,1,9,2][i],x,z,yaw:i%2?Math.PI-.35:-.35,phase:i*1.3,scale:.95+.02*i%.1,strideAmp:0,carriedProp:null});
  // As many people crossing the square as standing in it.
  for(const [cx,cz,radius,count] of gatherings)for(let g=0;g<count*3;g++){
    const a=random()*Math.PI*2,d=Math.sqrt(random())*radius,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
    if(!free(x,z))continue;
    const pre=errand(x,z,10,44);
    if(!pre)continue;
    const one=walk(pre);agents.push(one);
    // A third of them have company.
    if(random()<.33)agents.push({...one,archIdx:pick(one.archIdx),laneOffset:.68,phase:random()*Math.PI*2,scale:.93+random()*.14});
  }
  return agents.length-first;
}

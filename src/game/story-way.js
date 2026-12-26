// Directions as somebody in the street would give them: which way to turn,
// something to look out for, and where to ask again. No numbers, no compass.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function say(points,goal,[x,z],places,step={}){
  if(Math.hypot(goal[0]-x,goal[1]-z)<12)return 'It’s here. Look round.';
  if(!points||points.length<2)return 'I couldn’t tell you from here. Ask somebody a bit further on.';
  const at=(from,m)=>{let i=0,left=m,p=from;while(i<points.length-1){const [a,b]=[points[i],points[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>=left)return [a[0]+(b[0]-a[0])*left/l,a[1]+(b[1]-a[1])*left/l];left-=l;i++}return points.at(-1)};
  const total=points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
  // The first real bend.
  let bend=null;
  for(let m=14;m<Math.min(total-12,260);m+=6){const a=at(null,m-10),b=at(null,m),c=at(null,m+12),t=wrap(Math.atan2(c[0]-b[0],-(c[1]-b[1]))-Math.atan2(b[0]-a[0],-(b[1]-a[1])));if(Math.abs(t)>.75){bend={m,side:t>0?'right':'left'};break}}
  // Something along the way that has a name.
  let mark=null,best=1e9;
  for(const p of places){if(!p.r||Math.hypot(p.at[0]-goal[0],p.at[1]-goal[1])<30||Math.hypot(p.at[0]-x,p.at[1]-z)<45)continue;
    for(let m=50;m<total;m+=25){const q=at(null,m),d=Math.hypot(p.at[0]-q[0],p.at[1]-q[1]);if(d<38&&m<best){best=m;mark=p}}}
  const name=p=>p.name.replace(/^(The|A) /,(s,a)=>a.toLowerCase()+' '),the=p=>/^(the|a) /.test(name(p))||/^(Propylaia|Mounichia|Phaleron|Pnyx|Kynosarges|Artemis|Apollo|Eros|Amynos|Asklepios|Homes|Houses|Athena)/.test(p.name)?name(p).replace(/^Pnyx/,'the Pnyx').replace(/^Propylaia/,'the Propylaia'):'the '+name(p);
  const near=total<70,first=bend?(bend.m<45?'Just here to the '+bend.side:'Straight on, then to the '+bend.side):'Straight on',
    then=mark?', as far as '+the(mark):'';
  const far=Math.hypot(points.at(-1)[0]-goal[0],points.at(-1)[1]-goal[1])>25;
  return first+then+'. '+(near?'You can nearly see it from here.':far?'Ask somebody again there.':total>400?'It’s quite a walk.':'It isn’t far.');
}

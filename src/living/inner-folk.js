// Who works on the land inside the wall (world/inner-fields-plan.js), and the
// sheep and goats the country people brought in and did not send to Euboia
// (Thucydides 2.14 sends the flocks there; a few milk animals stay). Conjectural.
import {RNG} from '../core/rng.js';
import {plotPoint,plots,PITCH} from '../world/inner-fields-plan.js';

const wool=[0xc7b48f,0x9a8f80,0xd9cfb6,0x7c6a55,0xa7705a,0xb99a68,0x8b939a,0xe2dac6];
const jobs={
  beds:[['hoe',['mattock']],['turnOver',[]],['hip',[]]],vines:[['turnOver',[]],['standR',['hand-basket']]],orchard:[['standR',['hand-basket']],['hip',[]]],
  fallow:[['hoe',['mattock']]],stubble:[['turnOver',[]]],pasture:[['lean',['staff']]],
};
export function innerPosts(){
  const out=[];
  for(const f of plots){
    const r=new RNG('inner folk/'+f.i),list=jobs[f.use];if(!list||f.outer&&f.i%3||!r.chance(f.use==='pasture'?.7:f.use==='beds'?.6:.3))continue;
    const people=[],n=f.use==='beds'&&r.chance(.4)?2:1;
    for(let i=0;i<n;i++){
      const [act,things]=list[r.int(0,list.length-1)],u=r.range(-.5,.5)*f.w,v=f.use==='beds'?(Math.round(r.range(-.4,.4)*f.d/PITCH)+.5*(Math.floor((2*f.d-1)/PITCH)%2))*PITCH:r.range(-.4,.4)*f.d,[x,z]=plotPoint(f,u,v),[a,b]=plotPoint(f,u+.2,v+(r.chance(.5)?1:-1)),woman=act!=='hoe'&&act!=='lean'&&r.chance(.5);
      people.push({x,z,yaw:Math.atan2(a-x,b-z),act,things,room:.3,who:{sex:woman?'women':'men',age:r.pick(['adult','adult','youth','elder']),cloth:r.pick(wool),...(woman?{cap:true}:{dress:'tunic',bare:true,wears:[r.chance(.6)?'strawHat':'pilos']})}});
    }
    out.push({x:people[0].x,z:people[0].z,when:f.use==='pasture'?'watch':'work',talk:false,people});
  }
  return out;
}
export function innerBeasts(){
  return plots.filter(f=>f.use==='pasture').flatMap(f=>{
    const r=new RNG('inner flock/'+f.i),goats=r.chance(.5),n=Math.min(6,2+Math.floor(f.w*f.d/22));
    return Array.from({length:n},(_,i)=>{const a=i*2.4+r.range(-.3,.3),d=Math.sqrt((i+.5)/n)*.72,[x,z]=plotPoint(f,d*f.w*Math.cos(a),d*f.d*Math.sin(a)),graze=r.chance(.65);
      return [goats?(graze?'goat_grazing':'goat_standing'):graze?'sheep_grazing':'sheep_alert',x,z,r.range(0,6.283),f.i*3.3+i,graze||r.chance(.5)?{}:{lies:true}]});
  });
}

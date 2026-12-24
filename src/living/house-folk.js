// People at home in the larger houses, from the list in city/grand-goods.js.
// They are made only when the visitor is at the house itself.
import {standingPlots,grandPoint} from '../city/grand-plots.js';
import {goodsOf} from '../city/grand-goods.js';

export function housePosts(){
  return standingPlots.flatMap(p=>(goodsOf[p.id].cast??[]).map(({when,talk=false,people})=>{
    const list=people.map(([x,z,turn,act,who,things=[],lift=0])=>{
      const [X,Z]=grandPoint(p,x,z),sit=act==='sit'||things.includes('stool');
      return {x:X,z:Z,yaw:turn+p.yaw,act,who,things,lift,trusted:true,sit,court:true};
    });
    // Named in the plan, so the dice are not asked: the hour alone decides.
    return {x:list[0].x,z:list[0].z,when,talk,reach:30,sure:true,people:list};
  }));
}

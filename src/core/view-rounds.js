// The held view (steady-view.js) spares most frames the choice of what to draw,
// but the frame in which it ran out did all of it: every third or fourth frame
// of a walk took twice as long as its neighbours, and that is felt as a
// stumble. Here four held views run out one after the other, each batch keeps
// to one of them, and a frame renews one view with its quarter of the batches.
import {Vector3} from 'three';
import {steadyView} from './steady-view.js';
const LEAST=3*Math.PI/180,MOST=15*Math.PI/180;
export function viewRounds(n=4){
  const views=Array.from({length:n},()=>steadyView()),epochs=new Int32Array(n),way=new Vector3(),before=new Vector3();
  let epoch=0,latest=0,due=0,fresh=-1,rate=0,round=0,homes=0;
  const stats={taken:0,held:0,kept:0,chosen:0};
  function turning(camera){
    way.setFromMatrixColumn(camera.matrixWorld,2).normalize();
    const a=before.lengthSq()?Math.acos(Math.min(1,Math.max(-1,way.dot(before)))):0,left=before.z*way.x-before.x*way.z;before.copy(way);
    // A cut to another place is not a turn.
    rate=Math.max(a>.35?0:a,rate*.85);round+=.5*((a>.35?0:left)-round);
  }
  return {
    stats,
    get lens(){return views[latest].lens},
    /** Lets go of the views that no longer cover what this camera sees. True if none needs renewing in this frame. */
    holds(camera,projection){
      turning(camera);fresh=due=-1;
      let empty=-1;
      for(let g=0;g<n;g++){
        if(epochs[g]&&views[g].holds(camera,projection))continue;
        if(epochs[g]){epochs[g]=0;due=g}else empty=g;
      }
      if(due<0)due=empty;
      if(due<0){stats.held++;return true}
      return false;
    },
    /** Renews the view that is due. The faster the head turns, the wider it is made and the further it looks ahead, so that it lasts some frames. */
    take(camera,projection){
      if(due<0)due=(latest+1)%n;
      const room=Math.min(MOST,Math.max(LEAST,rate*5));
      views[due].take(camera,projection,room,Math.max(-.7*room,Math.min(.7*room,4*round)));
      epochs[due]=++epoch;latest=fresh=due;stats.taken++;
    },
    drop(){for(let g=0;g<n;g++){epochs[g]=0;views[g].drop()}due=0;fresh=-1},
    /** Whether this batch can stay as it was chosen. If not it joins the newest view, and goes back to its own when that is renewed.
        `sun` is the number of the light's place for which it must hold the casters (0: none needed), `seen` whether the eye meets it at all. */
    keeps(mesh,sun=0,seen=true){
      const seat=mesh._seat??={home:homes++%n,group:0,epoch:-1,sun:-1};
      if((!sun||seat.sun===sun)&&(!seen||epochs[seat.group]===seat.epoch&&(fresh!==seat.home||seat.group===fresh))){stats.kept++;return true}
      seat.group=latest;seat.epoch=epochs[latest];stats.chosen++;return false;
    },
  };
}

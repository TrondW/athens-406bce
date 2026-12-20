// A survey can reach the same camera long before the cart. Observe it on
// its normal route, without changing the simulation, lens or street layout.
import {CART_ROUTES} from '../src/city/cart-routes.js';

export function approachDepth(view,x,z){
  const [a,b]=view.posXZ,dx=view.targetXZ[0]-a,dz=view.targetXZ[1]-b;
  const distance=Math.hypot(dx,dz),u=x-a,v=z-b;
  if(!(distance>0)||Math.abs(u*dz-v*dx)>2.5*distance)return null;
  return (u*dx+v*dz)/distance;
}

export async function watchCart(engine,view,tick,status){
  const route='acharnian_road';
  const id=CART_ROUTES.findIndex(r=>r.roadId===route);
  const cart=engine.worldRoot.getObjectByName('athens-traffic:ox-cart-'+id);
  if(!cart)throw Error('Missing Acharnian cart');
  const pos=cart.position.clone();
  function location(){
    cart.getWorldPosition(pos).sub(engine.worldRoot.position);
    return pos.toArray();
  }
  const start=await tick();
  let now=start,second=-1;
  while(now-start<200000){
    const [x,y,z]=location(),depth=approachDepth(view,x,z);
    if(depth>=5.25&&depth<=12){
      return {arrival:{route,waitMs:now-start,start:[x,y,z]},location};
    }
    const elapsed=Math.floor((now-start)/1000);
    if(elapsed!==second){
      status('Waiting for the Acharnian cart · '+elapsed+' s');
      second=elapsed;
    }
    now=await tick();
  }
  throw Error('The cart did not cross the camera in time. Start the survey nearer the crossroads.');
}

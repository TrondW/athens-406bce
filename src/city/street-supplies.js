// Local +Z points out of the baking chamber. The plot includes working
// room in front, clear of the neighbouring stall, house or gate passage.
const plots=rows=>rows.map(([x,z,rotY])=>({x,z,rotY}));
export const ovenSites=plots([
  [-333.32,-370.31,.45],[-463.66,-282.33,1.10],[-544.33,-132,-.60],
  [215,42,.56],[252.34,-68.66,-1.65],[-669.98,-757.32,.80],
]);
// Stand on the uphill side so the baker can pass a loaf straight to
// the board. Leave the mouth and the approach from the market open.
export const bakery={
  oven:ovenSites[3],board:{x:-2.47,z:.47,w:2.26,d:.846},
  // Wrap the sack around the end of the bench, clear of the diagonal
  // foot course of the dedication above it.
  grain:{x:-3.92,z:1.24},peel:{x:1.53,z:-.08},
};

export const troughSites=plots([
  [-455.65,-314.02,1.20],[235.66,49.65,-1.97],
  [155.03,165.30,-.15],[-730.38,-820.68,-.79],
]);

const stock=plots([
  [-358.02,-454.99,.35],[-342,-418,1.15],[-308,-348,-.50],
  [-463.67,-257.36,.8],[-421.34,-335.30,.62],[-428.63,-337.29,-2.13],[-416,-335,.25],
  [238.97,40.29,1.32],[251,-47.01,.15],[84.64,153.65,.60],[118,149.67,-.30],
  [-698,-774,.72],[-730.41,-743.69,.95],
]);

// Move the feet with the entire group, including the pitcher on alternate
// stands. A single pitch for the three baskets would leave one off grade.
export function roadsideSupplies(){
  const baskets=[],pitchers=[];
  for(const [i,{x,z,rotY}] of stock.entries()){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    const feet=(u,v,sc,angle)=>({x:x+c*u+s*v,z:z-s*u+c*v,sc,ry:rotY+angle});
    baskets.push(feet(-.45,.05,1,0),feet(.26,-.31,.84,.41),feet(.12,.41,.72,-.62));
    if(i%2===0)pitchers.push(feet(.63,.27,.88,.60));
  }
  return {baskets,pitchers};
}

export function streetSupplyObstacles(world,ground){
  const solid=(site,w,d,h,tag)=>{
    const y=ground(site.x,site.z);
    world._addLocalOBB(site,0,0,w,d,y-.52,y+h,tag);
  };
  for(const site of ovenSites)solid(site,1.04,1.04,2.31,'prop:bread-oven');
  const {oven,board,grain,peel}=bakery;
  const base=ground(oven.x,oven.z);
  for(const [p,w,d,h] of [[board,board.w/2,board.d/2,1.41],[grain,.34,.34,1.15],[peel,.19,.065,2.2]])
    world._addLocalOBB(oven,p.x,p.z,w,d,base-.52,base+h,'prop:bakers-bench');
  for(const site of troughSites)solid(site,1.055,.44,.72,'prop:stone-trough');
  const {baskets,pitchers}=roadsideSupplies();
  for(const {x,z,sc} of [...baskets,...pitchers]){
    const y=ground(x,z);
    world.addCylinder({cx:x,cz:z,radius:.328*sc,minY:y-.2,maxY:y+.57*sc,
      tag:'prop:shop-goods',blocksCamera:false});
  }
}

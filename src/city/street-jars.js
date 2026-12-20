import {LatheGeometry,Vector2} from 'three/webgpu';
import {handledAmphora} from './market-frames.js';

// Each arterial street has a stable sequence of frontages and stops.
// Give the stores room beside house steps, passing carts and other
// vendors. Leave the steepest slopes and the Odeion floor empty.
// The saved values are centre x, z, optional turn relative to the kerb.
const fronts={
  panathenaic_way:{
    '0:0':[-667.28,-759.01],
    '0:2':[-613.17,-701.35],
    '0:3':[-587.62,-694.04],
    '1:0':[-568.3,-653.79],
    '1:1':[-530.32,-637.17],
    '1:2':[-514.44,-602.37],
    '1:3':[-474.34,-583.73],
    '2:0':[-458.44,-550.04],
    '5:1':[-230.95,-280.66],
    '5:2':[-226.71,-239.82],
    '6:1':null,
    '7:0':[-225.56,-107.97],
    '7:1':[-224.06,-58.64],
    '8:0':null,
  },
  street_of_marble_workers:{
    '1:0':[-460.15,-306.13,0,[[0,-.245],[-.81,-.19],[.72,-.05],[.16,.45]]],
    '5:0':[-657.97,-95.33,0.39],
    '5:1':[-691.63,-110.47],
    '5:2':[-722.72,-142.79],
    '5:3':[-756.79,-156.59],
    '6:0':[-775.08,-185.53],
    '6:1':[-806.09,-205.17,0.39],
    '6:2':[-820.46,-232.16,-0.39],
    '6:3':[-859.6,-262.06],
    '6:4':[-881.81,-295.22],
    '6:6':[-926.4,-341.04],
  },
  street_of_tripods:{
    '0:0':null,
    '0:1':null,
    '1:0':[234.92,35.01,-Math.PI/2],
    '1:1':[227.82,4.53],
    '1:2':[242.29,-35.28],
    '1:3':[239.13,-74.69],
    '2:0':[235.14,-109.32],
    '2:1':[208.94,-135.3],
    '2:2':[198.05,-169.59,-.39],
    '2:3':[173.17,-189.85,0.39],
    '3:0':[144.15,-231.47],
    '3:1':[115.24,-237.49],
    '3:2':[75.89,-269.13],
    '3:3':[42.49,-277.12,0.39],
    '4:0':[-2.67,-303.85],
    '4:1':[-40,-302.72,0.39],
    '4:2':[-67.09,-316.43],
    '4:4':[-130.08,-328.72],
    '4:5':[-167.88,-327.23],
  },
  peripatos:{
    '0:0':null,
    '0:1':[-165.16,-97.99,-.39],
    '1:0':null,
    '1:1':null,
    '1:2':null,
    '2:0':null,
    '2:1':null,
    '2:2':null,
    '3:0':null,
    '3:1':[137.24,-89.69,Math.PI/2],
    '3:2':null,
    '4:0':null,
    '4:1':[201.21,-12.25,0.39],
    '5:0':[196.72,56.96],
    '5:1':null,
    '5:2':[171.74,154.45],
    '6:0':[158.83,165.24],
    '6:1':[117.66,183.94,0.39],
    '6:2':[82.42,185.17],
    '7:1':[15.34,189.02],
    '7:2':[-20.58,173.15],
    '7:3':[-62.53,171.72],
    '8:0':[-96.24,147.76],
    '8:2':[-151.97,114.33],
    '9:0':[-183.88,83.53],
    '9:1':[-218.86,42.08,0.39],
    '10:0':[-214.78,9.82,-0.39],
    '10:1':null,
  },
};
const courts=new Map([
  ['72,134',[74.52,134]],
  ['116,138',[115.16,135.36,Math.PI/2]],
  ['138,128',[139.68,128]],
  ['84,158',[83.16,157.12,0.39]],
  ['-695,-778',[-695,-778]],
  ['-660,-750',[-660.06,-750.78,0.39]],
]);

function setFeet(pitch,angle,vessels,ground){
  const [cx,cz,turn=0,layout]=pitch;
  const c=Math.cos(angle+turn),s=Math.sin(angle+turn);
  const n=vessels.length,back=Math.ceil(n*.5);
  const row=layout??[[0,-.245],[-.58,-.12],[.58,-.05],[.11,.345]];
  vessels.forEach((item,i)=>{
    const [u,v]=n===4 ? row[i]
      : i<back ? [(i-(back-1)/2)*.621,-.29+.03*Math.cos(5*i)]
      : [(i-back-(n-back-1)/2)*.55,.28+.034*Math.sin(i*3)];
    const x=cx+c*u+s*v,z=cz-s*u+c*v;
    Object.assign(item,{x,z,y:ground(x,z)-.008,tilt:0});
  });
}

export function fitCourtJars(cx,cz,vessels,ground){
  const pitch=courts.get(Math.round(cx)+','+Math.round(cz));
  if(pitch)setFeet(pitch,0,vessels,ground);
}

// Storage, pouring and table vessels do not all share one proportion.
// Width and height scale independently. Linear colour factors let pale
// buff clay sit beside iron red, smoke-darkened and lightly fired wares.
const meliteWare=[
  [1.09,1.12,[1.03,.74,.54]],
  [.77,1.01,[.22,.38,.52]],
  [.85,.69,[1.29,1.93,2.35]],
  [.65,.56,[.91,.55,.48]],
];

export function fitStreetJars(id,segment,stop,angle,pithoi,amphorae,ground){
  const pitch=fronts[id]?.[segment+':'+stop];
  if(pitch===null){
    pithoi.pop();
    amphorae.length-=3;
  }else{
    const vessels=[pithoi.at(-1),...amphorae.slice(-3)];
    if(id==='street_of_marble_workers'){
      // Retain some of the original thrower's variation without changing
      // the seeded sequence for the rest of the street.
      for(const [i,item] of vessels.entries()){
        const [width,height,firing]=meliteWare[i?1+(i+segment+stop+1)%3:0];
        const size=.78+.25*item.sc;
        item.sc=width*size;
        item.height=height*size;
        item.firing=firing;
      }
    }
    if(pitch)setFeet(pitch,angle,vessels,ground);
    else for(const item of vessels){
      item.y=ground(item.x,item.z)-.008;
      item.tilt=0;
    }
  }
}

// The lower edge of the broad foot is bedded a few centimetres into
// the soil. Leave the flared lip and both handles clear above grade.
export function transportAmphora(){
  return handledAmphora(false,-.064);
}

export function storagePithos(){
  const profile=[
    [0,-.065],[.11,-.065],[.119,.027],[.115,.045],[.156,.108],
    [.223,.219],[.262,.35],[.28,.484],[.275,.579],[.249,.676],
    [.216,.735],[.153,.801],[.148,.842],[.168,.874],[.184,.886],
    [.18,.917],[.133,.92],[.117,.836],[.122,.791],[.19,.717],
    [.223,.584],[.212,.437],[.122,.188],[0,.139],
  ];
  return new LatheGeometry(profile.map(p=>new Vector2(...p)),20);
}

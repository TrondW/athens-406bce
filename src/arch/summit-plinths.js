// Reconstructed bases of the free-standing dedications. All dimensions
// are local to their sockets. The visible widths also set the walking
// clearances in summit-votives.js.
import {MeshBuilder,box,lathe} from './geom.js';
import {columnGeometry} from './orders.js';
import {mouldedBlock,pedestalGeometry} from '../sculpt/props.js';

export function ionicOfferingColumn(){
  // On three columns, the cast's bed extended as much as 15 cm beyond
  // the abacus. Fit a single flaring stone between the two. Preserve
  // the total height, shaft diameter and original setting of the cast.
  const m=new MeshBuilder(),height=4.8,seat=.168;
  const {geometry,info}=columnGeometry({
    order:'ionic',height:height-seat,diameter:height/9,detail:.65,
  });
  m.merge(geometry).translate(0,info.height,0);
  m.merge(mouldedBlock([
    [0,0],[.009,.014],[.009,.026],[.020,.038],[.061,.053],
    [.120,.068],[.153,.08],[.179,.094],[.191,.106],
    [.191,seat-.006],[.185,seat],
  ],.326,.291));
  return {geometry:m.geometry(),height};
}

function moulded(shaft){
  const m=new MeshBuilder();
  const w=shaft?1.35:1.34,h=shaft?1.35:1.55,bed=shaft?1:.87;
  box(m,[-bed,shaft?-1.35:-1.435,-bed],[bed,0,bed],.007);
  m.merge(pedestalGeometry({w,d:w,h}));
  return m.geometry();
}

function roundBase(){
  // The fillets and torus turn on the same centres as the neck and
  // cap. The earlier sixteen-sided discs cut through one another.
  const m=new MeshBuilder();
  lathe(m,[
    [.94,-1.435],[.86,-.008],[.85,0],[.834,0],[.84,.006],
    [.84,.122],[.837,.131],[.794,.137],[.794,.165],
    [.787,.18],[.772,.198],[.749,.214],[.706,.232],
    [.666,.244],[.65,.255],[.64,.27],[.638,.293],[.636,.31],
    [.593,1.126],[.59,1.152],[.603,1.168],[.631,1.174],
    [.651,1.186],[.662,1.201],[.667,1.224],[.661,1.245],
    [.643,1.261],[.636,1.275],[.638,1.292],[.661,1.303],
    [.705,1.318],[.73,1.332],[.74,1.347],[.74,1.412],[.732,1.42],
  ],40,{capTop:true,capBottom:true});
  return m.geometry();
}

function rectangular(tall){
  const m=new MeshBuilder();
  const bed=tall?[.67,.67]:[1.09,.83],step=tall?[.59,.59]:[1.02,.76];
  const [w,d]=tall?[.42,.42]:[.87,.62],h=tall?2.20:.86;
  const top=tall?.28:.26,lip=tall?.11:.07;
  const block=([a,b],y0,y1)=>box(m,[-a,y0,-b],[a,y1,b],.007);
  block(bed,-1.435,0);
  block(step,0,top);
  m.merge(mouldedBlock([
    [.067,top],[.067,top+.036],[.048,top+.044],[.033,top+.061],
    [.011,top+.075],[0,top+.089],[0,h-.179],[.011,h-.169],
    [.021,h-.152],[.021,h-.128],[lip*.72,h-.107],
    [lip,h-.091],[lip,h-.006],[lip-.006,h],
  ],w,d));
  return m.geometry();
}

export function summitPlinths(){
  return {column:moulded(true),stepped:moulded(false),round:roundBase(),
    low:rectangular(false),tall:rectangular(true)};
}

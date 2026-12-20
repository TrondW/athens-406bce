import {tavern,wheel} from './workshop-layout.js';

// Positions refer to the sole plane of each scan. The same centres drive
// contact shading and the walking capsule after the scan is mounted.
export function workshopPeople(spec){
  const scans='/external_assets/scans/citizens/';
  if(spec.archetype==='pottery_workshop')return [{
    id:'potter-euphronios',url:scans+'hero_sophocles.glb',
    x:wheel.x-.14,z:wheel.z-1.31,ry:.24,scale:1,propKind:'none',
    chitonHex:0xa69378,himationHex:0x566470,skinHex:0xa26c46,hairHex:0x453324,
    interiorEmissiveLift:.038,
  }];
  if(spec.archetype==='bakery')return [{
    id:'baker-kriton',url:scans+'hero_philosopher.glb',
    x:-1.76,z:-.44,ry:.78,scale:1,propKind:'wood',
    chitonHex:0x6e543a,himationHex:0x72573c,skinHex:0xc08a66,hairHex:0x443224,
    interiorEmissiveLift:.032,
  }];
  if(spec.archetype!=='tavern')return [];
  const left=tavern.tables[0];
  const barZ=.46-spec.d/2+tavern.counterInset;
  // The keeper's pitcher and customer's roll project past their feet.
  // Face the pair towards one another across the full depth of the planks.
  return [{
    id:'tavern-keeper',url:scans+'hero_woman_hebe.glb',
    x:-.96,z:barZ-1.018,ry:Math.atan2(1.62,2.032),scale:1.02,propKind:'bronze',
    chitonHex:0xc2b39a,himationHex:0x7a382e,skinHex:0xb07c58,hairHex:0x3a281d,
    interiorEmissiveLift:.03,
  },{
    id:'tavern-patron-counter',url:scans+'hero_demosthenes.glb',
    x:.66,z:barZ+1.014,ry:-2.485,scale:1,propKind:'scroll',
    chitonHex:0xc6b89f,himationHex:0x3a4d5c,skinHex:0xaa7450,hairHex:0x3c2a1e,
    interiorEmissiveLift:.03,
  },{
    id:'tavern-patron-table',url:scans+'hero_elder_staff.glb',
    // Turn the elder towards his meal with the staff clear of the stool.
    x:left.tx-.46,z:left.tz-1,ry:Math.atan2(.46,1),scale:.99,propKind:'wood',
    chitonHex:0xc8baa2,himationHex:0x6b5c3b,skinHex:0xb47e58,hairHex:0x56483c,
    interiorEmissiveLift:.04,
  }];
}

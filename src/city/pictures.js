// Paintings that hang out in the city: in the halls of the heroes, at shrines
// and in the streets. Each entry belongs to a place that stands already.
//
// Attested: what the pictures in the Theseion and among the Dioskouroi showed
// (Paus. 1.17.2-3, 1.18.1). How they were composed, their size and which wall
// held which is ours. The bride of Dionysos in the Boukoleion is conjectural.
import {Group} from 'three';
import {frames,paintings,row} from '../world/paintings.js';
import {siteThings} from './public-places.js';
import {sized} from '../world/sanctuary-kit.js';

// The three walls of a hall open to its yard, in the hall's own metres.
function hallWalls({a:W,b:D,subjects}){
  const t=.40,x=W/2-t,back=-D/2+t,front=D/2-.50,y=.40+1.0+.85;
  if(subjects.length<3)return row(subjects,[-x,back],[x,back],y);
  const [left,middle,right]=subjects;
  return [...row([left],[-x,front],[-x,back],y,{scale:.95}),...row([middle],[-x,back],[x,back],y),...row([right],[x,back],[x,front],y,{scale:.95})];
}

export function cityPictures(ground){
  const root=new Group();root.name='city-pictures';
  const hang=(o,items,name,reach)=>{
    const g=new Group();g.position.set(o.x,o.y??ground(o.x,o.z),o.z);g.rotation.y=o.yaw;g.name='pictures:'+name;
    g.add(paintings(items,{name:'picture:'+name,reach}),frames(items,{name:'picture-frames:'+name,wide:.055}));root.add(g);
  };
  for(const o of siteThings()){
    const cut=o.trade.startsWith('hall')&&sized(o.trade);
    if(cut)hang(o,hallWalls(cut),o.site,60);
    if(o.trade==='marriagePicture')hang(o,[{name:'queen-wedding',at:[0,1.0,.02],w:2.6}],o.site,40);
  }
  return root;
}

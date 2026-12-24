// The sky of the lived days: the moon is as old as the day of the month, the
// sun rises and sets by the month, and the hours of the city keep to the light.
import test from 'node:test';import assert from 'node:assert/strict';
import {computeAthensSkyState,sunHour,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {date,slot,sunOf,skyDate,paceOf,moonAge,LIGHT,PER,START} from '../src/life/calendar.js';
import {moonOf} from '../src/life/hud/moon.js';
import {dusk,DAWN} from '../src/life/hud/gates.js';
import {moonStrength} from '../src/core/gl-sky.js';
const LAST=slot('Mounichion',30,1),at=(s,hour)=>{const d=date(s).sky;return computeAthensSkyState({...d,...sunOf(d),localSolarHour:hour})};
const lit=({sun,moon})=>(1-sun.dir.reduce((n,v,i)=>n+v*moon.dir[i],0))/2;

test('the moon over the city is the moon of the journal, on every lived day',()=>{
  // The real month has 29 or 30 days, and the moon does not run evenly: up to a day's difference.
  for(let s=START;s<=LAST;s++){
    const d=date(s),sky=at(s,19.4),drawn=moonOf(d.day),n=d.index===2&&d.month.name==='Mounichion'?moonOf(14):drawn;
    assert.ok(Math.abs(lit(sky)-n.lit)<.17,d.day+' '+d.month.name+': '+lit(sky).toFixed(2)+' and '+n.lit.toFixed(2));
  }
});
test('young at dusk on the first, up at nightfall on the 12th, after midnight on the 24th, none on the last',()=>{
  for(let m=0;m<=LAST/PER-1;m++){
    const s=m*PER,west=at(s,19.1),full=at(s+2,19.6),name=date(s).month.name;
    assert.ok(west.moon.altitudeDeg>3&&west.moon.dir[0]<0&&lit(west)<.08,name+': a thin crescent in the west, '+west.moon.altitudeDeg.toFixed(1));
    assert.ok(full.moon.altitudeDeg>(name==='Mounichion'?3:12)&&lit(full)>.84,name+' 12, '+full.moon.altitudeDeg.toFixed(1)+' '+lit(full).toFixed(2));
    assert.ok(at(s+4,20).moon.altitudeDeg<0&&at(s+4,23.6).moon.altitudeDeg<0&&at(s+4,4).moon.altitudeDeg>0,name+' 24');
    for(const h of [19.6,22,1,4])assert.ok(moonStrength(at(s+5,h))<.02,name+' 30 at '+h);
  }
});
test('the sun is up in the hours of light, in every month, and stands as high as the month lets it',()=>{
  for(let s=0;s<=LAST;s++){
    assert.ok(Math.abs(at(s,LIGHT.rise).sun.altitudeDeg)<1.2&&Math.abs(at(s,LIGHT.set).sun.altitudeDeg)<1.2,s+' '+at(s,LIGHT.rise).sun.altitudeDeg.toFixed(2)+' '+at(s,LIGHT.set).sun.altitudeDeg.toFixed(2));
    // The gates shut in the last of the sun and open in the first of it. Lamps are lit after sunset.
    assert.ok(at(s,dusk(s)).sun.altitudeDeg>0&&at(s,dusk(s)).sun.altitudeDeg<3&&at(s,DAWN).sun.altitudeDeg>0&&at(s,DAWN).sun.altitudeDeg<6);
    assert.ok(at(s,20.4).sun.altitudeDeg<-12,'night at '+s);
  }
  const noon=s=>at(s,12).sun.altitudeDeg;
  assert.ok(noon(slot('Poseideon',6))<30&&noon(START)>57&&noon(slot('Skirophorion',12))>74);
});
test('a winter day goes by faster, and a whole day takes as long as ever',()=>{
  for(const s of [START,slot('Poseideon',6),slot('Elaphebolion',12)]){
    let t=0;for(let h=0;h<24;h+=.01)t+=.01/paceOf(s,h);assert.ok(Math.abs(t-24)<.05,String(t));
  }
  assert.ok(paceOf(slot('Poseideon',6),12)>1.35&&paceOf(slot('Poseideon',6),1)<.8);
});
test('hours run on without a step, and every other date keeps the sun’s own hours',()=>{
  const d={...date(slot('Poseideon',6)).sky};Object.assign(d,sunOf(d));let was=sunHour({...d,localSolarHour:0});
  for(let h=.01;h<24;h+=.01){const now=sunHour({...d,localSolarHour:h});assert.ok(now>was&&now-was<.02);was=now}
  assert.ok(Math.abs(sunHour({...d,localSolarHour:24})-24-sunHour({...d,localSolarHour:0}))<.001);
  assert.equal(sunHour({...DEFAULT_DATE_406BCE,localSolarHour:17.3}),17.3);
});
test('the dates of the sky run forward with the days',()=>{
  const n=({astronomicalYear:y,month:m,day:d})=>Date.UTC(y+4000,m-1,d)/864e5;
  for(let s=1;s<=LAST;s++){const k=n(skyDate(s))-n(skyDate(s-1));assert.ok(k>=1&&k<=8,s+': '+k)}
  assert.deepEqual(skyDate(START),{astronomicalYear:-405,month:9,day:3});
});
test('the moon has gone down when he walks between the Long Walls on the night of the Paralos',async()=>{
  const {all}=await import('../src/game/packs.js'),q=all.quests.find(q=>q.id==='g-paralos'),hour=q.steps[0].leap.hour,s=slot('Boedromion',6,1);
  assert.ok(at(s,20).moon.altitudeDeg>15,'it still stands there in the evening');assert.ok(at(s,hour).moon.altitudeDeg<-1&&moonStrength(at(s,hour))<.01,'at '+hour);
});

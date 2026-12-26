// The areas of his life. Each is a folder of its own with one index.js; see
// life.js for what a plugin can do and docs/life/DESIGN.md for who owns what.
import {home} from './home/index.js';
import market from './market/index.js';
import {people} from './people/index.js';
import {trades,tradeWorks} from './trades/index.js';
import {plugin as hud} from './hud/index.js';
import {grain,works as grainWorks} from './grain/index.js';
import {late} from './grain/late.js';
import {sets,setWorks} from './sets/index.js';
import {days,works as dayWorks} from './days/index.js';
import {book} from './book/index.js';
import {gates} from './gates/index.js';
import {dues} from './dues/index.js';
import {weather} from './weather/index.js';
import {plugin as herms} from './herms/index.js';
import {knocks} from './knocks/index.js';
import {water} from './water/index.js';
import {wear} from './wear/index.js';
export const plugins=[weather,home,market,trades,people,sets,grain,late,days,dues,gates,hud,book,herms,knocks,water,wear];
/** Work for the hands, loaded when it is wanted: name → () => Promise<class>. */
export const works={
  ...setWorks,
  Coins:()=>import('./market/works/coins.js').then(m=>m.Coins),
  Oil:()=>import('./trades/works/oil.js').then(m=>m.default),
  ...Object.fromEntries(['brick','tiles','well','ridge'].map(k=>[k,()=>import('./home/works/'+k+'.js').then(m=>m.default)])),
  ...tradeWorks,
  ...grainWorks,
  ...dayWorks,
};

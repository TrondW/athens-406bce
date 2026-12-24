// The materials of the hero's house on the page, found by the name of a mesh.
// Its shapes come from the worker without any (home-pack.js). What the city has
// already, the house shares: for that a crumb of each kind is made once.
import {Color,Group,DoubleSide,MeshStandardMaterial,Vector3} from 'three';
import {MeshBuilder} from '../arch/geom.js';
import {quarterParts,finish} from '../city/agora-quarters.js';
import {furnishing} from '../city/home-fittings.js';
import {paintHouse} from '../city/room-paint.js';
import {climberMaterial} from '../plants/climbers.js';
import {leafAtlas} from '../plants/leaf-atlas.js';
import {bladeMaterial} from '../plants/leaf-blades.js';
import {fireMaterial} from '../materials/fire-kit.js';
import {grows} from '../plants/year.js';
import {declareFinish} from '../materials/finish.js';
import {joinery} from './home-yard.js';


const made=new Map(),keep=(k,f)=>{if(!made.has(k))made.set(k,f());return made.get(k)};
const crumb=m=>{m.triP([0,0,0],[.01,0,0],[0,.01,0],[1,0,0,0]);return m};
/** Everything that has to be made once, a piece at a time. */
export function* prepareLooks(){
  if(made.has('ready'))return;
  const hold=new Group();hold.name='crumbs';
  for(const [k,m] of Object.entries(quarterParts())){finish(hold,{[k]:crumb(m)},()=>.5);made.set('part:'+k,hold.children.at(-1).material);yield k}
  for(const k of ['joinery','earth']){made.set('part:'+k,joinery(k,crumb(new MeshBuilder()),k).material);yield k}
  made.set('part:canvas',declareFinish(new MeshStandardMaterial({name:'home cloth',color:0xe9dfca,roughness:.95,vertexColors:true}),{kind:'cloth'}));
  const some=yield* furnishing('home-crumbs',[['walllamp',0,0,0],['mat',0,0,0],['basket',0,0,0]],()=>0,1,[['aic-65202',0,0,0]]);
  some.traverse(o=>{const k=/:fittings:([a-z]+)/.exec(o.name)?.[1];if(o.isMesh&&k)made.set('fit:'+k,o.material);if(k==='lamps')made.set('lamps drawn',o.onBeforeRender)});yield 'fittings';
  const wall=paintHouse('home-crumbs',[{a:[0,0],b:[1,0],half:.2,top:2}],()=>0,()=>({id:'a',rank:2}));if(wall)made.set('fit:paint',wall.material);yield 'paint';
  for(const k of ['rose','honeysuckle','mallow','myrtle','ivy','caper','vine','oleander']){look('home:'+k+'-');yield k}
  for(const k of ['fig','pomegranate']){look('home:'+k+' leaves');look('home:'+k+' wood');yield k}
  made.set('ready',true);
}
export function look(name,blades=false){
  const fit=/:fittings:([a-z]+)/.exec(name)?.[1];if(fit)return made.get('fit:'+fit);
  const part=/^the house next door:(.+)/.exec(name)?.[1];if(part)return made.get('part:'+part);
  if(name==='home:smoke')return fireMaterial();
  const tree=/^home:(\w+) (leaves|wood)$/.exec(name);
  if(tree)return keep(name,()=>tree[2]==='wood'?new MeshStandardMaterial({name:'wood '+tree[1],color:new Color(0x8d7c66),roughness:.95})
    :grows(declareFinish(new MeshStandardMaterial({name:'leaf spray '+tree[1],map:leafAtlas(tree[1]),side:DoubleSide,alphaTest:.36}),{kind:'leaf'}),tree[1]));
  const climb=/^home:([a-z]+)-(?:wall|slim|spill|lean|bush|spire|cushion|longswag|swag|)/.exec(name);
  if(climb&&climb[1]!=='herb')return keep('climb '+climb[1],()=>climberMaterial(climb[1]));
  return blades?bladeMaterial():keep('rows',()=>declareFinish(new MeshStandardMaterial({name:'home rows',roughness:.88,side:DoubleSide,vertexColors:true}),{kind:'leaf'}));
}
export const lampsDrawn=()=>made.get('lamps drawn');

// The two levels of furniture, as city/room-detail.js draws them.
const at=new Vector3(),eye=new Vector3();
export function twoRanges(mesh,[a,b],{full=6,reach=26}={}){
  const g=mesh.geometry;g.setDrawRange(0,a);
  mesh.onBeforeRender=(renderer,scene,camera)=>{const s=g.boundingSphere,d=at.copy(s.center).applyMatrix4(mesh.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    if(d>reach+s.radius)g.setDrawRange(0,0);else if(d<full+s.radius*.5)g.setDrawRange(0,a);else g.setDrawRange(a,b)};
  mesh.onBeforeShadow=()=>g.setDrawRange(a,b);return mesh;
}

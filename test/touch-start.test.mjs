// On a telephone the touch controls are on from the first moment, while they are
// still being made. That once broke the start on every device with a touch screen.
import test from 'node:test';import assert from 'node:assert/strict';
const el=()=>({style:{},dataset:{},children:[],classList:{add(){},remove(){},toggle(){},contains:()=>false},append(...k){this.children.push(...k)},prepend(){},appendChild(k){this.children.push(k);return k},
  addEventListener(){},setAttribute(){},removeAttribute(){},querySelectorAll:()=>[],querySelector:()=>null,remove(){}});
globalThis.document={...el(),createElement:el,createTextNode:t=>t,body:el(),documentElement:el(),head:el()};globalThis.addEventListener=()=>{};globalThis.location=new URL('http://localhost/');
const visitor=()=>{
  const walker={activeInputDevice:'keyboard',pads:{},onInputDeviceChange(cb){this._onInputDeviceChange=cb},_setInputDevice(d){if(this.activeInputDevice!==d){this.activeInputDevice=d;this._onInputDeviceChange?.(d,null)}}};
  return {walker,settings:{keys:{},hand:'both',look:1},root:el(),engine:{renderer:{domElement:el()}},map:{isOpen:false}};
};
for(const [pointer,coarse] of [['a finger',true],['a mouse',false]])test('the controls are made on a device with '+pointer,async()=>{
  globalThis.matchMedia=()=>({matches:coarse,addEventListener(){}});
  const {TouchControls}=await import('../src/ui/touch.js'),xp=visitor();
  xp.touch=new TouchControls(xp);
  assert.equal(xp.touch.on,coarse);assert.equal(xp.walker.activeInputDevice,coarse?'touch':'keyboard');
  // From then on the hints follow the hands.
  xp.walker._setInputDevice('gamepad');assert.equal(xp.touch.on,false);xp.walker._setInputDevice('touch');assert.equal(xp.touch.on,true);
});

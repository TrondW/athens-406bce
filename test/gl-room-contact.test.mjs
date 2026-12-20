import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,PlaneGeometry,BoxGeometry,Texture} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {decodeRoomContacts,floorContact} from '../src/core/gl-room-contact.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {householdPebbles} from '../src/streaming/household-pebbles.js';
import {HERO_ENTERABLE_BUILDINGS as rooms} from '../src/streaming/interior_streamer.js';

const file=readFileSync(new URL('../src/data/irradiance/rooms.bin',import.meta.url));
const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
const maps=decodeRoomContacts(bytes);

test('all eight walkable floors and three raised mosaics have nonuniform, correctly sized contact fields',()=>{
  assert.equal(maps.size,11);
  for(const {id,w,d} of rooms){
    const entry=maps.get(id+'/floor');
    assert.ok(Math.abs(entry.dx-w+.588)<.001&&Math.abs(entry.dz-d+.588)<.001,id);
  }
  for(const [key,{texture,dx,dz}] of maps){
    const {width,height,data}=texture.image;
    assert.equal(width,Math.ceil(dx*32));
    assert.equal(height,Math.ceil(dz*32));
    assert.equal(data.length,width*height);
    assert.ok(data.some(v=>v<64)&&data.some(v=>v===255),key);
    assert.equal(texture.channel,2);
    assert.equal(texture.flipY,false);
    assert.equal(texture.unpackAlignment,1);
  }
  assert.throws(()=>decodeRoomContacts(bytes.slice(0,-1)));
  assert.throws(()=>decodeRoomContacts(bytes.slice(0,50)));
});

test('room reloads reuse visibility but restore the XZ coordinates on each fresh floor',()=>{
  const mats=createGLFinishes({textures:{stone:new Texture()},pbr:null,roomContacts:maps});
  const source=new MeshStandardNodeMaterial({name:'attic-mosaic:8.9x2.9'});
  const key='weavers-house/mosaic', {texture,dx,dz}=maps.get(key);
  function mount(){
    const mesh=new Mesh(new PlaneGeometry(dx,dz).rotateX(-Math.PI/2),source);
    mesh.userData.roomContact=key;
    mesh.userData.roomFinish=[dx,dz,3,0];
    const material=mats.convert(source,mesh);
    assert.equal(material.aoMap,texture);
    const {uv2,uv}=mesh.geometry.attributes;
    for(let i=0;i<uv.count;i++){
      assert.equal(uv2.getX(i),uv.getX(i));
      assert.equal(uv2.getY(i),1-uv.getY(i));
    }
    return material;
  }
  assert.equal(mount(),mount());
  const other=new Mesh(new BoxGeometry(1,1,1),source);
  other.userData.roomContact=key;
  assert.equal(floorContact(maps,other),undefined);
  assert.equal(mats.convert(source,other).aoMap,null);
  let disposed=0;
  texture.addEventListener('dispose',()=>disposed++);
  mats.dispose();
  assert.equal(disposed,1);
});

test('Agora pots shade the fitted ground even when their original cell has been rebased',()=>{
  const file=readFileSync(new URL('../src/data/irradiance/agora.bin',import.meta.url));
  const contacts=decodeRoomContacts(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
  const {texture,x0,z0,dx,dz}=contacts.get('agora');
  const {width,height,data}=texture.image;
  const at=(x,z)=>data[Math.floor((x-x0)*width/dx)+width*Math.floor((z-z0)*height/dz)];
  assert.ok(at(-359.61,-459.82)<32,'storage pithos');
  assert.ok(at(-359.71,-461.3)<48,'amphora foot');
  assert.ok(at(-360.94,-461.63)<48,'amphora foot');
  assert.ok(at(-361.446,-460.066)>225,'removed jar left no phantom on the marble');
  for(let x=0;x<width;x++){
    assert.equal(data[x],255);assert.equal(data[x+(height-1)*width],255);
  }
  for(let i=0;i<data.length;i+=width){
    assert.equal(data[i],255);assert.equal(data[i+width-1],255);
  }

  const materials=createGLFinishes({textures:{earth:new Texture()},pbr:null,roomContacts:contacts});
  const source=new MeshStandardNodeMaterial({name:'athens-agora-beaten-earth-plaza-r36'});
  const road=new Mesh(new PlaneGeometry(12,8).rotateX(-Math.PI/2).translate(-360,55,-460),source);
  road.name='road-panathenaic_way';
  road.position.set(512,0,512);
  const mat=materials.convert(source,road);
  assert.equal(mat.aoMap,texture);
  const {position,uv2}=road.geometry.attributes;
  for(let i=0;i<position.count;i++){
    assert.ok(Math.abs(uv2.getX(i)*dx+x0-position.getX(i))<.00001);
    assert.ok(Math.abs(uv2.getY(i)*dz+z0-position.getZ(i))<.00001);
  }
  const elsewhere=new Mesh(new PlaneGeometry(10,10),source);
  elsewhere.name=road.name;
  assert.equal(materials.convert(source,elsewhere).aoMap,null);
  materials.dispose();
});

test('household pebble colours keep separate relief and contact coordinates as the room streams',()=>{
  const materials=createGLFinishes({textures:{stone:new Texture()},pbr:null,roomContacts:maps});
  for(const [id,seed] of [['choragos-house-south',2],['weavers-house',3]]){
    const key=id+'/mosaic',{dx,dz,texture}=maps.get(key);
    const source=householdPebbles(dx,dz,seed);
    const floor=new Mesh(new PlaneGeometry(dx,dz).rotateX(-Math.PI/2),source);
    floor.userData.roomFinish=[dx,dz,seed,seed===2?6:8];
    floor.userData.roomContact=key;
    const material=materials.convert(source,floor);
    assert.equal(material.map,source.map);
    assert.equal(material.bumpMap,source.bumpMap);
    assert.equal(material.aoMap,texture);
    assert.equal(material.map.channel,0);
    assert.equal(material.bumpMap.channel,0);
    assert.equal(material.aoMap.channel,2);
    const {data,width,height}=material.map.image;
    assert.equal(material.bumpMap.image.data.length,width*height);
    const green=(x,z)=>{
      const u=Math.floor((x/dx+.5)*width),v=Math.floor((z/dz+.5)*height);
      let g=0;
      for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)g+=data[4*(u+i+width*(v+j))+1];
      return g/121;
    };
    assert.ok(green(0,0)>145);
    if(seed===2)assert.ok(green(2.53,0)<100);
    else assert.ok(green(2.53,0)>145);
  }
  materials.dispose();
});

test('the rehearsal chest shades its lid footprint and removed side couches leave no phantom contacts',()=>{
  const {texture:{image:{width,height,data}},dx,dz}=maps.get('choragos-house-south/mosaic');
  const light=(x,d)=>data[Math.floor((d-.17)*height/dz)*width+Math.floor((.5+x/dx)*width)];
  assert.ok(light(3.39,.76)<80);
  assert.ok(light(-2.96,1.38)<215);
  for(const x of [-4.18,4.18])assert.ok(light(x,2.42)>250);
  assert.ok(light(-1.42,2.38)>240);
});

// three.js draws a picture in one go. A walk stays smooth when the screen gets something new at each refresh, even while
// a rich picture takes longer than that, so the drawing has to be able to pause between two things. This writes a copy of
// three's own renderer in which exactly that is added: renderer.renderSteps(scene,camera), a generator that does what
// render(scene,camera) does and yields between the things it draws. A scene may have onBeforeRenderSteps as well, and
// renderer.alike(material,object) can say which things may share one shader. Everything else is three.js r185, letter for letter.
//   node tools/three-in-steps.mjs          writes src/vendor/three.module.js
//   node tools/three-in-steps.mjs --check  says whether it is up to date
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const at=p=>fileURLToPath(new URL('../'+p,import.meta.url));
export function inSteps(source){
  const once=(text,from,to)=>{if(text.split(from).length!==2)throw new Error('three.js has changed here: '+from.slice(0,80));return text.replace(from,()=>to)};
  const part=(name,next)=>{const a=source.indexOf(name),b=source.indexOf(next,a);if(a<0||b<0)throw new Error('three.js has changed here: '+name);return source.slice(a,b)};
  const render=part('\t\tthis.render = function ( scene, camera ) {','\t\tfunction projectObject( object, camera, groupOrder, sortObjects ) {');
  const scene=part('\t\tfunction renderScene( currentRenderList, scene, camera, viewport ) {','\t\tfunction renderTransmissionPass( ');
  const objects=part('\t\tfunction renderObjects( renderList, scene, camera ) {','\t\tfunction renderObject( object, scene, camera, geometry, material, group ) {');
  let a=once(render,'this.render = function (','this.renderSteps = function* (');
  a=once(a,'\t\t\tif ( scene.isScene === true ) scene.onBeforeRender( _this, scene, camera, _currentRenderTarget );',
    '\t\t\tif ( scene.onBeforeRenderSteps ) yield* scene.onBeforeRenderSteps( _this, scene, camera, _currentRenderTarget );\n\t\t\telse if ( scene.isScene === true ) scene.onBeforeRender( _this, scene, camera, _currentRenderTarget );');
  a=once(a,'\t\t\tshadowMap.render( shadowsArray, scene, camera );',"\t\t\tyield 'shadow';\n\n\t\t\tshadowMap.render( shadowsArray, scene, camera );\n\n\t\t\tyield 'things';");
  a=once(a,'\t\t\t\t\trenderScene( currentRenderList, scene, camera );','\t\t\t\t\tyield* renderSceneSteps( currentRenderList, scene, camera );');
  // What is in view is found branch by branch. Another picture drawn in a pause has used the same frustum.
  a=once(a,'\t\t\tprojectObject( scene, camera, 0, _this.sortObjects );',`\t\t\tlet sum = 0;

\t\t\tfor ( const branch of branches( scene ) ) {

\t\t\t\tif ( sum > 0.4 ) {

\t\t\t\t\tyield 'list';

\t\t\t\t\tsum = 0;
\t\t\t\t\t_projScreenMatrix.multiplyMatrices( camera.projectionMatrix, camera.matrixWorldInverse );
\t\t\t\t\t_frustum.setFromProjectionMatrix( _projScreenMatrix, WebGLCoordinateSystem, camera.reversedDepth );

\t\t\t\t}

\t\t\t\tconst from = performance.now();

\t\t\t\tprojectObject( branch, camera, 0, _this.sortObjects );

\t\t\t\tconst took = performance.now() - from;
\t\t\t\tsum += took + 0.002;
\t\t\t\tif ( took > 0.7 ) branch.listOpen = true;

\t\t\t}

\t\t\tyield 'order';`);
  let b=once(scene,'function renderScene(','function* renderSceneSteps(');
  for(const k of ['opaque','transmissive','transparent'])b=once(b,`renderObjects( ${k}Objects, scene, camera )`,`yield* renderObjectsSteps( ${k}Objects, scene, camera )`);
  let c=once(objects,'function renderObjects(','function* renderObjectsSteps(');
  c=once(c,'\t\t\t\tconst renderItem = renderList[ i ];',"\t\t\t\tif ( ( i & 3 ) === 3 ) yield 'things';\n\n\t\t\t\tconst renderItem = renderList[ i ];");
  // Plain groups are opened: long ones at once, others when they have once taken long. So no branch is much of the whole.
  const branches=`
\t\tfunction* branches( scene ) {

\t\t\tfor ( const child of scene.children ) {

\t\t\t\tif ( child.visible === false ) continue;

\t\t\t\tif ( ( child.listOpen === true || child.children.length > 24 ) && child.children.length > 0 && ! child.isMesh && ! child.isLine && ! child.isPoints && ! child.isSprite && ! child.isLight && ! child.isLOD && child.renderOrder === 0 ) yield* branches( child );
\t\t\t\telse yield child;

\t\t\t}

\t\t}

`;
  let out=once(source,scene,scene+b+branches);out=once(out,objects,objects+c);out=once(out,render,render+a);
  // renderer.alike(material,object): one shader for single things and for groups, for things with and without a colour of
  // their own, for one side and for two. A single thing is a group of one at its own place: instanceMatrix and
  // instanceColor then have no list, and stand for every program at the same numbers, where they mean "as it is".
  out=once(out,'\t\tconst IS_INSTANCEDMESH = object.isInstancedMesh === true;\n\t\tconst IS_BATCHEDMESH',"\t\tconst ALIKE = renderer.alike !== undefined && renderer.alike( material, object );\n\t\tconst IS_INSTANCEDMESH = object.isInstancedMesh === true;\n\t\tconst IS_BATCHEDMESH");
  out=once(out,'\t\t\tinstancing: IS_INSTANCEDMESH,\n\t\t\tinstancingColor: IS_INSTANCEDMESH && object.instanceColor !== null,','\t\t\talike: ALIKE,\n\t\t\tinstancing: ALIKE || IS_INSTANCEDMESH,\n\t\t\tinstancingColor: ALIKE || IS_INSTANCEDMESH && object.instanceColor !== null,');
  out=once(out,'\t\t\tdoubleSided: material.side === DoubleSide,','\t\t\tdoubleSided: material.side === DoubleSide || ALIKE && material.side === FrontSide,');
  out=once(out,'\t\t\tmaterialProperties.instancing = parameters.instancing;','\t\t\tmaterialProperties.alike = parameters.alike;\n\t\t\tmaterialProperties.instancing = parameters.instancing;');
  out=once(out,'} else if ( ! object.isInstancedMesh && materialProperties.instancing === true ) {','} else if ( ! object.isInstancedMesh && materialProperties.instancing === true && materialProperties.alike !== true ) {');
  out=once(out,'materialProperties.instancingColor === true && object.instanceColor === null ) {','materialProperties.instancingColor === true && object.instanceColor === null && materialProperties.alike !== true ) {');
  out=once(out,"\tgl.linkProgram( program );\n\n\tfunction onFirstUse","\tif ( parameters.alike === true ) {\n\n\t\tgl.bindAttribLocation( program, 11, 'instanceColor' );\n\t\tgl.bindAttribLocation( program, 12, 'instanceMatrix' );\n\n\t}\n\n\tgl.linkProgram( program );\n\n\tfunction onFirstUse");
  out=once(out,'\t\tarray.push( parameters.customProgramCacheKey );',"\t\tarray.push( parameters.customProgramCacheKey );\n\t\tif ( parameters.alike === true ) array.push( 'alike' );");
  out=once(out,"\tconst bindingStates = {};\n","\tconst bindingStates = {};\n\n\tif ( maxVertexAttributes >= 16 ) {\n\n\t\tgl.vertexAttrib4f( 11, 1, 1, 1, 1 );\n\t\tgl.vertexAttrib4f( 12, 1, 0, 0, 0 );\n\t\tgl.vertexAttrib4f( 13, 0, 1, 0, 0 );\n\t\tgl.vertexAttrib4f( 14, 0, 0, 1, 0 );\n\t\tgl.vertexAttrib4f( 15, 0, 0, 0, 1 );\n\n\t}\n");
  // src/core/shader-store.js: a program with the same two texts may be ready already. linkProgram then answers with it.
  out=once(out,'\tconst program = gl.createProgram();\n\n\tlet prefixVertex','\tlet program = gl.createProgram();\n\n\tlet prefixVertex');
  out=once(out,'\tgl.linkProgram( program );\n\n\tfunction onFirstUse','\tprogram = gl.linkProgram( program ) ?? program;\n\n\tfunction onFirstUse');
  // The store marks programs that the first streets do not need. Whatever wants one that is not linked yet is left out
  // of the picture until it is, instead of holding the whole city still.
  out=once(out,'\t\t\tlet refreshProgram = false;\n','\t\t\tif ( program.program.later === true && program.isReady() === false ) return null;\n\n\t\t\tlet refreshProgram = false;\n');
  out=once(out,'\t\t\tconst program = setProgram( camera, scene, geometry, material, object );\n','\t\t\tconst program = setProgram( camera, scene, geometry, material, object );\n\n\t\t\tif ( program === null ) return;\n');
  out=out.replaceAll("'./three.core.js'","'/node_modules/three/build/three.core.js'");
  return out.replace(' */\n'," */\n// Written by tools/three-in-steps.mjs from node_modules/three/build/three.module.js, with renderer.renderSteps and renderer.alike added.\n");
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const text=inSteps(readFileSync(at('node_modules/three/build/three.module.js'),'utf8')),file=at('src/vendor/three.module.js');
  const same=existsSync(file)&&readFileSync(file,'utf8')===text;
  if(process.argv.includes('--check')){console.log(same?'up to date':'out of date');process.exit(same?0:1)}
  mkdirSync(at('src/vendor'),{recursive:true});if(!same)writeFileSync(file,text);console.log(same?'unchanged':'written',(text.length/1e6).toFixed(2)+' MB');
}

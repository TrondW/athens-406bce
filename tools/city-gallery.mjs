import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {sceneHistory} from './city-history.mjs';

function latestStudy(base,id,required){
  if(!existsSync(base))return null;
  const suffix=new RegExp('^'+id+'(?:-(\\d+))?$');
  return readdirSync(base).filter(name=>suffix.test(name))
    .sort((a,b)=>Number(suffix.exec(b)[1]||1)-Number(suffix.exec(a)[1]||1))
    .map(name=>join(base,name))
    .find(folder=>required.every(name=>existsSync(join(folder,name))));
}

export function gallery(root,output,stops,summary){
  const notes=JSON.parse(readFileSync(join(root,'docs/city-notes.json'),'utf8'));
  const book=stops.map(stop=>{
    const {id,title,geometry,archive,error,open}=stop;
    const frames=[];
    const add=(path,label,source='Blender study',width=1250)=>{
      if(!existsSync(path))return;
      const jpeg=execFileSync('magick',[path,'-resize',width+'x>','-strip','-quality','86','jpeg:-'],{maxBuffer:5e6});
      frames.push({label,source,url:'data:image/jpeg;base64,'+jpeg.toString('base64')});
    };
    const detail=(file,label)=>add(join(output,'details',file+'.png'),label,'Blender detail');
    if(id==='parthenon'&&['dry','water'].every(k=>existsSync(join(output,'basin',k+'.png')))){
      for(const [key,label] of [['dry','Marble pavement'],['water','Shallow water']]){
        add(join(output,'basin',key+'.png'),label,'Blender comparison',1760);
        frames.at(-1).basin=key;
      }
    }
    if(id==='parthenon')for(const [file,label] of [['sanctuary','East chamber'],['porch','Portico'],['aisle','North aisle']])
      add(join(root,'out/parthenon',file+'.png'),label);
    if(id==='market'){
      const market=latestStudy(output,'market',['opening.png','jar.png','hydria.png','study.png']);
      if(market){
        for(const [file,label] of Object.entries({study:'Painted hydria',opening:'Arrival',jar:'At the table',hydria:'Painted figures'}))
          add(join(market,file+'.png'),label);
      }else add(join(root,'out/market-light/attic-ware/bounce.png'),'Painted hydria');
      detail('herm','Doorway carving');
    }
    const cart=id==='copyist'&&latestStudy(output,'cart',['conversation.png','portrait.png',
      'damon.png','myrto.png','fountain.png','v100.png']);
    if(cart)for(const [file,label] of Object.entries({conversation:'Approach',portrait:'Wares',damon:'Shade',myrto:'Lane',fountain:'Cart',v100:'Street'}))
      add(join(cart,file+'.png'),label);
    const room=latestStudy(join(output,'rooms'),id,['threshold.png','inside.png','reverse.png']);
    if(room)for(const [key,label] of [['inside','Interior'],['threshold','Threshold'],['reverse','Return'],['detail','Work surface']])
      add(join(room,key+'.png'),label);
    if(id==='garlands')detail('pithoi','Ceramic storage');
    if(id==='ilissos')detail('ilissos','Ionic temple');
    if(id==='kollytos')add(join(output,'thresholds/koile.png'),'Wheel grooves','Blender geometry');
    if(id==='peripatos')detail('stoa','Healing precinct');
    if(id==='kerameikos'){
      detail('ath-vine-planted','Vine rows');
      detail('ath-vine-spray','Fruit and foliage');
    }
    add(join(output,'thresholds',id+'.png'),'Threshold study','Blender detail');
    for(const f of archive?.frames||[]){
      add(join(root,'out/city-review',id,archive.round,f.id+'.jpg'),f.label,
        'Earlier game capture · '+archive.backend+' · '+archive.round,960);
    }
    const issues=error?[error]:[...geometry.issues,...archive.issues,...archive.warnings,...open];
    const history=error?[]:sceneHistory(stop).findings.map(f=>[f.subject,f.status,f.model,f.sources[0]]);
    return {id,title,frames,issues,note:notes[id],history,probes:geometry?.checks.length||0,archived:archive?.frames.length||0};
  });
  const html=readFileSync(join(root,'tools/city-gallery.html'),'utf8');
  const payload=JSON.stringify({book,summary}).replaceAll('<','\\u003c');
  return html.replace('/*CITY_DATA*/null',()=>payload);
}

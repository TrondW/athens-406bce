import {districtViews,monumentViews} from '../pipeline/district-views.mjs';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {completeFrame} from './city-frame.mjs';
import {sceneHistory} from './city-history.mjs';

function latestStudy(base,id,required){
  if(!existsSync(base))return null;
  const suffix=new RegExp('^'+id+'(?:-(\\d+))?$');
  return readdirSync(base).filter(name=>suffix.test(name))
    .sort((a,b)=>Number(suffix.exec(b)[1]||1)-Number(suffix.exec(a)[1]||1))
    .map(name=>join(base,name))
    .find(folder=>required.every(name=>completeFrame(join(folder,name))));
}

export function gallery(root,output,stops,summary){
  const notes=JSON.parse(readFileSync(join(root,'docs/city-notes.json'),'utf8'));
  const book=stops.map(stop=>{
    const {id,title,geometry,archive,error,open}=stop;
    const frames=[];
    const encode=(path,width)=>{
      if(!existsSync(path))return;
      const jpeg=execFileSync('magick',[path,'-resize',width+'x>','-strip','-quality','86','jpeg:-'],{maxBuffer:5e6});
      return 'data:image/jpeg;base64,'+jpeg.toString('base64');
    };
    const add=(path,label,source='Blender study',width=1250,view)=>{
      const url=encode(path,width);
      if(!url)return;
      const entry={label,source,url,view};
      frames.push(entry);
      return entry;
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
    if(room){
      const detailLabel={
        'house-of-nikias':'Loom weights','choragos-house-south':'Folded mantle',
        'weavers-house':'Warp and weft','pottery-of-euphronios':'Throwing clay',
        'tripods-kapeleion':'Serving counter','bakery-of-kriton':'Kneading board',
        'olive-press-house':'Woven mats','sculptors-atelier':'Carving bench',
      };
      for(const [key,label] of [['inside','Interior'],['threshold','Threshold'],['reverse','Return'],['detail',detailLabel[id]]]){
        const path=join(room,key+'.png');
        if(!completeFrame(path))continue;
        add(path,label);
        // The first two shots are defined by the walk. Reverse and detail
        // lenses can move between studies, so do not pair those views.
        const baseline=join(output,'rooms',id,key+'.png');
        if(key!=='inside'&&key!=='threshold'||path===baseline||!completeFrame(baseline))continue;
        const prior=encode(baseline,1250);
        if(prior!==frames.at(-1).url)frames.at(-1).prior=prior;
      }
    }
    const framesByPlace={
      grove:{tree:'Olive crown',shade:'Under the branches',kids:'At the roots',goat:'Roadside shade'},
      tripods:{lane:'Approach',street:'Choregic avenue',uphill:'The bend',wreath:'Victory wreath',
        steps:'Lower steps',offerings:'Painted vessels',house:'At the door',v075:'First monument',v076:'Upper street'},
      ...districtViews,...monumentViews,
    }[id];
    if(framesByPlace){
      const folder=latestStudy(output,id,Object.keys(framesByPlace).map(k=>k+'.png'));
      const caption=Object.hasOwn(districtViews,id)?'Blender district study':['grove','tripods'].includes(id)?'Blender street study':'Isolated Blender study';
      if(folder)for(const [key,label] of Object.entries(framesByPlace))add(join(folder,key+'.png'),label,caption,1250,key);
    }
    if(id==='tripods')detail('choregic','Bronze tripod');
    if(id==='walls')detail('kerameikos-stone','Kerameikos masonry');
    if(id==='stoas')detail('zeus','Stoa of Zeus');
    if(id==='garlands')detail('pithoi','Ceramic storage');
    if(id==='ilissos')detail('ilissos','Ionic temple');
    if(id==='kollytos')add(join(output,'thresholds/koile.png'),'Wheel grooves','Blender geometry');
    if(id==='peripatos')detail('stoa','Healing precinct');
    if(id==='kerameikos'){
      detail('ath-vine-planted','Vine rows');
      detail('ath-vine-spray','Fruit and foliage');
    }
    add(join(output,'thresholds',id+'.png'),'Threshold study','Blender detail');
    const rate=fps=>Number.isFinite(fps)?' · '+fps.toFixed(1)+' fps':'';
    for(const f of archive?.frames||[]){
      const path=round=>join(root,'out/city-review',id,round,f.id+'.jpg');
      const label=(round,fps)=>archive.backend+' · '+round+rate(fps);
      const latest=add(path(archive.round),f.label,label(archive.round,f.fps),1280,f.id);
      if(!latest)continue;
      latest.game=true;
      if(f.prior){
        const prior=encode(path(f.prior.round),1280);
        if(prior&&prior!==latest.url){
          latest.prior=prior;
          latest.previous=label(f.prior.round,f.prior.fps);
        }
      }
    }
    const issues=error?[error]:[...geometry.issues,...archive.issues,...archive.warnings,...open];
    const history=error?[]:sceneHistory(stop).findings.map(f=>[f.subject,f.status,f.model,f.sources[0]]);
    return {id,title,frames,issues,note:notes[id],history,probes:geometry?.checks.length||0,archived:archive?.frames.length||0};
  });
  const html=readFileSync(join(root,'tools/city-gallery.html'),'utf8');
  const payload=JSON.stringify({book,summary}).replaceAll('<','\\u003c');
  return html.replace('/*CITY_DATA*/null',()=>payload);
}

// ask.mjs DIR MODE JSON|@FILE.json|=FILE.js [timeout s]   gives one order to stage.mjs and waits for the answer
import fs from 'node:fs';const [d,m,j,t='100']=process.argv.slice(2),id=Date.now()+'-'+process.pid,p=d+'/jobs-'+m+'/'+id;
const text=j[0]==='@'?fs.readFileSync(j.slice(1),'utf8'):j[0]==='='?JSON.stringify({js:fs.readFileSync(j.slice(1),'utf8')}):j;JSON.parse(text);fs.writeFileSync(p+'.tmp',text);fs.renameSync(p+'.tmp',p+'.json');const end=Date.now()+t*1000;
while(!fs.existsSync(p+'.done')){if(Date.now()>end){console.log('still at it');process.exit(2)}await new Promise(r=>setTimeout(r,120))}
await new Promise(r=>setTimeout(r,30));console.log(fs.readFileSync(p+'.done','utf8'));fs.rmSync(p+'.done');

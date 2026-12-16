#!/usr/bin/env node
'use strict';
// Optional V10.1 validation coordinator. It never loads in the website and never
// changes the dated V10.0 suites or archived outputs. Start the static subpath
// server separately. Browser jobs are serial; performance follows correctness.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),os=require('node:os');
const ROOT=path.resolve(__dirname,'../..'),STAGE=process.argv[2]||'before';
if(!['before','after'].includes(STAGE))throw Error('Use before or after');
const OUT=path.resolve(process.env.V101_OUTPUT_DIR||path.join(ROOT,'validation/v10.1',STAGE));
const RAW=path.resolve(process.env.V101_RAW_DIR||path.join(ROOT,'../v101-'+STAGE+'-raw'));
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(RAW,{recursive:true});
const modules=process.env.V101_NODE_MODULES||path.resolve(ROOT,'../test-tools/node_modules');
const actual=process.env.PLAYWRIGHT_REAL_MODULE||path.join(modules,'playwright');
const env={...process.env,NODE_PATH:modules,PLAYWRIGHT_REAL_MODULE:actual,PNG_MODULE:process.env.PNG_MODULE||path.join(modules,'pngjs'),BASE_URL:process.env.BASE_URL||'http://127.0.0.1:8781/avery-climate-memory/',V10_OUTPUT_DIR:OUT,V10_RAW_DIR:RAW};
const clean=s=>s.replaceAll(ROOT,'${CHECKOUT}').replaceAll(path.dirname(ROOT),'${TASK_WORKSPACE}').replaceAll(os.homedir()+path.sep,'${USER_HOME}/');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const startingCommit=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
const report={schemaVersion:'avery-v10.1-complete-validation/1.0',stage:STAGE,startingCommit,startedUtc:new Date().toISOString(),scope:'Execute existing V10.0 scientific, native Explorer/document, original interaction/rendering and benchmark suites with isolated V10.1 outputs. Nested V10 harness baselineCommit is its historical scientific baseline88fa3ff, not the V10.1 starting main; this top-level startingCommit identifies the actual checkout.',jobs:[],sourceBefore:Object.fromEntries(['index.html','explorer-data.js','explorer-ui.js','explorer.css','tools/v10/explorer-bridge.js','outputs/V10.0/explorer-manifest.json','explorer-ui-v101.js','v101-data.js','explorer-v101.css','explorer-spatial.js','explorer-spatial.css','explorer-temporal.js','explorer-temporal.css','explorer-forcing.js','tools/v101/explorer-bridge.js','outputs/V10.1/interaction-manifest.json'].filter(p=>fs.existsSync(path.join(ROOT,p))).map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]))};
const reportFile=path.join(OUT,'execution.json');
function save(){fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');}
save();
function run(name,args,vars={}){
 return new Promise(resolve=>{
  const log=path.join(RAW,name+'.log'),fd=fs.openSync(log,'w'),begun=Date.now(),item={name,args,startedUtc:new Date().toISOString()};
  const child=cp.spawn(process.execPath,args,{cwd:ROOT,env:{...env,...vars},stdio:['ignore',fd,fd]});
  item.pid=child.pid;console.log('START',name,child.pid,item.startedUtc);
  child.once('exit',(status,signal)=>{fs.closeSync(fd);const raw=fs.readFileSync(log,'utf8');fs.writeFileSync(path.join(OUT,name+'.log'),clean(raw));Object.assign(item,{status,signal,elapsedMs:Date.now()-begun});delete item.pid;report.jobs.push(item);save();console.log('FINISH',name,status,item.elapsedMs);resolve(item);});
  child.once('error',error=>{item.launchError=error.message;});
 });
}
(async()=>{
 const chosen=process.env.V101_ONLY?.split(',');
 if(!chosen||chosen.includes('node'))await run('node',['tools/v10/run-regressions.cjs','node']);
 if(!chosen||chosen.includes('browser'))await run('browser',['tools/v10/run-regressions.cjs','browser']);
 for(const phase of ['rendering','maps'])if(!chosen||chosen.includes(phase))await run(phase,['tools/v10/run-regressions.cjs',phase]);
 if(!chosen||chosen.includes('explorer'))await run('explorer',['tests/v10-explorer-browser.cjs'],{PLAYWRIGHT_MODULE:actual,V10_EXPLORER_OUTPUT:path.join(OUT,'explorer')});
 if(!chosen||chosen.includes('documents'))await run('documents',['tests/v10-documents-browser.cjs'],{PLAYWRIGHT_MODULE:actual,V10_DOCUMENTS_OUTPUT:path.join(OUT,'documents')});
 if(STAGE==='after'){
  if(!chosen||chosen.includes('v101'))await run('v101',['tests/v101-browser.cjs'],{PLAYWRIGHT_MODULE:actual,V101_BROWSER_OUTPUT:path.join(OUT,'interaction')});
  if(!chosen||chosen.includes('temporal'))await run('temporal',['tests/v101-temporal-integration.cjs'],{V101_TEMPORAL_OUTPUT:path.join(OUT,'temporal')});
  if(!chosen||chosen.includes('component'))await run('component',['tests/v101-temporal-browser.cjs'],{V101_COMPONENT_OUTPUT:path.join(OUT,'component')});
  if(!chosen||chosen.includes('v101-rendering'))await run('v101-rendering',['tests/v101-rendering.cjs'],{V101_RENDER_OUTPUT:path.join(OUT,'rendering-v101')});
 }
 if(STAGE==='after'&&(!chosen||chosen.includes('webkit')))await run('webkit',['tests/v101-webkit.cjs'],{V101_WEBKIT_OUTPUT:path.join(OUT,'webkit')});
 if(!chosen||chosen.includes('benchmark'))await run('benchmark',['tools/v10/run-regressions.cjs','benchmark']);
 if(!chosen||chosen.includes('interaction'))await run('interaction',[STAGE==='after'?'tools/v101/legacy-benchmark.cjs':'tools/v10/benchmark-explorer.cjs']);
 if(!chosen||chosen.includes('matched'))await run('matched',['tools/v101/benchmark.cjs'],{V101_OUTPUT_DIR:OUT,PLAYWRIGHT_MODULE:actual});
 report.finishedUtc=new Date().toISOString();report.sourceAfter=Object.fromEntries(Object.keys(report.sourceBefore).map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]));report.sourceUnchanged=Object.keys(report.sourceBefore).every(p=>report.sourceBefore[p]===report.sourceAfter[p]);report.passed=report.jobs.every(j=>j.status===0)&&report.sourceUnchanged;
 for(const p of [reportFile,...fs.readdirSync(OUT).filter(p=>p.endsWith('.log')).map(p=>path.join(OUT,p))])fs.writeFileSync(p,clean(fs.readFileSync(p,'utf8')));
 save();console.log('COMPLETE',STAGE,report.passed,JSON.stringify(report.jobs.map(j=>[j.name,j.status])));if(!report.passed)process.exitCode=1;
})().catch(e=>{report.error=clean(e.stack||e.message);save();console.error(e);process.exitCode=1;});

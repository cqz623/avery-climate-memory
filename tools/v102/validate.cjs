#!/usr/bin/env node
'use strict';
// Optional V10.2 validation coordinator. It never loads in the website and never
// changes the dated V10.0 suites or archived outputs. Start the static subpath
// server separately. Browser jobs are serial; performance follows correctness.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),os=require('node:os');
const ROOT=path.resolve(__dirname,'../..'),STAGE=process.argv[2]||'before';
if(!['before','after'].includes(STAGE))throw Error('Use before or after');
const OUT=path.resolve(process.env.V102_OUTPUT_DIR||path.join(ROOT,'validation/v10.2',STAGE));
const RAW=path.resolve(process.env.V102_RAW_DIR||path.join(ROOT,'../v102-'+STAGE+'-raw'));
fs.mkdirSync(OUT,{recursive:true});fs.mkdirSync(RAW,{recursive:true});
const modules=process.env.V102_NODE_MODULES||path.resolve(ROOT,'../test-tools/node_modules');
const actual=process.env.PLAYWRIGHT_REAL_MODULE||path.join(modules,'playwright');
const env={...process.env,NODE_PATH:modules,PLAYWRIGHT_REAL_MODULE:actual,PNG_MODULE:process.env.PNG_MODULE||path.join(modules,'pngjs'),BASE_URL:process.env.BASE_URL||'http://127.0.0.1:8782/avery-climate-memory/',V10_OUTPUT_DIR:OUT,V10_RAW_DIR:RAW};
const clean=s=>s.replaceAll(ROOT,'${CHECKOUT}').replaceAll(path.dirname(ROOT),'${TASK_WORKSPACE}').replaceAll(os.homedir()+path.sep,'${USER_HOME}/');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const startingCommit=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
const archival=path.join(ROOT,'tools/v102/archived-playwright.cjs'),archiveVars=STAGE==='after'?{PLAYWRIGHT_MODULE:archival,PLAYWRIGHT_REAL_MODULE:archival,V102_NATIVE_PLAYWRIGHT:actual}:{};
const report={schemaVersion:'avery-v10.2-complete-validation/1.0',stage:STAGE,startingCommit,startedUtc:new Date().toISOString(),scope:'Complete existing V10.1 suite on actual V10.2 before/after candidate, with isolated V10.2 outputs. Original Node jobs pinned to main-tracked test manifest; new unloaded V10.2 files cannot contaminate BEFORE. No old source, tolerance or archive changed. Nested V10 historical baseline metadata is not this actual startingCommit.',jobs:[],sourceBefore:Object.fromEntries(['index.html','explorer-data.js','explorer-ui.js','explorer.css','tools/v10/explorer-bridge.js','outputs/V10.0/explorer-manifest.json','explorer-ui-v101.js','v101-data.js','explorer-v101.css','explorer-spatial.js','explorer-spatial.css','explorer-temporal.js','explorer-temporal.css','explorer-forcing.js','tools/v101/explorer-bridge.js','outputs/V10.1/interaction-manifest.json',...(STAGE==='after'?['explorer-ui-v102.js','explorer-v102.css','explorer-research.js','explorer-playback.js','explorer-playback.css','explorer-research-panel.js','explorer-research-panel.css','v102-data.js','tools/v102/explorer-bridge.js','outputs/V10.2/animation-frame-manifest.json','outputs/V10.2/research-panel-sources.json']:[])].filter(p=>fs.existsSync(path.join(ROOT,p))).map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]))};
const reportFile=path.join(OUT,'execution.json');
function save(){fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');}
save();
function run(name,args,vars={}){
 return new Promise(resolve=>{
  const log=path.join(RAW,name+'.log'),fd=fs.openSync(log,'w'),begun=Date.now(),item={name,args,startedUtc:new Date().toISOString()};
  const child=cp.spawn(process.execPath,args,{cwd:ROOT,env:{...env,...vars},stdio:['ignore',fd,fd]});
  item.testSources=Object.fromEntries(args.filter(p=>p.endsWith('.cjs')&&fs.existsSync(path.join(ROOT,p))).map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]));item.pid=child.pid;console.log('START',name,child.pid,item.startedUtc);
  child.once('exit',(status,signal)=>{fs.closeSync(fd);const raw=fs.readFileSync(log,'utf8');fs.writeFileSync(path.join(OUT,name+'.log'),clean(raw));Object.assign(item,{status,signal,elapsedMs:Date.now()-begun});delete item.pid;report.jobs.push(item);save();console.log('FINISH',name,status,item.elapsedMs);resolve(item);});
  child.once('error',error=>{item.launchError=error.message;});
 });
}
(async()=>{
 const chosen=process.env.V102_ONLY?.split(',');
 if(!chosen||chosen.includes('node'))await run('node',['tools/v10/run-regressions.cjs','node'],{V10_INCLUDE_JOBS:JSON.parse(fs.readFileSync(path.join(ROOT,'validation/v10.2/before/source-freeze.json'))).nodeTestFiles.map(p=>path.basename(p,'.test.cjs')).join(',')});
 if(STAGE==='after'&&(!chosen||chosen.includes('node-v102')))await run('node-v102',['--test','--test-concurrency=1','--test-reporter=tap',...fs.readdirSync(path.join(ROOT,'tests')).filter(f=>/^v102.*\.test\.cjs$/.test(f)).sort().map(f=>'tests/'+f)]);
 if(!chosen||chosen.includes('browser'))await run('browser',['tools/v10/run-regressions.cjs','browser']);
 for(const phase of ['rendering','maps'])if(!chosen||chosen.includes(phase))await run(phase,['tools/v10/run-regressions.cjs',phase]);
 if(!chosen||chosen.includes('explorer'))await run('explorer',['tests/v10-explorer-browser.cjs'],{PLAYWRIGHT_MODULE:actual,...archiveVars,V10_EXPLORER_OUTPUT:path.join(OUT,'explorer')});
 if(!chosen||chosen.includes('documents'))await run('documents',['tests/v10-documents-browser.cjs'],{PLAYWRIGHT_MODULE:actual,V10_DOCUMENTS_OUTPUT:path.join(OUT,'documents')});
 {
  if(!chosen||chosen.includes('v101'))await run('v101',['tests/v101-browser.cjs'],{PLAYWRIGHT_MODULE:actual,...archiveVars,V101_BROWSER_OUTPUT:path.join(OUT,'interaction'),V101_RECORD:'0'});
  if(!chosen||chosen.includes('temporal'))await run('temporal',['tests/v101-temporal-integration.cjs'],{...archiveVars,V101_TEMPORAL_OUTPUT:path.join(OUT,'temporal')});
  if(!chosen||chosen.includes('component'))await run('component',['tests/v101-temporal-browser.cjs'],{V101_COMPONENT_OUTPUT:path.join(OUT,'component')});
  if(!chosen||chosen.includes('v101-rendering'))await run('v101-rendering',['tests/v101-rendering.cjs'],{...archiveVars,V101_RENDER_OUTPUT:path.join(OUT,'rendering-v101')});
 }
 if(!chosen||chosen.includes('webkit'))await run('webkit',['tests/v101-webkit.cjs'],{...archiveVars,V101_WEBKIT_OUTPUT:path.join(OUT,'webkit')});
 if(STAGE==='after'){
  if(!chosen||chosen.includes('v102-native'))await run('v102-native',['tests/v102-browser.cjs'],{V102_BROWSER_OUTPUT:path.join(OUT,'native'),V102_RECORD:'1'});
  if(!chosen||chosen.includes('playback-component'))await run('playback-component',['tests/v102-playback-component.cjs'],{V102_PLAYBACK_COMPONENT_OUTPUT:path.join(OUT,'component/playback')});
  if(!chosen||chosen.includes('panel-component'))await run('panel-component',['tests/v102-research-panel-component.cjs'],{V102_PANEL_COMPONENT_OUTPUT:path.join(OUT,'component/research-panel')});
  if(!chosen||chosen.includes('auto'))await run('auto',['tools/v102/run-root-test.cjs','auto'],{V102_ROOT_TEST_OUTPUT:path.join(OUT,'auto')});
  if(!chosen||chosen.includes('smoke'))await run('smoke',['tools/v102/run-root-test.cjs','smoke'],{V102_ROOT_TEST_OUTPUT:path.join(OUT,'smoke')});
 }
 if(!chosen||chosen.includes('benchmark'))await run('benchmark',['tools/v10/run-regressions.cjs','benchmark']);
 if(!chosen||chosen.includes('interaction'))await run('interaction',['tools/v101/legacy-benchmark.cjs'],archiveVars);
 if(!chosen||chosen.includes('matched'))await run('matched',['tools/v101/benchmark.cjs'],{V101_OUTPUT_DIR:OUT,PLAYWRIGHT_MODULE:actual,...archiveVars});
 if(STAGE==='after'&&(!chosen||chosen.includes('v102-performance')))await run('v102-performance',['tools/v102/benchmark.cjs'],{V102_OUTPUT_DIR:OUT});
 report.finishedUtc=new Date().toISOString();report.sourceAfter=Object.fromEntries(Object.keys(report.sourceBefore).map(p=>[p,sha(fs.readFileSync(path.join(ROOT,p)))]));report.sourceUnchanged=Object.keys(report.sourceBefore).every(p=>report.sourceBefore[p]===report.sourceAfter[p]);report.passed=report.jobs.every(j=>j.status===0)&&report.sourceUnchanged;
 for(const p of [reportFile,...fs.readdirSync(OUT).filter(p=>p.endsWith('.log')).map(p=>path.join(OUT,p))])fs.writeFileSync(p,clean(fs.readFileSync(p,'utf8')));
 save();console.log('COMPLETE',STAGE,report.passed,JSON.stringify(report.jobs.map(j=>[j.name,j.status])));if(!report.passed)process.exitCode=1;
})().catch(e=>{report.error=clean(e.stack||e.message);save();console.error(e);process.exitCode=1;});

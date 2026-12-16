#!/usr/bin/env node
'use strict';
// Optional regression orchestration only. Start the static repository-subpath server
// separately. Test dependencies are selected by environment variables; the site
// does not require Node, Playwright, a build step or a backend.

const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),workspace=path.dirname(root),out=path.resolve(process.env.V10_OUTPUT_DIR||path.join(root,'validation/v10.0/after')),raw=path.resolve(process.env.V10_RAW_DIR||path.join(require('node:os').tmpdir(),'avery-v10-after-raw'));
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(raw,{recursive:true});
const phase=process.argv[2]||'node',base=process.env.BASE_URL||'http://127.0.0.1:8779/avery-climate-memory/';
const env={...process.env,BASE_URL:base,PLAYWRIGHT_MODULE:process.env.V10_PLAYWRIGHT_WRAPPER||path.join(__dirname,'legacy-playwright.cjs'),PLAYWRIGHT_REAL_MODULE:process.env.PLAYWRIGHT_REAL_MODULE||'playwright',PNG_MODULE:process.env.PNG_MODULE||'pngjs',CHROME_PATH:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'};
for(const [key,name]of [['TEMPORAL_REPORT','temporal'],['SCENARIO_REPORT','scenario'],['ENSEMBLE_REPORT','ensemble'],['SENSITIVITY_REPORT','sensitivity'],['MONITORING_REPORT','monitoring'],['SITE_SELECTION_REPORT','site-selection'],['OBSERVED_REPORT','observed-weather']]){const p=path.join(out,'node-results',name);fs.mkdirSync(p,{recursive:true});env[key]=path.join(p,'scientific-results.json');}
const clean=s=>s.replaceAll(root,'${CHECKOUT}').replaceAll(workspace,'${TASK_WORKSPACE}').replaceAll(require('node:os').homedir()+path.sep,'${USER_HOME}/');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const nodeJobs=fs.readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('.test.cjs')).sort().map(f=>[f.replace('.test.cjs',''),'tests/'+f,{},null]);
const dir=name=>path.join(out,name);
const allBrowser=[
 ['temporal','tests/temporal-browser.cjs',{V61_OUTPUT:dir('temporal')},'temporal/temporal-browser-results.json'],
 ['scenario','tests/scenario-browser.cjs',{V62_OUTPUT:dir('scenario')},'scenario/scenario-browser-results.json'],
 ['ensemble','tests/ensemble-browser.cjs',{V63_OUTPUT:dir('ensemble')},'ensemble/ensemble-browser-results.json'],
 ['parameter','tests/parameter-sensitivity-browser.cjs',{V71_OUTPUT:dir('parameter')},'parameter/parameter-sensitivity-browser-results.json'],
 ['dynamic','tests/dynamic-monitoring-browser.cjs',{V72_OUTPUT:dir('dynamic')},'dynamic/dynamic-monitoring-browser-results.json'],
 ['site-selection','tests/site-selection-browser.cjs',{V73_OUTPUT:dir('site-selection')},'site-selection/site-selection-browser-results.json'],
 ['legacy','tests/browser.cjs',{TEST_DPR:'2',NATIVE_GL:'1',BROWSER_REPORT:dir('legacy-functional-results.json'),SCREENSHOT_PATH:dir('legacy-history-playback.png')},'legacy-functional-results.json'],
 ['observed-weather','tests/observed-weather-browser.cjs',{V81_OUTPUT:dir('observed-weather')},'observed-weather/observed-weather-browser-results.json'],
 ['methodology','tests/methodology-browser.cjs',{V91_OUTPUT:dir('methodology')},'methodology/methodology-browser-results.json'],
 ['methodology-download','tests/methodology-download.cjs',{V91_OUTPUT:dir('methodology')},'methodology/final-download-verification.json'],
 ['research-engine','tests/research-engine-browser.cjs',{V92_OUTPUT:dir('research')},'research/research-engine-browser-results.json'],
 ['research-aggregate','tests/research-aggregate-browser.cjs',{V92_OUTPUT:dir('research')},'research/research-aggregate-browser-results.json'],
 ['research-events','tests/research-events-browser.cjs',{V92_OUTPUT:dir('research')},'research/research-events-browser-results.json'],
 ['research-monitoring','tests/research-monitoring-browser.cjs',{V92_OUTPUT:dir('research')},'research/research-monitoring-browser-results.json'],
 ['research-config','tests/research-config-browser.cjs',{V92_OUTPUT:dir('research')},'research/research-config-browser-results.json'],
 ['research-ui','tests/research-browser.cjs',{V92_OUTPUT:dir('research')},'research/research-browser-results.json'],
 ['research-download','tests/research-download.cjs',{V92_OUTPUT:dir('research')},'research/research-final-download-verification.json'],
 ['publication-ui','tests/publication-browser.cjs',{V93_OUTPUT:dir('publication')},'publication/publication-browser-results.json'],
 ['publication-download','tests/publication-download.cjs',{V93_OUTPUT:dir('publication')},'publication/publication-download-results.json'],
 ['control-first','tests/control-first-browser.cjs',{CONTROL_FIRST_OUTPUT:dir('control-first'),V10_TEST_NATIVE_FOLDS:'1'},'control-first/browser-results.json'],
];
const rendering=[['high-dpi','tests/high-dpi-rendering.cjs',{GL_OUTPUT:dir('rendering')},'rendering/measurements.json'],['responsive','tests/responsive-layout.cjs',{LAYOUT_OUTPUT:dir('responsive'),V10_LAYOUT_RENDER_READY:'1'},'responsive/measurements.json']];
const benchmarks=[['site-selection-benchmark','tests/site-selection-benchmark.cjs',{V73_OUTPUT:dir('site-selection-benchmark')},'site-selection-benchmark/isolated-browser-benchmark.json'],['observed-weather-benchmark','tests/observed-weather-benchmark.cjs',{V81_OUTPUT:dir('observed-weather-benchmark')},'observed-weather-benchmark/isolated-observed-weather-benchmark.json'],['publication-performance','tests/publication-performance.cjs',{V93_OUTPUT:dir('publication')},'publication/publication-performance-results.json']];
let jobs=phase==='node'?nodeJobs:phase==='browser'?allBrowser:phase==='rendering'?rendering:phase==='benchmark'?benchmarks:[];
if(process.env.V10_INCLUDE_JOBS){const selected=process.env.V10_INCLUDE_JOBS.split(',');jobs=jobs.filter(([name])=>selected.includes(name));}
if(phase==='maps'){
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'research/map-manifest.json')));manifest.outputDirectory=path.relative(root,path.join(out,'maps'));const m=path.join(raw,'map-manifest.json');fs.writeFileSync(m,JSON.stringify(manifest));jobs=[['publication-maps','tools/research/render-maps.cjs',{},'maps/rendering-measurements.json',m]];
}
const sourceFiles=['index.html','methodology.html','findings.html','publication.css','publication.js','observed-weather.js','observed-weather-worker.js','observed-weather-ui.js','site-selection.js','site-selection-worker.js','site-selection-ui.js','explorer-ui.js','explorer.css','explorer-data.js','tools/v10/explorer-bridge.js'];
const report={responsiveReadiness:'The responsive compatibility run waits for verified bundled loading plus two real animation frames before its unchanged initial geometry-count assertion. Initial startup-timing failure is retained separately; no assertion, timeout or tolerance is changed.',schemaVersion:'avery-v10-retained-regressions/1.0',baselineCommit:'88fa3ff9e876c3fa76339b12844d4dc0fbfc733a',phase,startedUtc:new Date().toISOString(),scope:'Retained existing scientific and interaction assertions in the V10 Advanced workspace and explicit V9.2 publication archive. New outputs are isolated from all dated results. Only the intentional publication navigation order presentation assertion is migrated; its unchanged PR15 run is preserved in before/.',jobs:[],sourceHashes:Object.fromEntries(sourceFiles.filter(p=>fs.existsSync(path.join(root,p))).map(p=>[p,sha(fs.readFileSync(path.join(root,p)))]))};
if(phase!=='node')report.workspaceAdapter={module:env.PLAYWRIGHT_MODULE,nativeBeforeFailuresPreserved:true,controlFirstInitialFoldsUnchanged:true,action:'Normalize historical index navigation and exact instrumentation routes to workspace=advanced. Open V9.2 Findings archive and existing disclosure ancestors on demand. Control-first receives URL normalization only. No numerical assertions, timeouts or tolerances change. The default V10 reference interface is tested separately.'};
const priorFile=path.join(out,phase+'-execution.json');if(process.env.RESUME_BASELINE==='1'&&fs.existsSync(priorFile)){const prior=JSON.parse(fs.readFileSync(priorFile)),rerun=(process.env.V10_RERUN_JOBS||'').split(',');report.startedUtc=prior.startedUtc;report.jobs=prior.jobs.filter(j=>j.status===0&&!rerun.includes(j.name)).map(j=>({...j,candidateSourceHashes:j.candidateSourceHashes||prior.sourceHashes}));report.resumedFrom={sourceHashes:prior.sourceHashes,rerunJobs:rerun.filter(Boolean),retainedChecksUseUnchangedOriginalScientificSources:true};jobs=jobs.filter(([name])=>!report.jobs.some(j=>j.name===name));}
for(const[name,file,vars,result,arg]of jobs){
 console.log('START',phase,name,new Date().toISOString());const start=Date.now(),candidateSourceHashes=Object.fromEntries(sourceFiles.filter(p=>fs.existsSync(path.join(root,p))).map(p=>[p,sha(fs.readFileSync(path.join(root,p)))])),log=path.join(raw,phase+'-'+name+'.log'),fd=fs.openSync(log,'w');
 const args=phase==='node'?['--test','--test-reporter=tap',file]:[file,...(arg?[arg]:[])];
 const r=cp.spawnSync(process.execPath,args,{cwd:root,env:{...env,...vars},stdio:['ignore',fd,fd],timeout:1800000});fs.closeSync(fd);
 const text=fs.readFileSync(log,'utf8');fs.writeFileSync(path.join(out,phase+'-'+name+'.log'),clean(text));
 let d;try{d=JSON.parse(fs.readFileSync(path.join(out,result)));}catch{}
 let count=phase==='node'?+(text.match(/^# tests (\d+)$/m)||[])[1]:Array.isArray(d)?d.length:(d?.records||d?.cases||d?.maps)?.length;
 const passed=phase==='node'?+(text.match(/^# pass (\d+)$/m)||[])[1]:r.status===0?count:null;
 const item={name,testFile:file,testSourceSha256:sha(fs.readFileSync(path.join(root,file))),candidateSourceHashes,status:r.status,signal:r.signal,error:r.error?.message,elapsedMs:Date.now()-start,records:count,passed,failed:phase==='node'?+(text.match(/^# fail (\d+)$/m)||[])[1]:r.status===0?0:null,report:result,log:phase+'-'+name+'.log'};
 report.jobs.push(item);fs.writeFileSync(path.join(out,phase+'-execution.json'),JSON.stringify(report,null,2)+'\n');console.log('FINISH',JSON.stringify({...item,candidateSourceHashes:undefined}));
}
report.finishedUtc=new Date().toISOString();report.passed=report.jobs.every(j=>j.status===0);report.executedRecords=report.jobs.reduce((s,j)=>s+(j.records||0),0);report.failedJobs=report.jobs.filter(j=>j.status!==0).map(j=>j.name);
for(const p of sourceFiles.filter(p=>fs.existsSync(path.join(root,p))))if(report.sourceHashes[p]!==sha(fs.readFileSync(path.join(root,p))))throw Error('Candidate source mutated during test phase: '+p);
// Normalize only new public report/log diagnostics; raw evidence remains task-local.
// A final normalization pass is performed only after concurrent phases finish.
fs.writeFileSync(path.join(out,phase+'-execution.json'),JSON.stringify(report,null,2)+'\n');console.log('COMPLETE',phase,report.passed,report.executedRecords,report.failedJobs);

if(!report.passed)process.exitCode=1;

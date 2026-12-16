#!/usr/bin/env node
'use strict';
// Optional isolated local-browser measurements. No instrumentation is shipped.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_REAL_MODULE || 'playwright');
const {PNG}=require(process.env.PNG_MODULE || 'pngjs');
const root=path.resolve(__dirname,'../..'),out=path.resolve(process.env.V10_OUTPUT_DIR||path.join(root,'validation/v10.0/after'));
const base=process.env.BASE_URL||'http://127.0.0.1:8779/avery-climate-memory/';
const source=fs.readFileSync(path.join(root,'index.html'),'utf8'),marker='\n})();\n</script>';
const hook=`
window.__v10Perf={firstScene:null,firstMap:null,firstReference:null,lastFrame:0,lastRenderedMode:null,lastRenderedConfig:null,pointerAt:0,evidenceAt:0,historyAt:0,armedFace:null,referenceEvidenceAt:0,referenceHistoryAt:0};
const v10NativeRender=renderer.render.bind(renderer);
renderer.render=function(...args){const value=v10NativeRender(...args),p=window.__v10Perf,now=performance.now();if(renderer.info.render.triangles>0&&p.firstScene===null)p.firstScene=now;if(data&&values?.length===29468&&p.firstMap===null)p.firstMap=now;if(window.AveryMonitoringBridge?.getSnapshot().referenceDisplay&&p.firstReference===null)p.firstReference=now;p.lastFrame=now;p.lastRenderedMode=shownMode;p.lastRenderedConfig=shownConfig?JSON.stringify(shownConfig):null;return value;};
document.addEventListener('pointerup',()=>window.__v10Perf.pointerAt=performance.now(),true);
new MutationObserver(()=>window.__v10Perf.evidenceAt=performance.now()).observe($('faceInfo'),{childList:true,subtree:true});
new MutationObserver(()=>{if(historyData?.face===selected&&!$('moistureChart').hasAttribute('hidden'))window.__v10Perf.historyAt=performance.now();}).observe($('moistureHistory'),{childList:true,subtree:true,attributes:true});
new MutationObserver(()=>{const p=window.__v10Perf,s=window.AveryMonitoringExplorer?.getSnapshot();if(p.armedFace===null||!s)return;const panel=$('explorerSelected');if(s.selectedFace===p.armedFace&&panel&&!panel.hidden&&!p.referenceEvidenceAt)p.referenceEvidenceAt=performance.now();if(s.curveFace===p.armedFace&&$('explorerHistoryChart')?.dataset.faceId===String(p.armedFace)&&!p.referenceHistoryAt)p.referenceHistoryAt=performance.now();}).observe(document.body,{childList:true,subtree:true,attributes:true});
window.__v10Perf.arm=face=>{const p=window.__v10Perf;p.armedFace=face;p.referenceEvidenceAt=0;p.referenceHistoryAt=0;};
window.__v10Perf.snapshot=()=>({...window.__v10Perf,snapshot:undefined,arm:undefined,pickPoint:undefined,busy,dirty,queued:!!queuedRun||!!historyWant||!!historyRequest,selected,historyFace:historyData?.face,mode:shownMode,config:shownConfig,faces:data?.metadata.face_count});
window.__v10Perf.pickPoint=()=>{const r=renderer.domElement.getBoundingClientRect();for(const [x,y]of [[.5,.45],[.45,.5],[.55,.5],[.4,.5],[.6,.45]]){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x*2-1,1-y*2),camera);const h=ray.intersectObjects([mesh,...siteGroup.children],false)[0];if(h)return{x:r.x+x*r.width,y:r.y+y*r.height,face:h.object===mesh?data.geometry.triangle_face_ids[h.faceIndex]:h.object.userData.face};}throw Error('No visible original analysis face');};
`;
assert.equal(source.split(marker).length,2);const instrumented=source.replace(marker,hook+marker);
const report={startedUtc:new Date().toISOString(),scope:'Three fresh 1440x900 DPR2 native Chrome contexts for each workspace, run without concurrent correctness workloads. The precomputed reference and custom annual workloads are reported separately. Render-return CPU observations plus actual raster evidence do not measure physical photon presentation. Main V8 excludes worker/GPU heaps. Different payloads and evidence sections do not support a causal optimization claim.',referenceSamples:[],advancedSamples:[],errors:[]};
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const idle=p=>p.waitForFunction(()=>{const s=__v10Perf.snapshot();return s.faces===29468&&!s.busy&&!s.dirty&&!s.queued&&s.lastRenderedMode===s.mode&&s.lastRenderedConfig===JSON.stringify(s.config);},null,{timeout:90000});
async function heap(context,page){const cdp=await context.newCDPSession(page);await cdp.send('Performance.enable');const metrics=await cdp.send('Performance.getMetrics');await cdp.detach();return Object.fromEntries(metrics.metrics.filter(m=>['JSHeapUsedSize','JSHeapTotalSize','Nodes','Documents'].includes(m.name)).map(m=>[m.name,m.value]));}
async function raster(page,name){
 const bytes=await page.locator('#view canvas').screenshot({scale:'device'}),png=PNG.sync.read(bytes);let colored=0,ink=0;
 for(let i=0;i<png.data.length;i+=4){const r=png.data[i],g=png.data[i+1],b=png.data[i+2];if(Math.max(r,g,b)-Math.min(r,g,b)>22)colored++;if(Math.max(Math.abs(r-245),Math.abs(g-243),Math.abs(b-238))>35)ink++;}
 assert.ok(ink>10000);fs.writeFileSync(path.join(out,name),bytes);return{file:name,actualPixels:png.width*png.height,dimensions:[png.width,png.height],coloredPixels:colored,inkPixels:ink,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}
async function create(browser,advanced){
 const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
 const url=base+'index.html'+(advanced?'?workspace=advanced':'');
 await context.route(url,route=>route.fulfill({contentType:'text/html',body:instrumented}));
 const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(url,{waitUntil:'domcontentloaded'});
 return{context,page};
}
async function selectedReference(page,point){
 await page.evaluate(face=>__v10Perf.arm(face),point.face);await page.mouse.click(point.x,point.y);
 await page.waitForFunction(face=>AveryMonitoringExplorer.getSnapshot().selectedFace===face&&__v10Perf.referenceEvidenceAt>=__v10Perf.pointerAt,point.face,{timeout:90000});
 const evidence=await page.evaluate(()=>__v10Perf.snapshot());
 await page.waitForFunction(face=>AveryMonitoringExplorer.getSnapshot().curveFace===face&&__v10Perf.referenceHistoryAt>=__v10Perf.pointerAt,point.face,{timeout:90000});
 const history=await page.evaluate(()=>__v10Perf.snapshot());
 return{faceId:point.face,pointerToFaceSelectionMs:evidence.evidenceAt-evidence.pointerAt,pointerToSelectedEvidenceMs:evidence.referenceEvidenceAt-evidence.pointerAt,pointerToActualHistoryMs:history.referenceHistoryAt-history.pointerAt};
}
(async()=>{fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});report.browser=await browser.version();try{
 for(let repeat=0;repeat<3;repeat++){
  const{context,page}=await create(browser,false);
  await page.waitForFunction(()=>AveryMonitoringExplorer?.getSnapshot().ready,null,{timeout:90000});await frame(page);
  const initial=await page.evaluate(()=>({firstScene:__v10Perf.firstScene,firstAnyMap:__v10Perf.firstMap,firstReferenceMap:__v10Perf.firstReference,readyObserved:performance.now(),navigation:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd}));
  const sample={repeat,initial:{...initial,raster:await raster(page,`performance-reference-${repeat}.png`),mainV8:await heap(context,page)},mapSwitches:[]};
  for(const name of ['persistence','uncertainty','monitoring']){
   const t=await page.evaluate(()=>performance.now());await page.click('#explorerMap-'+name);await frame(page);
   const s=await page.evaluate(()=>({map:AveryMonitoringExplorer.getSnapshot().map,frame:__v10Perf.lastFrame}));assert.equal(s.map,name);sample.mapSwitches.push({map:name,actionToRenderReturnMs:s.frame-t});
  }
  const point=await page.evaluate(()=>__v10Perf.pickPoint());sample.coldSelectedFace=await selectedReference(page,point);
  await page.locator('#explorerSelected .explorer-selection-title button').click();sample.cachedSelectedFace=await selectedReference(page,point);
  sample.referenceData=await page.evaluate(async()=>(await V10ReferenceData.open()).diagnostics());sample.bridge=await page.evaluate(()=>AveryMonitoringBridge.getSnapshot());sample.mainV8AfterInteractions=await heap(context,page);sample.workerCount=page.workers().length;assert.equal(sample.workerCount,1);report.referenceSamples.push(sample);console.log('REFERENCE',repeat,JSON.stringify(sample));await context.close();
 }
 // Match the original before sequence for retained custom-simulation timings.
 for(let repeat=0;repeat<3;repeat++){
  const{context,page}=await create(browser,true);await idle(page);
  const initial=await page.evaluate(()=>({firstScene:__v10Perf.firstScene,firstMap:__v10Perf.firstMap,ready:performance.now(),navigation:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd}));
  const sample={repeat,initial:{...initial,raster:await raster(page,`performance-advanced-${repeat}.png`),mainV8:await heap(context,page)},mapSwitches:[]};
  for(const mode of ['wdr','sr','priority']){const t=await page.evaluate(()=>performance.now());await page.selectOption('#metric',mode);await idle(page);const s=await page.evaluate(()=>__v10Perf.snapshot());sample.mapSwitches.push({mode,actionToRenderedFrameMs:s.lastFrame-t});}
  const point=await page.evaluate(()=>__v10Perf.pickPoint());await page.mouse.click(point.x,point.y);await page.waitForFunction(face=>__v10Perf.snapshot().selected===face&&__v10Perf.evidenceAt>=__v10Perf.pointerAt,point.face);const evidence=await page.evaluate(()=>__v10Perf.snapshot());await idle(page);await page.waitForFunction(face=>__v10Perf.snapshot().historyFace===face&&__v10Perf.historyAt>=__v10Perf.pointerAt,point.face,{timeout:90000});const history=await page.evaluate(()=>__v10Perf.snapshot());sample.faceSelection={faceId:point.face,pointerToFaceInfoMs:evidence.evidenceAt-evidence.pointerAt,pointerToHistoryMs:history.historyAt-history.pointerAt};
  await page.selectOption('#metric','0');await idle(page);let t=await page.evaluate(()=>performance.now());await page.locator('#alpha').press('ArrowRight');await idle(page);let s=await page.evaluate(()=>__v10Perf.snapshot());assert.equal(s.config.a,.16);sample.coldCustom={configuration:s.config,actionToRenderedFrameMs:s.lastFrame-t};
  t=await page.evaluate(()=>performance.now());await page.click('#run');await page.waitForFunction(start=>__v10Perf.lastFrame>start,t);await idle(page);s=await page.evaluate(()=>__v10Perf.snapshot());sample.cachedCustom={configuration:s.config,actionToRenderedFrameMs:s.lastFrame-t};sample.mainV8AfterInteractions=await heap(context,page);sample.workerCount=page.workers().length;report.advancedSamples.push(sample);console.log('ADVANCED',repeat,JSON.stringify(sample));await context.close();
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
 }finally{await browser.close();}
})().catch(e=>{report.passed=false;report.error=e.stack||e.message;console.error(e);process.exitCode=1;}).finally(()=>{report.finishedUtc=new Date().toISOString();report.sourceIndexSha256=crypto.createHash('sha256').update(source).digest('hex');fs.writeFileSync(path.join(out,'interaction-performance.json'),JSON.stringify(report,null,2)+'\n');});

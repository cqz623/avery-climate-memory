#!/usr/bin/env node
'use strict';
/* Executes the deployed static Explorer at a repository subpath. Reference
 * evidence is real generated output; no replacement values or worker are used. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {PNG}=require(process.env.PNG_MODULE || 'pngjs');
const ROOT=path.resolve(__dirname,'..');
const BASE=process.env.BASE_URL || 'http://127.0.0.1:8779/avery-climate-memory/';
const OUT=path.resolve(process.env.V10_EXPLORER_OUTPUT || path.join(ROOT,'validation/v10.0/after/explorer'));
fs.mkdirSync(OUT,{recursive:true});
const report={startedUtc:new Date().toISOString(),base:BASE,checks:[],screenshots:[],limitations:[],pageErrors:[]};
const check=(name,detail={})=>{report.checks.push({name,passed:true,...detail});console.log('PASS',name);};
const frame=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const ready=page=>page.waitForFunction(()=>window.AveryMonitoringExplorer?.getSnapshot().ready&&window.AveryMonitoringBridge?.getSnapshot().inputSource==='bundled',{},{timeout:60000});
// V10.1 presentation migration only: the preserved paired V10 histories and
// manual plan are now progressively disclosed. Perform their real native
// disclosure actions before retaining every original data/cache/constraint check.
async function reveal(locator){await locator.waitFor({state:'attached'});const ids=await locator.evaluate(e=>{const a=[];let i=0;for(let n=e.parentElement;n;n=n.parentElement)if(n.tagName==='DETAILS'&&!n.open){if(!n.id)n.id='v10-retained-disclosure-'+i++;a.unshift(n.id);}return a;});for(const id of ids)await locator.page().locator('#'+id+'>summary').click();}
async function visibleClick(locator){await reveal(locator);await locator.click();}
async function paired(page){const d=page.locator('#v101EndpointComparison');if(await page.evaluate(()=>!!window.AveryInteractionBridge)){await d.waitFor({state:'attached'});await reveal(d);if(!await d.evaluate(n=>n.open))await d.locator(':scope>summary').click();}}
async function select(page,id){await page.evaluate(id=>AveryMonitoringBridge.select(id,{focus:false}),id);await page.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().selectedFace===id,id,{timeout:60000});await paired(page);await page.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().selectedFace===id&&AveryMonitoringExplorer.getSnapshot().curveFace===id,id,{timeout:60000});}
async function nativeScreenshot(page){
 if(page.viewportSize())return page.screenshot({animations:'disabled',scale:'device'});
 // At actual Chrome page zoom, Playwright's CSS-sized crop is not the native
 // surface. Use the same full-surface capture as the preserved zoom tests.
 const cdp=await page.context().newCDPSession(page);try{const r=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});return Buffer.from(r.data,'base64');}finally{await cdp.detach();}
}
async function capture(page,id){const file=path.join(OUT,id+'.png'),bytes=await nativeScreenshot(page);fs.writeFileSync(file,bytes);report.screenshots.push({id,file:path.relative(ROOT,file),sha256:crypto.createHash('sha256').update(bytes).digest('hex')});return file;}
async function rendering(page,id,dpr){
 if(!page.viewportSize())await page.evaluate(()=>{if(innerWidth<768)window.scrollTo(0,document.querySelector('.wrap>main').offsetTop);else window.scrollTo(0,0);});
 await frame(page);
 const measured=await page.evaluate(()=>{
  const a=AveryMonitoringBridge.getSnapshot(),rect=node=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};
  return{...a,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,canvas:rect(document.querySelector('#view canvas')),aside:rect(document.querySelector('.wrap>aside')),main:rect(document.querySelector('.wrap>main')),scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]};
 });
 assert.equal(measured.dpr,dpr);assert.deepEqual(measured.viewer.viewport,[0,0,...measured.viewer.buffer]);assert.equal(measured.viewer.scissor,false);
 assert.ok(Math.abs(measured.viewer.buffer[0]-measured.viewer.css[0]*dpr)<=1&&Math.abs(measured.viewer.buffer[1]-measured.viewer.css[1]*dpr)<=1,'Correct native high-DPI drawing buffer');
 if(measured.viewport[0]>=768){assert.ok(measured.aside.x>=measured.main.width-.5,'Sidebar remains right of viewer');assert.ok(measured.aside.y===measured.main.y,'Sidebar shares viewer row');assert.ok(measured.scroll[0]<=measured.viewport[0]&&measured.scroll[1]<=measured.viewport[1],'No desktop document scrolling');}
 else assert.ok(measured.aside.y>=measured.main.y+measured.main.height-1,'Only narrow mobile stacks');
 await capture(page,id);
 // Capture actual native pixels without composited HTML annotations. Visibility
 // does not alter viewport dimensions, camera fitting or render-buffer sizing.
 await page.evaluate(()=>{for(const n of document.querySelectorAll('#explorerMapBar,#explorerLegend,.explorer-view-instruction,.explorer-navigation-note'))n.style.visibility='hidden';});
 const rect=await page.locator('#view canvas').boundingBox(),surface=PNG.sync.read(await nativeScreenshot(page));
 const scaleX=surface.width/measured.viewport[0],scaleY=surface.height/measured.viewport[1];
 const left=Math.max(0,Math.floor(rect.x*scaleX)),top=Math.max(0,Math.floor(rect.y*scaleY));
 const right=Math.min(surface.width,Math.ceil((rect.x+rect.width)*scaleX)),bottom=Math.min(surface.height,Math.ceil((rect.y+rect.height)*scaleY));
 assert.ok(right>left&&bottom>top,'Canvas has actual visible native pixels');
 const image=new PNG({width:right-left,height:bottom-top});PNG.bitblt(surface,image,left,top,image.width,image.height,0,0);const raw=PNG.sync.write(image);
 await page.evaluate(()=>{for(const n of document.querySelectorAll('#explorerMapBar,#explorerLegend,.explorer-view-instruction,.explorer-navigation-note'))n.style.visibility='';});
 let count=0,sx=0,sy=0,minX=image.width,minY=image.height,maxX=-1,maxY=-1;
 for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
  const o=(y*image.width+x)*4;
  if(Math.max(Math.abs(image.data[o]-245),Math.abs(image.data[o+1]-243),Math.abs(image.data[o+2]-238))>36){count++;sx+=x;sy+=y;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 }
 assert.ok(count>image.width*image.height*.025,'Actual viewer pixels contain a visible rendered scene');
 const pixel={dimensions:[image.width,image.height],inkPixels:count,bounds:[minX,minY,maxX,maxY],centroid:[sx/count/image.width,sy/count/image.height],span:[(maxX-minX+1)/image.width,(maxY-minY+1)/image.height]};
 assert.ok(pixel.centroid[0]>.30&&pixel.centroid[0]<.70&&pixel.centroid[1]>.25&&pixel.centroid[1]<.75,'Actual scene is centered rather than confined to the upper-left quarter');
 // The original camera fits the building to the limiting viewport axis. A
 // narrow, tall desktop viewer legitimately has a shorter vertical footprint.
 assert.ok(Math.max(...pixel.span)>.45&&Math.min(...pixel.span)>.16,'Actual rendered scene substantially fills its limiting viewport axis');
 const pixelFile=path.join(OUT,id+'-canvas.png');fs.writeFileSync(pixelFile,raw);check(id+' actual rendering',{measurements:measured,actualPixels:pixel});return measured;
}
async function download(page,button,file){const waiting=page.waitForEvent('download');await visibleClick(page.locator(button));const d=await waiting;const target=path.join(OUT,file);await d.saveAs(target);return fs.readFileSync(target,'utf8');}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try{
  report.browser=await browser.version();
  const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,acceptDownloads:true});const page=await context.newPage();
  page.on('pageerror',e=>report.pageErrors.push(e.message));
  const started=performance.now();await page.goto(BASE,{waitUntil:'domcontentloaded'});await ready(page);await frame(page);report.referenceReadyMs=performance.now()-started;
  assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('aside').count(),1);assert.equal(await page.locator('#publicationNav').count(),1);assert.equal(await page.locator('#view canvas').count(),1);
  assert.equal(await page.locator('h1').textContent(),'Where should we monitor?');assert.equal(await page.locator('#explorerMapBar [role=tab]').count(),3);
  await page.locator('.publication-skip').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'explorerEvidence');check('Explorer skip link focuses the contextual evidence panel');
  const initial=await page.evaluate(async()=>{const b=await V10ReferenceData.open();return{ui:AveryMonitoringExplorer.getSnapshot(),source:AveryMonitoringBridge.getSnapshot(),diagnostics:b.diagnostics(),plan:JSON.stringify(b.plan),faceCount:b.manifest.faceCount,categories:b.manifest.summary.categories};});
  assert.equal(initial.ui.map,'monitoring');assert.equal(initial.faceCount,29468);assert.equal(initial.diagnostics.chunkDownloads,0);assert.equal(initial.source.history.inFlight,false);
  for(const c of initial.categories)assert.ok((await page.locator('#explorerOverview').textContent()).includes(c.areaPercent.toFixed(2)+'%'),'Overview uses executed category area '+c.code);
  check('Automatic reference monitoring map, unique DOM and no ensemble / face-history initialization',{loader:initial.diagnostics,referenceReadyMs:report.referenceReadyMs});
  await rendering(page,'desktop-1440-dpr1-monitoring',1);
  await page.locator('#explorerMap-monitoring').focus();await page.keyboard.press('ArrowLeft');await frame(page);
  assert.equal(await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot().map),'uncertainty');assert.equal(await page.evaluate(()=>document.activeElement.id),'explorerMap-uncertainty');
  await page.keyboard.press('Home');await frame(page);assert.equal(await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot().map),'persistence');
  await page.keyboard.press('End');await frame(page);assert.equal(await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot().map),'monitoring');
  assert.equal(await page.locator('#explorerMapBar [role=tab][tabindex="0"]').count(),1);check('Primary map tabs support roving arrow / Home / End keyboard navigation');
  const camera=initial.source.camera;
  for(const map of ['persistence','uncertainty','monitoring']){
   await page.locator('#explorerMap-'+map).click();await frame(page);
   const current=await page.evaluate(()=>({ui:AveryMonitoringExplorer.getSnapshot(),camera:AveryMonitoringBridge.getSnapshot().camera}));assert.equal(current.ui.map,map);
   const delta=Math.max(...['position','target'].flatMap(k=>current.camera[k].map((v,i)=>Math.abs(v-camera[k][i]))));assert.ok(delta<1e-7,'Map switches preserve the camera within original OrbitControls floating-point drift');
   await capture(page,'desktop-map-'+map);
  }
  check('Three executed reference maps preserve the same camera');
  const points=await page.evaluate(ids=>ids.map(id=>AveryMonitoringBridge.projectFace(id)),initial.ui.candidates);
  let nativePick=null;
  for(const point of points)if(point.withinClip){
   const clear=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName==='CANVAS',point);if(!clear)continue;
   await page.mouse.click(point.x,point.y);await page.waitForTimeout(100);
   nativePick=await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot().selectedFace);if(Number.isInteger(nativePick))break;
  }
  assert.ok(Number.isInteger(nativePick)&&nativePick>=0&&nativePick<29468,'A real pointer click on the rendered canvas selects an original analysis face');
  check('Native canvas picking updates original-face evidence',{selectedFace:nativePick});
  const face=initial.ui.candidates[0];await visibleClick(page.locator('#explorerPlan li').first().locator('button').first());await page.waitForFunction(()=>!!document.getElementById('v101EndpointComparison'));await paired(page);
  await page.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().curveFace===id,face,{timeout:60000});
  assert.equal(await page.locator('[data-evidence-layer]').count(),5);
  const history=await page.evaluate(async id=>{
   const r=await AveryMonitoringBridge.requestHistory(id),svg=document.getElementById('explorerHistoryChart'),d0=svg.querySelector('[data-series=reference]').getAttribute('d'),d1=svg.querySelector('[data-series=comparison]').getAttribute('d');
   const expected=values=>Array.from(values,(v,i)=>`${i?'L':'M'}${(34+i/(values.length-1)*356).toFixed(3)},${(158-v*143).toFixed(3)}`).join(' ');
   const b=await V10ReferenceData.open();return{face:await b.face(id),referenceDays:r.reference.length,comparisonDays:r.comparison.length,referenceMatches:d0===expected(r.reference),comparisonMatches:d1===expected(r.comparison),ui:AveryMonitoringExplorer.getSnapshot()};
  },face);
  assert.equal(history.referenceDays,365);assert.equal(history.comparisonDays,365);assert.ok(history.referenceMatches&&history.comparisonMatches,'Each actual cached daily value appears in the chart path');
  assert.equal(history.ui.selectedFace,face);assert.ok((await page.locator('#explorerSelected').textContent()).includes(history.face.futurePersistencePercent.toFixed(2)+'%'));
  await capture(page,'selected-face-evidence');check('Five evidence layers and two complete actual-worker daily curves',{faceId:face,days:[365,365],chartPrecision:'Original Float32 history; SVG coordinates rounded to0.001 user units'});
  await page.locator('.explorer-selection-title button').click();assert.equal(await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot().selectedFace),null);
  await visibleClick(page.locator('#explorerPlan li').first().locator('button').first());await page.waitForFunction(()=>!!document.getElementById('v101EndpointComparison'));await paired(page);await page.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().selectedFace===id&&AveryMonitoringExplorer.getSnapshot().curveFace===id,face);check('Overview followed by selecting the same candidate reopens its evidence');
  for(const map of ['persistence','uncertainty','monitoring']){await page.locator('#explorerMap-'+map).click();await frame(page);const s=await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot());assert.equal(s.selectedFace,face);assert.equal(s.curveFace,face);}
  check('Map switches retain the selected original face and actual history');
  await page.evaluate(ids=>ids.forEach(id=>AveryMonitoringBridge.select(id,{focus:false})),initial.ui.candidates);await page.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().selectedFace===id,initial.ui.candidates.at(-1));await paired(page);
  await page.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().curveFace===id,initial.ui.candidates.at(-1),{timeout:60000});check('Rapid selections are last-wins without stale chart replacement');
  const referenceExport=JSON.parse(await download(page,'#explorerExportJSON','reference-plan-export.json'));assert.equal(referenceExport.custom,false);assert.equal(referenceExport.candidates.length,6);
  const first=initial.ui.candidates[0];await select(page,first);
  await visibleClick(page.locator(`#explorerPlan button[aria-label="Remove candidate face ${first}"]`));assert.equal((await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot())).candidates.length,5);
  await page.locator('[data-evidence-layer="5"]').evaluate(n=>n.open=true);await page.locator('#explorerEditCandidate').click();
  assert.equal((await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot())).candidates.length,6);
  const customExport=JSON.parse(await download(page,'#explorerExportJSON','custom-plan-export.json'));assert.equal(customExport.custom,true);assert.equal(customExport.source,'Custom Exploratory Monitoring Plan');assert.equal(customExport.purposeQuotasEnforced,false);
  assert.equal(new Set(customExport.candidates.map(c=>c.regionIndex)).size,6);for(let i=0;i<6;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(...customExport.candidates[i].coordinates.map((v,k)=>v-customExport.candidates[j].coordinates[k]))>=customExport.minimumSeparation);
  const csv=await download(page,'#explorerExportCSV','custom-plan-export.csv');assert.ok(csv.includes('"planSource"')&&csv.includes('"Custom Exploratory Monitoring Plan"'));
  assert.equal(await page.evaluate(async()=>JSON.stringify((await V10ReferenceData.open()).plan)),initial.plan,'Manual changes leave archived plan byte-equivalent');
  check('Manual remove/add, six-location constraints and contextual JSON/CSV exports preserve the reference plan');
  const alternate=await page.evaluate(async()=>{const b=await V10ReferenceData.open(),ids=new Set(AveryMonitoringExplorer.getSnapshot().candidates);return b.regions.find(r=>r.eligible&&r.faces.some(id=>!ids.has(id))).faces.find(id=>!ids.has(id));});
  await select(page,alternate);await page.locator('[data-evidence-layer="5"]').evaluate(n=>n.open=true);await page.locator('#explorerEditCandidate').click();assert.ok((await page.locator('#explorerPlanMessage').textContent()).includes('budget is full'));check('Custom edits reject an over-budget seventh location');
  await visibleClick(page.locator('#explorerResetPlan'));assert.deepEqual((await page.evaluate(()=>AveryMonitoringExplorer.getSnapshot())).candidates,initial.ui.candidates);
  const kept=initial.ui.candidates[1];await visibleClick(page.locator(`#explorerPlan button[aria-label="Remove candidate face ${first}"]`));
  const sameRegion=await page.evaluate(async id=>{const b=await V10ReferenceData.open(),c=b.plan.candidates.find(c=>c.faceId===id);return b.regions[c.regionIndex].faces.find(f=>f!==id);},kept);
  await select(page,sameRegion);await page.locator('[data-evidence-layer="5"]').evaluate(n=>n.open=true);await page.locator('#explorerEditCandidate').click();assert.ok((await page.locator('#explorerPlanMessage').textContent()).includes('already represents this connected region'));check('Custom edits reject duplicate connected-region representation');
  const tooClose=await page.evaluate(async()=>{
   const b=await V10ReferenceData.open(),ids=AveryMonitoringExplorer.getSnapshot().candidates,kept=b.plan.candidates.filter(c=>ids.includes(c.faceId)),regions=new Set(kept.map(c=>c.regionIndex));
   for(const r of b.regions)if(r.eligible&&!regions.has(r.index))for(const id of r.faces){const f=AveryMonitoringBridge.getFace(id);if(f.wdrBase>0&&kept.some(c=>Math.hypot(...c.coordinates.map((v,k)=>v-f.coordinates[k]))<b.plan.minimumSeparation))return id;}
   return null;
  });
  if(tooClose!==null){await select(page,tooClose);await page.locator('[data-evidence-layer="5"]').evaluate(n=>n.open=true);await page.locator('#explorerEditCandidate').click();assert.ok((await page.locator('#explorerPlanMessage').textContent()).includes('closer than'));check('Custom edits reject source-coordinate spacing violations',{faceId:tooClose});}
  else report.limitations.push('No eligible real face in an unused region violated spacing against the five retained reference candidates; that UI rejection branch was not exercised.');
  await visibleClick(page.locator('#explorerResetPlan'));
  const memoryBefore=await page.evaluate(()=>AveryMonitoringBridge.getSnapshot().memory);
  for(let i=0;i<9;i++){await page.locator('#explorerMap-'+['monitoring','persistence','uncertainty'][i%3]).click();await frame(page);}
  const memoryAfter=await page.evaluate(()=>AveryMonitoringBridge.getSnapshot().memory);assert.ok(memoryAfter.geometries<=memoryBefore.geometries+1&&memoryAfter.textures<=memoryBefore.textures&&memoryAfter.sceneObjects<=memoryBefore.sceneObjects+1);check('Repeated map switches do not accumulate geometry or textures',{before:memoryBefore,after:memoryAfter});
  await page.locator('#openAdvanced').click();await page.waitForFunction(()=>document.body.dataset.workspace==='advanced');
  assert.ok((await page.locator('h1').boundingBox()).y>=0,'Advanced opens at its own sidebar heading after deep evidence scrolling');
  assert.equal(await page.locator('h1').textContent(),'Avery Hall Climate Memory');assert.ok(await page.locator('#metric').isVisible());assert.ok(await page.locator('.timeline').isVisible());
  await page.locator('.publication-skip').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'simulationControls');
  assert.equal(Math.round((await page.locator('.wrap>aside').boundingBox()).width),390);
  assert.equal(await page.locator('#advancedDataControls').evaluate(n=>n.open),false);assert.equal(await page.locator('#viewOptions').evaluate(n=>n.open),false);
  await page.locator('#alpha').focus();await page.locator('#alpha').press('ArrowRight');await page.locator('#alpha').press('ArrowRight');await page.waitForTimeout(400);
  await capture(page,'advanced-existing-controls');
  await page.locator('#returnReference').click();await page.waitForFunction(()=>AveryMonitoringExplorer.getSnapshot().workspace==='reference'&&AveryMonitoringBridge.getSnapshot().inputSource==='bundled');
  assert.equal(await page.evaluate(async()=>JSON.stringify((await V10ReferenceData.open()).plan)),initial.plan);check('Advanced controls, playback placement, native folds and return-to-reference keep archived research separate');
  // A compatible-looking custom import must not be mistaken for original
  // exposure coefficients. This is an in-memory test upload, never a disk edit.
  await page.locator('#openAdvanced').click();
  const originalSpatial=JSON.parse(fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'),'utf8')),custom=JSON.parse(JSON.stringify(originalSpatial));custom.face_data.wdr_base[first]+=0.125;
  await page.locator('#advancedDataControls').evaluate(n=>n.open=true);await page.locator('#customSpatialData').evaluate(n=>n.open=true);
  await page.locator('#file').setInputFiles({name:'custom-input-test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(custom))});
  await page.waitForFunction(()=>AveryMonitoringBridge.getSnapshot().inputSource==='custom');
  await page.locator('#returnReference').click();await page.waitForFunction(()=>AveryMonitoringExplorer.getSnapshot().workspace==='reference'&&AveryMonitoringBridge.getSnapshot().inputSource==='bundled',{},{timeout:60000});
  assert.equal(await page.evaluate(id=>AveryMonitoringBridge.getFace(id).wdrBase,first),originalSpatial.face_data.wdr_base[first]);assert.equal(await page.locator('#view canvas').count(),1);check('Returning from compatible custom spatial inputs restores verified original coefficients and one viewer');
  for(const [width,height]of[[1280,800],[1024,768],[768,900]]){await page.setViewportSize({width,height});await rendering(page,`desktop-${width}-dpr1`,1);}
  await page.setViewportSize({width:390,height:844});await rendering(page,'mobile-390-dpr1',1);
  await context.close();
  const retina=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});const high=await retina.newPage();high.on('pageerror',e=>report.pageErrors.push(e.message));await high.goto(BASE,{waitUntil:'domcontentloaded'});await ready(high);await rendering(high,'desktop-1440-dpr2-monitoring',2);
  await select(high,first);await capture(high,'selected-face-dpr2');await high.setViewportSize({width:1280,height:800});await rendering(high,'desktop-1280-dpr2-selected',2);await retina.close();
  const lifecycle=await browser.newContext({viewport:{width:1280,height:800}});
  await lifecycle.addInitScript(()=>{
   window.__v10DocumentToken=Math.random();window.__v10Workers=[];const NativeWorker=window.Worker;
   window.Worker=class extends NativeWorker{
    constructor(...args){super(...args);window.__v10Workers.push(this);}
    postMessage(message,...args){if(window.__v10HoldHistory&&message?.type==='compareHistory')return;return super.postMessage(message,...args);}
   };
  });
  const life=await lifecycle.newPage();await life.goto(BASE,{waitUntil:'domcontentloaded'});await ready(life);
  const failed=await life.evaluate(async ids=>{
   window.__v10HoldHistory=true;
   const settled=p=>p.then(()=>({resolved:true}),e=>({rejected:true,name:e.name,message:e.message}));
   const a=settled(AveryMonitoringBridge.requestHistory(ids[0])),b=settled(AveryMonitoringBridge.requestHistory(ids[1]));
   window.__v10Workers.at(-1).dispatchEvent(new ErrorEvent('error',{message:'simulated regression-test worker failure',cancelable:true}));
   const replies=await Promise.race([Promise.all([a,b]),new Promise((_,reject)=>setTimeout(()=>reject(Error('Worker-error promises did not settle')),2000))]);
   const next=await settled(AveryMonitoringBridge.requestHistory(ids[1]));return{replies,next,snapshot:AveryMonitoringBridge.getSnapshot()};
  },initial.ui.candidates);
  assert.ok(failed.replies.every(r=>r.rejected&&r.name==='Error'));assert.ok(failed.next.rejected);assert.equal(failed.snapshot.history.inFlight,false);assert.equal(failed.snapshot.history.queued,false);assert.equal(failed.snapshot.history.workerFailed,true);
  check('Simulated worker error settles both in-flight and queued history promises',{simulation:'Test constructor holds compareHistory requests, then dispatches a synthetic worker ErrorEvent; this is not an observed native worker crash.'});
  await life.locator('#returnReference').click();await life.waitForFunction(()=>AveryMonitoringBridge.getSnapshot().inputSource==='bundled'&&!AveryMonitoringBridge.getSnapshot().history.workerFailed&&window.__v10Workers.length===2);check('Reference return reinitializes the failed worker from verified original inputs');
  await life.evaluate(id=>AveryMonitoringBridge.select(id,{focus:false}),initial.ui.candidates[0]);await paired(life);await life.waitForFunction(()=>AveryMonitoringBridge.getSnapshot().history.inFlight);
  await life.evaluate(id=>AveryMonitoringBridge.select(id,{focus:false}),initial.ui.candidates[1]);await paired(life);await life.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().selectedFace===id&&AveryMonitoringBridge.getSnapshot().history.queued,initial.ui.candidates[1]);
  await life.evaluate(()=>window.__v10Workers.at(-1).dispatchEvent(new ErrorEvent('error',{message:'simulated latest-face queue failure',cancelable:true})));
  await life.waitForFunction(()=>document.getElementById('explorerHistoryStatus')?.textContent.includes('Daily history worker failed'));
  assert.equal(await life.evaluate(()=>AveryMonitoringExplorer.getSnapshot().selectedFace),initial.ui.candidates[1]);check('Simulated queued latest-face worker failure replaces the chart requesting message with the actual error');
  await life.locator('#returnReference').click();await life.waitForFunction(()=>AveryMonitoringBridge.getSnapshot().inputSource==='bundled'&&!AveryMonitoringBridge.getSnapshot().history.workerFailed&&window.__v10Workers.length===3);
  const beforeToken=await life.evaluate(()=>window.__v10DocumentToken),beforeURL=life.url(),loaded=life.waitForEvent('load');
  await life.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await loaded;await ready(life);
  assert.notEqual(await life.evaluate(()=>window.__v10DocumentToken),beforeToken);assert.equal(life.url(),beforeURL);check('Simulated persisted pageshow reloads the static viewer and reference workspace',{simulation:'Synthetic PageTransitionEvent tests the BFCache recovery handler. Actual browser BFCache admission was not forced.'});await lifecycle.close();
  const profile=fs.mkdtempSync(path.join(OUT,'chrome-page-zoom-'));
  const zoom=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,viewport:null,args:['--no-sandbox','--window-size=1440,987']});
  try{
   const settings=zoom.pages()[0];await settings.goto('chrome://settings/appearance');await settings.locator('#zoomLevel').selectOption('1');
   const actual=await zoom.newPage();actual.on('pageerror',e=>report.pageErrors.push(e.message));await actual.goto(BASE,{waitUntil:'domcontentloaded'});await ready(actual);
   for(const value of [1,1.25,1.5,2]){
    await settings.locator('#zoomLevel').selectOption(String(value));await actual.bringToFront();await actual.waitForFunction(v=>Math.abs(devicePixelRatio-v)<.02,value);
    const observed=await actual.evaluate(()=>devicePixelRatio);await rendering(actual,`explorer-actual-chrome-zoom${value*100}`,observed);
   }
   check('Actual Chrome settings page zoom preserves Explore rendered pixels and effective-viewport responsive layout',{settings:[100,125,150,200],method:'chrome://settings/appearance #zoomLevel; not CSS zoom or DevTools page-scale emulation'});
  }finally{await zoom.close();fs.rmSync(profile,{recursive:true,force:true});}
  const direct=await browser.newContext({viewport:{width:1280,height:800}}),legacy=await direct.newPage();await legacy.goto(new URL('?workspace=advanced',BASE).href,{waitUntil:'domcontentloaded'});await legacy.waitForFunction(()=>document.body.dataset.workspace==='advanced'&&document.getElementById('metric')&&!document.getElementById('metric').disabled);assert.ok(await legacy.locator('#metric').isVisible());assert.equal(await legacy.locator('h1').count(),1);check('Direct Advanced workspace query remains available');await direct.close();
  assert.deepEqual(report.pageErrors,[]);report.passed=true;
 }finally{await browser.close();report.finishedUtc=new Date().toISOString();fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(report,null,2)+'\n');}
})().catch(error=>{report.failure=error.stack||String(error);report.passed=false;fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(report,null,2)+'\n');console.error(error);process.exitCode=1;});

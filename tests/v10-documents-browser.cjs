#!/usr/bin/env node
'use strict';
// Native default V10 static documents. No archive adapter, viewer or worker hook.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {PNG}=require(process.env.PNG_MODULE||'pngjs');
const ROOT=path.resolve(__dirname,'..'),BASE=process.env.BASE_URL||'http://127.0.0.1:8779/avery-climate-memory/';
const OUT=path.resolve(process.env.V10_DOCUMENTS_OUTPUT||path.join(ROOT,'validation/v10.0/after/documents'));fs.mkdirSync(OUT,{recursive:true});
const summary=JSON.parse(fs.readFileSync(path.join(ROOT,'outputs/V10.0/experiment-summary.json'),'utf8'));
const plan=JSON.parse(fs.readFileSync(path.join(ROOT,'outputs/V10.0/monitoring-plan.json'),'utf8'));
const report={startedUtc:new Date().toISOString(),base:BASE,checks:[],screenshots:[],pageErrors:[]};
const record=(name,details={})=>{report.checks.push({name,passed:true,...details});console.log('PASS',name);};
const frame=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const url=file=>new URL(file,BASE).href;
const scenario=s=>s==='ssp245'?'SSP2-4.5':'SSP5-8.5';
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function screenshot(page,name){const bytes=await page.screenshot({animations:'disabled',scale:'device'}),image=PNG.sync.read(bytes);let ink=0;for(let i=0;i<image.data.length;i+=4)if(Math.max(image.data[i],image.data[i+1],image.data[i+2])<180)ink++;assert.ok(ink>700,'Rendered document screenshot is not blank');const file=path.join(OUT,name+'.png');fs.writeFileSync(file,bytes);report.screenshots.push({name,file:path.relative(ROOT,file),pixels:[image.width,image.height],darkPixels:ink,sha256:sha(bytes)});}
async function ready(page,file){await page.goto(url(file),{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);await frame(page);}
async function layout(page,label){
 const m=await page.evaluate(()=>{
  const rect=node=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
  return{viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],main:rect(document.querySelector('main')),contents:rect(document.querySelector('.document-layout>.contents')),nav:[...document.querySelectorAll('#publicationNav a')].map(a=>({text:a.textContent,...rect(a)}))};
 });
 assert.ok(m.document[0]<=m.viewport[0]+1,'No document horizontal overflow: '+JSON.stringify(m));
 assert.ok(m.main.x>=-1&&m.main.right<=m.viewport[0]+1,'Document main fits available width');
 for(const link of m.nav)assert.ok(link.width>0&&link.x>=-1&&link.right<=m.viewport[0]+1,'Visible primary navigation links fit viewport');
 if(m.viewport[0]>=768)assert.ok(m.main.x>=m.contents.right,'Desktop chapter contents stay beside article');
 else assert.ok(m.main.y>=m.contents.bottom-1,'Mobile contents precede article');
 record(label+' actual layout',m);
}
async function hashTarget(page,selector,hash){
 await page.locator(selector).click();await page.waitForFunction(h=>location.hash===h,hash);await frame(page);
 const r=await page.locator(hash).boundingBox(),top=await page.locator('.masthead').boundingBox();
 assert.ok(r&&r.y>=top.height-3&&r.y<await page.evaluate(()=>innerHeight*.8),'Actual target heading is visible below masthead: '+hash+' '+JSON.stringify(r));
 return r;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try{
  report.browser=await browser.version();
  for(const dpr of [1,2])for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
   const label=`DPR${dpr} ${viewport.width}`,context=await browser.newContext({viewport,deviceScaleFactor:dpr}),page=await context.newPage();
   page.on('pageerror',e=>report.pageErrors.push(e.message));await page.emulateMedia({reducedMotion:'reduce'});
   await ready(page,'findings.html');
   assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('canvas').count(),0);assert.equal(await page.locator('#v92Archive').evaluate(n=>n.open),false);
   const nav=await page.locator('#v10FindingsNav ol a').evaluateAll(a=>a.map(n=>({hash:n.hash,text:n.textContent.trim()})));
   assert.deepEqual(nav.map(n=>n.hash),['#v10-persistence','#v10-temporal','#v10-models','#v10-parameters','#v10-regions','#v10-plan']);
   assert.match(await page.locator('h1').textContent(),/Robustness of Monitoring Priorities/);assert.equal(new URL(page.url()).search,'');
   await layout(page,label+' default findings');await screenshot(page,`findings-default-${viewport.width}-dpr${dpr}`);record(label+' default six-chapter findings and closed historical archive',{chapters:nav});
   const cases=await page.locator('#v10-persistence table tbody tr').evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent.trim())));assert.equal(cases.length,6);
   for(let i=0;i<6;i++){const expected=summary.cases[i],actual=cases[i];assert.equal(actual[0],expected.model);assert.equal(actual[1],scenario(expected.scenario));for(const[field,column]of[['referencePersistencePercent',2],['futurePersistencePercent',3],['persistenceDifferencePP',4]])assert.ok(Math.abs(Number(actual[column])-expected[field])<=5e-7,'Published six-decimal case result matches executed summary');}
   const categories=await page.locator('#v10-regions table tbody tr').evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent.trim())));assert.equal(categories.length,7);
   for(let i=0;i<7;i++){const c=summary.classification.categories[i];assert.equal(categories[i][0],c.label);assert.equal(Number(categories[i][1]),c.faceCount);assert.ok(Math.abs(parseFloat(categories[i][2])-c.areaPercent)<=5e-7);}
   const regionText=await page.locator('#v10-regions').textContent();assert.ok(regionText.includes(String(summary.regions.count))&&regionText.includes(String(summary.regions.eligibleCount)));
   const candidates=await page.locator('#v10-plan>ul>li').allTextContents();assert.equal(candidates.length,plan.candidates.length);for(let i=0;i<candidates.length;i++)assert.ok(candidates[i].includes('Face '+plan.candidates[i].faceId)&&candidates[i].includes(plan.candidates[i].regionId)&&candidates[i].includes(plan.candidates[i].monitoringPurpose));
   assert.ok((await page.locator('#v10-plan').textContent()).includes(plan.minimumSeparation.toFixed(3)));
   record(label+' six climate cases, seven category rows, regions and six plan locations match executed outputs',{caseCount:cases.length,categoryCount:categories.length,regions:summary.regions.count,eligibleRegions:summary.regions.eligibleCount,candidateIds:plan.candidates.map(c=>c.faceId)});
   const figureCount=await page.locator('figure[data-v10-figure]').count();assert.equal(figureCount,8);const decoded=[];
   for(const figure of await page.locator('figure[data-v10-figure]').all()){
    await figure.scrollIntoViewIfNeeded();const result=await figure.locator('img').evaluate(async img=>{await img.decode();const r=img.getBoundingClientRect();return{src:img.currentSrc,natural:[img.naturalWidth,img.naturalHeight],display:[r.width,r.height],alt:img.alt};});
    assert.ok(result.natural.every(v=>v>0)&&result.display.every(v=>v>0)&&result.alt.trim(),'Scientific figure actually decodes and has an accessible description');decoded.push(result);
   }
   const links=await page.locator('figure[data-v10-figure] a').evaluateAll(a=>[...new Set(a.map(n=>n.href))]);assert.equal(links.length,16);
   for(const href of links){assert.ok(href.startsWith(new URL(BASE).href));const response=await page.request.head(href);assert.equal(response.status(),200,href);assert.ok(Number(response.headers()['content-length'])>0,'Linked publication image has real bytes');}
   record(label+' all eight V10 publication figures decode and all sixteen PNG/SVG destinations resolve',{figures:decoded,links});
   for(const {hash}of nav){const r=await hashTarget(page,`#v10FindingsNav a[href="${hash}"]`,hash);assert.equal(await page.locator('#v10FindingsNav a[aria-current="location"]').getAttribute('href'),hash);assert.equal(await page.locator('#v92Archive').evaluate(n=>n.open),false);}
   record(label+' six native chapter links reach actual visible headings and mark current chapter');
   await ready(page,'findings.html#E1');await page.waitForFunction(()=>document.querySelector('#v92Archive').open);await frame(page);
   const legacy=await page.locator('#E1').boundingBox();assert.ok(legacy.y>=0&&legacy.y<viewport.height*.8);assert.ok(await page.locator('#E1 h2').isVisible());
   const ancestors=await page.locator('#E1').evaluate(n=>{const list=[];for(let p=n;p;p=p.parentElement)if(p.tagName==='DETAILS')list.push(p.open);return list;});assert.ok(ancestors.length&&ancestors.every(Boolean));
   record(label+' original E1 deep link opens its historical ancestor and actual target',{target:legacy,openedAncestors:ancestors.length});
   await ready(page,'methodology.html');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('canvas').count(),0);
   const methods=await page.locator('#methodologyNav ol a').evaluateAll(a=>a.map(n=>n.hash));assert.equal(methods.length,13);assert.equal(new Set(methods).size,13);
   assert.equal(await page.locator('details[id^="unresolved-"]').count(),7);
   const foreword=page.locator('#objective .v10-methods');assert.equal(await foreword.count(),1);assert.match(await foreword.textContent(),/prospectively declared robustness experiment/);assert.match(await foreword.textContent(),/unchanged engine/);assert.match(await foreword.textContent(),/no physical calibration/);
   await layout(page,label+' default methodology');await screenshot(page,`methodology-default-${viewport.width}-dpr${dpr}`);
   for(const hash of methods){assert.equal(await page.locator(hash).count(),1);}
   for(const hash of ['#objective','#climate-memory','#limitations','#references'])await hashTarget(page,`#methodologyNav a[href="${hash}"]`,hash);
   await foreword.scrollIntoViewIfNeeded();await screenshot(page,`methodology-v10-foreword-${viewport.width}-dpr${dpr}`);
   record(label+' original thirteen methodology chapters, seven unresolved gaps and V10 foreword remain accessible',{chapters:methods,gaps:7});
   await context.close();
  }
  assert.deepEqual(report.pageErrors,[]);report.passed=true;
 }finally{await browser.close();report.finishedUtc=new Date().toISOString();report.sourceHashes=Object.fromEntries(['findings.html','methodology.html','findings.js','methodology.js','publication.js','explorer.css'].map(file=>[file,sha(fs.readFileSync(path.join(ROOT,file)))]));fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(report,null,2)+'\n');}
})().catch(error=>{report.passed=false;report.failure=error.stack||String(error);fs.writeFileSync(path.join(OUT,'results.json'),JSON.stringify(report,null,2)+'\n');console.error(error);process.exitCode=1;});

// V9.2 executed batch adapter versus the actual original Web Worker in Chrome.
// No recurrence is copied into this test. Dependencies remain external to hosting.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {createEngine}=require('../tools/research/engine.cjs');
const root=path.resolve(__dirname,'..');
const out=process.env.V92_OUTPUT || path.join(root,'validation/v9.2');
const base=process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const engine=createEngine();
const fixtures=[
 {key:'ACCESS-CM2|ssp585',year:2046,method:1,a:.15,b:.20,th:.40},
 {key:'MRI-ESM2-0|ssp245',year:2026,method:0,a:.15,b:.20,th:.40},
 {key:'MIROC6|ssp585',year:2032,method:1,a:.15,b:.20,th:.40},
 {key:'ACCESS-CM2|ssp245',year:2046,method:0,a:.10,b:.25,th:.30},
];
const sites=engine.spatial.monitoring_sites.map(s=>s.face_id);
const metrics={mean:'1',peak:'5',persistence:'2',longest:'3',events:'4'};
const report={startedUtc:new Date().toISOString(),source:engine.source,fixtures:[],records:[],errors:[],limits:['Chrome native Web Worker versus unchanged worker source in the external batch adapter; agreement is software consistency, not physical validation.','Float64 annual values use1e-12 absolute comparison tolerance; exact equality and maximum discrepancy are separately recorded. Legacy daily histories are Float32 and compared exactly.']};
function digest(values){const copy=Float64Array.from(values);return crypto.createHash('sha256').update(Buffer.from(copy.buffer)).digest('hex');}
function compare(expected,actual,tolerance=1e-12){
 assert.equal(actual.length,expected.length);let maximum=0,exact=0,worst=-1;
 for(let i=0;i<actual.length;i++){assert.ok(Number.isFinite(actual[i]));const delta=Math.abs(actual[i]-expected[i]);if(delta===0)exact++;if(delta>maximum){maximum=delta;worst=i;}}
 assert.ok(maximum<=tolerance,`Maximum discrepancy ${maximum} at ${worst}`);
 return {values:actual.length,exactlyEqual:exact,maximumAbsoluteDifference:maximum,worstIndex:worst,batchSha256:digest(expected),browserSha256:digest(actual)};
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:2});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#faces')?.textContent==='29,468');
  const initialized=await page.evaluate(async()=>{
   const spatial=await (await fetch('avery_spatial_data.json')).json();
   const climates=Object.fromEntries(Object.entries(JSON.parse(document.querySelector('#climateData').textContent)).map(([key,value])=>{
    const binary=atob(value),bytes=new Uint8Array(binary.length);for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
    return [key,new Float64Array(bytes.buffer)];
   }));
   const original=document.querySelector('#workerCode').textContent;
   // Read-only diagnostic dispatcher: normalization comes from the unchanged
   // worker climate() function. Scientific request handling remains untouched.
   const inspect=`\nconst __v92NativeHandler=onmessage;onmessage=e=>{if(e.data.type==='researchNormalization'){const c=climate(e.data.key);postMessage({id:e.data.id,normalization:{rainWind:c.rr,solar:c.sr,vpd:c.vr}});}else __v92NativeHandler(e);};`;
   const url=URL.createObjectURL(new Blob([original,inspect],{type:'text/javascript'}));
   const worker=new Worker(url);URL.revokeObjectURL(url);const pending=new Map();let sequence=0;
   worker.onmessage=({data})=>{if(data.progress)return;const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Error(data.error)):p.resolve(data);};
   window.__researchNativeRequest=query=>new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({...query,id});});
   window.__researchNativeWorker=worker;
   worker.postMessage({type:'init',face:spatial.face_data,areas:spatial.geometry.face_areas,climates});
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(original));
   return {faces:spatial.metadata.face_count,workerSha256:[...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')};
  });
  assert.equal(initialized.faces,29468);assert.equal(initialized.workerSha256,engine.source.workerSha256);
  report.records.push({name:'Actual DOM worker source and original spatial IDs match authoritative batch inputs',detail:initialized});
  report.browser=await browser.version();
  for(const config of fixtures){
   const row={config,normalization:null,metrics:{},histories:[]};
   const expected=engine.annual(config.key,config.year,config.method,config,true);
   const actual=await page.evaluate(async({config,metrics,sites})=>{
    const result={metrics:{},histories:[]};
    const n=await window.__researchNativeRequest({type:'researchNormalization',key:config.key});result.normalization=n.normalization;
    for(const [metric,mode]of Object.entries(metrics)){
      const response=await window.__researchNativeRequest({...config,type:'run',mode,day:1});result.metrics[metric]=Array.from(response.values);
    }
    for(const face of sites){const response=await window.__researchNativeRequest({...config,type:'history',face});result.histories.push({face,days:response.days,series:Array.from(response.series),mean:response.mean,peak:response.peak,wetDays:response.wetDays,longest:response.longest,events:response.events});}
    return result;
   },{config,metrics,sites});
   const fixed=engine.normalization(config.key);row.normalization={browser:actual.normalization,batch:{rainWind:fixed.rainWind,solar:fixed.solar,vpd:fixed.vpd},comparison:compare([fixed.rainWind,fixed.solar,fixed.vpd],[actual.normalization.rainWind,actual.normalization.solar,actual.normalization.vpd])};
   for(const metric of Object.keys(metrics)){row.metrics[metric]=compare(expected[metric],actual.metrics[metric]);report.records.push({name:`${config.key}/${config.year}/${config.method}: every original face ${metric} matches browser worker`,detail:row.metrics[metric]});}
   for(const history of actual.histories){
     assert.equal(history.days,expected.days);const series=Array.from({length:expected.days},(_,day)=>expected.history[day*engine.count+history.face]);
     row.histories.push({faceId:history.face,days:history.days,...compare(series,history.series,0)});
     for(const metric of ['mean','peak','longest','events'])assert.ok(Math.abs(history[metric]-expected[metric][history.face])<=1e-12);
   }
   report.records.push({name:`${config.key}/${config.year}/${config.method}: seven original-site daily histories match browser exactly`,detail:row.histories});
   report.fixtures.push(row);console.log('PASS native full-face fixture',JSON.stringify(config));
  }
  await page.evaluate(()=>window.__researchNativeWorker.terminate());
  assert.deepEqual(report.errors,[]);report.passed=true;
 } finally {await browser.close();}
})().catch(e=>{report.passed=false;report.error=e.stack || e.message;process.exitCode=1;console.error(e);}).finally(()=>{
 report.finishedUtc=new Date().toISOString();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'research-engine-browser-results.json'),JSON.stringify(report,null,2)+'\n');
});

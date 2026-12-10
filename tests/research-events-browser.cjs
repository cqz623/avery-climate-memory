// Executed E5 outputs versus the unchanged historical-weather browser worker.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'..'),out=process.env.V92_OUTPUT || path.join(root,'validation/v9.2');
const base=process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const load=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,p))));
const spatialResults=load('research/results/events/e5-primary-spatial.json.gz');
const histories=load('research/results/events/e5-face-histories.json.gz').runs.find(r=>r.experimentId===spatialResults.experimentId);
const report={startedUtc:new Date().toISOString(),experimentId:spatialResults.experimentId,config:spatialResults.config,profilePath:spatialResults.profilePath,records:[],errors:[],precision:'Full original-face Float64 arrays and actual daily histories;1e-12 absolute tolerance, actual maximum discrepancy and exact-equal counts reported.'};
function compare(expected,actual){assert.equal(expected.length,actual.length);let maximum=0,exact=0;for(let i=0;i<expected.length;i++){assert.ok(Number.isFinite(actual[i]));const d=Math.abs(expected[i]-actual[i]);maximum=Math.max(maximum,d);if(d===0)exact++;}assert.ok(maximum<=1e-12,'Maximum difference '+maximum);return {values:actual.length,exactlyEqual:exact,maximumAbsoluteDifference:maximum};}
const eventDates=Object.fromEntries(Object.entries(spatialResults.events).map(([id,event])=>{
 const before=new Date(Date.parse(event.startDate+'T00:00:00Z')-86400000).toISOString().slice(0,10),after=new Date(Date.parse(event.endDate+'T00:00:00Z')+7*86400000).toISOString().slice(0,10);
 return [id,{antecedent:before,endState:event.endDate,post7:after}];
}));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:2}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#faces')?.textContent==='29,468');
  const actual=await page.evaluate(async({config,profilePath,sites,eventDates})=>{
   const [spatial,dataset,profile]=await Promise.all(['avery_spatial_data.json','data/observed-weather/nasa-power-avery-2023-2024.json',profilePath].map(async p=>(await fetch(p)).json()));
   const worker=new Worker('observed-weather-worker.js'),pending=new Map();let id=0;
   worker.onmessage=({data})=>{if(data.progress)return;const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Error(data.error)):p.resolve(data);};
   const request=q=>new Promise((resolve,reject)=>{const key=++id;pending.set(key,{resolve,reject});worker.postMessage({...q,id:key});});
   await request({type:'init',spatial});const run=await request({type:'run',dataset:ObservedWeather.validateDataset(dataset),profile:ObservedWeather.validateProfile(profile),config,sites});
   const result={metrics:Object.fromEntries(Object.entries(run.result.metrics).map(([k,v])=>[k,Array.from(v)])),dates:run.result.dates,warmupDays:run.result.config.warmupDays,provenance:run.result.provenance,buildingDaily:Array.from(run.result.buildingDaily),histories:{},maps:{}};
   for(const face of sites){const response=await request({type:'history',signature:run.signature,face});result.histories[face]={series:Array.from(response.history.series),statistics:response.history.statistics};}
   const dates=[...new Set(Object.values(eventDates).flatMap(x=>Object.values(x)))];
   for(const date of dates){const response=await request({type:'map',signature:run.signature,date});result.maps[date]=Array.from(response.values);}
   worker.terminate();return result;
  },{config:spatialResults.config,profilePath:spatialResults.profilePath,sites:histories.faces.map(f=>f.faceId),eventDates});
  assert.equal(actual.warmupDays,365);assert.equal(actual.dates.length,366);assert.ok(actual.dates.includes('2024-02-29'));assert.equal(actual.provenance.profileChecksum,spatialResults.profileChecksum);
  report.records.push({name:'Actual historical browser worker preserves explicit frozen profile,2023warm-up and366day2024calendar',detail:{profileChecksum:actual.provenance.profileChecksum,weatherChecksum:actual.provenance.weatherChecksum,sourceType:actual.provenance.sourceType,days:actual.dates.length,warmupDays:actual.warmupDays}});
  for(const[metric,values]of Object.entries(spatialResults.annualMetrics))report.records.push({name:'E5 primary full-building '+metric+' agrees with browser worker',detail:compare(values,actual.metrics[metric])});
  report.records.push({name:'E5 actual366day area-weighted building history agrees with browser worker',detail:compare(histories.buildingDaily,actual.buildingDaily)});
  for(const face of histories.faces){report.records.push({name:'E5 selected Face '+face.faceId+' actual daily trajectory agrees with browser worker',detail:compare(face.series,actual.histories[face.faceId].series)});for(const[k,v]of Object.entries(face.statistics))assert.ok(Math.abs(v-actual.histories[face.faceId].statistics[k])<=1e-12);}
  for(const[id,event]of Object.entries(spatialResults.events))for(const[field,date]of Object.entries(eventDates[id]))report.records.push({name:`E5 ${id} ${field} map agrees with original browser daily-map reconstruction`,detail:{date,...compare(event[field],actual.maps[date])}});
  report.browser=await browser.version();assert.deepEqual(report.errors,[]);report.passed=true;
 }finally{await browser.close();}
})().catch(e=>{report.passed=false;report.error=e.stack || e.message;process.exitCode=1;console.error(e);}).finally(()=>{report.finishedUtc=new Date().toISOString();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'research-events-browser-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,records:report.records.length,error:report.error}));});

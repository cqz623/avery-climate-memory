// Compare executed E1/E2 face vectors to the original browser ensemble endpoint.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {readBundle}=require('../tools/research/io.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.V92_OUTPUT || path.join(root,'validation/v9.2');
const base=process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const expected=readBundle(path.join(root,'research/results/legacy/vectors/E2-ssp585-1.json.gz'));
const e1=readBundle(path.join(root,'research/results/legacy/vectors/E1-ACCESS-CM2-ssp585-1.json.gz'));
const report={startedUtc:new Date().toISOString(),config:{scenario:'ssp585',referenceStart:2026,futureStart:2037,method:1,a:.15,b:.2,th:.4},records:[],errors:[]};
function compare(expected,actual,tolerance=1e-12){assert.equal(actual.length,29468);assert.equal(actual.length,expected.length);let max=0,exact=0;for(let i=0;i<actual.length;i++){assert.ok(Number.isFinite(actual[i]));const d=Math.abs(expected[i]-actual[i]);max=Math.max(max,d);if(!d)exact++;}assert.ok(max<=tolerance,`Maximum difference ${max}`);return {count:actual.length,exact,maximumAbsoluteDifference:max,tolerance};}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:2}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#faces')?.textContent==='29,468');
  const actual=await page.evaluate(async config=>{
    const spatial=await(await fetch('avery_spatial_data.json')).json();
    const climates=Object.fromEntries(Object.entries(JSON.parse(document.querySelector('#climateData').textContent)).map(([k,v])=>{const b=atob(v),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return[k,new Float64Array(a.buffer)];}));
    const url=URL.createObjectURL(new Blob([document.querySelector('#workerCode').textContent],{type:'text/javascript'})),worker=new Worker(url);URL.revokeObjectURL(url);
    worker.postMessage({type:'init',face:spatial.face_data,areas:spatial.geometry.face_areas,climates});
    const response=await new Promise((resolve,reject)=>{worker.onmessage=({data})=>{if(data.progress)return;data.error?reject(Error(data.error)):resolve(data);};worker.postMessage({id:1,type:'ensemble',metric:'persistence',...config});});
    const results={};for(const [metric,r]of Object.entries(response.metrics)){
      results[metric]={};for(const field of ['reference','comparison','difference','spread','minimum','maximum','increasing','decreasing','unchanged','agreement','modelReference','modelComparison','modelDifference'])results[metric][field]=Array.from(r[field]);
    }
    worker.terminate();return {models:response.models,years:response.years,faceCount:response.faceCount,metrics:results};
  },report.config);
  assert.deepEqual(actual.models,['ACCESS-CM2','MRI-ESM2-0','MIROC6']);assert.deepEqual(actual.years,[...Array.from({length:10},(_,i)=>2026+i),...Array.from({length:10},(_,i)=>2037+i)]);assert.equal(actual.faceCount,29468);
  report.records.push({name:'Browser ensemble uses three explicit models, matched ten-year periods and original face IDs',detail:{models:actual.models,years:actual.years,faces:actual.faceCount}});
  const fields={mean:'difference',sd:'spread',minimum:'minimum',maximum:'maximum',increasing:'increasing',decreasing:'decreasing',unchanged:'unchanged',agreement:'agreement'};
  for(const metric of ['mean','persistence','longest','peak']){
    const native=actual.metrics[metric];
    for(const[field,nativeField]of Object.entries(fields))report.records.push({name:`E2 ${metric}.${field}: every face agrees with original browser ensemble`,detail:compare(expected.vectors[metric+'.'+field],native[nativeField],['increasing','decreasing','unchanged','agreement'].includes(field)?0:1e-12)});
    const range=native.maximum.map((v,i)=>v-native.minimum[i]);report.records.push({name:`E2 ${metric}.range from actual browser model extrema`,detail:compare(expected.vectors[metric+'.range'],range)});
    const median=Array.from({length:29468},(_,i)=>[native.modelDifference[i],native.modelDifference[29468+i],native.modelDifference[58936+i]].sort((a,b)=>a-b)[1]);report.records.push({name:`E2 ${metric}.median from actual browser model changes`,detail:compare(expected.vectors[metric+'.median'],median)});
    for(const[field,nativeField]of Object.entries({reference:'modelReference',comparison:'modelComparison',difference:'modelDifference'}))report.records.push({name:`E1 ACCESS-CM2 ${metric} period ${field} agrees with browser original aggregation`,detail:compare(e1.vectors['period.'+metric+'.'+field],native[nativeField].slice(0,29468))});
  }
  report.browser=await browser.version();assert.deepEqual(report.errors,[]);report.passed=true;
 }finally{await browser.close();}
})().catch(e=>{report.passed=false;report.error=e.stack || e.message;process.exitCode=1;console.error(e);}).finally(()=>{report.finishedUtc=new Date().toISOString();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'research-aggregate-browser-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,records:report.records.length,error:report.error}));});

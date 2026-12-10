// Research configuration links use original controls/handlers and original workers.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {createEngine}=require('../tools/research/engine.cjs');
const root=path.resolve(__dirname,'..'),out=process.env.V92_OUTPUT || path.join(root,'validation/v9.2');
const base=process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const report={startedUtc:new Date().toISOString(),records:[],errors:[]};
const engine=createEngine();
const defaults={model:'ACCESS-CM2',scenario:'ssp585',year:2046,solar:1,metric:'2',alpha:.15,beta:.2,threshold:.4,day:276};
const configs=[defaults,{model:'MIROC6',scenario:'ssp245',year:2032,solar:0,metric:'0',alpha:.10,beta:.25,threshold:.30,day:366}];
function url(config){return base+'#'+new URLSearchParams({research:'V9.2',...config}).toString();}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:2});
  await context.addInitScript(()=>{
   const NativeWorker=window.Worker;
   window.Worker=function(...args){const worker=new NativeWorker(...args),nativePost=worker.postMessage.bind(worker),pending=new Map();
    worker.postMessage=function(message,...rest){if(message.type==='run' && message.key){const q={};for(const k of ['id','type','key','year','day','method','a','b','th','mode'])q[k]=message[k];pending.set(message.id,q);}return nativePost(message,...rest);};
    worker.addEventListener('message',({data})=>{if(pending.has(data.id) && data.values){window.__researchActualRun={query:pending.get(data.id),values:Array.from(data.values)};pending.delete(data.id);}});return worker;};
   window.Worker.prototype=NativeWorker.prototype;Object.setPrototypeOf(window.Worker,NativeWorker);
  });
  for(const config of configs){
   const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
   await page.goto(url(config),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.dataset.researchConfig==='applied' && !!window.__researchActualRun,null,{timeout:60000});
   const actual=await page.evaluate(()=>({controls:Object.fromEntries(['model','scenario','year','solar','metric','alpha','beta','threshold','day'].map(id=>[id,document.getElementById(id).value])),dayMax:document.querySelector('#day').max,note:document.querySelector('#researchConfigNote').textContent,date:document.querySelector('#timelineDate').textContent,run:window.__researchActualRun}));
   for(const[k,v]of Object.entries(config))assert.equal(actual.controls[k],String(v),k);
   assert.match(actual.note,/single-year simulation/);assert.match(actual.note,/multi-year statistics are separate/);
   assert.deepEqual(actual.run.query,{id:actual.run.query.id,type:'run',key:config.model+'|'+config.scenario,year:config.year,day:config.day,method:config.solar,a:config.alpha,b:config.beta,th:config.threshold,mode:config.metric});
   const annual=engine.annual(config.model+'|'+config.scenario,config.year,config.solar,{a:config.alpha,b:config.beta,th:config.threshold},config.metric==='0');
   const expected=config.metric==='0'?annual.history.subarray((config.day-1)*engine.count,config.day*engine.count):annual.persistence;
   let maximum=0;for(let i=0;i<expected.length;i++)maximum=Math.max(maximum,Math.abs(expected[i]-actual.run.values[i]));assert.equal(actual.run.values.length,29468);assert.ok(maximum<=1e-12);
   if(config.year===2032){assert.equal(actual.dayMax,'366');assert.equal(actual.date,'2032-12-31');}
   report.records.push({name:'Valid research configuration applies exact declared controls and matches original full-face worker output',detail:{config,dayMax:actual.dayMax,date:actual.date,maximumAbsoluteDifference:maximum,faces:actual.run.values.length,note:actual.note}});await page.close();
  }
  for(const bad of [{year:2031,day:366},{alpha:.154},{beta:NaN},{threshold:.405},{model:'unknown-model'},{scenario:'rcp85'},{year:2051},{metric:'10'}]){
   const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));await page.goto(url({...defaults,...bad}),{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.dataset.researchConfig==='rejected');await page.waitForFunction(()=>document.querySelector('#faces')?.textContent==='29,468');
   const actual=await page.evaluate(()=>({controls:Object.fromEntries(['model','scenario','year','solar','metric','alpha','beta','threshold','day'].map(id=>[id,document.getElementById(id).value])),note:document.querySelector('#researchConfigNote').textContent,run:!!window.__researchActualRun}));
   assert.equal(actual.controls.year,'2046');assert.equal(actual.controls.day,'276');assert.equal(actual.controls.alpha,'0.15');assert.equal(actual.controls.beta,'0.2');assert.equal(actual.controls.metric,'priority');assert.equal(actual.run,false);assert.match(actual.note,/could not be applied/);
   report.records.push({name:'Unsupported or ambiguous configuration is rejected before changing original controls',detail:{input:bad,note:actual.note}});await page.close();
  }
  const page=await context.newPage();await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#faces')?.textContent==='29,468');assert.equal(await page.locator('#researchConfigNote').isVisible(),false);assert.equal(await page.evaluate(()=>document.body.dataset.researchConfig),undefined);report.records.push({name:'Ordinary simulator URL leaves existing behavior and initial display unchanged'});
  report.browser=await browser.version();assert.deepEqual(report.errors,[]);report.passed=true;
 }finally{await browser.close();}
})().catch(e=>{report.passed=false;report.error=e.stack || e.message;process.exitCode=1;console.error(e);}).finally(()=>{report.finishedUtc=new Date().toISOString();fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'research-config-browser-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,records:report.records.length,error:report.error}));});

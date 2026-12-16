#!/usr/bin/env node
'use strict';
// Retain the dated V10.0 benchmark verbatim on disk. Its two-year Reference
// workload now requires the real paired-history disclosure to be opened.
// Ordinary V10.1 one-year latency is measured separately by benchmark.cjs.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const file=path.resolve(__dirname,'../v10/benchmark-explorer.cjs');
let source=fs.readFileSync(file,'utf8');
const point=' const evidence=await page.evaluate(()=>__v10Perf.snapshot());\n await page.waitForFunction(face=>AveryMonitoringExplorer.getSnapshot().curveFace===face';
if(source.split(point).length!==2)throw Error('Expected one retained Reference benchmark disclosure migration point');
source=source.replace(point,` const evidence=await page.evaluate(()=>__v10Perf.snapshot());
 if(await page.evaluate(()=>!!window.AveryInteractionBridge)){
  await page.locator('#v101EndpointComparison').waitFor({state:'attached'});
  const ids=await page.locator('#v101EndpointComparison').evaluate(e=>{const out=[];for(let n=e.parentElement;n;n=n.parentElement)if(n.tagName==='DETAILS'&&!n.open){if(!n.id)n.id='v101-benchmark-disclosure-'+out.length;out.unshift(n.id);}return out;});
  for(const id of ids)await page.locator('#'+id+'>summary').click();
  if(!await page.locator('#v101EndpointComparison').evaluate(e=>e.open))await page.locator('#v101EndpointComparison>summary').click();
 }
 await page.waitForFunction(face=>AveryMonitoringExplorer.getSnapshot().curveFace===face`);
source=source.replace("referenceSamples:[],advancedSamples:[],errors:[]", "referenceSamples:[],advancedSamples:[],errors:[],uiMigration:'V10.1 Reference paired-year history is explicitly opened after evidence appears. Its timing includes that disclosure action and is not ordinary V10.1 one-year history latency. Original Advanced sequence and all assertions are unchanged.'");
const run=new Module(file,module);run.filename=file;run.paths=Module._nodeModulePaths(path.dirname(file));run._compile(source,file);

#!/usr/bin/env node
'use strict';
// Publication captures use the production single viewer and executed reference
// bundle. No mock vector, replacement shader or scientific worker is injected.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {PNG}=require(process.env.PNG_MODULE || 'pngjs');
const ROOT=path.resolve(__dirname,'../..'),OUT=path.join(ROOT,'outputs/V10.0/figures');
const BASE=process.env.BASE_URL || 'http://127.0.0.1:8779/avery-climate-memory/';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const spatial=JSON.parse(fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'),'utf8'));
const specs=[
 {id:'01-persistence-map',map:'persistence',title:'Where does modeled moisture persist?',caption:'Future pooled modeled persistence, 2037–2046. Continuous values are for the declared ACCESS-CM2 / SSP5-8.5 reference configuration; cross-experiment classification stability is reported separately.',markers:false},
 {id:'02-prediction-uncertainty-map',map:'uncertainty',title:'Where do climate-model changes disagree?',caption:'Population standard deviation of pooled persistence changes among three compatible models within SSP5-8.5. This component is not a combined uncertainty score, probability or confidence interval.',markers:false},
 {id:'03-evidence-monitoring-map',map:'monitoring',title:'Where should we monitor, and why?',caption:'Monitoring purpose from relative high-class support and five separately tested membership-stability families. Structural zeros, intermediate evidence and unavailable evidence remain separate.',markers:false},
 {id:'08-monitoring-selection',map:'monitoring',title:'An evidence-based candidate monitoring plan',caption:'Six computational candidates selected from connected purpose regions under the declared budget, purpose slots, source-coordinate separation and representation rules. Visible markers show the current view; occluded locations are retained in the accompanying list. All require field verification.',markers:true},
];
fs.mkdirSync(path.join(OUT,'raw'),{recursive:true});
const report={schemaVersion:'avery-v10-native-map-captures/1.0',generatedUtc:new Date().toISOString(),base:BASE,maps:[],errors:[]};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try{
  report.browser=await browser.version();const context=await browser.newContext({viewport:{width:1600,height:1100},deviceScaleFactor:2}),page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(BASE,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>AveryMonitoringExplorer?.getSnapshot().ready,{},{timeout:60000});
  await page.evaluate(()=>AveryMonitoringBridge.resetView('iso'));
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  let framing;
  for(const spec of specs){
   await page.locator('#explorerMap-'+spec.map).click();
   const evidence=await page.evaluate(async spec=>{
    const b=await V10ReferenceData.open(),config=b.manifest.maps[spec.map],v=b.maps[config.field];
    if(spec.markers)AveryMonitoringBridge.setCandidates(b.plan.candidates.map(c=>({faceId:c.faceId,color:'#26343d'})));else AveryMonitoringBridge.clearCandidates();
    for(const n of document.querySelectorAll('#explorerMapBar,#explorerLegend,.explorer-view-instruction,.explorer-navigation-note'))n.style.visibility='hidden';
    const bytes=new Float64Array(v).buffer,digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
    return{manifest:{version:b.manifest.version,protocolId:b.manifest.protocolId,source:b.manifest.source,primaryConfiguration:b.manifest.primaryConfiguration,periods:b.manifest.periods},
     spec:config,vector:Array.from(v),vectorSha256:digest,candidates:spec.markers?b.plan.candidates:[],snapshot:AveryMonitoringBridge.getSnapshot()};
   },spec);
   assert.equal(evidence.vector.length,29468);const current=evidence.snapshot.camera;if(!framing)framing=current;else assert.ok(Math.max(...['position','target'].flatMap(k=>current[k].map((v,i)=>Math.abs(v-framing[k][i]))))<1e-7,'All publication maps keep one fixed framing within original OrbitControls floating-point drift');
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const bytes=await page.locator('#view canvas').screenshot({animations:'disabled',scale:'device'}),image=PNG.sync.read(bytes);
   assert.ok(Math.abs(image.width-evidence.snapshot.viewer.css[0]*2)<=2&&Math.abs(image.height-evidence.snapshot.viewer.css[1]*2)<=2,'Native DPR2 screenshot size: '+JSON.stringify({actual:[image.width,image.height],css:evidence.snapshot.viewer.css,buffer:evidence.snapshot.viewer.buffer}));
   let ink=0,sx=0,sy=0;for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){const i=(y*image.width+x)*4;if(Math.max(Math.abs(image.data[i]-245),Math.abs(image.data[i+1]-243),Math.abs(image.data[i+2]-238))>36){ink++;sx+=x;sy+=y;}}
   assert.ok(ink>image.width*image.height*.03,'Actual publication viewer is not blank');assert.ok(sx/ink/image.width>.3&&sx/ink/image.width<.7&&sy/ink/image.height>.25&&sy/ink/image.height<.75,'Actual scene pixels are centered');
   const file=path.join(OUT,'raw',spec.id+'-viewer.png');fs.writeFileSync(file,bytes);
   let below=0,above=0,total=0,min=Infinity,max=-Infinity;for(let i=0;i<29468;i++){const a=spatial.geometry.face_areas[i],v=evidence.vector[i];total+=a;if(v<evidence.spec.min)below+=a;if(v>evidence.spec.max)above+=a;min=Math.min(min,v);max=Math.max(max,v);}
   const {vector,...metadata}=evidence;
   report.maps.push({...spec,...metadata,file:path.relative(ROOT,file),sha256:hash(bytes),pixels:[image.width,image.height],actualInkPixels:ink,inkCentroid:[sx/ink/image.width,sy/ink/image.height],actualRange:{min,max},clipping:{belowAreaPercent:100*below/total,aboveAreaPercent:100*above/total}});
   await page.evaluate(()=>{for(const n of document.querySelectorAll('#explorerMapBar,#explorerLegend,.explorer-view-instruction,.explorer-navigation-note'))n.style.visibility='';});
   console.log('Captured actual viewer',spec.id);
  }
  assert.deepEqual(report.errors,[]);report.passed=true;await context.close();
 }finally{await browser.close();fs.writeFileSync(path.join(OUT,'spatial-map-captures.json'),JSON.stringify(report,null,2)+'\n');}
})().catch(e=>{console.error(e);process.exitCode=1;});

#!/usr/bin/env node
'use strict';
// E1–E4 research orchestration. All simulated values come from unchanged source
// worker functions through engine.cjs; this file performs statistics/serialization.
const fs=require('node:fs'),path=require('node:path');
const {createEngine,ROOT,METRICS}=require('./engine.cjs');
const {sha,writeBundle,readBundle,writeJSON,writeCSV}=require('./io.cjs');
const arg=process.argv.indexOf('--out');
const out=path.resolve(ROOT,arg>=0?process.argv[arg+1]:'research/results/legacy');
const protocolPath=path.join(ROOT,'research/config/legacy-experiments.json');
const matrixPath=path.join(ROOT,'research/experiment-matrix.json');
const config=JSON.parse(fs.readFileSync(protocolPath));
const matrixBytes=fs.readFileSync(matrixPath),matrixSha256=sha(matrixBytes);
const expectedMatrix='19717eddf3137d5381a6f2767afcdd873cf467ea63528d25fc579313dc681e86';
if(matrixSha256!==expectedMatrix)throw Error('Joint preregistered matrix identity changed');
if(sha(fs.readFileSync(protocolPath))!=='0b2b3bc8ccb35929e8c6da55300238ff6a3c04d4fca7d3b01d584a55e6194484')throw Error('Preregistered E1–E4 protocol changed');
const engine=createEngine();
for(const field of ['workerSha256','spatialSha256','climateBlockSha256','geometryBlockSha256'])if(engine.source[field]!==config.source[field])throw Error('Protected source changed: '+field);
const A=engine.areas,N=engine.count,total=engine.totalArea;
const groups=Array.from(new Set(engine.spatial.face_data.orientation_ids)).sort((a,b)=>a-b);
const orientation=engine.spatial.face_data.orientation_ids;
const reps=config.groups.find(g=>g.id==='E3').representativeFaces;
const faceIds=[...new Set([...reps.map(r=>r.faceId),...engine.spatial.monitoring_sites.map(s=>s.face_id)])].sort((a,b)=>a-b);
const params={a:.15,b:.2,th:.4};
const source={...engine.source,matrixSha256,legacyProtocolSha256:sha(fs.readFileSync(protocolPath)),runnerSha256:sha(fs.readFileSync(__filename)),adapterSha256:sha(fs.readFileSync(path.join(__dirname,'engine.cjs'))),ioSha256:sha(fs.readFileSync(path.join(__dirname,'io.cjs')))};
const summary={schemaVersion:'avery-research-legacy-results/1.0',version:'V9.2',source,faceCount:N,totalOriginalArea:total,units:engine.source.units,normalization:config.normalizationByExperiment,representatives:reps,originalMonitoringFaces:engine.spatial.monitoring_sites.map(s=>s.face_id),E1:{cases:[],yearly:[],categoryPolicy:config.groups[0].categoryTransition},E2:{cases:[]},E3:{cases:[],dailyPrecision:'Exact existing browser Float32 display-cache histories; all annual metrics retain original Float64/Uint16 precision'},E4:{cases:[],rangeInterpretation:'Computational response assumptions, not material-property bounds or calibrated uncertainty'},execution:{startedUtc:new Date().toISOString(),annualBaseRuns:0,sensitivityConfigurations:0}};
const files=[];
function weighted(v,filter){let sum=0,area=0;for(let i=0;i<N;i++)if(!filter||filter(i)){sum+=v[i]*A[i];area+=A[i];}return area?sum/area:null;}
function extrema(v){let min=Infinity,max=-Infinity,minFace=0,maxFace=0;for(let i=0;i<N;i++){if(v[i]<min){min=v[i];minFace=i;}if(v[i]>max){max=v[i];maxFace=i;}}return {minimum:min,maximum:max,minFace,maxFace};}
function difference(a,b){return Float64Array.from(a,(v,i)=>v-b[i]);}
function summarize(reference,comparison){const d=difference(comparison,reference);let increasingArea=0,decreasingArea=0,unchangedArea=0,absolute=0,increasingCount=0,decreasingCount=0,unchangedCount=0;for(let i=0;i<N;i++){absolute+=Math.abs(d[i])*A[i];if(d[i]>0){increasingArea+=A[i];increasingCount++;}else if(d[i]<0){decreasingArea+=A[i];decreasingCount++;}else {unchangedArea+=A[i];unchangedCount++;}}return {referenceMean:weighted(reference),comparisonMean:weighted(comparison),signedMean:weighted(d),absoluteMean:absolute/total,increasingPercent:100*increasingArea/total,decreasingPercent:100*decreasingArea/total,unchangedPercent:100*unchangedArea/total,increasingArea,decreasingArea,unchangedArea,increasingCount,decreasingCount,unchangedCount,...extrema(d)};}
function orientationMeans(v){return Object.fromEntries(groups.map(g=>[g,{area:A.reduce((s,a,i)=>s+(orientation[i]===g?a:0),0),faceCount:orientation.filter(x=>x===g).length,mean:weighted(v,i=>orientation[i]===g)}]));}
function distribution(v,lo,hi,bins=20){const area=Array(bins).fill(0),counts=Array(bins).fill(0);let below=0,above=0;for(let i=0;i<N;i++){if(v[i]<lo)below+=A[i];if(v[i]>hi)above+=A[i];const k=Math.max(0,Math.min(bins-1,Math.floor((v[i]-lo)/(hi-lo)*bins)));area[k]+=A[i];counts[k]++;}return {edges:Array.from({length:bins+1},(_,i)=>lo+(hi-lo)*i/bins),area,areaPercent:area.map(a=>100*a/total),faceCount:counts,belowArea:below,aboveArea:above,policy:'Fixed bins; under/overflow included in edge bin and explicitly disclosed'};}
function concentration(v){const order=Array.from({length:N},(_,i)=>i).sort((a,b)=>Math.abs(v[b])-Math.abs(v[a])||a-b);let area=0,abs=0,totalAbs=0,last=null;for(let i=0;i<N;i++)totalAbs+=Math.abs(v[i])*A[i];for(const i of order){if(area>=.1*total&&Math.abs(v[i])!==last)break;area+=A[i];abs+=Math.abs(v[i])*A[i];last=Math.abs(v[i]);}return {upperAbsoluteChangeArea:area,upperAbsoluteChangeAreaPercent:100*area/total,shareOfAreaWeightedAbsoluteChangePercent:totalAbs?100*abs/totalAbs:null,policy:'Descending absolute-change exact ties kept; include complete boundary tie crossing nominal10% area'};}
function save(id,name,vectors,metadata){const rel='vectors/'+name+'.json.gz',file=path.join(out,rel);const info=writeBundle(file,{...metadata,experimentId:id,source},vectors);files.push({id,path:path.relative(ROOT,file),...info});return path.relative(ROOT,file);}
const records=new Map(),histories=[];
function cloneMetrics(r){return Object.fromEntries(METRICS.map(m=>[m,Float64Array.from(r[m])]));}
function meansAccumulator(){return Object.fromEntries(METRICS.map(m=>[m,new Float64Array(N)]));}
function accumulate(target,r,denom){for(const m of METRICS)for(let i=0;i<N;i++)target[m][i]+=r[m][i];}
function trajectory(r,key,year,method){
 const seasonNames=['winter','spring','summer','autumn'];
 const seasonForMonth=m=>m>=2&&m<=4?'spring':m>=5&&m<=7?'summer':m>=8&&m<=10?'autumn':'winter';
 const stats=Object.fromEntries(seasonNames.map(s=>[s,{days:0,areaDailySum:0,cachedDailyAreaPeak:0,orientations:Object.fromEntries(groups.map(g=>[g,{dailySum:0,peak:0}]))}]));
 const groupArea=Object.fromEntries(groups.map(g=>[g,A.reduce((s,a,i)=>s+(orientation[i]===g?a:0),0)]));
 const daily=[],selected=Object.fromEntries(faceIds.map(i=>[i,[]]));
 for(let d=0;d<r.days;d++){
  const date=new Date(Date.UTC(year,0,1+d)),seas=seasonForMonth(date.getUTCMonth()),row=stats[seas],groupSums=Object.fromEntries(groups.map(g=>[g,0]));let sum=0;
  for(let i=0;i<N;i++){const v=r.history[d*N+i];sum+=v*A[i];groupSums[orientation[i]]+=v*A[i];}
  const mean=sum/total;row.days++;row.areaDailySum+=mean;row.cachedDailyAreaPeak=Math.max(row.cachedDailyAreaPeak,mean);
  for(const g of groups){const v=groupSums[g]/groupArea[g];row.orientations[g].dailySum+=v;row.orientations[g].peak=Math.max(row.orientations[g].peak,v);}
  daily.push({date:date.toISOString().slice(0,10),mean});for(const face of faceIds)selected[face].push(r.history[d*N+face]);
 }
 for(const row of Object.values(stats)){row.mean=row.areaDailySum/row.days;delete row.areaDailySum;for(const g of groups){row.orientations[g].mean=row.orientations[g].dailySum/row.days;delete row.orientations[g].dailySum;}}
 histories.push({key,year,method,parameters:params,normalization:engine.normalization(key),initialState:0,warmupYear:year-1,days:r.days,precision:'Float32 original browser cache; annual metrics exported separately',dailyAreaWeightedMean:daily,selectedFaces:selected,seasonalStatistics:stats});
 const day=Math.round((Date.UTC(year,9,3)-Date.UTC(year,0,1))/86400000);return Float64Array.from(r.history.subarray(day*N,(day+1)*N));
}
function transition(reference,comparison){const area=[[0,0],[0,0]],count=[[0,0],[0,0]];let ambiguousArea=0,ambiguousCount=0;for(let i=0;i<N;i++){if(Math.abs(reference[i]-.4)<=1e-7||Math.abs(comparison[i]-.4)<=1e-7){ambiguousArea+=A[i];ambiguousCount++;continue;}const r=reference[i]>=.4?1:0,c=comparison[i]>=.4?1:0;area[r][c]+=A[i];count[r][c]++;}return {date:'10-03',referenceYear:2026,comparisonYear:2046,threshold:.4,precision:'Float32 display cache; ±1e-7 boundary ambiguity excluded and disclosed',labels:['dry','wet'],area,count,areaPercent:area.map(row=>row.map(a=>100*a/total)),ambiguousArea,ambiguousCount,ambiguousPercent:100*ambiguousArea/total,annualCategoryStatus:'No established annual wetness classes; this is only a matched single-date matrix'};}
async function run(){
 fs.mkdirSync(out,{recursive:true});
 for(const q of config.groups.find(g=>g.id==='E1').configurations){
  console.log('E1/E3',q.id);
  const reference=meansAccumulator(),future=meansAccumulator(),all=meansAccumulator(),matched={};let dailyReference,dailyComparison;
  for(const year of q.years){const capture=year===2026||year===2046;const r=engine.annual(q.key,year,q.method,params,capture);summary.execution.annualBaseRuns++;const row={key:q.key,method:q.method,year,days:r.days};for(const m of METRICS)row[m]=weighted(r[m]);row.orientations=Object.fromEntries(groups.map(g=>[g,Object.fromEntries(METRICS.map(m=>[m,weighted(r[m],i=>orientation[i]===g)]))]));summary.E1.yearly.push(row);accumulate(all,r,21);if(year<=2035)accumulate(reference,r,10);if(year>=2037)accumulate(future,r,10);if(capture){matched[year]=cloneMetrics(r);const daily=trajectory(r,q.key,year,q.method);if(year===2026)dailyReference=daily;else dailyComparison=daily;}}
  for(const [accumulator,divisor] of [[reference,10],[future,10],[all,21]])for(const m of METRICS)for(let i=0;i<N;i++)accumulator[m][i]/=divisor;
  const metrics={},vectors={};for(const m of METRICS){metrics[m]={matched:summarize(matched[2026][m],matched[2046][m]),period:summarize(reference[m],future[m])};for(const [which,r,c]of [['matched',matched[2026][m],matched[2046][m]],['period',reference[m],future[m]]]){vectors[`${which}.${m}.reference`]=r;vectors[`${which}.${m}.comparison`]=c;vectors[`${which}.${m}.difference`]=difference(c,r);}}
  vectors['matched.daily.reference']=dailyReference;vectors['matched.daily.comparison']=dailyComparison;
  const dmean=difference(future.mean,reference.mean),dp=difference(future.persistence,reference.persistence);
  const result={id:q.id,key:q.key,model:q.model,scenario:q.scenario,method:q.method,parameters:params,periods:q.periods,metrics,orientationChanges:Object.fromEntries(METRICS.map(m=>[m,orientationMeans(difference(future[m],reference[m]))])),distribution:{mean:distribution(dmean,-.1,.1),persistence:distribution(dp,-25,25)},concentration:{mean:concentration(dmean),persistence:concentration(dp)},dailyTransition:transition(dailyReference,dailyComparison)};
  result.vectors=save(q.id,q.id,vectors,{config:q,kind:'Matched-year and matched-period annual metrics',normalization:engine.normalization(q.key)});summary.E1.cases.push(result);records.set(q.key+'|'+q.method,{...result,reference,future,all,matched});
  writeJSON(path.join(out,'progress.json'),{completedAnnualRuns:summary.execution.annualBaseRuns,last:q.id});
 }
 for(const q of config.groups.find(g=>g.id==='E2').configurations){
  const vectors={},metrics={};for(const metric of METRICS){const changes=q.models.map(model=>{const x=records.get(model+'|'+q.scenario+'|'+q.method);return difference(x.future[metric],x.reference[metric]);});const fields=Object.fromEntries(['mean','median','minimum','maximum','range','sd','increasing','decreasing','unchanged','agreement'].map(k=>[k,new Float64Array(N)]));let allIncrease=0,allDecrease=0,allUnchanged=0,mixed=0;for(let i=0;i<N;i++){const vals=changes.map(v=>v[i]),sorted=vals.slice().sort((a,b)=>a-b);const mean=(vals[0]+vals[1]+vals[2])/3;fields.mean[i]=mean;fields.median[i]=sorted[1];fields.minimum[i]=sorted[0];fields.maximum[i]=sorted[2];fields.range[i]=sorted[2]-sorted[0];fields.sd[i]=Math.sqrt(vals.reduce((s,v)=>s+(v-mean)**2,0)/3);fields.increasing[i]=vals.filter(v=>v>0).length;fields.decreasing[i]=vals.filter(v=>v<0).length;fields.unchanged[i]=vals.filter(v=>v===0).length;fields.agreement[i]=Math.max(fields.increasing[i],fields.decreasing[i],fields.unchanged[i]);if(fields.increasing[i]===3)allIncrease+=A[i];else if(fields.decreasing[i]===3)allDecrease+=A[i];else if(fields.unchanged[i]===3)allUnchanged+=A[i];else mixed+=A[i];}for(const [k,v]of Object.entries(fields))vectors[`${metric}.${k}`]=v;metrics[metric]={areaWeighted:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,weighted(v)])),agreement:{allIncreasePercent:100*allIncrease/total,allDecreasePercent:100*allDecrease/total,allUnchangedPercent:100*allUnchanged/total,mixedPercent:100*mixed/total},modelBuildingChanges:q.models.map((model,j)=>({model,areaWeightedChange:weighted(changes[j])})),...extrema(fields.mean)};}
  const result={...q,metrics};result.vectors=save(q.id,q.id,vectors,{config:q,kind:'Three models within one scenario; per-face period-change ensemble',normalizationPolicy:config.groups[1].normalization});summary.E2.cases.push(result);
 }
 for(const q of config.groups.find(g=>g.id==='E3').configurations){
  const a=records.get(q.key+'|0'),s=records.get(q.key+'|1'),metrics={},vectors={};for(const m of METRICS){metrics[m]={allYears:summarize(a.all[m],s.all[m]),referencePeriod:summarize(a.reference[m],s.reference[m]),futurePeriod:summarize(a.future[m],s.future[m])};vectors[`allYears.${m}.difference`]=difference(s.all[m],a.all[m]);vectors[`referencePeriod.${m}.difference`]=difference(s.reference[m],a.reference[m]);vectors[`futurePeriod.${m}.difference`]=difference(s.future[m],a.future[m]);}
  const result={...q,metrics,orientationChanges:Object.fromEntries(METRICS.map(m=>[m,orientationMeans(vectors[`futurePeriod.${m}.difference`])]))};result.vectors=save(q.id,q.id,vectors,{config:q,kind:'Seasonal minus annual transfer with identical forcing/parameters'});summary.E3.cases.push(result);
 }
 writeJSON(path.join(out,'histories.json'),{schemaVersion:'avery-research-daily-histories/1.0',source,representativePolicy:config.groups[2].representativeFaces,records:histories});
 for(const q of config.groups.find(g=>g.id==='E4').configurations){
  console.log('E4',q.id);const r=await engine.request({type:'sensitivity',key:q.key,year:q.year,method:q.method});summary.execution.sensitivityConfigurations++;
  const vectors={},metrics={},factorial=[],ranking={};for(const metric of ['mean','persistence','longest','peak']){metrics[metric]={...r.metrics[metric].stats};if(['mean','persistence'].includes(metric)){for(const field of ['baseline','alphaLower','alphaUpper','betaLower','betaUpper','range','interaction','thresholdLower','thresholdUpper'])vectors[`${metric}.${field}`]=r.metrics[metric][field];const classes=[];for(let slot=0;slot<9;slot++){const values=r.annual[metric].subarray(slot*N,(slot+1)*N);let max=0;for(const v of values)max=Math.max(max,v);classes.push(engine.rawWorker.monitoringClassify(Float64Array.from(values,v=>max?v/max:0),A,10,20).classes);}const baseline=classes[4],comparisons=[];for(let slot=0;slot<9;slot++){let intersection=0,union=0,baseArea=0,caseArea=0;for(let i=0;i<N;i++){const b=baseline[i]===3,c=classes[slot][i]===3;if(b)baseArea+=A[i];if(c)caseArea+=A[i];if(b&&c)intersection+=A[i];if(b||c)union+=A[i];}comparisons.push({slot,alpha:r.experiments[slot].a,beta:r.experiments[slot].b,baselineHighestArea:baseArea,caseHighestArea:caseArea,intersectionArea:intersection,unionArea:union,jaccard:union?intersection/union:null,retainedBaselineHighestPercent:baseArea?100*intersection/baseArea:null});}const defined=comparisons.map(x=>x.jaccard).filter(x=>x!==null);ranking[metric]={policy:config.groups[3].rankingPolicy,comparisons,minimumJaccard:defined.length?Math.min(...defined):null,maximumJaccard:defined.length?Math.max(...defined):null};}}
  for(let slot=0;slot<11;slot++){const row={slot,...r.experiments[slot]};for(const m of ['mean','persistence','longest','peak'])row[m]=weighted(r.annual[m].subarray(slot*N,(slot+1)*N));row.events=weighted(r.events.subarray(slot*N,(slot+1)*N));factorial.push(row);}
  const representativeResponses=faceIds.map(face=>({faceId:face,orientation:orientation[face],values:r.experiments.map((p,slot)=>({slot,...p,...Object.fromEntries(['mean','persistence','longest','peak'].map(m=>[m,r.annual[m][slot*N+face]])),events:r.events[slot*N+face]}))}));
  const result={...q,metrics,factorial,ranking,representativeResponses};result.vectors=save(q.id,q.id,vectors,{config:q,design:config.groups[3].parameterDesign,kind:'Original V7 sensitivity outputs; baseline-relative signed responses; computational ranges'});summary.E4.cases.push(result);writeJSON(path.join(out,'progress.json'),{completedAnnualRuns:summary.execution.annualBaseRuns,completedSensitivityConfigurations:summary.execution.sensitivityConfigurations,last:q.id});
 }
 const E1rows=summary.E1.cases.flatMap(c=>METRICS.flatMap(metric=>['matched','period'].map(comparison=>({experiment:c.id,key:c.key,method:c.method,metric,comparison,...c.metrics[metric][comparison]}))));
 const E2rows=summary.E2.cases.flatMap(c=>METRICS.map(metric=>({experiment:c.id,scenario:c.scenario,method:c.method,metric,...c.metrics[metric].areaWeighted,...c.metrics[metric].agreement})));
 const E3rows=summary.E3.cases.flatMap(c=>METRICS.flatMap(metric=>['allYears','referencePeriod','futurePeriod'].map(period=>({experiment:c.id,key:c.key,metric,period,...c.metrics[metric][period]}))));
 const E4rows=summary.E4.cases.flatMap(c=>c.factorial.map(r=>({experiment:c.id,key:c.key,method:c.method,year:c.year,...r})));
 for(const [name,rows]of [['E1-summary',E1rows],['E2-summary',E2rows],['E3-summary',E3rows],['E4-parameter-response',E4rows]])writeCSV(path.join(out,name+'.csv'),rows,Object.keys(rows[0]));
 writeCSV(path.join(out,'annual-building-series.csv'),summary.E1.yearly,['key','method','year','days',...METRICS]);
 // One canonical full-face CSV complements lossless gzipJSON vectors without
 // duplicating every large face dataset in two serialization formats.
 const canonical=summary.E1.cases.find(c=>c.key==='ACCESS-CM2|ssp585'&&c.method===1),bundle=readBundle(path.join(ROOT,canonical.vectors));
 const canonicalRows=Array.from({length:N},(_,i)=>({faceId:i,originalArea:A[i],orientation:orientation[i],referenceMean:bundle.vectors['period.mean.reference'][i],futureMean:bundle.vectors['period.mean.comparison'][i],meanDifference:bundle.vectors['period.mean.difference'][i],referencePersistence:bundle.vectors['period.persistence.reference'][i],futurePersistence:bundle.vectors['period.persistence.comparison'][i],persistenceDifference:bundle.vectors['period.persistence.difference'][i]}));
 writeCSV(path.join(out,'E1-ACCESS-CM2-ssp585-seasonal-faces.csv'),canonicalRows,Object.keys(canonicalRows[0]));
 summary.execution.finishedUtc=new Date().toISOString();summary.execution.note='Correctness batch may overlap other correctness suites; elapsed time is not an isolated performance benchmark.';
 summary.files=files;writeJSON(path.join(out,'summary.json'),summary);writeJSON(path.join(out,'file-manifest.json'),{source,members:fs.readdirSync(out).filter(f=>f!=='file-manifest.json'&&f!=='progress.json').map(f=>{const p=path.join(out,f);return fs.statSync(p).isFile()?{path:path.relative(ROOT,p),bytes:fs.statSync(p).size,sha256:sha(fs.readFileSync(p))}:null;}).filter(Boolean),faceBundles:files});
 console.log('COMPLETE',summary.execution);
}
run().catch(e=>{console.error(e);process.exitCode=1;});

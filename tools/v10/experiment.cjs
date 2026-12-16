#!/usr/bin/env node
'use strict';
// V10.0 controlled execution/postprocessing. The original worker owns every moisture state.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {createEngine,ROOT,METRICS}=require('../research/engine.cjs');
const {readBundle}=require('../research/io.cjs');
const S=require('./statistics.cjs');
const OUT=path.join(ROOT,'outputs/V10.0'),PROTOCOL=path.join(OUT,'experiment-configurations.json');
const MODELS=['ACCESS-CM2','MRI-ESM2-0','MIROC6'],SCENARIOS=['ssp245','ssp585'];
const KEYS=SCENARIOS.flatMap(scenario=>MODELS.map(model=>model+'|'+scenario));
const BASE='88fa3ff9e876c3fa76339b12844d4dc0fbfc733a',PARAMETERS={a:.15,b:.2,th:.4};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const arrayReplacer=(_,value)=>ArrayBuffer.isView(value)?Array.from(value):value;
function writeJSON(file,value){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value,arrayReplacer,2)+'\n');}
function years(start){return Array.from({length:10},(_,i)=>start+i);}
function daysInYear(year){if(!Number.isInteger(year))throw Error('Missing Gregorian analysis year');return Math.round((Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000);}
function makeConfig(engine=createEngine()){
 const legacy=read('research/config/legacy-experiments.json');
 const rulesPath='outputs/V10.0/classification-rules.json',rulesBytes=fs.readFileSync(path.join(ROOT,rulesPath));
 for(const field of ['workerSha256','spatialSha256','climateBlockSha256','geometryBlockSha256'])if(legacy.source[field]!==engine.source[field])throw Error('Protected scientific source changed: '+field);
 return {
  schemaVersion:'avery-v10-focused-experiment/1.0',version:'V10.0',title:'Robustness of Monitoring Priorities under Climate and Model Uncertainty',
  declaration:{declaredUtc:new Date().toISOString(),timing:'Fixed before the new V10.0 executions; informed by already published V9.2 findings. This is not a blinded independent preregistration.'},
  mergedBaseline:BASE,source:engine.source,
  inputSummary:{path:'research/results/legacy/summary.json',sha256:sha(fs.readFileSync(path.join(ROOT,'research/results/legacy/summary.json')))},
  classificationRules:{path:rulesPath,sha256:sha(rulesBytes),role:'Prospectively declared classification/region/candidate rules; canonical rule definitions are in this separate immutable input.'},
  models:MODELS,scenarios:SCENARIOS,keys:KEYS,solar:{method:1,label:'Seasonal V2.1'},parameters:PARAMETERS,
  periods:{reference:{start:2026,end:2035,years:years(2026),validDays:3652},future:{start:2037,end:2046,years:years(2037),validDays:3652}},
  excludedBridgeYear:2036,representativeYears:[2026,2046],
  primaryCases:KEYS.map(key=>({id:'V10-P-'+key.replace('|','-'),key,model:key.split('|')[0],scenario:key.split('|')[1],method:1})),
  sensitivityCases:KEYS.flatMap(key=>[2026,2046].map(year=>({id:'V10-S-'+key.replace('|','-')+'-'+year,key,model:key.split('|')[0],scenario:key.split('|')[1],year,method:1}))),
  sensitivity:{alphas:[.10,.15,.20],betas:[.15,.20,.25],factorialThreshold:.40,thresholds:[.30,.40,.50],baselineSlot:4,parameterBitOrder:'alpha outer, beta inner; 9 bits for slots0..8',thresholdBitOrder:'threshold0.30,0.40,0.50; 3 bits'},
  aggregation:{persistence:'100 * sum authoritative qualifying target-year days / sum valid target-year days; fractional P is this percentage divided by100',pooledMean:'unrounded Float64 annual means weighted by actual target-year days',annualPSD:'population SD of10 annual persistence percentages, with equal annual weights',eventFrequency:'mean original dry-to-wet transition count per independently initialized analysis year',longest:'both maximum and arithmetic mean of original annual longest runs; never join year boundaries',legacyCheck:'Equal-year means of all5 original annual metrics reproduce the archived E1 period vectors; they remain distinct from pooled-day persistence.'},
  initialization:{initialIndex:0,warmup:'Each target year independently runs the complete preceding calendar year; warm-up excluded from metrics',normalization:'Each climate experiment retains its own fixed2021–2031/4017-day reference statistics'},
  duration:{definition:'Mean duration of analysis-year-clipped above-threshold segments. Segments=originalEvents+(firstDayWet?1:0); pool wet days/segments across independently initialized years.',firstDaySource:'actual original Float32 daily cache; annual qualifying-day count remains original Float64 classification',firstDayAmbiguityTolerance:1e-7,onAmbiguous:'Null segment count/duration for the affected face/period; never replace the original persistence or invent a first-day state',onNoSegments:'Null mean duration'},
  precision:{annualParityAbsoluteTolerance:1e-12,integerWetDayRecoveryTolerancePP:1e-9,changeSignTolerancePP:1e-9,changeSignInterpretation:'arithmetic-noise tolerance only; not a physically negligible damage threshold',grasshopperDisplayedAbsoluteTolerance:5e-7},
  ranking:{policy:S.RANK_POLICY,highAreaCutoffsPercent:[10,20,30],primaryCutoffPercent:20,correlation:'Original-area weighted Pearson correlation of the declared zero-separate area midranks; null if a rank variance is zero'},
  classification:{high:'At least5 of6 climate experiments are high in both reference and future periods',low:'At most1 of6 experiments is high in each period',intermediate:'All other positive-exposure cases',structural:'Zero imported WDR or no positive modeled mean index is unavailable structural evidence, not field-verified dryness',stability:'Classification membership, not absolute prediction accuracy. Unstable if any of the five explicitly named membership-change families is present.',families:['within-scenario3-model high membership is mixed in either period','paired SSP membership differs for a model in either period','any representative-year9-cell parameter mask is neither0 nor511','any representative-year3-threshold mask is neither0 nor7','any matched2026/reference-period or2046/future-period membership differs'],directionAgreement:'Reported separately within each SSP; does not change the monitoring-purpose stability category'},
  candidateSelection:{budget:6,quotas:{persistentExposure:2,modelValidation:2,exploratory:1,reference:1},shortfallPolicy:'Do not fill a missing purpose by silently substituting a different category',region:'Exact-coordinate welded shared-edge adjacency within monitoring category and original orientation',minimumRegionFaces:2,onePerRegion:true,minSeparationFractionOfOriginalDiagonal:.03,ordering:'Lexicographic orientation and height-band diversity, then region original area; choose actual source face center nearest area-weighted mean supplied centers',fieldVerified:false},
  expectedDesign:{primaryAnnualConfigurations:120,declaredSensitivityConfigurations:132,baselineEndpointConfigurationsReused:12,uniqueOriginalAnnualInvocations:240},
  scopeLimits:['All six model/scenario runs retain independently fixed normalizations; no cross-SSP probability or calibrated physical moisture meaning.','Parameter and wetness-threshold sensitivity is evaluated in2026/2046 only, not across all twenty primary years.','Existing Annual V1 results are supporting formulation evidence, not newly pooled Seasonal results.','No new climate scenario, moisture equation, field observation, calibrated material parameter or physical validation.'],
 };
}
function declareExperiment(){if(fs.existsSync(PROTOCOL))throw Error('V10.0 protocol already exists; do not silently rewrite the declaration');const config=makeConfig();writeJSON(PROTOCOL,config);return config;}
function validateDeclaredConfig(config){
 const same=(actual,expected,label)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Unsupported declared '+label);};
 same(config.keys,KEYS,'climate experiment set/order');same(config.parameters,PARAMETERS,'baseline response');same(config.representativeYears,[2026,2046],'representative years');
 same(config.solar,{method:1,label:'Seasonal V2.1'},'solar transfer');same(config.sensitivity.alphas,[.1,.15,.2],'wetting levels');same(config.sensitivity.betas,[.15,.2,.25],'drying levels');same(config.sensitivity.thresholds,[.3,.4,.5],'threshold levels');
 for(const [arm,start]of [['reference',2026],['future',2037]]){const p=config.periods[arm];same(p.years,years(start),arm+' years');if(p.start!==start||p.end!==start+9||p.validDays!==p.years.reduce((s,y)=>s+daysInYear(y),0))throw Error('Incomplete declared '+arm+' coverage');}
 same(config.primaryCases.map(c=>[c.key,c.method]),KEYS.map(key=>[key,1]),'primary configurations');same(config.sensitivityCases.map(c=>[c.key,c.year,c.method]),KEYS.flatMap(key=>[2026,2046].map(year=>[key,year,1])),'representative sensitivity configurations');
 same(config.ranking.highAreaCutoffsPercent,[10,20,30],'classification cutoff tests');if(config.ranking.policy!==S.RANK_POLICY)throw Error('Area ranking policy differs from declaration');
 return true;
}
function accumulator(n){return {count:0,days:0,wetDays:new Uint32Array(n),meanWeighted:new Float64Array(n),peakSum:new Float64Array(n),longestSum:new Float64Array(n),longestMax:new Float64Array(n),eventsSum:new Float64Array(n),segmentsSum:new Float64Array(n),durationAmbiguousYears:new Uint8Array(n),pMean:new Float64Array(n),pM2:new Float64Array(n),legacy:Object.fromEntries(METRICS.map(k=>[k,new Float64Array(n)]))};}
function snapshotAnnual(result,year,threshold=.4){
 if(!result.history||result.history.length!==result.days*result.mean.length)throw Error('Actual original daily cache is required for segment boundaries');
 const n=result.mean.length,wetDays=new Uint16Array(n),wetSegments=new Array(n),meanWetSpellDurationDays=new Array(n),durationAmbiguous=new Uint8Array(n);
 for(let i=0;i<n;i++){const x=S.wetSegmentSummary({persistencePercent:result.persistence[i],days:result.days,events:result.events[i],firstValue:result.history[i],threshold});wetDays[i]=x.wetDays;wetSegments[i]=x.segments;meanWetSpellDurationDays[i]=x.meanDurationDays;durationAmbiguous[i]=x.ambiguous?1:0;}
 return {year,days:result.days,meanIndex:Float64Array.from(result.mean),peakIndex:Float64Array.from(result.peak),persistencePercent:Float64Array.from(result.persistence),longestDays:Float64Array.from(result.longest),events:Float64Array.from(result.events),wetDays,wetSegments,meanWetSpellDurationDays,durationAmbiguous};
}
function accumulateYear(target,result,year,threshold=.4){
 if(result.days!==daysInYear(year))throw Error('Missing or invalid Gregorian analysis-day coverage');
 const snapshot=snapshotAnnual(result,year,threshold),n=result.mean.length;target.count++;target.days+=result.days;
 for(let i=0;i<n;i++){
  target.wetDays[i]+=snapshot.wetDays[i];target.meanWeighted[i]+=result.mean[i]*result.days;target.peakSum[i]+=result.peak[i];target.longestSum[i]+=result.longest[i];target.longestMax[i]=Math.max(target.longestMax[i],result.longest[i]);target.eventsSum[i]+=result.events[i];
  if(snapshot.durationAmbiguous[i])target.durationAmbiguousYears[i]++;else target.segmentsSum[i]+=snapshot.wetSegments[i];
  const delta=result.persistence[i]-target.pMean[i];target.pMean[i]+=delta/target.count;target.pM2[i]+=delta*(result.persistence[i]-target.pMean[i]);
  for(const metric of METRICS)target.legacy[metric][i]+=result[metric][i];
 }
 return snapshot;
}
function finalizePeriod(target,period,areas){
 if(target.count!==period.years.length||target.days!==period.validDays)throw Error('Unequal or incomplete primary temporal coverage');
 const n=areas.length,persistencePercent=new Float64Array(n),pooledMeanIndex=new Float64Array(n),meanAnnualPeakIndex=new Float64Array(n),annualPersistenceSDPP=new Float64Array(n),meanAnnualLongestDays=new Float64Array(n),eventsPerYear=new Float64Array(n),meanWetSpellDurationDays=new Array(n),wetSegments=new Array(n);
 for(let i=0;i<n;i++){persistencePercent[i]=100*target.wetDays[i]/target.days;pooledMeanIndex[i]=target.meanWeighted[i]/target.days;meanAnnualPeakIndex[i]=target.peakSum[i]/target.count;annualPersistenceSDPP[i]=Math.sqrt(Math.max(0,target.pM2[i]/target.count));meanAnnualLongestDays[i]=target.longestSum[i]/target.count;eventsPerYear[i]=target.eventsSum[i]/target.count;wetSegments[i]=target.durationAmbiguousYears[i]?null:target.segmentsSum[i];meanWetSpellDurationDays[i]=wetSegments[i]?target.wetDays[i]/wetSegments[i]:null;}
 return {start:period.start,end:period.end,years:period.years,days:target.days,persistencePercent,pooledMeanIndex,meanAnnualPeakIndex,annualPersistenceSDPP,maximumAnnualLongestDays:target.longestMax,meanAnnualLongestDays,eventsPerYear,meanWetSpellDurationDays,wetDays:target.wetDays,wetSegments,durationAmbiguousYears:target.durationAmbiguousYears,relativeRank:S.areaRanks(persistencePercent,areas)};
}
function compareArrays(actual,expected,label,tolerance=1e-12){
 if(actual.length!==expected.length)throw Error('Misaligned parity vectors '+label);let maximumAbsoluteDifference=0;
 for(let i=0;i<actual.length;i++){if(!Number.isFinite(actual[i])||!Number.isFinite(expected[i]))throw Error('Invalid parity input');maximumAbsoluteDifference=Math.max(maximumAbsoluteDifference,Math.abs(actual[i]-expected[i]));}
 if(maximumAbsoluteDifference>tolerance)throw Error(label+' exceeds established numerical tolerance: '+maximumAbsoluteDifference);
 return {label,count:actual.length,maximumAbsoluteDifference,tolerance,passed:true};
}
function finishSensitivity(annual,events,config,areas){
 const n=areas.length,aggregates=config.engine.rawWorker.aggregateSensitivity(annual),p=aggregates.persistence,baselineRanks=S.areaRanks(p.baseline,areas),minRanks=new Float64Array(n).fill(Infinity),maxRanks=new Float64Array(n).fill(-Infinity),parameterMasks={},thresholdMasks={},diagnostics={rankCorrelations:[],parameterOverlap:{},thresholdOverlap:{}};
 for(const cutoff of [10,20,30]){parameterMasks['top'+cutoff]=new Uint16Array(n);thresholdMasks['top'+cutoff]=new Uint8Array(n);diagnostics.parameterOverlap['top'+cutoff]=[];diagnostics.thresholdOverlap['top'+cutoff]=[];}
 for(let slot=0;slot<11;slot++){
  const values=annual.persistence.subarray(slot*n,(slot+1)*n),ranks=S.areaRanks(values,areas);
  diagnostics.rankCorrelations.push({slot,weightedSpearman:S.weightedSpearman(p.baseline,values,areas)});
  for(let i=0;i<n;i++)if(slot<9){minRanks[i]=Math.min(minRanks[i],ranks[i]);maxRanks[i]=Math.max(maxRanks[i],ranks[i]);}
  for(const cutoff of [10,20,30]){
   const flags=S.highMembership(ranks,cutoff),base=S.highMembership(baselineRanks,cutoff);
   if(slot<9){for(let i=0;i<n;i++)parameterMasks['top'+cutoff][i]|=flags[i]<<slot;diagnostics.parameterOverlap['top'+cutoff].push({slot,...S.overlapJaccard(base,flags,areas)});}
   const bit=slot===9?0:slot===4?1:slot===10?2:-1;
   if(bit>=0){for(let i=0;i<n;i++)thresholdMasks['top'+cutoff][i]|=flags[i]<<bit;diagnostics.thresholdOverlap['top'+cutoff].push({slot,threshold:[.3,.4,.5][bit],...S.overlapJaccard(base,flags,areas)});}
  }
 }
 return {...config.descriptor,baselinePPercent:Float64Array.from(p.baseline),minPPercent:p.minimum,maxPPercent:p.maximum,rangePP:p.range,alphaLowerDeltaPP:p.alphaLower,alphaUpperDeltaPP:p.alphaUpper,betaLowerDeltaPP:p.betaLower,betaUpperDeltaPP:p.betaUpper,interactionPP:p.interaction,thresholdLowPPercent:Float64Array.from(annual.persistence.subarray(9*n,10*n)),thresholdHighPPercent:Float64Array.from(annual.persistence.subarray(10*n,11*n)),parameterMasks,thresholdMasks,baselineRanks,minRanks,maxRanks,diagnostics,_aggregates:aggregates};
}
async function runExperiment(options={}){
 if(!fs.existsSync(PROTOCOL))throw Error('Declare and review the V10.0 configuration before execution');
 const protocolBytes=fs.readFileSync(PROTOCOL),config=JSON.parse(protocolBytes),engine=createEngine(),legacy=read('research/results/legacy/summary.json');
 if(config.schemaVersion!=='avery-v10-focused-experiment/1.0')throw Error('Unsupported V10.0 protocol');
 validateDeclaredConfig(config);
 for(const field of ['workerSha256','spatialSha256','climateBlockSha256','geometryBlockSha256'])if(config.source[field]!==engine.source[field])throw Error('Protected source differs from declared protocol');
 if(sha(fs.readFileSync(path.join(ROOT,config.inputSummary.path)))!==config.inputSummary.sha256)throw Error('Archived input summary changed');
 if(sha(fs.readFileSync(path.join(ROOT,config.classificationRules.path)))!==config.classificationRules.sha256)throw Error('Declared classification rules changed');
 for(const key of config.keys){if(!engine.climates[key]||engine.climates[key].length!==11322*5||!engine.climates[key].every(Number.isFinite))throw Error('Missing or incomplete climate data '+key);if(JSON.stringify(engine.normalization(key))!==JSON.stringify(legacy.normalization[key]))throw Error('Fixed normalization changed '+key);}
 const signature=sha(Buffer.from(JSON.stringify({protocol:sha(protocolBytes),runner:sha(fs.readFileSync(__filename)),statistics:sha(fs.readFileSync(path.join(__dirname,'statistics.cjs')))}))),cacheDir=path.join(ROOT,'../v10-experiment-cache');fs.mkdirSync(cacheDir,{recursive:true});
 const raw={schemaVersion:'avery-v10-reference-inputs/1.0',version:'V10.0',faceCount:engine.count,faceIdConvention:'Every array position is unchanged original face ID0..29467',source:{...engine.source,mergedBaseline:BASE,configurationSha256:sha(protocolBytes),runnerSha256:sha(fs.readFileSync(__filename)),statisticsSha256:sha(fs.readFileSync(path.join(__dirname,'statistics.cjs'))),legacySummarySha256:config.inputSummary.sha256},units:{persistencePercent:'percent of valid analysis days; divide by100 for P fraction',rangePP:'percentage points',mean:'dimensionless modeled moisture-response index',duration:'analysis-year-clipped days',events:'original transitions per analysis year',rank:'declared original-area relative rank0..1'},cases:[],sensitivityCases:[]};
 const reproduction={schemaVersion:'avery-v10-engine-reproduction/1.0',configurationSha256:sha(protocolBytes),checks:[],grasshopper:null,execution:{startedUtc:new Date().toISOString(),node:process.version,originalAnnualInvocations:0,reusedBaselineEndpointConfigurations:0,resumedCases:0,plannedUniqueAnnualConfigurations:240,scope:'Correctness batch; these durations are not isolated browser-performance benchmarks.'}};
 const oldHistories=read('research/results/legacy/histories.json').records;
 for(const descriptor of config.primaryCases){
  const cacheFile=path.join(cacheDir,descriptor.key.replace('|','-')+'.json.gz');
  if(options.resume&&fs.existsSync(cacheFile)){const c=JSON.parse(zlib.gunzipSync(fs.readFileSync(cacheFile)));if(c.signature===signature){raw.cases.push(c.case);raw.sensitivityCases.push(...c.sensitivity);reproduction.checks.push(...c.checks);if(c.grasshopper)reproduction.grasshopper=c.grasshopper;reproduction.execution.resumedCases++;console.log('RESUME',descriptor.key);continue;}}
  const n=engine.count,acc={reference:accumulator(n),future:accumulator(n)},singleYears={},checks=[],old=legacy.E1.cases.find(c=>c.key===descriptor.key&&c.method===1);
  if(!old)throw Error('Missing archived primary case');const bundle=readBundle(path.join(ROOT,old.vectors));let gh=null;
  for(const arm of ['reference','future'])for(const year of config.periods[arm].years){
   const result=engine.annual(descriptor.key,year,1,PARAMETERS,true);reproduction.execution.originalAnnualInvocations++;
   const snapshot=accumulateYear(acc[arm],result,year,PARAMETERS.th);
   if(config.representativeYears.includes(year)){
    singleYears[year]=snapshot;
    for(const metric of METRICS)checks.push(compareArrays(result[metric],bundle.vectors[`matched.${metric}.${year===2026?'reference':'comparison'}`],descriptor.key+' '+year+' '+metric));
    const h=oldHistories.find(c=>c.key===descriptor.key&&c.year===year&&c.method===1);if(!h)throw Error('Archived selected histories missing');let maximum=0,count=0;
    for(const [face,values]of Object.entries(h.selectedFaces))for(let d=0;d<result.days;d++){maximum=Math.max(maximum,Math.abs(values[d]-result.history[d*n+Number(face)]));count++;}
    if(maximum!==0)throw Error('Original Float32 selected histories changed');checks.push({label:descriptor.key+' '+year+' original cached histories',count,maximumAbsoluteDifference:maximum,tolerance:0,passed:true});
    if(descriptor.key==='ACCESS-CM2|ssp585'&&year===2046){const day=275,values=result.history.subarray(day*n,(day+1)*n),weighted=S.weightedMean(values,engine.areas),faceMean=Array.from(values).reduce((s,x)=>s+x,0)/n,actual={weighted,faceMean,minimum:Math.min(...values),maximum:Math.max(...values),face23308:values[23308],face3359:values[3359],face21876:values[21876],face28342:values[28342],importedPriorityMean:S.weightedMean(engine.spatial.face_data.monitoring_priority,engine.areas)},expected={weighted:.276188,faceMean:.258360,minimum:0,maximum:.466406,face23308:.344047,face3359:.344929,face21876:0,face28342:0,importedPriorityMean:37.511798};let max=0;for(const key of Object.keys(expected)){max=Math.max(max,Math.abs(actual[key]-expected[key]));if(Math.abs(actual[key]-expected[key])>5e-7)throw Error('Grasshopper reference changed '+key);}gh={configuration:{key:descriptor.key,date:'2046-10-03',method:1,...PARAMETERS},actual,expected,maximumAbsoluteResidual:max,passed:true};}
   }
   console.log('ANNUAL',descriptor.key,year,reproduction.execution.originalAnnualInvocations+'/240');
  }
  const reference=finalizePeriod(acc.reference,config.periods.reference,engine.areas),future=finalizePeriod(acc.future,config.periods.future,engine.areas);
  for(const arm of ['reference','future'])for(const metric of METRICS){const actual=Float64Array.from(acc[arm].legacy[metric],v=>v/10);checks.push(compareArrays(actual,bundle.vectors[`period.${metric}.${arm==='reference'?'reference':'comparison'}`],descriptor.key+' '+arm+' archived equal-year '+metric));}
  const case_={...descriptor,parameters:PARAMETERS,normalization:engine.normalization(descriptor.key),reference,future,singleYears,legacyPooledDifference:{referenceMaxAbsPP:Math.max(...reference.persistencePercent.map((x,i)=>Math.abs(x-bundle.vectors['period.persistence.reference'][i]))),futureMaxAbsPP:Math.max(...future.persistencePercent.map((x,i)=>Math.abs(x-bundle.vectors['period.persistence.comparison'][i])))}};
  const sensitivity=[];
  for(const year of config.representativeYears){
   const descriptorS=config.sensitivityCases.find(c=>c.key===descriptor.key&&c.year===year),annual=Object.fromEntries(['mean','persistence','longest','peak'].map(k=>[k,new Float64Array(11*n)])),events=new Uint16Array(11*n),experiments=[...[.1,.15,.2].flatMap(a=>[.15,.2,.25].map(b=>({a,b,th:.4}))),{a:.15,b:.2,th:.3},{a:.15,b:.2,th:.5}];
   for(let slot=0;slot<11;slot++){
    const r=slot===4?{mean:singleYears[year].meanIndex,persistence:singleYears[year].persistencePercent,longest:singleYears[year].longestDays,peak:singleYears[year].peakIndex,events:singleYears[year].events}:engine.annual(descriptor.key,year,1,experiments[slot],false);
    if(slot===4)reproduction.execution.reusedBaselineEndpointConfigurations++;else reproduction.execution.originalAnnualInvocations++;
    for(const metric of Object.keys(annual))annual[metric].set(r[metric],slot*n);events.set(r.events,slot*n);
   }
   const result=finishSensitivity(annual,events,{engine,descriptor:descriptorS},engine.areas),oldS=legacy.E4.cases.find(c=>c.key===descriptor.key&&c.method===1&&c.year===year),oldBundle=readBundle(path.join(ROOT,oldS.vectors));
   for(const metric of ['mean','persistence'])for(const field of ['baseline','alphaLower','alphaUpper','betaLower','betaUpper','range','interaction','thresholdLower','thresholdUpper'])checks.push(compareArrays(result._aggregates[metric][field],oldBundle.vectors[metric+'.'+field],descriptor.key+' '+year+' '+metric+'.'+field));
   for(let slot=0;slot<11;slot++){for(const metric of ['mean','persistence','longest','peak']){const mean=S.weightedMean(annual[metric].subarray(slot*n,(slot+1)*n),engine.areas);if(Math.abs(mean-oldS.factorial[slot][metric])>1e-12)throw Error('Archived factorial building mean changed');}if(Math.abs(S.weightedMean(events.subarray(slot*n,(slot+1)*n),engine.areas)-oldS.factorial[slot].events)>1e-12)throw Error('Archived event frequency changed');}
   delete result._aggregates;sensitivity.push(result);console.log('SENSITIVITY',descriptor.key,year);
  }
  raw.cases.push(case_);raw.sensitivityCases.push(...sensitivity);reproduction.checks.push(...checks);if(gh)reproduction.grasshopper=gh;
  const checkpoint=JSON.stringify({signature,case:case_,sensitivity,checks,grasshopper:gh},arrayReplacer);fs.writeFileSync(cacheFile,zlib.gzipSync(Buffer.from(checkpoint),{level:9,mtime:0}));engine.rawWorker.clearAnnualCache();
 }
 if(raw.cases.length!==6||raw.sensitivityCases.length!==12||!reproduction.grasshopper?.passed)throw Error('Incomplete focused experiment');
 if(!options.resume&&(reproduction.execution.originalAnnualInvocations!==240||reproduction.execution.reusedBaselineEndpointConfigurations!==12))throw Error('Declared reduced experiment call count changed');
 reproduction.execution.finishedUtc=new Date().toISOString();reproduction.passed=true;
 const text=JSON.stringify(raw,arrayReplacer)+'\n',compressed=zlib.gzipSync(Buffer.from(text),{level:9,mtime:0});fs.writeFileSync(path.join(OUT,'reference-inputs.json.gz'),compressed);
 reproduction.rawArtifact={path:'outputs/V10.0/reference-inputs.json.gz',bytes:compressed.length,sha256:sha(compressed),uncompressedBytes:Buffer.byteLength(text)};writeJSON(path.join(OUT,'engine-reproduction.json'),reproduction);
 console.log('COMPLETE',JSON.stringify({annualInvocations:reproduction.execution.originalAnnualInvocations,reusedEndpoints:reproduction.execution.reusedBaselineEndpointConfigurations,resumedCases:reproduction.execution.resumedCases,parityChecks:reproduction.checks.length,artifactBytes:compressed.length}));return {raw,reproduction};
}
if(require.main===module){if(process.argv.includes('--declare')){declareExperiment();console.log('DECLARED',path.relative(ROOT,PROTOCOL));}else if(process.argv.includes('--run'))runExperiment({resume:process.argv.includes('--resume')}).catch(e=>{console.error(e);process.exitCode=1;});else console.log('Declare: node tools/v10/experiment.cjs --declare\nExecute after baseline validation: node tools/v10/experiment.cjs --run [--resume]');}
module.exports={makeConfig,declareExperiment,validateDeclaredConfig,daysInYear,accumulator,snapshotAnnual,accumulateYear,finalizePeriod,finishSensitivity,compareArrays,runExperiment};

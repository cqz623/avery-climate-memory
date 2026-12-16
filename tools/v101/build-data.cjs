#!/usr/bin/env node
'use strict';
// V10.1 interaction support only: frozen classification replay and 21 primary
// annual replays through the exact original worker. Never writes a V10.0 file.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {createEngine}=require('../research/engine.cjs');
const A=require('../v10/analysis.cjs');
const ROOT=path.resolve(__dirname,'../..'),OUT=path.join(ROOT,'outputs/V10.1');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const SOURCE='outputs/V10.0/reference-inputs.json.gz';
const PINNED={raw:'52cf423788d67bc96bbeb72122c37b71773e91ecd14a61118270f6aa86e4a35b',protocol:'2bd7fcb66abeaed69db3d543c3b3dd4fa169b15be13d455bff41a6d0324f5953',rules:'a31ae679acfecde61b4d0b0be44e3cf167a2a549f54f6c724d4149de1e9ba152'};
const CONFIG={key:'ACCESS-CM2|ssp585',model:'ACCESS-CM2',scenario:'ssp585',method:1,solarLabel:'Seasonal V2.1',a:.15,b:.20,th:.40};
const TYPES={Float64:{width:8,write:'writeDoubleLE'},Uint32:{width:4,write:'writeUInt32LE'},Uint16:{width:2,write:'writeUInt16LE'},Uint8:{width:1,write:'writeUInt8'},Int8:{width:1,write:'writeInt8'}};
function json(file,value){const p=path.join(OUT,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(value,null,2)+'\n');}
function columnsBinary(file,fields){
 let size=0;const descriptors={};
 for(const[name,source]of Object.entries(fields)){
  const type=source.type||'Float64',t=TYPES[type];if(!t)throw Error('Unsupported binary type');
  size=Math.ceil(size/8)*8;descriptors[name]={type,offset:size,length:source.values.length};size+=source.values.length*t.width;
 }
 const buffer=Buffer.alloc(size);
 for(const[name,source]of Object.entries(fields)){const d=descriptors[name],t=TYPES[d.type];for(let i=0;i<d.length;i++){const value=source.values[i];if(!Number.isFinite(value))throw Error('Nonfinite interaction evidence '+name);if(d.type!=='Float64'&&(!Number.isInteger(value)||value< (d.type==='Int8'?-128:0)||value>(d.type==='Int8'?127:2**(8*t.width)-1)))throw Error('Invalid integer evidence '+name);buffer[t.write](value,d.offset+i*t.width);}}
 const p=path.join(OUT,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,buffer);return{path:file,bytes:buffer.length,sha256:sha(buffer),endianness:'little',fields:descriptors};
}
function equalVectors(actual,expected,label){
 if(actual.length!==expected.length)throw Error('Misaligned '+label);let maximum=0;
 for(let i=0;i<actual.length;i++)maximum=Math.max(maximum,Math.abs(actual[i]-expected[i]));
 if(maximum!==0)throw Error('Original numerical result changed '+label+' max='+maximum);
 return{label,values:actual.length,maximumAbsoluteDifference:maximum,passed:true};
}
function nicePositiveMax(value){if(!Number.isFinite(value)||value<0)throw Error('Invalid range');if(value===0)return 1;const magnitude=10**Math.floor(Math.log10(value)),scaled=value/magnitude;return (scaled<=1?1:scaled<=2?2:scaled<=5?5:10)*magnitude;}
function buildData(options={}){
 fs.mkdirSync(OUT,{recursive:true});
 const rawBytes=fs.readFileSync(path.join(ROOT,SOURCE)),protocolBytes=fs.readFileSync(path.join(ROOT,'outputs/V10.0/experiment-configurations.json')),rulesBytes=fs.readFileSync(path.join(ROOT,'outputs/V10.0/classification-rules.json'));
 if(sha(rawBytes)!==PINNED.raw||sha(protocolBytes)!==PINNED.protocol||sha(rulesBytes)!==PINNED.rules)throw Error('A sealed V10.0 experiment input changed');
 const protocol=JSON.parse(protocolBytes),raw=JSON.parse(zlib.gunzipSync(rawBytes)),spatial=read('avery_spatial_data.json'),ctx=A.prepare(raw,spatial),primary=ctx.cases.find(c=>c.key===CONFIG.key),baseline=read('outputs/V10.0/experiment-summary.json'),v10Manifest=read('outputs/V10.0/explorer-manifest.json');
 const checks=[],all=Object.fromEntries([10,20,30].map(cutoff=>[cutoff,A.classify(ctx,cutoff)])),regions=Object.fromEntries([10,20,30].map(cutoff=>[cutoff,A.makeRegions(ctx,all[cutoff])])),fields={};
 const v10MapBytes=fs.readFileSync(path.join(ROOT,'outputs/V10.0',v10Manifest.mapData.path));
 const decode=name=>{const d=v10Manifest.mapData.fields[name];return d.type==='Uint8'?Uint8Array.from(v10MapBytes.subarray(d.offset,d.offset+d.length)):new Float64Array(v10MapBytes.buffer.slice(v10MapBytes.byteOffset+d.offset,v10MapBytes.byteOffset+d.offset+d.length*8));};
 for(const[name,value]of [['monitoringCategory',all[20].category],['classificationFlags',all[20].stabilityFlags],['referenceHighCount',all[20].referenceHighCount],['futureHighCount',all[20].futureHighCount],['bothHighCount',all[20].bothHighCount]])checks.push(equalVectors(value,decode(name),'frozen V10 map '+name));
 const summaries={};
 for(const cutoff of[10,20,30]){
  const c=all[cutoff],r=regions[cutoff],prefix='cut'+cutoff;
  const values={Category:c.category,Flags:c.stabilityFlags,ReferenceHighCount:c.referenceHighCount,FutureHighCount:c.futureHighCount,BothHighCount:c.bothHighCount,
   ReferenceMembershipMask:Uint8Array.from({length:ctx.n},(_,i)=>c.membership.reduce((v,m,k)=>v+(m.reference[i]?2**k:0),0)),FutureMembershipMask:Uint8Array.from({length:ctx.n},(_,i)=>c.membership.reduce((v,m,k)=>v+(m.future[i]?2**k:0),0)),
   ChangedFromReference:Uint8Array.from(c.category,(value,i)=>value!==all[20].category[i]?1:0),RegionEligible:Uint8Array.from(r.regionIndex,index=>r.regions[index].eligible?1:0)};
  for(const[name,values_]of Object.entries(values))fields[prefix+name]={type:'Uint8',values:values_};
  summaries[cutoff]={cutoffPercent:cutoff,...c.summary,transitions:A.classTransitions(all[20].category,c.category,ctx.areas),regions:r.regions.length,eligibleRegions:r.regions.filter(r=>r.eligible).length};
  const frozen=baseline.boundarySensitivity.find(r=>r.cutoffPercent===cutoff);
  if(JSON.stringify(c.summary.categories)!==JSON.stringify(frozen.categories)||JSON.stringify(c.summary.components)!==JSON.stringify(frozen.components))throw Error('Archived cutoff summary differs '+cutoff);
  checks.push({label:'Frozen V10 top'+cutoff+' category/flag area summaries',passed:true});
 }
 const candidatePlan=read('outputs/V10.0/monitoring-plan.json');
 const candidateStability=candidatePlan.candidates.map(candidate=>({faceId:candidate.faceId,candidateId:candidate.candidateId,referencePurpose:candidate.monitoringPurpose,referenceRegionId:candidate.regionId,fieldVerified:false,boundaries:[10,20,30].map(cutoff=>{const r=regions[cutoff].regions[regions[cutoff].regionIndex[candidate.faceId]],category=all[cutoff].category[candidate.faceId];return{cutoff,category,purpose:A.CATEGORY[category].label,eligible:r.eligible,regionId:r.id,regionFaceCount:r.faceCount,retainsReferencePurpose:category===candidate.category};})}));
 const classificationData=columnsBinary('classification-data.bin',fields);
 const access245=ctx.cases.find(c=>c.key==='ACCESS-CM2|ssp245');
 const newUncertainty={pairedScenarioFutureDifferencePP:Float64Array.from(primary.future.persistencePercent,(v,i)=>v-access245.future.persistencePercent[i]),referenceEndpointMinusPoolPP:Float64Array.from(primary.singleYears[2026].persistencePercent,(v,i)=>v-primary.reference.persistencePercent[i]),futureEndpointMinusPoolPP:Float64Array.from(primary.singleYears[2046].persistencePercent,(v,i)=>v-primary.future.persistencePercent[i])};
 const uncertaintyData=columnsBinary('uncertainty-data.bin',Object.fromEntries(Object.entries(newUncertainty).map(([name,values])=>[name,{values}])));
 const diverging=['#416e99','#fbfaf7','#b95543'],maxAbs=v=>v.reduce((m,x)=>Math.max(m,Math.abs(x)),0),specs=[
  {field:'pairedScenarioFutureDifferencePP',label:'Paired scenarios: SSP5-8.5 minus SSP2-4.5',min:-nicePositiveMax(maxAbs(newUncertainty.pairedScenarioFutureDifferencePP)),max:nicePositiveMax(maxAbs(newUncertainty.pairedScenarioFutureDifferencePP)),units:'pp',palette:diverging,scope:'ACCESS-CM2 future2037–2046 pooled persistence; identical Seasonal V2.1/α0.15/β0.20/θ0.40. Own-experiment fixed normalization; not an isolated emissions effect.'},
  ...[['referenceEndpointMinusPoolPP','2026 minus reference pooled persistence','2026 compared with2026–2035'],['futureEndpointMinusPoolPP','2046 minus future pooled persistence','2046 compared with2037–2046']].map(([field,label,period])=>({field,label,min:-nicePositiveMax(maxAbs(newUncertainty[field])),max:nicePositiveMax(maxAbs(newUncertainty[field])),units:'pp',palette:diverging,scope:CONFIG.key+' / '+period+'; Seasonal V2.1/α0.15/β0.20/θ0.40. Individual-year sample minus its corresponding pooled window.'})),
 ];
 const engine=createEngine();for(const key of['workerSha256','spatialSha256','climateBlockSha256','geometryBlockSha256'])if(engine.source[key]!==protocol.source[key])throw Error('Original engine source differs '+key);
 const annual=[],yearMetadata=[];let invocations=0;
 for(let year=2026;year<=2046;year++){
  const result=engine.annual(CONFIG.key,year,1,{a:CONFIG.a,b:CONFIG.b,th:CONFIG.th},false);invocations++;
  const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;if(result.days!==days)throw Error('Invalid original Gregorian coverage');
  const wetDays=Uint16Array.from(result.persistence,p=>Math.round(p*days/100));for(let i=0;i<ctx.n;i++)if(Math.abs(wetDays[i]/days*100-result.persistence[i])>1e-9)throw Error('Noninteger annual wet-day recovery');
  const r={year,days,persistencePercent:Float64Array.from(result.persistence),meanIndex:Float64Array.from(result.mean),peakIndex:Float64Array.from(result.peak),wetDays,longestDays:Uint16Array.from(result.longest),events:Uint16Array.from(result.events)};annual.push(r);yearMetadata.push({year,days,scope:year<=2035?'reference':year>=2037?'future':'bridge',source:'V10.1 supporting replay through the unchanged original worker',includedInPooledWindow:year!==2036});
  const old=read('research/results/legacy/summary.json').E1.yearly.find(c=>c.key===CONFIG.key&&c.method===1&&c.year===year);if(!old||old.days!==days)throw Error('Archived annual building metadata unavailable');
  for(const[name,source]of[['mean','meanIndex'],['peak','peakIndex'],['persistence','persistencePercent'],['longest','longestDays'],['events','events']]){let sum=0;for(let i=0;i<ctx.n;i++)sum+=r[source][i]*ctx.areas[i];const value=sum/ctx.totalArea;if(value!==old[name])throw Error('Archived annual building result changed '+year+' '+name);}
  if(year===2026||year===2046){const old=primary.singleYears[year];for(const field of['meanIndex','peakIndex','persistencePercent','wetDays','longestDays','events'])checks.push(equalVectors(r[field],old[field],'Frozen V10 endpoint '+year+' '+field));}
  console.log('V10.1 primary annual support',year,invocations+'/21');
 }
 for(const arm of['reference','future']){
  const list=annual.filter(r=>arm==='reference'?r.year<=2035:r.year>=2037),days=list.reduce((sum,r)=>sum+r.days,0),persistence=new Float64Array(ctx.n),mean=new Float64Array(ctx.n),peak=new Float64Array(ctx.n),longestMax=new Uint16Array(ctx.n),longestMean=new Float64Array(ctx.n),events=new Float64Array(ctx.n);
  if(list.length!==10||days!==3652)throw Error('Incomplete pooled support coverage');
  for(let i=0;i<ctx.n;i++){let wet=0;for(const r of list){wet+=r.wetDays[i];mean[i]+=r.meanIndex[i]*r.days;peak[i]+=r.peakIndex[i];longestMax[i]=Math.max(longestMax[i],r.longestDays[i]);longestMean[i]+=r.longestDays[i];events[i]+=r.events[i];}persistence[i]=100*wet/days;mean[i]/=days;peak[i]/=10;longestMean[i]/=10;events[i]/=10;}
  for(const[actual,expected,name]of[[persistence,primary[arm].persistencePercent,'persistencePercent'],[mean,primary[arm].pooledMeanIndex,'meanIndex'],[peak,primary[arm].meanAnnualPeakIndex,'meanAnnualPeak'],[longestMax,primary[arm].maximumAnnualLongestDays,'maximumAnnualLongest'],[longestMean,primary[arm].meanAnnualLongestDays,'meanAnnualLongest'],[events,primary[arm].eventsPerYear,'eventsPerYear']])checks.push(equalVectors(actual,expected,'Frozen V10 '+arm+' pooled '+name));
 }
 const chunks=[],chunkSize=512;
 for(let start=0;start<ctx.n;start+=chunkSize){const count=Math.min(chunkSize,ctx.n-start),f={};for(const r of annual)for(const field of['persistencePercent','meanIndex','peakIndex','wetDays','longestDays','events'])f['y'+r.year+'_'+field]={values:r[field].slice(start,start+count),type:['wetDays','longestDays','events'].includes(field)?'Uint16':'Float64'};for(const year of[2026,2046]){const sensitivity=ctx.sensitivity.find(c=>c.key===CONFIG.key&&c.year===year);f['threshold'+year+'LowPersistencePercent']={values:sensitivity.thresholdLowPPercent.slice(start,start+count)};f['threshold'+year+'HighPersistencePercent']={values:sensitivity.thresholdHighPPercent.slice(start,start+count)};}chunks.push({startFace:start,count,...columnsBinary('annual/'+String(start).padStart(5,'0')+'.bin',f)});}
 const source={baselineCommit:'4c2d418be4e1c9999d91ebd18de61ef77be2c95d',v10ProtocolId:A.RULES.protocolId,rawArtifact:{path:'../V10.0/reference-inputs.json.gz',sha256:PINNED.raw},protocolSha256:PINNED.protocol,classificationRulesSha256:PINNED.rules,classificationImplementationSha256:sha(fs.readFileSync(path.join(ROOT,'tools/v10/analysis.cjs'))),engine:engine.source,builderSha256:sha(fs.readFileSync(__filename))};
 const manifest={schemaVersion:'avery-v101-interaction/1.0',version:'V10.1',faceCount:ctx.n,faceIdConvention:'Array index equals original zero-based face ID0..29467',referenceManifestPath:'../V10.0/explorer-manifest.json',source,configuration:CONFIG,years:yearMetadata,categories:v10Manifest.categories,caseOrder:ctx.cases.map((c,index)=>({index,key:c.key,model:c.model,scenario:c.scenario})),classification:{data:classificationData,cutoffs:[10,20,30],referenceCutoff:20,summaries,candidateStability,ruleScope:'Exact frozen V10.0 classification and connected-region eligibility. Alternate previews do not select, remove or relocate the six reference candidates.'},uncertainty:{data:uncertaintyData,specs,reusedV10Fields:['modelDirectionCode','modelSpreadPP','scenarioSpanPP','parameterRangePP','temporalSDPP','thresholdRangePP'],membershipFlags:{models:1,scenarios:2,parameters:4,temporal:8,threshold:16}},annual:{chunkSize,chunks,metrics:{persistencePercent:'Full-precision original annual qualifying-day percentage, θ0.40',meanIndex:'Full-precision original annual mean modeled response index',peakIndex:'Full-precision original annual maximum modeled response index',wetDays:'Authoritative original qualifying days; recovered exactly from annual percentage',longestDays:'Original longest annual above-threshold run',events:'Original dry-to-wet transitions; initially wet day is excluded'},normalization:'Independently fixed2021–2031 statistics for ACCESS-CM2/ssp585; full preceding-year warm-up; no cross-year joining',scope:'21supporting primary-reference annual replays including2036, which is not in either pooled V10window'},limitations:['No V10reference output is rewritten','Annual face arrays were not archived for all years; these support replays reproduce old building/year outputs and old endpoint/pool vectors','Classification-boundary previews use only the three actual declared cutoffs; no categorical interpolation','Daily histories remain actual original Float32 display-cache values on demand; annual metrics retain original full precision','Archived threshold experiments cover2026/2046 only; no full-period θ0.30/0.50 result is implied','No field/material calibration or physical significance threshold introduced']};
 json('interaction-manifest.json',manifest);json('supporting-replay-validation.json',{schemaVersion:'avery-v101-supporting-replay/1.0',configuration:CONFIG,originalAnnualInvocations:invocations,yearCount:annual.length,bridgeYear2036:{days:366,includedInReferencePool:false,includedInFuturePool:false},checks,archiveAnnualBuildingChecks:21*5,maximumAbsoluteDifference:0,passed:true});
 fs.writeFileSync(path.join(OUT,'.gitattributes'),'*.bin binary\n');
 console.log(JSON.stringify({faceCount:ctx.n,classificationBytes:classificationData.bytes,uncertaintyBytes:uncertaintyData.bytes,annualChunks:chunks.length,annualBytes:chunks.reduce((sum,d)=>sum+d.bytes,0),checks:checks.length,passed:true}));return{manifest,checks};
}
if(require.main===module)buildData();module.exports={buildData,columnsBinary,equalVectors,nicePositiveMax,PINNED,CONFIG};

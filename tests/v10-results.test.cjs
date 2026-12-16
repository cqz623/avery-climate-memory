'use strict';
// Delivery-contract tests against executed evidence. No simulation is run here.
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const A=require('../tools/v10/analysis.cjs');
const {block}=require('../tools/research/engine.cjs');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'outputs/V10.0');
const BASE='https://example.test/avery-climate-memory/index.html';
const PIN={
 baseline:'88fa3ff9e876c3fa76339b12844d4dc0fbfc733a',
 protocol:'2bd7fcb66abeaed69db3d543c3b3dd4fa169b15be13d455bff41a6d0324f5953',
 rules:'a31ae679acfecde61b4d0b0be44e3cf167a2a549f54f6c724d4149de1e9ba152',
 raw:'52cf423788d67bc96bbeb72122c37b71773e91ecd14a61118270f6aa86e4a35b',
};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=file=>JSON.parse(fs.readFileSync(path.join(OUT,file),'utf8'));
const arrayBuffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const freshLoader=()=>{delete require.cache[require.resolve('../explorer-data.js')];return require('../explorer-data.js');};
const near=(actual,expected,label)=>assert.ok(Math.abs(actual-expected)<=1e-11*Math.max(1,Math.abs(expected)),`${label}: ${actual} != ${expected}`);
let manifest,raw,spatial,summary,regions,plan,maps,expectedMaps,details,ctx,classification;

before(()=>{
 manifest=read('explorer-manifest.json');raw=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(OUT,'reference-inputs.json.gz'))));
 spatial=JSON.parse(fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'),'utf8'));summary=read('experiment-summary.json');
 regions=read('monitoring-regions.json').regions;plan=read('monitoring-plan.json');
 const loader=freshLoader(),mapBytes=fs.readFileSync(path.join(OUT,manifest.mapData.path));maps=loader.decodeBinary(arrayBuffer(mapBytes),manifest.mapData.fields);
 ctx=A.prepare(raw,spatial);classification=A.classify(ctx,20);
 const primary=raw.cases.find(c=>c.key==='ACCESS-CM2|ssp585'),s=raw.sensitivityCases.find(c=>c.key===primary.key&&c.year===2046);
 const difference=primary.future.persistencePercent.map((v,i)=>v-primary.reference.persistencePercent[i]);
 const selected=raw.cases.filter(c=>c.scenario==='ssp585');
 const signs=i=>selected.map(c=>{const d=c.future.persistencePercent[i]-c.reference.persistencePercent[i];return d>1e-9?1:d< -1e-9?-1:0;});
 const n=raw.faceCount,from=fn=>Float64Array.from({length:n},(_,i)=>fn(i));
 expectedMaps={
  monitoringCategory:classification.category,regionIndex:null,classificationFlags:classification.stabilityFlags,
  referencePersistencePercent:primary.reference.persistencePercent,futurePersistencePercent:primary.future.persistencePercent,persistenceDifferencePP:difference,
  referenceRelativeRank:primary.reference.relativeRank,futureRelativeRank:primary.future.relativeRank,
  referenceHighCount:classification.referenceHighCount,futureHighCount:classification.futureHighCount,bothHighCount:classification.bothHighCount,
  modelSpreadPP:from(i=>{const v=selected.map(c=>c.future.persistencePercent[i]-c.reference.persistencePercent[i]),mean=v.reduce((a,b)=>a+b,0)/v.length;return Math.sqrt(v.reduce((sum,x)=>sum+(x-mean)**2,0)/v.length);}),
  modelDirectionCode:from(i=>{const s=signs(i);return s.every(v=>v===s[0])?s[0]:2;}),
  scenarioSpanPP:from(i=>Math.max(...A.MODELS.map(model=>Math.abs(raw.cases.find(c=>c.key===model+'|ssp585').future.persistencePercent[i]-raw.cases.find(c=>c.key===model+'|ssp245').future.persistencePercent[i])))),
  parameterRangePP:s.rangePP,temporalSDPP:primary.future.annualPersistenceSDPP,
  thresholdRangePP:from(i=>Math.max(s.thresholdLowPPercent[i],s.baselinePPercent[i],s.thresholdHighPPercent[i])-Math.min(s.thresholdLowPPercent[i],s.baselinePPercent[i],s.thresholdHighPPercent[i])),
 };
 const regionIndex=new Uint32Array(n);for(const r of regions)for(const id of r.faces)regionIndex[id]=r.index;expectedMaps.regionIndex=regionIndex;
 details={
  referenceMeanIndex:primary.reference.pooledMeanIndex,futureMeanIndex:primary.future.pooledMeanIndex,
  referenceAnnualPersistenceSDPP:primary.reference.annualPersistenceSDPP,
  referenceEventsPerYear:primary.reference.eventsPerYear,futureEventsPerYear:primary.future.eventsPerYear,
  referenceMaxLongestDays:primary.reference.maximumAnnualLongestDays,futureMaxLongestDays:primary.future.maximumAnnualLongestDays,
  referenceMeanAnnualLongestDays:primary.reference.meanAnnualLongestDays,futureMeanAnnualLongestDays:primary.future.meanAnnualLongestDays,
  referenceMeanWetSpellDurationDays:primary.reference.meanWetSpellDurationDays,futureMeanWetSpellDurationDays:primary.future.meanWetSpellDurationDays,
  referenceWetDays:primary.reference.wetDays,futureWetDays:primary.future.wetDays,
  referenceWetSpells:primary.reference.wetSegments,futureWetSpells:primary.future.wetSegments,
  referenceDurationAmbiguousYears:primary.reference.durationAmbiguousYears,futureDurationAmbiguousYears:primary.future.durationAmbiguousYears,
  parameterMinPPercent:s.minPPercent,parameterMaxPPercent:s.maxPPercent,
  alphaLowerDeltaPP:s.alphaLowerDeltaPP,alphaUpperDeltaPP:s.alphaUpperDeltaPP,betaLowerDeltaPP:s.betaLowerDeltaPP,betaUpperDeltaPP:s.betaUpperDeltaPP,
  parameterMinimumRank:s.minRanks,parameterMaximumRank:s.maxRanks,parameterBaselineRank:s.baselineRanks,
  thresholdLowPPercent:s.thresholdLowPPercent,thresholdHighPPercent:s.thresholdHighPPercent,
  modelIncreasingCount:from(i=>signs(i).filter(v=>v===1).length),modelDecreasingCount:from(i=>signs(i).filter(v=>v===-1).length),modelUnchangedCount:from(i=>signs(i).filter(v=>v===0).length),
  representativeReferencePPercent:primary.singleYears['2026'].persistencePercent,representativeFuturePPercent:primary.singleYears['2046'].persistencePercent,
 };
 manifest.faceData.cases.forEach(c=>{const r=raw.cases.find(r=>r.key===c.key);assert.ok(r);details['case'+c.index+'_referenceP']=r.reference.persistencePercent;details['case'+c.index+'_futureP']=r.future.persistencePercent;details['case'+c.index+'_differencePP']=r.future.persistencePercent.map((v,i)=>v-r.reference.persistencePercent[i]);});
});

// Parse RFC4180 quotes/newlines without converting blank nullable cells to zero.
function csv(file){
 const text=fs.readFileSync(path.join(OUT,file),'utf8'),rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(c===','&&!quoted){row.push(cell);cell='';}
  else if((c==='\r'||c==='\n')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}
  else cell+=c;
 }
 assert.equal(quoted,false,'Unterminated CSV quote');if(cell.length||row.length){row.push(cell);rows.push(row);}
 const headers=rows.shift();for(const row of rows)assert.equal(row.length,headers.length,file+' column count');
 return {headers,rows,index:Object.fromEntries(headers.map((h,i)=>[h,i]))};
}
function checkNumericCsv(row,index,name,expected){
 assert.ok(Object.hasOwn(index,name),'Missing column '+name);
 if(expected===null)assert.equal(row[index[name]],'',name+' nullable cell');
 else{assert.notEqual(row[index[name]],'',name+' required cell');assert.equal(Number(row[index[name]]),expected,name+' full-precision roundtrip');}
}
async function served(callback,{editManifest,editResource,missing}={}){
 const oldFetch=globalThis.fetch,requests=[],local=structuredClone(manifest),payloads=new Map();
 const descriptorList=[local.mapData,local.regions,local.plan,...local.faceData.chunks];
 if(editResource){for(const descriptor of descriptorList){const bytes=fs.readFileSync(path.join(OUT,descriptor.path)),replacement=editResource(descriptor.path,bytes,local);if(replacement){payloads.set(descriptor.path,replacement);descriptor.bytes=replacement.length;descriptor.sha256=sha(replacement);}}}
 if(editManifest)editManifest(local);
 globalThis.fetch=async input=>{
  const url=new URL(String(input));requests.push(url.href);assert.equal(url.origin,'https://example.test');assert.ok(url.pathname.startsWith('/avery-climate-memory/outputs/V10.0/'),'Repository-subpath URL retained');
  const name=decodeURIComponent(url.pathname.split('/outputs/V10.0/')[1]);
  if(missing===name)return {ok:false,status:404};
  if(name==='explorer-manifest.json')return {ok:true,json:async()=>structuredClone(local)};
  const bytes=payloads.get(name)||fs.readFileSync(path.join(OUT,name));return {ok:true,arrayBuffer:async()=>arrayBuffer(bytes)};
 };
 try{return await callback(freshLoader(),requests,local);}finally{globalThis.fetch=oldFetch;}
}

test('serialized reference artifacts retain frozen protocol, scientific sources and exact face identity',()=>{
 assert.equal(manifest.faceCount,29468);assert.equal(raw.faceCount,29468);assert.equal(spatial.metadata.face_count,29468);
 assert.equal(manifest.protocolId,'V10-MONITORING-ROBUSTNESS-1');assert.equal(manifest.protocolId,plan.protocolId);assert.equal(manifest.protocolId,read('monitoring-regions.json').protocolId);
 assert.equal(manifest.baselineCommit,PIN.baseline);assert.equal(sha(fs.readFileSync(path.join(OUT,'experiment-configurations.json'))),PIN.protocol);assert.equal(sha(fs.readFileSync(path.join(OUT,'classification-rules.json'))),PIN.rules);assert.equal(sha(fs.readFileSync(path.join(OUT,'reference-inputs.json.gz'))),PIN.raw);
 assert.equal(manifest.source.protocolSha256,PIN.protocol);assert.equal(manifest.source.classificationRulesSha256,PIN.rules);assert.equal(manifest.source.rawArtifact.sha256,PIN.raw);
 for(const [field,file]of[['runnerSha256','tools/v10/experiment.cjs'],['statisticsSha256','tools/v10/statistics.cjs'],['analysisSha256','tools/v10/analysis.cjs'],['spatialSha256','avery_spatial_data.json']])assert.equal(manifest.source[field],sha(fs.readFileSync(path.join(ROOT,file))),field);
 const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');for(const[field,id]of[['workerSha256','workerCode'],['climateBlockSha256','climateData'],['geometryBlockSha256','geomData']])assert.equal(sha(block(html,id)),manifest.source[field],field);
 const climates=JSON.parse(block(html,'climateData'));assert.equal(Object.keys(climates).length,6);for(const[key,base64]of Object.entries(climates))assert.equal(sha(Buffer.from(base64,'base64')),manifest.source.datasetChecksums[key]);
 for(const descriptor of[manifest.mapData,manifest.regions,manifest.plan,...manifest.faceData.chunks]){const b=fs.readFileSync(path.join(OUT,descriptor.path));assert.equal(b.length,descriptor.bytes);assert.equal(sha(b),descriptor.sha256);}
 assert.deepEqual(manifest.periods.reference.years,Array.from({length:10},(_,i)=>2026+i));assert.deepEqual(manifest.periods.future.years,Array.from({length:10},(_,i)=>2037+i));assert.equal(manifest.periods.reference.validDays,3652);assert.equal(manifest.periods.future.validDays,3652);
});

test('all map fields preserve every original face and full-precision numerical evidence',()=>{
 assert.deepEqual(Object.keys(maps).sort(),Object.keys(expectedMaps).sort());
 for(const[field,expected]of Object.entries(expectedMaps)){assert.equal(maps[field].length,29468);for(let i=0;i<29468;i++)assert.equal(maps[field][i],expected[i],field+' original face '+i);}
 for(const field of['referencePersistencePercent','futurePersistencePercent','persistenceDifferencePP','parameterRangePP','modelSpreadPP'])assert.equal(manifest.mapData.fields[field].type,'Float64');
 assert.ok(maps.referencePersistencePercent.some(v=>v!==Math.fround(v)),'Reference evidence is not quantized to displayed Float32 history');
});

test('all 58 face chunks retain 29468 aligned IDs, nullable durations and complete full-precision details',()=>{
 const loader=freshLoader(),seen=new Uint8Array(29468),nullableFields=new Set(['referenceMeanWetSpellDurationDays','futureMeanWetSpellDurationDays','referenceWetSpells','futureWetSpells']);let next=0,nullCount=0;
 assert.equal(manifest.faceData.chunkSize,512);assert.equal(manifest.faceData.chunks.length,58);
 for(const descriptor of manifest.faceData.chunks){
  assert.equal(descriptor.startFace,next);assert.equal(descriptor.count,Math.min(512,29468-next));assert.equal(descriptor.endianness,'little');
  const bytes=fs.readFileSync(path.join(OUT,descriptor.path)),decoded=loader.decodeBinary(arrayBuffer(bytes),descriptor.fields);assert.deepEqual(Object.keys(decoded).sort(),Object.keys(details).sort());
  for(const[field,values]of Object.entries(decoded)){
   const spec=descriptor.fields[field];assert.equal(spec.type,'Float64');assert.equal(spec.length,descriptor.count);assert.equal(spec.nullable,nullableFields.has(field));
   for(let offset=0;offset<descriptor.count;offset++){const id=descriptor.startFace+offset,expected=details[field][id];if(expected===null){assert.ok(Number.isNaN(values[offset]),field+' canonical null '+id);nullCount++;}else assert.equal(values[offset],expected,field+' original face '+id);}
  }
  for(let i=0;i<descriptor.count;i++)seen[descriptor.startFace+i]++;next+=descriptor.count;
 }
 assert.equal(next,29468);assert.ok(seen.every(v=>v===1));assert.ok(nullCount>0,'Undefined no-spell durations remain nullable, not manufactured zero');
});

test('persistence CSV contains exactly one full-precision row per original source face',()=>{
 const {rows,index}=csv('face-level-persistence.csv');assert.equal(rows.length,29468);
 const columns={reference_persistence_pct:'referencePersistencePercent',future_persistence_pct:'futurePersistencePercent',difference_pp:'persistenceDifferencePP',reference_area_rank:'referenceRelativeRank',future_area_rank:'futureRelativeRank',reference_high_cases_of_6:'referenceHighCount',future_high_cases_of_6:'futureHighCount',both_high_cases_of_6:'bothHighCount'};
 const detailColumns={reference_mean_index:'referenceMeanIndex',future_mean_index:'futureMeanIndex',reference_wetting_events_per_year:'referenceEventsPerYear',future_wetting_events_per_year:'futureEventsPerYear',reference_max_within_year_longest_days:'referenceMaxLongestDays',future_max_within_year_longest_days:'futureMaxLongestDays',reference_mean_wet_spell_days:'referenceMeanWetSpellDurationDays',future_mean_wet_spell_days:'futureMeanWetSpellDurationDays'};
 for(let i=0;i<rows.length;i++){const row=rows[i];assert.equal(row[index.face_id],String(i));assert.equal(row[index.region_id],regions[maps.regionIndex[i]].id);checkNumericCsv(row,index,'category_code',maps.monitoringCategory[i]);checkNumericCsv(row,index,'original_area_ft2',spatial.geometry.face_areas[i]);
  for(const[k,axis]of['x','y','z'].entries())checkNumericCsv(row,index,'original_'+axis+'_ft',spatial.geometry.face_centers[i*3+k]);checkNumericCsv(row,index,'orientation_group',spatial.face_data.orientation_ids[i]);
  for(const[c,f]of Object.entries(columns))checkNumericCsv(row,index,c,maps[f][i]);for(const[c,f]of Object.entries(detailColumns))checkNumericCsv(row,index,c,details[f][i]);
  assert.equal(row[index.classification_stable],String(maps.classificationFlags[i]===0));assert.equal(row[index.reference_model],'ACCESS-CM2');assert.equal(row[index.scenario],'ssp585');assert.equal(row[index.solar_method],'Seasonal V2.1');assert.equal(row[index.reference_period],'2026–2035');assert.equal(row[index.future_period],'2037–2046');for(const[k,v]of Object.entries({alpha:.15,beta:.2,moisture_threshold:.4}))checkNumericCsv(row,index,k,v);
 }
});

test('uncertainty CSV retains each component and all six scenario-model cases without row drift',()=>{
 const {rows,index}=csv('face-level-uncertainty.csv');assert.equal(rows.length,29468);
 const cols={model_sd_of_change_ssp585_pp:'modelSpreadPP',model_direction_ssp585:'modelDirectionCode',maximum_paired_scenario_future_span_pp:'scenarioSpanPP',canonical_parameter_range_pp:'parameterRangePP',canonical_future_annual_sd_pp:'temporalSDPP',canonical_threshold_range_pp:'thresholdRangePP'};
 const dcols={models_increasing:'modelIncreasingCount',models_decreasing:'modelDecreasingCount',models_numerically_unchanged:'modelUnchangedCount',canonical_alpha_lower_delta_pp:'alphaLowerDeltaPP',canonical_alpha_upper_delta_pp:'alphaUpperDeltaPP',canonical_beta_lower_delta_pp:'betaLowerDeltaPP',canonical_beta_upper_delta_pp:'betaUpperDeltaPP'};
 for(let i=0;i<rows.length;i++){const row=rows[i];assert.equal(row[index.face_id],String(i));assert.equal(row[index.region_id],regions[maps.regionIndex[i]].id);checkNumericCsv(row,index,'classification_flags',maps.classificationFlags[i]);
  for(const f of A.FLAGS)assert.equal(row[index[f.key+'_membership_changes']],String(!!(maps.classificationFlags[i]&f.bit)));
  for(const[c,f]of Object.entries(cols))checkNumericCsv(row,index,c,maps[f][i]);for(const[c,f]of Object.entries(dcols))checkNumericCsv(row,index,c,details[f][i]);
  for(const c of raw.cases){checkNumericCsv(row,index,c.key+'_reference_pct',c.reference.persistencePercent[i]);checkNumericCsv(row,index,c.key+'_future_pct',c.future.persistencePercent[i]);checkNumericCsv(row,index,c.key+'_difference_pp',c.future.persistencePercent[i]-c.reference.persistencePercent[i]);}
 }
});

test('serialized regions partition all original faces with source orientation, weighted centers and values',()=>{
 const seen=new Uint8Array(29468);let totalArea=0;const {rows,index}=csv('monitoring-regions.csv');assert.equal(rows.length,regions.length);assert.equal(regions.length,1136);
 for(const r of regions){assert.equal(r.index,regions.indexOf(r));assert.equal(r.faces.length,r.faceCount);assert.ok(r.faces.every((id,i)=>Number.isInteger(id)&&id>=0&&id<29468&&(i===0||id>r.faces[i-1])));
  let area=0,ref=0,fut=0,rank=0,rhigh=0,fhigh=0;const center=[0,0,0];
  for(const id of r.faces){seen[id]++;assert.equal(maps.regionIndex[id],r.index);assert.equal(maps.monitoringCategory[id],r.category);assert.equal(spatial.face_data.orientation_ids[id],r.orientationGroup);const a=spatial.geometry.face_areas[id];area+=a;ref+=a*maps.referencePersistencePercent[id];fut+=a*maps.futurePersistencePercent[id];rank+=a*maps.futureRelativeRank[id];rhigh+=a*maps.referenceHighCount[id]/6;fhigh+=a*maps.futureHighCount[id]/6;for(let k=0;k<3;k++)center[k]+=a*spatial.geometry.face_centers[id*3+k];}
  assert.equal(r.area,area);near(r.areaPercent,100*area/ctx.totalArea,r.id+' area');for(let k=0;k<3;k++)assert.equal(r.center[k],center[k]/area);assert.equal(r.referencePersistencePercent,ref/area);assert.equal(r.futurePersistencePercent,fut/area);assert.equal(r.futureRelativeRank,rank/area);assert.equal(r.referenceHighFrequency,rhigh/area);assert.equal(r.futureHighFrequency,fhigh/area);totalArea+=area;
  const positive=r.faces.some(id=>spatial.face_data.wdr_base[id]>0&&raw.cases.some(c=>c.reference.pooledMeanIndex[id]>0||c.future.pooledMeanIndex[id]>0));assert.equal(r.eligible,[1,2,3,4].includes(r.category)&&r.faceCount>=2&&positive);
  const row=rows[r.index];assert.equal(row[index.region_id],r.id);assert.equal(row[index.candidate_region_eligible],String(r.eligible));for(const[c,v]of Object.entries({category:r.category,orientation_group:r.orientationGroup,face_count:r.faceCount,original_area_ft2:r.area,center_x_ft:r.center[0],center_y_ft:r.center[1],center_z_ft:r.center[2],reference_persistence_pct:r.referencePersistencePercent,future_persistence_pct:r.futurePersistencePercent,future_area_rank:r.futureRelativeRank,reference_high_frequency:r.referenceHighFrequency,future_high_frequency:r.futureHighFrequency}))checkNumericCsv(row,index,c,v);
 }
 assert.ok(seen.every(v=>v===1));near(totalArea,spatial.geometry.face_areas.reduce((a,b)=>a+b,0),'partition area');assert.equal(regions.filter(r=>r.eligible).length,626);
});

test('reference plan JSON and CSV preserve original coordinates, quotas, field status and spacing',()=>{
 assert.equal(plan.fieldVerified,false);assert.equal(plan.budget,6);assert.equal(plan.candidates.length,6);assert.deepEqual(plan.unfilledSlots,[]);assert.equal(new Set(plan.candidates.map(c=>c.faceId)).size,6);assert.equal(new Set(plan.candidates.map(c=>c.regionId)).size,6);
 const vertices=spatial.geometry.vertices,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<vertices.length;i++){min[i%3]=Math.min(min[i%3],vertices[i]);max[i%3]=Math.max(max[i%3],vertices[i]);}const diagonal=Math.hypot(...max.map((v,k)=>v-min[k]));assert.equal(plan.originalDiagonal,diagonal);assert.equal(plan.minimumSeparation,.03*diagonal);
 const {rows,index}=csv('monitoring-plan.csv');assert.equal(rows.length,6);const quotas={1:0,2:0,3:0,4:0};
 for(let i=0;i<6;i++){const c=plan.candidates[i],r=regions[c.regionIndex],row=rows[i];quotas[c.category]++;assert.ok(r.eligible&&r.faces.includes(c.faceId));assert.equal(c.regionId,r.id);assert.equal(c.fieldVerified,false);assert.equal(c.custom,false);assert.deepEqual(c.coordinates,spatial.geometry.face_centers.slice(c.faceId*3,c.faceId*3+3));assert.equal(c.orientationGroup,spatial.face_data.orientation_ids[c.faceId]);assert.equal(c.referencePersistencePercent,maps.referencePersistencePercent[c.faceId]);assert.equal(c.futurePersistencePercent,maps.futurePersistencePercent[c.faceId]);assert.equal(c.persistenceDifferencePP,maps.persistenceDifferencePP[c.faceId]);assert.equal(c.parameterSensitivityRangePP,maps.parameterRangePP[c.faceId]);assert.equal(c.classificationStable,maps.classificationFlags[c.faceId]===0);assert.ok(c.suggestedObservationVariables.length>0&&c.fieldVerificationRequirements.length>0);
  assert.equal(row[index.candidate_id],c.candidateId);assert.equal(row[index.region_id],c.regionId);assert.equal(row[index.field_verified],'false');assert.equal(row[index.selection_rationale],c.selectionRationale);for(const[k,v]of Object.entries({face_id:c.faceId,original_x_ft:c.coordinates[0],original_y_ft:c.coordinates[1],original_z_ft:c.coordinates[2],reference_persistence_pct:c.referencePersistencePercent,future_persistence_pct:c.futurePersistencePercent,difference_pp:c.persistenceDifferencePP,canonical_parameter_range_pp:c.parameterSensitivityRangePP,parameter_source_year:2046}))checkNumericCsv(row,index,k,v);
  let earlier=Infinity;for(let j=0;j<i;j++){const distance=Math.hypot(...c.coordinates.map((v,k)=>v-plan.candidates[j].coordinates[k]));assert.ok(distance>=plan.minimumSeparation);earlier=Math.min(earlier,distance);}assert.equal(c.minimumDistanceToEarlierCandidate,i?earlier:null);
 }
 assert.deepEqual(quotas,{1:2,2:2,3:1,4:1});const template=csv('empty-field-observation-template.csv');assert.equal(template.rows.length,0);assert.ok(template.headers.includes('measurement_value')&&template.headers.includes('calibration_record'));
});

test('published spatial scales are fixed, shared and symmetric with explicit units',()=>{
 const specs=[manifest.maps.persistence,...manifest.maps.persistence.variants],reference=specs.find(s=>s.field==='referencePersistencePercent'),future=specs.find(s=>s.field==='futurePersistencePercent'),difference=specs.find(s=>s.field==='persistenceDifferencePP');
 for(const spec of[reference,future]){assert.equal(spec.min,0);assert.equal(spec.max,100);assert.equal(spec.units,'% of simulated days');}assert.deepEqual(reference.palette,future.palette);
 assert.equal(difference.min,-difference.max);assert.equal(difference.units,'pp');assert.equal(difference.palette.length,3);assert.deepEqual(difference.palette,['#416e99','#fbfaf7','#b95543']);
 for(const c of raw.cases)for(let i=0;i<29468;i++)assert.ok(Math.abs(c.future.persistencePercent[i]-c.reference.persistencePercent[i])<=difference.max);
 assert.equal(manifest.maps.monitoring.categorical,true);assert.equal(manifest.maps.monitoring.palette.length,manifest.categories.length);
 for(const spec of[manifest.maps.uncertainty,...manifest.maps.uncertainty.variants]){assert.equal(spec.min,0);assert.equal(spec.units,'pp');assert.ok(spec.context.length>30);for(const v of maps[spec.field])assert.ok(v>=0&&v<=spec.max);}
});

test('CJS decoder handles valid little-endian nullable evidence and rejects malformed binary fields',()=>{
 const loader=freshLoader(),buffer=new ArrayBuffer(32),view=new DataView(buffer);view.setFloat64(0,Math.PI,true);view.setFloat64(8,NaN,true);view.setUint32(16,29467,true);view.setInt8(20,-1);
 const spec={x:{type:'Float64',offset:0,length:1},duration:{type:'Float64',offset:8,length:1,nullable:true},id:{type:'Uint32',offset:16,length:1},direction:{type:'Int8',offset:20,length:1}};
 const d=loader.decodeBinary(buffer,spec);assert.equal(d.x[0],Math.PI);assert.ok(Number.isNaN(d.duration[0]));assert.equal(d.id[0],29467);assert.equal(d.direction[0],-1);
 for(const invalid of[{type:'Float32',offset:0,length:1},{type:'Float64',offset:1,length:1},{type:'Float64',offset:-8,length:1},{type:'Float64',offset:0,length:-1},{type:'Float64',offset:0,length:1.5},{type:'Float64',offset:0,length:5}])assert.throws(()=>loader.decodeBinary(buffer,{bad:invalid}),/Invalid reference binary/);
 assert.throws(()=>loader.decodeBinary(buffer,{required:{type:'Float64',offset:8,length:1}}),/Nonfinite required/);view.setFloat64(8,Infinity,true);assert.throws(()=>loader.decodeBinary(buffer,{duration:spec.duration}),/Nonfinite required/);
});

test('repository-subpath loader opens maps/regions/plan only and resolves optional downloads without fetching raw evidence',async()=>{
 await served(async(loader,requests)=>{
  const bundle=await loader.open({baseURL:BASE}),again=await loader.open({baseURL:BASE});assert.equal(bundle,again);assert.equal(requests.length,4);assert.equal(bundle.diagnostics().chunkDownloads,0);assert.ok(!requests.some(p=>/reference-inputs|faces\//.test(p)));
  assert.equal(bundle.resolve('reference-inputs.json.gz'),'https://example.test/avery-climate-memory/outputs/V10.0/reference-inputs.json.gz');assert.ok(bundle.manifest.downloads.some(d=>d.path==='reference-inputs.json.gz'));
  assert.ok(Object.isFrozen(bundle.manifest)&&Object.isFrozen(bundle.manifest.maps.persistence)&&Object.isFrozen(bundle.regions)&&Object.isFrozen(bundle.plan));assert.ok(bundle.maps.futurePersistencePercent instanceof Float64Array);
  const ui=fs.readFileSync(path.join(ROOT,'explorer-ui.js'),'utf8');assert.match(ui,/V10ReferenceData\.open\(/);assert.doesNotMatch(ui,/\bfetch\s*\(|reference-inputs\.json|gunzip|DecompressionStream/);
 });
});

test('loader face lookup preserves all 29468 IDs, all fields and nulls while keeping at most eight chunks',async()=>{
 await served(async(loader,requests)=>{
  const bundle=await loader.open({baseURL:BASE}),scale=JSON.stringify(bundle.manifest.maps);let nulls=0;
  for(let id=0;id<29468;id++){
   const face=await bundle.face(id);assert.equal(face.faceId,id);assert.ok(Object.isFrozen(face));for(const[field,values]of Object.entries(maps))assert.equal(face[field],values[id],field+' selected face '+id);
   for(const[field,values]of Object.entries(details)){assert.equal(face[field],values[id],field+' selected face '+id);if(values[id]===null)nulls++;}
   assert.equal(face.cases.length,6);for(const c of face.cases){const source=raw.cases.find(r=>r.key===c.key);assert.equal(c.referencePersistencePercent,source.reference.persistencePercent[id]);assert.equal(c.futurePersistencePercent,source.future.persistencePercent[id]);assert.equal(c.differencePP,c.futurePersistencePercent-c.referencePersistencePercent);}
  }
  assert.ok(nulls>0);assert.equal(bundle.diagnostics().chunkDownloads,58);assert.equal(bundle.diagnostics().chunkCacheEntries,8);assert.equal(requests.length,62);assert.ok(!requests.some(p=>/reference-inputs/.test(p)));assert.equal(JSON.stringify(bundle.manifest.maps),scale);
  const before=bundle.diagnostics().chunkDownloads;await bundle.face(29467);assert.equal(bundle.diagnostics().chunkDownloads,before);await bundle.face(0);assert.equal(bundle.diagnostics().chunkDownloads,before+1);assert.equal(bundle.diagnostics().chunkCacheEntries,8);
  for(const id of[-1,29468,1.5,'0',NaN])await assert.rejects(bundle.face(id),/Invalid original face ID/);
 });
});

test('concurrent selected faces deduplicate an in-flight chunk request',async()=>{
 await served(async(loader,requests)=>{const bundle=await loader.open({baseURL:BASE});const selected=await Promise.all([bundle.face(0),bundle.face(1),bundle.face(511),bundle.face(0)]);assert.deepEqual(selected.map(f=>f.faceId),[0,1,511,0]);assert.equal(bundle.diagnostics().chunkDownloads,1);assert.equal(requests.filter(p=>p.includes('/faces/')).length,1);});
});

test('loader rejects unsupported manifests, altered payloads, missing resources and inconsistent provenance',async()=>{
 for(const editManifest of[m=>m.schemaVersion='wrong',m=>m.faceCount=29467])await served(async loader=>assert.rejects(loader.open({baseURL:BASE}),/Unsupported/),{editManifest});
 await served(async loader=>assert.rejects(loader.open({baseURL:BASE}),/size mismatch/),{editManifest:m=>m.mapData.bytes--});
 await served(async loader=>assert.rejects(loader.open({baseURL:BASE}),/checksum mismatch/),{editManifest:m=>m.mapData.sha256='0'.repeat(64)});
 await served(async loader=>assert.rejects(loader.open({baseURL:BASE}),/HTTP 404/),{missing:manifest.mapData.path});
 await served(async loader=>assert.rejects(loader.open({baseURL:BASE}),/provenance does not match/),{editResource:(file,bytes)=>{if(file!==manifest.plan.path)return;const p=JSON.parse(bytes);p.protocolId='wrong';return Buffer.from(JSON.stringify(p));}});
 await served(async loader=>assert.rejects(loader.open({baseURL:BASE}),/Misaligned reference map/),{editManifest:m=>m.mapData.fields.futurePersistencePercent.length--});
});

test('lazy face lookup rejects missing, corrupted, misaligned and wrong-index chunks',async()=>{
 const first=manifest.faceData.chunks[0];
 await served(async loader=>{const b=await loader.open({baseURL:BASE});await assert.rejects(b.face(0),/HTTP 404/);},{missing:first.path});
 await served(async loader=>{const b=await loader.open({baseURL:BASE});await assert.rejects(b.face(0),/checksum mismatch/);},{editManifest:m=>m.faceData.chunks[0].sha256='f'.repeat(64)});
 await served(async loader=>{const b=await loader.open({baseURL:BASE});await assert.rejects(b.face(0),/not aligned/);},{editManifest:m=>m.faceData.chunks[0].startFace=1});
 await served(async loader=>{const b=await loader.open({baseURL:BASE});await assert.rejects(b.face(0),/Misaligned face evidence/);},{editManifest:m=>m.faceData.chunks[0].fields.referenceMeanIndex.length--});
 await served(async loader=>{const b=await loader.open({baseURL:BASE});await assert.rejects(b.face(0),/Nonfinite required/);},{editResource:(file,bytes)=>{if(file!==first.path)return;const b=Buffer.from(bytes);b.writeDoubleLE(NaN,first.fields.referenceMeanIndex.offset);return b;}});
});

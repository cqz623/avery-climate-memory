'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const API=require('../v101-data.js'),V10=require('../explorer-data.js'),A=require('../tools/v10/analysis.cjs'),{createEngine}=require('../tools/research/engine.cjs');
const ROOT=path.resolve(__dirname,'..'),OUT=path.join(ROOT,'outputs/V10.1'),read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p))),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=read('outputs/V10.1/interaction-manifest.json'),oldManifest=read('outputs/V10.0/explorer-manifest.json'),raw=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT,'outputs/V10.0/reference-inputs.json.gz')))),spatial=read('avery_spatial_data.json');
const primary=raw.cases.find(c=>c.key==='ACCESS-CM2|ssp585'),ctx=A.prepare(raw,spatial);
function bytes(file){const b=fs.readFileSync(path.join(OUT,file));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);}
function descriptor(d){const b=fs.readFileSync(path.join(OUT,d.path));assert.equal(b.length,d.bytes,d.path);assert.equal(sha(b),d.sha256,d.path);return API.decodeBinary(bytes(d.path),d.fields);}
const maps=descriptor(manifest.classification.data),uncertainty=descriptor(manifest.uncertainty.data),chunks=manifest.annual.chunks.map(d=>({d,fields:descriptor(d)}));
function value(id,year,field){const c=chunks[Math.floor(id/512)];return c.fields['y'+year+'_'+field][id-c.d.startFace];}
function all(year,field){const a=new Float64Array(29468);for(const c of chunks)a.set(c.fields['y'+year+'_'+field],c.d.startFace);return a;}
function mockFetch(options={}){const requests=[],original=global.fetch;global.fetch=async input=>{const url=new URL(input),prefix='/avery-climate-memory/';assert.ok(url.pathname.startsWith(prefix),url.href);const relative=decodeURIComponent(url.pathname.slice(prefix.length));requests.push(relative);if(options.missing===relative)return new Response('',{status:404});let b=fs.readFileSync(path.join(ROOT,relative));if(options.transform)b=options.transform(relative,b);return new Response(b,{status:200,headers:{'Content-Type':relative.endsWith('.json')?'application/json':'application/octet-stream'}});};return{requests,restore(){global.fetch=original;}};}
const baseURL='http://test.invalid/avery-climate-memory/index.html';
async function reference(){return V10.open({baseURL,retry:true});}

test('V10.1 inputs retain the exact sealed V10 raw/configuration/rules and original scientific fingerprints',()=>{
 assert.equal(manifest.source.baselineCommit,'4c2d418be4e1c9999d91ebd18de61ef77be2c95d');assert.equal(manifest.source.rawArtifact.sha256,'52cf423788d67bc96bbeb72122c37b71773e91ecd14a61118270f6aa86e4a35b');
 assert.equal(sha(fs.readFileSync(path.join(ROOT,'outputs/V10.0/reference-inputs.json.gz'))),manifest.source.rawArtifact.sha256);assert.equal(sha(fs.readFileSync(path.join(ROOT,'outputs/V10.0/experiment-configurations.json'))),manifest.source.protocolSha256);assert.equal(sha(fs.readFileSync(path.join(ROOT,'outputs/V10.0/classification-rules.json'))),manifest.source.classificationRulesSha256);
 assert.equal(sha(fs.readFileSync(path.join(ROOT,'tools/v10/analysis.cjs'))),manifest.source.classificationImplementationSha256);assert.equal(sha(fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'))),manifest.source.engine.spatialSha256);
 assert.equal(manifest.source.engine.workerSha256,oldManifest.source.workerSha256);assert.deepEqual(manifest.source.engine.datasetChecksums,oldManifest.source.datasetChecksums);
});
test('calendar coverage contains all21 actual primary annual replays including separately executed leap year2036',()=>{
 assert.equal(API.validManifest(manifest),true);assert.equal(manifest.years.length,21);assert.deepEqual(manifest.years.map(r=>r.year),Array.from({length:21},(_,i)=>2026+i));
 const bridge=manifest.years.find(y=>y.year===2036);assert.equal(bridge.days,366);assert.equal(bridge.scope,'bridge');assert.equal(bridge.includedInPooledWindow,false);
 assert.equal(manifest.years.filter(y=>y.scope==='reference').reduce((s,y)=>s+y.days,0),3652);assert.equal(manifest.years.filter(y=>y.scope==='future').reduce((s,y)=>s+y.days,0),3652);assert.equal(manifest.annual.chunks.length,58);
});
test('all three actual monitoring classifications reproduce original categories, memberships, flags and area summaries for every face',()=>{
 for(const cutoff of[10,20,30]){const actual=A.classify(ctx,cutoff),prefix='cut'+cutoff,s=manifest.classification.summaries[cutoff];assert.deepEqual(s.categories,actual.summary.categories);assert.deepEqual(s.components,actual.summary.components);assert.deepEqual(s.transitions,A.classTransitions(A.classify(ctx,20).category,actual.category,ctx.areas));
  for(const[name,expected]of[['Category',actual.category],['Flags',actual.stabilityFlags],['ReferenceHighCount',actual.referenceHighCount],['FutureHighCount',actual.futureHighCount],['BothHighCount',actual.bothHighCount]])assert.deepEqual(Array.from(maps[prefix+name]),Array.from(expected),prefix+name);
  for(let i=0;i<29468;i++){assert.equal(maps[prefix+'ReferenceMembershipMask'][i],actual.membership.reduce((v,m,k)=>v+(m.reference[i]?2**k:0),0));assert.equal(maps[prefix+'FutureMembershipMask'][i],actual.membership.reduce((v,m,k)=>v+(m.future[i]?2**k:0),0));assert.equal(maps[prefix+'ChangedFromReference'][i],Number(actual.category[i]!==maps.cut20Category[i]));}
  assert.ok(Math.abs(s.categories.reduce((sum,c)=>sum+c.areaPercent,0)-100)<1e-9);
 }
});
test('alternative region eligibility and six reference candidate stability records use exact connected original-face regions without relocation',()=>{
 const plan=read('outputs/V10.0/monitoring-plan.json');assert.deepEqual(manifest.classification.candidateStability.map(c=>c.faceId),plan.candidates.map(c=>c.faceId));
 for(const cutoff of[10,20,30]){const result=A.classify(ctx,cutoff),r=A.makeRegions(ctx,result);for(let i=0;i<29468;i++)assert.equal(maps['cut'+cutoff+'RegionEligible'][i],Number(r.regions[r.regionIndex[i]].eligible));
  for(const candidate of manifest.classification.candidateStability){const row=candidate.boundaries.find(x=>x.cutoff===cutoff),region=r.regions[r.regionIndex[candidate.faceId]];assert.equal(row.category,result.category[candidate.faceId]);assert.equal(row.eligible,region.eligible);assert.equal(row.regionId,region.id);assert.equal(row.regionFaceCount,region.faceCount);assert.equal(candidate.fieldVerified,false);}
 }
 assert.equal(sha(fs.readFileSync(path.join(ROOT,'outputs/V10.0/monitoring-plan.json'))),oldManifest.plan.sha256);
});
test('scenario and temporal uncertainty arrays retain signed scopes and fixed symmetric scales',()=>{
 const paired=raw.cases.find(c=>c.key==='ACCESS-CM2|ssp245');for(let i=0;i<29468;i++){assert.equal(uncertainty.pairedScenarioFutureDifferencePP[i],primary.future.persistencePercent[i]-paired.future.persistencePercent[i]);assert.equal(uncertainty.referenceEndpointMinusPoolPP[i],primary.singleYears[2026].persistencePercent[i]-primary.reference.persistencePercent[i]);assert.equal(uncertainty.futureEndpointMinusPoolPP[i],primary.singleYears[2046].persistencePercent[i]-primary.future.persistencePercent[i]);}
 for(const spec of manifest.uncertainty.specs){assert.equal(spec.min,-spec.max);assert.ok(spec.max>0);assert.equal(spec.units,'pp');assert.deepEqual(spec.palette,['#416e99','#fbfaf7','#b95543']);assert.ok(Array.from(uncertainty[spec.field]).every(v=>v>=spec.min&&v<=spec.max));}
});
test('all21 stored annual face vectors exactly match independent calls through the unchanged original engine',()=>{
 const engine=createEngine();assert.equal(engine.source.workerSha256,manifest.source.engine.workerSha256);
 for(const y of manifest.years){const r=engine.annual('ACCESS-CM2|ssp585',y.year,1,{a:.15,b:.2,th:.4},false);for(const[name,source]of[['persistencePercent','persistence'],['meanIndex','mean'],['peakIndex','peak'],['longestDays','longest'],['events','events']])assert.deepEqual(all(y.year,name),Float64Array.from(r[source]),y.year+' '+name);
  for(let i=0;i<29468;i++)assert.equal(value(i,y.year,'wetDays'),Math.round(r.persistence[i]*y.days/100));
 }
});
test('stored annual records reproduce both frozen V10 pooled windows exactly without including2036',()=>{
 for(const arm of['reference','future']){const years=manifest.years.filter(y=>y.scope===arm),days=years.reduce((sum,y)=>sum+y.days,0);assert.equal(years.length,10);assert.equal(days,3652);
  for(let i=0;i<29468;i++){let wet=0,mean=0;for(const y of years){wet+=value(i,y.year,'wetDays');mean+=value(i,y.year,'meanIndex')*y.days;}assert.equal(100*wet/days,primary[arm].persistencePercent[i]);assert.equal(mean/days,primary[arm].pooledMeanIndex[i]);}
 }
});
test('both representative-year threshold arrays preserve exact archived0.30/0.40/0.50 outputs and scopes',()=>{
 for(const year of[2026,2046]){const source=raw.sensitivityCases.find(c=>c.key==='ACCESS-CM2|ssp585'&&c.year===year);for(const c of chunks)for(let j=0;j<c.d.count;j++){const i=c.d.startFace+j;assert.equal(c.fields['threshold'+year+'LowPersistencePercent'][j],source.thresholdLowPPercent[i]);assert.equal(c.fields['threshold'+year+'HighPersistencePercent'][j],source.thresholdHighPPercent[i]);assert.equal(value(i,year,'persistencePercent'),source.baselinePPercent[i]);}}
 assert.match(manifest.limitations.join(' '),/2026\/2046 only/);
});
test('binary decoder supports lossless Uint16 and Float64 and rejects misalignment, unsupported types and nonfinite evidence',()=>{
 const b=new ArrayBuffer(24),v=new DataView(b);v.setUint16(0,366,true);v.setFloat64(8,.27618768755676704,true);assert.equal(API.decodeBinary(b,{days:{type:'Uint16',offset:0,length:1},index:{type:'Float64',offset:8,length:1}}).days[0],366);
 assert.throws(()=>API.decodeBinary(b,{bad:{type:'Uint16',offset:1,length:1}}),/Invalid/);assert.throws(()=>API.decodeBinary(b,{bad:{type:'Float32',offset:0,length:1}}),/Invalid/);assert.throws(()=>API.decodeBinary(b,{bad:{type:'Float64',offset:16,length:2}}),/Invalid/);v.setFloat64(8,Infinity,true);assert.throws(()=>API.decodeBinary(b,{bad:{type:'Float64',offset:8,length:1}}),/Nonfinite/);
});
test('manifest validation rejects unequal coverage, fake2036 inclusion and face/chunk drift',()=>{
 for(const change of[m=>m.years[10].includedInPooledWindow=true,m=>m.years[2].days=365,m=>m.faceCount=29467,m=>m.annual.chunks[1].startFace=513,m=>m.configuration.th=.5,m=>m.classification.cutoffs=[10,15,30]]){const m=JSON.parse(JSON.stringify(manifest));change(m);assert.throws(()=>API.validManifest(m));}
});
test('repository-subpath startup reuses V10 arrays and loads no annual chunk or raw ensemble until selection',async()=>{
 const mock=mockFetch();try{const ref=await reference();const initial=mock.requests.length,bundle=await API.open({baseURL,retry:true,reference:ref});assert.equal(mock.requests.length-initial,3);assert.equal(bundle.uncertaintyMaps.modelSpreadPP,ref.maps.modelSpreadPP);assert.equal(bundle.uncertaintyMaps.modelDirectionCode,ref.maps.modelDirectionCode);assert.equal(bundle.diagnostics().chunkDownloads,0);assert.ok(mock.requests.every(p=>!p.endsWith('.gz')&&!p.includes('/annual/')));assert.equal(new URL(bundle.resolve('annual/00000.bin')).pathname,'/avery-climate-memory/outputs/V10.1/annual/00000.bin');assert.ok(Object.isFrozen(bundle.manifest));
  const face=await bundle.face(14474);assert.equal(face.faceId,14474);assert.equal(face.annualRecords.length,21);for(const row of face.annualRecords){assert.equal(row.meanIndex,value(14474,row.year,'meanIndex'));assert.equal(row.persistencePercent,value(14474,row.year,'persistencePercent'));assert.equal(row.wetDays,value(14474,row.year,'wetDays'));}assert.equal(face.annualRecords[10].scope,'bridge');assert.equal(face.classifications[20].category,maps.cut20Category[14474]);assert.equal(face.representativeThresholdPersistence[2026]['0.4'],value(14474,2026,'persistencePercent'));assert.equal(face.representativeThresholdPersistence[2046]['0.3'],chunks[Math.floor(14474/512)].fields.threshold2046LowPersistencePercent[14474%512]);assert.ok(Object.isFrozen(face.annualRecords));assert.equal(bundle.diagnostics().chunkDownloads,1);
 }finally{mock.restore();}
});
test('annual lookup deduplicates in-flight chunks, keeps eight-entry LRU and rejects invalid faces',async()=>{
 const mock=mockFetch();try{const ref=await reference(),bundle=await API.open({baseURL,retry:true,reference:ref});await Promise.all([bundle.face(0),bundle.face(1),bundle.face(511)]);assert.equal(bundle.diagnostics().chunkDownloads,1);for(let i=1;i<9;i++)await bundle.face(i*512);assert.equal(bundle.diagnostics().chunkCacheEntries,8);await bundle.face(0);assert.equal(bundle.diagnostics().chunkDownloads,10);await assert.rejects(bundle.face(-1),/Invalid original/);await assert.rejects(bundle.face(29468),/Invalid original/);await assert.rejects(bundle.face(.5),/Invalid original/);
 }finally{mock.restore();}
});
test('loader rejects missing, truncated, tampered and mismatched-provenance reference resources',async()=>{
 const initial=mockFetch();let ref;try{ref=await reference();}finally{initial.restore();}
 for(const mode of['missing','truncated','tampered','provenance']){const target='outputs/V10.1/classification-data.bin',mock=mockFetch({missing:mode==='missing'?target:null,transform:(p,b)=>{if(p===target&&(mode==='truncated'||mode==='tampered')){if(mode==='truncated')return b.subarray(1);const changed=Buffer.from(b);changed[changed.length-1]^=1;return changed;}if(mode==='provenance'&&p==='outputs/V10.1/interaction-manifest.json'){const j=JSON.parse(b);j.source.v10ProtocolId='fake';return Buffer.from(JSON.stringify(j));}return b;}});try{await assert.rejects(API.open({baseURL,retry:true,reference:ref}),/unavailable|mismatch/i);}finally{mock.restore();}}
});
test('lazy annual evidence rejects corrupted chunk bytes and incomplete actual-year field data',async()=>{
 const initial=mockFetch();let ref;try{ref=await reference();}finally{initial.restore();}
 const file='outputs/V10.1/annual/00000.bin',mock=mockFetch({transform:(p,b)=>p===file?b.subarray(1):b});try{const bundle=await API.open({baseURL,retry:true,reference:ref});await assert.rejects(bundle.face(0),/size mismatch/);}finally{mock.restore();}
 const missing=mockFetch({transform:(p,b)=>{if(p!=='outputs/V10.1/interaction-manifest.json')return b;const m=JSON.parse(b);delete m.annual.chunks[0].fields.y2026_meanIndex;return Buffer.from(JSON.stringify(m));}});try{const bundle=await API.open({baseURL,retry:true,reference:ref});await assert.rejects(bundle.face(0),/Missing actual annual field/);}finally{missing.restore();}
});

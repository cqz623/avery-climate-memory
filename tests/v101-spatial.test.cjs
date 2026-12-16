'use strict';
const{test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const S=require('../explorer-spatial.js'),D=require('../v101-data.js'),V10=require('../explorer-data.js');
const ROOT=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p))),bytes=p=>{const b=fs.readFileSync(path.join(ROOT,p));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const rm=read('outputs/V10.0/explorer-manifest.json'),im=read('outputs/V10.1/interaction-manifest.json'),maps=V10.decodeBinary(bytes('outputs/V10.0/'+rm.mapData.path),rm.mapData.fields),classificationMaps=D.decodeBinary(bytes('outputs/V10.1/'+im.classification.data.path),im.classification.data.fields),extra=D.decodeBinary(bytes('outputs/V10.1/'+im.uncertainty.data.path),im.uncertainty.data.fields),areas=read('avery_spatial_data.json').geometry.face_areas;
const reference={manifest:rm,maps},interaction={manifest:im,classificationMaps,uncertaintyMaps:{...maps,...extra}},context={reference,interaction,areas};
const sha=v=>crypto.createHash('sha256').update(Buffer.from(v.buffer,v.byteOffset,v.byteLength)).digest('hex');

test('the initial spatial state is the exact V10 top20 Monitoring Map and original palette',()=>{
 const r=S.computeMap(context);assert.equal(r.vector,classificationMaps.cut20Category);assert.deepEqual(Array.from(r.vector),Array.from(maps.monitoringCategory));assert.equal(r.preview,false);assert.equal(r.config.categorical,true);assert.deepEqual(r.config.palette,rm.categories.map(c=>c.color));assert.equal(r.config.max,6);
});
test('Persistence slider endpoints retain the exact reference/future values, fixed comparable scales and explicit visual interpolation',()=>{
 const r=S.computeMap(context,{mode:'persistence',blend:0}),f=S.computeMap(context,{mode:'persistence',blend:1});assert.equal(r.vector,maps.referencePersistencePercent);assert.equal(f.vector,maps.futurePersistencePercent);assert.equal(r.config.min,0);assert.equal(r.config.max,100);assert.equal(f.config.max,100);assert.equal(r.visualInterpolation,false);assert.equal(f.visualInterpolation,false);
 const b=S.computeMap(context,{mode:'persistence',blend:.37});assert.equal(b.visualInterpolation,true);assert.match(b.config.legendNote,/not a simulated year/);for(let i=0;i<29468;i++)assert.equal(b.vector[i],maps.referencePersistencePercent[i]*.63+maps.futurePersistencePercent[i]*.37);
});
test('relative comparison uses actual original-area endpoint ranks and never substitutes interpolated ranks for an actual simulation',()=>{
 const r=S.computeMap(context,{mode:'persistence',measure:'rank',blend:0}),f=S.computeMap(context,{mode:'persistence',measure:'rank',blend:1}),mid=S.computeMap(context,{mode:'persistence',measure:'rank',blend:.5});assert.equal(r.vector,maps.referenceRelativeRank);assert.equal(f.vector,maps.futureRelativeRank);assert.equal(mid.config.max,1);assert.match(mid.config.units,/percentile/);assert.equal(mid.visualInterpolation,true);for(let i=0;i<29468;i++)assert.equal(mid.vector[i],(maps.referenceRelativeRank[i]+maps.futureRelativeRank[i])/2);
});
test('Difference mode preserves actual future-minus-reference percentage points and fixed symmetric blue-white-red scale',()=>{
 const r=S.computeMap(context,{mode:'persistence',difference:true,blend:.5,enhanced:true});assert.equal(r.vector,maps.persistenceDifferencePP);assert.equal(r.visualInterpolation,false);assert.equal(r.config.units,'pp');assert.equal(r.config.min,-r.config.max);assert.equal(r.config.palette[0],'#2d6c9d');assert.equal(r.config.palette[2],'#ba4f3d');assert.match(r.config.legendNote,/Arithmetic tolerance/);assert.match(r.config.legendNote,/not a physical significance/);
 for(let i=0;i<29468;i++)assert.equal(r.vector[i],maps.futurePersistencePercent[i]-maps.referencePersistencePercent[i]);
});
test('enhanced fixed0–50 display discloses exact original-area clipping and does not clip numerical values',()=>{
 const a=S.computeMap(context,{mode:'persistence',blend:0,enhanced:true}),b=S.computeMap(context,{mode:'persistence',blend:1,enhanced:true});assert.equal(a.config.max,50);assert.equal(b.config.max,50);assert.ok(a.vector.some(v=>v>50));assert.ok(b.vector.some(v=>v>50));assert.ok(Math.abs(a.clippedAreaPercent-.5465152113261441)<1e-12);assert.ok(Math.abs(b.clippedAreaPercent-.0062505568523138775)<1e-12);assert.match(a.config.legendNote,/selected endpoint values remain exact/);
 assert.equal(S.computeMap(context,{mode:'persistence',measure:'rank',enhanced:true}).config.max,1);
});
test('all three categorical boundaries and change-only display use actual classifications without interpolation',()=>{
 for(const cutoff of[10,20,30]){const r=S.computeMap(context,{mode:'monitoring',cutoff});assert.equal(r.vector,classificationMaps['cut'+cutoff+'Category']);assert.equal(r.preview,cutoff!==20);assert.equal(r.config.max,6);const changed=S.computeMap(context,{mode:'monitoring',cutoff,changesOnly:true});for(let i=0;i<29468;i++)assert.equal(changed.vector[i],r.vector[i]===maps.monitoringCategory[i]?7:r.vector[i]);assert.equal(changed.config.max,7);assert.equal(changed.config.legendEntries.at(-1).label,'Unchanged from top20 reference');}
 assert.throws(()=>S.computeMap(context,{cutoff:15}),/Unsupported/);
});
test('five uncertainty sources retain distinct units, scope, membership flags and signed temporal/scenario maps',()=>{
 const fields={models:'modelSpreadPP',scenarios:'pairedScenarioFutureDifferencePP',parameters:'parameterRangePP',temporal:'futureEndpointMinusPoolPP',threshold:'thresholdRangePP'};for(const[source,field]of Object.entries(fields)){const r=S.computeMap(context,{mode:'uncertainty',source});assert.equal(r.vector,interaction.uncertaintyMaps[field]);assert.equal(r.config.units,'pp');assert.ok(r.config.context.length>20);}
 const old=S.computeMap(context,{mode:'uncertainty',source:'temporal',sourceView:'referenceEndpoint'});assert.equal(old.vector,extra.referenceEndpointMinusPoolPP);
 for(const[source,bit]of Object.entries({models:1,scenarios:2,parameters:4,temporal:8,threshold:16})){const r=S.computeMap(context,{mode:'uncertainty',source,sourceView:'membership',cutoff:10});assert.equal(r.config.categorical,true);for(let i=0;i<29468;i++)assert.equal(r.vector[i],classificationMaps.cut10Category[i]===6?2:Number(!!(classificationMaps.cut10Flags[i]&bit)));}
});
test('model direction agreement remains separate from spread and remaps only its display category indices',()=>{
 const r=S.computeMap(context,{mode:'uncertainty',source:'models',sourceView:'direction'});assert.equal(r.config.categorical,true);assert.equal(r.config.max,3);for(let i=0;i<29468;i++){const v=maps.modelDirectionCode[i];assert.equal(r.vector[i],v===-1?0:v===0?1:v===1?2:3);}assert.match(r.config.context,/SSP5-8.5/);assert.match(r.config.legendNote,/not a probability/);
});
test('actual selected-face interpretations follow numerical changes and original relative ranks, without hardcoded face conclusions',()=>{
 const id=14474,text=S.selectedInterpretation(maps.referencePersistencePercent[id],maps.futurePersistencePercent[id],maps.referenceRelativeRank[id],maps.futureRelativeRank[id]);assert.match(text,/decreases/);assert.match(text,/percentile points/);assert.match(S.selectedInterpretation(20,20,0,0),/No numerical period change/);assert.match(S.selectedInterpretation(10,12,.2,.3),/increases/);
});
test('repeated preview operations never mutate reference arrays, climate-case maps, original areas or the six reference locations',()=>{
 const before=Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,sha(v)])),plan=JSON.stringify(reference.manifest.plan),area=JSON.stringify(areas),scratch={blend:new Float64Array(29468),categories:new Uint8Array(29468),membership:new Uint8Array(29468)};
 for(let i=0;i<12;i++){S.computeMap(context,{mode:'persistence',blend:i/11,enhanced:i%2===0},scratch);S.computeMap(context,{mode:'monitoring',cutoff:[10,20,30][i%3],changesOnly:true},scratch);S.computeMap(context,{mode:'uncertainty',source:['models','scenarios','parameters','temporal','threshold'][i%5],sourceView:'membership'},scratch);}
 for(const[k,v]of Object.entries(maps))assert.equal(sha(v),before[k],k);assert.equal(JSON.stringify(reference.manifest.plan),plan);assert.equal(JSON.stringify(areas),area);assert.equal(im.classification.candidateStability.length,6);
});
test('invalid state, missing face indexing and unusable area records are rejected',()=>{
 assert.throws(()=>S.normalizeState({mode:'fourthMap'}),/Unsupported/);assert.throws(()=>S.normalizeState({blend:1.01}),/Unsupported/);assert.throws(()=>S.normalizeState({source:'opaqueScore'}),/Unsupported/);assert.throws(()=>S.blendVectors([1],[2,3],.5),/Invalid/);assert.throws(()=>S.clippedArea([1],[0],0,50),/Invalid source/);assert.throws(()=>S.computeMap({...context,areas:areas.slice(1)}),/indexing/);
});

test('selected monitoring decision text uses actual candidate identity, support and eligibility with structural/reference caveats',()=>{
 const c=im.classification.candidateStability.find(c=>c.faceId===14474),i=c.faceId,text=S.selectedDecision({category:classificationMaps.cut20Category[i],referenceHighCount:classificationMaps.cut20ReferenceHighCount[i],futureHighCount:classificationMaps.cut20FutureHighCount[i],regionEligible:!!classificationMaps.cut20RegionEligible[i],candidateId:c.candidateId});assert.match(text,/Archived candidate V10-01/);assert.match(text,/6\/6 → 6\/6/);
 const structural=Array.from(maps.monitoringCategory).findIndex(c=>c===0),st=S.selectedDecision({category:0,referenceHighCount:classificationMaps.cut20ReferenceHighCount[structural],futureHighCount:classificationMaps.cut20FutureHighCount[structural],regionEligible:false});assert.match(st,/structural modeled zero; field dryness unknown/);
 const ref=im.classification.candidateStability.find(c=>c.faceId===20119),rt=S.selectedDecision({category:4,referenceHighCount:0,futureHighCount:0,regionEligible:true,candidateId:ref.candidateId});assert.match(rt,/no physical dryness or damage inference/);
 const eligible=Array.from(classificationMaps.cut20RegionEligible).findIndex((v,i)=>v&&!im.classification.candidateStability.some(c=>c.faceId===i));assert.ok(eligible>=0);assert.match(S.selectedDecision({category:classificationMaps.cut20Category[eligible],referenceHighCount:0,futureHighCount:0,regionEligible:true}),/absent from the archived six-point plan/);
});

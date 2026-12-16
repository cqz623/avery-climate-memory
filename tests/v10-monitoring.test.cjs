'use strict';
// Mathematical fixtures only: these are not field observations or research result arrays.
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../tools/v10/analysis.cjs'),S=require('../tools/v10/statistics.cjs');
function geometry(n=10){
 const vertices=[],triangles=[],triangle_face_ids=[],face_centers=[];
 for(let i=0;i<n;i++){
  const x=10*Math.floor(i/2)+(i%2),j=vertices.length/3;
  vertices.push(x,0,0,x+1,0,0,x+1,0,1,x,0,1);triangles.push(j,j+1,j+2,j,j+2,j+3);triangle_face_ids.push(i,i);face_centers.push(x+.5,0,.5);
 }
 return {metadata:{face_count:n,model_units:'Feet',coordinate_system:'Rhino Z-up'},geometry:{vertices,triangles,triangle_face_ids,face_centers,face_areas:Array(n).fill(1)},face_data:{orientation_ids:Array(n).fill(0),wdr_base:Array(n).fill(1)},monitoring_sites:[]};
}
function fixture(options={}){
 const spatial=geometry(),n=10,cases=[],sensitivityCases=[],areas=spatial.geometry.face_areas;
 const make=(p,days)=>({days,persistencePercent:p.slice(),pooledMeanIndex:p.map(x=>.1+x*.005),annualPersistenceSDPP:Array(n).fill(1)});
 for(const scenario of A.SCENARIOS)for(const model of A.MODELS){
  const key=model+'|'+scenario,reference=Array.from({length:n},(_,i)=>i*10),future=reference.map(v=>v*1.01);
  options.changeFuture?.(key,future);
  const annualReference=reference.slice(),annualFuture=future.slice();options.changeAnnualReference?.(key,annualReference);
  const c={key,model,scenario,method:1,reference:{...make(reference,3652),start:2026,end:2035,years:Array.from({length:10},(_,i)=>2026+i)},future:{...make(future,3652),start:2037,end:2046,years:Array.from({length:10},(_,i)=>2037+i)},singleYears:{2026:{...make(annualReference,365),year:2026},2046:{...make(annualFuture,365),year:2046}}};cases.push(c);
  for(const year of [2026,2046]){
   const p=c.singleYears[year].persistencePercent,ranks=S.areaRanks(p,areas),parameterMasks={},thresholdMasks={};
   for(const cutoff of [10,20,30]){const high=S.highMembership(ranks,cutoff);parameterMasks['top'+cutoff]=Array.from(high,x=>x?511:0);thresholdMasks['top'+cutoff]=Array.from(high,x=>x?7:0);}
   sensitivityCases.push({key,year,baselinePPercent:p.slice(),minPPercent:p.slice(),maxPPercent:p.slice(),rangePP:Array(n).fill(0),alphaLowerDeltaPP:Array(n).fill(0),alphaUpperDeltaPP:Array(n).fill(0),betaLowerDeltaPP:Array(n).fill(0),betaUpperDeltaPP:Array(n).fill(0),thresholdLowPPercent:p.slice(),thresholdHighPPercent:p.slice(),parameterMasks,thresholdMasks});
  }
 }
 return {spatial,inputs:{cases,sensitivityCases}};
}
test('monitoring purposes retain intermediate, structural and unavailable categories',()=>{
 const common={wdr:1,meanResponse:.2,referenceHighCount:6,futureHighCount:5,flags:0};
 assert.equal(A.categoryFromEvidence(common),1);assert.equal(A.categoryFromEvidence({...common,flags:4}),2);
 assert.equal(A.categoryFromEvidence({...common,referenceHighCount:1,futureHighCount:0,flags:16}),3);
 assert.equal(A.categoryFromEvidence({...common,referenceHighCount:1,futureHighCount:0}),4);
 assert.equal(A.categoryFromEvidence({...common,referenceHighCount:4}),5);
 assert.equal(A.categoryFromEvidence({...common,wdr:0}),0);assert.equal(A.categoryFromEvidence({...common,meanResponse:0}),0);
 assert.equal(A.categoryFromEvidence({...common,available:false}),6);assert.equal(A.categoryFromEvidence({...common,meanResponse:NaN}),6);
});
test('within-scenario direction groups handle exact, negligible and mixed changes',()=>{
 assert.deepEqual(A.directionGroup([1,2,3]),{increasing:3,decreasing:0,unchanged:0,code:1});
 assert.equal(A.directionGroup([-1,-2,-3]).code,-1);assert.equal(A.directionGroup([0,1e-10,-1e-9]).code,0);
 assert.equal(A.directionGroup([-1,0,1]).code,2);assert.throws(()=>A.directionGroup([1,2]));assert.throws(()=>A.direction(NaN));
});
test('stable high membership is distinct from direction-of-change agreement',()=>{
 const f=fixture({changeFuture(key,p){if(key==='MRI-ESM2-0|ssp585')for(let i=0;i<p.length;i++)p[i]*=.9;}}),ctx=A.prepare(f.inputs,f.spatial),r=A.classify(ctx);
 assert.equal(r.modelAgreement.ssp585.code[9],2);assert.equal(r.category[9],1);assert.equal(r.stabilityFlags[9],0);
 assert.equal(r.category[0],4);assert.equal(r.category[8],1);
 assert.ok(Math.abs(r.summary.categories.reduce((s,c)=>s+c.areaPercent,0)-100)<1e-12);
});
test('model and scenario membership flags remain separate and explicit',()=>{
 const f=fixture({changeFuture(key,p){if(key==='MRI-ESM2-0|ssp245')p[7]=100;}}),r=A.classify(A.prepare(f.inputs,f.spatial));
 assert.equal(r.futureHighCount[8],5);assert.equal(r.referenceHighCount[8],6);assert.equal(r.category[8],2);
 assert.equal(r.stabilityFlags[8],1|2);assert.ok(r.summary.components.find(c=>c.key==='models').area>0);
});
test('parameter and threshold flags are logical changes, not weighted uncertainty',()=>{
 const f=fixture(),p=f.inputs.sensitivityCases[0];for(const k of ['top10','top20']){p.parameterMasks[k][9]=510;p.thresholdMasks[k][9]=3;}
 const r=A.classify(A.prepare(f.inputs,f.spatial));assert.equal(r.stabilityFlags[9],4|16);assert.equal(r.category[9],2);
});
test('single-year versus period membership changes disclose temporal sampling',()=>{
 const f=fixture({changeAnnualReference(key,p){if(key==='ACCESS-CM2|ssp585')p[7]=100;}}),r=A.classify(A.prepare(f.inputs,f.spatial));
 assert.equal(r.stabilityFlags[8],8);assert.equal(r.category[8],2);
});
test('missing coverage, nonfinite evidence and misaligned masks are rejected',()=>{
 let f=fixture();f.inputs.cases.pop();assert.throws(()=>A.prepare(f.inputs,f.spatial),/Incomplete/);
 f=fixture();f.inputs.cases[0].reference.days=3650;assert.throws(()=>A.prepare(f.inputs,f.spatial),/coverage/);
 f=fixture();f.inputs.cases[0].future.persistencePercent[1]=NaN;assert.throws(()=>A.prepare(f.inputs,f.spatial),/Nonfinite/);
 f=fixture();f.inputs.sensitivityCases[0].baselinePPercent[1]+=1;assert.throws(()=>A.prepare(f.inputs,f.spatial),/baseline persistence/);
 f=fixture();f.inputs.sensitivityCases[0].parameterMasks.top20[9]=0;assert.throws(()=>A.prepare(f.inputs,f.spatial),/membership mask/);
});
test('declared climate identities, years, extrema and cutoff nesting are checked',()=>{
 let f=fixture();f.inputs.cases[0].model='different';assert.throws(()=>A.prepare(f.inputs,f.spatial),/descriptors/);
 f=fixture();f.inputs.cases[0].reference.start=2027;assert.throws(()=>A.prepare(f.inputs,f.spatial),/coverage/);
 f=fixture();f.inputs.cases[0].singleYears[2026].year=2030;assert.throws(()=>A.prepare(f.inputs,f.spatial),/representative year/);
 f=fixture();f.inputs.sensitivityCases[0].minPPercent[1]=20;assert.throws(()=>A.prepare(f.inputs,f.spatial),/extrema/);
 f=fixture();f.inputs.sensitivityCases[0].thresholdLowPPercent[1]=5;assert.throws(()=>A.prepare(f.inputs,f.spatial),/threshold response/);
 f=fixture();f.inputs.sensitivityCases[0].parameterMasks.top10[7]=1;assert.throws(()=>A.prepare(f.inputs,f.spatial),/Nonnested/);
});
test('exact coordinate welding joins exported duplicate vertices across shared edges',()=>{
 const g=geometry(2),before=JSON.stringify(g.geometry),a=A.exactEdgeAdjacency(g);
 assert.deepEqual(a.neighbors,[[1],[0]]);assert.equal(a.diagnostics.exactDistinctCoordinates,6);assert.equal(a.diagnostics.weldingTolerance,0);assert.equal(JSON.stringify(g.geometry),before);
});
test('point contacts and merely nearby coordinates do not become shared edges',()=>{
 const g=geometry(2);for(let k=0;k<g.geometry.vertices.length;k+=3)if(k>=12)g.geometry.vertices[k]+=1;
 const a=A.exactEdgeAdjacency(g);assert.deepEqual(a.neighbors,[[],[]]);
 const h=geometry(2);for(let k=12;k<h.geometry.vertices.length;k+=3)h.geometry.vertices[k]+=1e-8;
 assert.deepEqual(A.exactEdgeAdjacency(h).neighbors,[[],[]]);
});
test('regions preserve category, orientation, every original face and weighted area',()=>{
 const f=fixture(),ctx=A.prepare(f.inputs,f.spatial),r=A.classify(ctx);r.category.fill(4);
 let regions=A.makeRegions(ctx,r);assert.equal(regions.regions.length,5);assert.equal(regions.regions.reduce((s,x)=>s+x.faceCount,0),10);assert.equal(regions.regions.reduce((s,x)=>s+x.area,0),10);
 assert.deepEqual(regions.regions[0].center,[1,0,.5]);assert.equal(regions.regions[0].id,'R4-00000');
 f.spatial.face_data.orientation_ids[1]=1;regions=A.makeRegions(ctx,r);assert.equal(regions.regionIndex[0]===regions.regionIndex[1],false);
});
test('candidate selection respects purpose quotas, regions, spacing and explicit shortfalls',()=>{
 const f=fixture(),ctx=A.prepare(f.inputs,f.spatial),r=A.classify(ctx);r.category=Uint8Array.from([1,1,2,2,3,3,4,4,1,1]);
 const regions=A.makeRegions(ctx,r),plan=A.chooseCandidates(ctx,r,regions),again=A.chooseCandidates(ctx,r,regions);
 assert.deepEqual(plan,again);assert.equal(plan.candidates.length,5);assert.equal(plan.unfilledSlots.length,1);assert.equal(plan.unfilledSlots[0].purpose,'validation');
 assert.equal(new Set(plan.candidates.map(c=>c.regionId)).size,5);assert.ok(plan.candidates.every(c=>c.fieldVerified===false&&c.faceId>=0&&c.faceId<10));
 for(const c of plan.candidates)assert.deepEqual(c.coordinates,f.spatial.geometry.face_centers.slice(c.faceId*3,c.faceId*3+3));
 for(let i=0;i<plan.candidates.length;i++)for(let j=i+1;j<plan.candidates.length;j++)assert.ok(Math.hypot(...plan.candidates[i].coordinates.map((v,k)=>v-plan.candidates[j].coordinates[k]))>=plan.minimumSeparation);
});
test('candidate eligibility uses positive modeled exposure in any supported case',()=>{
 const f=fixture();for(const c of f.inputs.cases)if(c.key==='ACCESS-CM2|ssp585')c.future.pooledMeanIndex.fill(0);
 const ctx=A.prepare(f.inputs,f.spatial),r=A.classify(ctx);r.category.fill(3);
 const regions=A.makeRegions(ctx,r);assert.ok(regions.regions.every(x=>x.eligible));
 const plan=A.chooseCandidates(ctx,r,regions);assert.equal(plan.candidates.filter(c=>c.category===3).length,1);
});
test('classification transition matrices partition the exact original area',()=>{
 const a=[1,1,4,5],b=[1,2,4,3],areas=[1,2,3,4],m=A.classTransitions(a,b,areas);
 assert.equal(m.areaMatrix.flat().reduce((s,v)=>s+v,0),10);assert.equal(m.unchangedArea,4);assert.equal(m.unchangedAreaPercent,40);
});

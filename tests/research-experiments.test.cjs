'use strict';
// V9.2 executed-experiment integrity checks. Original algorithms are called through
// the batch adapter rather than copied into another scientific implementation.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine,ROOT,METRICS}=require('../tools/research/engine.cjs');
const {readBundle,sha}=require('../tools/research/io.cjs');
const out=path.join(ROOT,'research/results/legacy');
const summary=JSON.parse(fs.readFileSync(path.join(out,'summary.json')));
const engine=createEngine();const A=engine.areas,N=engine.count,total=engine.totalArea;
const near=(x,y,t=1e-12)=>assert.ok(Math.abs(x-y)<=t,`${x} != ${y}; tolerance ${t}`);
const weighted=v=>v.reduce((s,x,i)=>s+x*A[i],0)/total;
const load=c=>readBundle(path.join(ROOT,c.vectors));
const cases=new Map(summary.E1.cases.map(c=>[c.key+'|'+c.method,c]));

test('executed results pin the sealed six-group matrix and unchanged authoritative inputs',()=>{
 assert.equal(summary.source.matrixSha256,'19717eddf3137d5381a6f2767afcdd873cf467ea63528d25fc579313dc681e86');
 assert.equal(sha(fs.readFileSync(path.join(ROOT,'research/experiment-matrix.json'))),summary.source.matrixSha256);
 for(const k of ['workerSha256','spatialSha256','geometryBlockSha256','climateBlockSha256'])assert.equal(summary.source[k],engine.source[k],k);
 assert.equal(summary.source.runnerSha256,sha(fs.readFileSync(path.join(ROOT,'tools/research/run-legacy.cjs'))));
});

test('complete matched design retains six structured experiments, two transfers and 21 years',()=>{
 assert.equal(summary.E1.cases.length,12);assert.equal(summary.E1.yearly.length,252);assert.equal(summary.E2.cases.length,4);assert.equal(summary.E3.cases.length,6);assert.equal(summary.E4.cases.length,24);
 assert.equal(summary.execution.annualBaseRuns,252);assert.equal(summary.execution.sensitivityConfigurations,24);
 for(const c of summary.E1.cases){assert.deepEqual(c.parameters,{a:.15,b:.2,th:.4});assert.deepEqual(c.periods,{reference:[2026,2035],future:[2037,2046]});const rows=summary.E1.yearly.filter(r=>r.key===c.key&&r.method===c.method);assert.deepEqual(rows.map(r=>r.year),Array.from({length:21},(_,i)=>2026+i));assert.ok(rows.every(r=>r.days===(r.year%4===0?366:365)));}
});

test('normalization remains each original experiment fixed 4017-day reference, not an analysis-window scale',()=>{
 for(const key of Object.keys(engine.climates)){assert.deepEqual(summary.normalization[key],engine.normalization(key));const n=summary.normalization[key];assert.equal(n.referenceStart,'2021-01-01');assert.equal(n.referenceEnd,'2031-12-31');assert.equal(n.referenceDays,4017);for(const x of [n.rainWind,n.solar,n.vpd])assert.ok(x>0&&Number.isFinite(x));}
});

test('every lossless face-vector bundle preserves original IDs, precision and finite values',()=>{
 assert.equal(N,29468);near(total,46502.70309410289);
 for(const file of summary.files){const bytes=fs.readFileSync(path.join(ROOT,file.path));assert.equal(bytes.length,file.bytes);assert.equal(sha(bytes),file.sha256);const b=readBundle(path.join(ROOT,file.path));assert.equal(b.faceCount,N);assert.equal(b.metadata.source.matrixSha256,summary.source.matrixSha256);for(const [k,v]of Object.entries(b.vectors)){assert.equal(v.length,N,k);for(const x of v)assert.ok(Number.isFinite(x),file.path+' '+k);}}
});

test('E1 original-area means, signed differences, area shares and face counts match raw full-building vectors',()=>{
 for(const c of summary.E1.cases){const b=load(c);for(const metric of METRICS)for(const arm of ['matched','period']){const r=b.vectors[`${arm}.${metric}.reference`],f=b.vectors[`${arm}.${metric}.comparison`],d=b.vectors[`${arm}.${metric}.difference`],s=c.metrics[metric][arm];near(weighted(r),s.referenceMean);near(weighted(f),s.comparisonMean);near(weighted(d),s.signedMean);let inc=0,dec=0,zero=0,ic=0,dc=0,zc=0,abs=0;for(let i=0;i<N;i++){assert.equal(d[i],f[i]-r[i]);abs+=Math.abs(d[i])*A[i];if(d[i]>0){inc+=A[i];ic++;}else if(d[i]<0){dec+=A[i];dc++;}else{zero+=A[i];zc++;}}near(s.absoluteMean,abs/total);near(s.increasingPercent,100*inc/total);near(s.decreasingPercent,100*dec/total);near(s.unchangedPercent,100*zero/total);near(s.increasingPercent+s.decreasingPercent+s.unchangedPercent,100,1e-10);assert.equal(ic,s.increasingCount);assert.equal(dc,s.decreasingCount);assert.equal(zc,s.unchangedCount);assert.equal(ic+dc+zc,N);}}
});

test('E1 period means agree with equal-year area-weighted annual series and do not pool unequal day counts',()=>{
 for(const c of summary.E1.cases)for(const metric of METRICS){const rows=summary.E1.yearly.filter(r=>r.key===c.key&&r.method===c.method);const mean=(lo,hi)=>rows.filter(r=>r.year>=lo&&r.year<=hi).reduce((s,r)=>s+r[metric],0)/10;near(c.metrics[metric].period.referenceMean,mean(2026,2035));near(c.metrics[metric].period.comparisonMean,mean(2037,2046));}
});

test('E1 distributions retain physical areas separately from face counts',()=>{
 for(const c of summary.E1.cases)for(const d of Object.values(c.distribution)){near(d.area.reduce((s,x)=>s+x,0),total,1e-7);assert.equal(d.faceCount.reduce((s,x)=>s+x,0),N);near(d.areaPercent.reduce((s,x)=>s+x,0),100,1e-10);assert.equal(d.edges.length,d.area.length+1);}
});

test('matched-date wet/dry transitions preserve threshold and explicitly account for Float32 boundary ambiguity',()=>{
 for(const c of summary.E1.cases){const b=load(c),r=b.vectors['matched.daily.reference'],f=b.vectors['matched.daily.comparison'],t=c.dailyTransition;let unknown=0,unknownCount=0;const area=[[0,0],[0,0]],counts=[[0,0],[0,0]];for(let i=0;i<N;i++){if(Math.abs(r[i]-.4)<=1e-7||Math.abs(f[i]-.4)<=1e-7){unknown+=A[i];unknownCount++;}else{const x=r[i]>=.4?1:0,y=f[i]>=.4?1:0;area[x][y]+=A[i];counts[x][y]++;}}assert.deepEqual(t.area,area);assert.deepEqual(t.count,counts);near(t.ambiguousArea,unknown);assert.equal(t.ambiguousCount,unknownCount);near(t.area.flat().reduce((s,x)=>s+x,0)+unknown,total,1e-7);assert.equal(t.count.flat().reduce((s,x)=>s+x,0)+unknownCount,N);assert.equal(t.date,'10-03');assert.equal(t.threshold,.4);assert.match(t.annualCategoryStatus,/No established annual/);}
});

test('E2 groups three models within scenarios and reproduces full-face mean, median, range and sign counts',()=>{
 for(const c of summary.E2.cases){assert.equal(c.models.length,3);const b=load(c),byModel=c.models.map(model=>load(cases.get(model+'|'+c.scenario+'|'+c.method)));for(const metric of METRICS){const d=byModel.map(x=>x.vectors[`period.${metric}.difference`]);for(let i=0;i<N;i++){const v=d.map(x=>x[i]),sort=v.slice().sort((a,b)=>a-b);assert.equal(b.vectors[`${metric}.mean`][i],(v[0]+v[1]+v[2])/3);assert.equal(b.vectors[`${metric}.median`][i],sort[1]);assert.equal(b.vectors[`${metric}.minimum`][i],sort[0]);assert.equal(b.vectors[`${metric}.maximum`][i],sort[2]);assert.equal(b.vectors[`${metric}.range`][i],sort[2]-sort[0]);for(const [name,pred]of [['increasing',x=>x>0],['decreasing',x=>x<0],['unchanged',x=>x===0]])assert.equal(b.vectors[`${metric}.${name}`][i],v.filter(pred).length);}const a=c.metrics[metric].agreement;near(a.allIncreasePercent+a.allDecreasePercent+a.allUnchangedPercent+a.mixedPercent,100,1e-10);}}
});

test('E3 seasonal-minus-annual period maps match the corresponding two E1 transfers exactly',()=>{
 for(const c of summary.E3.cases){const a=load(cases.get(c.key+'|0')),s=load(cases.get(c.key+'|1')),b=load(c);for(const metric of METRICS)for(const [period,arm]of [['referencePeriod','reference'],['futurePeriod','comparison']]){const expected=s.vectors[`period.${metric}.${arm}`],reference=a.vectors[`period.${metric}.${arm}`],v=b.vectors[`${period}.${metric}.difference`];for(let i=0;i<N;i++)assert.equal(v[i],expected[i]-reference[i]);near(weighted(v),c.metrics[metric][period].signedMean);}}
});

test('representative faces follow preregistered geometry-only selection, including explicit zero-exposure controls',()=>{
 const W=engine.spatial.face_data.wdr_base,O=engine.spatial.face_data.orientation_ids;for(const rep of summary.representatives){assert.equal(O[rep.faceId],rep.orientation);const ids=Array.from({length:N},(_,i)=>i).filter(i=>O[i]===rep.orientation&&W[i]>0).sort((a,b)=>W[a]-W[b]||a-b);if(!ids.length){assert.equal(rep.positiveWdr,false);assert.equal(rep.faceId,Math.min(...Array.from({length:N},(_,i)=>i).filter(i=>O[i]===rep.orientation)));continue;}const area=ids.reduce((s,i)=>s+A[i],0);let cum=0,median;for(const id of ids){cum+=A[id];if(cum>=area/2){median=W[id];break;}}const chosen=ids.slice().sort((a,b)=>Math.abs(W[a]-median)-Math.abs(W[b]-median)||a-b)[0];assert.equal(rep.faceId,chosen);}
});

test('daily histories are actual browser-cache Float32 values with correct leap/date and season accounting',()=>{
 const h=JSON.parse(fs.readFileSync(path.join(out,'histories.json')));assert.equal(h.records.length,24);for(const r of h.records){assert.equal(r.days,365);assert.equal(r.dailyAreaWeightedMean.length,365);assert.equal(Object.values(r.seasonalStatistics).reduce((s,x)=>s+x.days,0),365);for(const values of Object.values(r.selectedFaces)){assert.equal(values.length,365);for(const v of values){assert.ok(v>=0&&v<=1);assert.equal(v,Math.fround(v));}}const aggregate=Object.values(r.seasonalStatistics).reduce((s,x)=>s+x.mean*x.days,0)/365;near(aggregate,r.dailyAreaWeightedMean.reduce((s,x)=>s+x.mean,0)/365);}
});

test('E4 baseline and parameter designs preserve the unchanged eleven original runs',()=>{
 for(const c of summary.E4.cases){assert.equal(c.factorial.length,11);assert.deepEqual(c.factorial.slice(0,9).map(r=>[r.a,r.b,r.th]),[.1,.15,.2].flatMap(a=>[.15,.2,.25].map(b=>[a,b,.4])));assert.deepEqual(c.factorial.slice(9).map(r=>[r.a,r.b,r.th]),[[.15,.2,.3],[.15,.2,.5]]);const b=load(c);for(const metric of ['mean','persistence']){near(weighted(b.vectors[`${metric}.baseline`]),c.factorial[4][metric]);assert.ok(c.metrics[metric].rangeMean>=0);for(const x of c.ranking[metric].comparisons){assert.ok(x.jaccard===null||x.jaccard>=0&&x.jaccard<=1);assert.ok(x.retainedBaselineHighestPercent===null||x.retainedBaselineHighestPercent>=0&&x.retainedBaselineHighestPercent<=100+1e-9);}near(c.ranking[metric].comparisons[4].jaccard,1);}}
});

test('E4 threshold classifications do not alter mean/peak recurrence states',()=>{
 for(const c of summary.E4.cases)for(const metric of ['mean','peak']){assert.equal(c.factorial[9][metric],c.factorial[4][metric]);assert.equal(c.factorial[10][metric],c.factorial[4][metric]);assert.equal(c.metrics[metric].thresholdLowerMean,0);assert.equal(c.metrics[metric].thresholdUpperMean,0);}
});

test('published canonical all-face E4 vectors exactly match a fresh original V7 sensitivity request',async()=>{
 const c=summary.E4.cases.find(c=>c.key==='ACCESS-CM2|ssp585'&&c.method===1&&c.year===2046),b=load(c);
 const r=await engine.request({type:'sensitivity',key:c.key,year:c.year,method:c.method});for(const metric of ['mean','persistence'])for(const field of ['baseline','alphaLower','alphaUpper','betaLower','betaUpper','range','interaction','thresholdLower','thresholdUpper'])assert.deepEqual(b.vectors[`${metric}.${field}`],r.metrics[metric][field]);
});

test('canonical annual results and selected histories match a fresh original worker call',()=>{
 const c=cases.get('ACCESS-CM2|ssp585|1'),b=load(c);const r=engine.annual(c.key,2046,1,{a:.15,b:.2,th:.4},true);for(const metric of METRICS)assert.deepEqual(b.vectors[`matched.${metric}.comparison`],Float64Array.from(r[metric]));const h=JSON.parse(fs.readFileSync(path.join(out,'histories.json'))).records.find(x=>x.key===c.key&&x.year===2046&&x.method===1);for(const [face,values]of Object.entries(h.selectedFaces))for(let d=0;d<r.days;d++)assert.equal(values[d],r.history[d*N+Number(face)]);
});

test('full deterministic rerun preserves all scientific output bytes and semantic summaries',()=>{
 const p=path.join(ROOT,'validation/v9.2/research-determinism.json');assert.ok(fs.existsSync(p),'Run the preregistered batch twice and compare before publishing');const d=JSON.parse(fs.readFileSync(p));assert.equal(d.passed,true);assert.equal(d.numericSummaryIdentical,true);assert.ok(d.checkedFiles>=50);assert.equal(d.differingFiles.length,0);assert.equal(d.matrixSha256,summary.source.matrixSha256);
});

test('exploratory persistent-ranking output is explicitly post hoc and matches unchanged original-area ranking classes',()=>{
 const d=JSON.parse(fs.readFileSync(path.join(ROOT,'research/results/derived/persistent-ranking.json')));assert.match(d.analysisType,/EXPLORATORY/);assert.match(d.criteria.timing,/after inspection/);assert.equal(d.sourceMatrixSha256,summary.source.matrixSha256);assert.equal(d.cases.length,12);for(const c of d.cases){const original=summary.E1.cases.find(x=>x.id===c.id),b=load(original),r=b.vectors['period.persistence.reference'],f=b.vectors['period.persistence.comparison'];const rmax=Math.max(...r),fmax=Math.max(...f),rc=engine.rawWorker.monitoringClassify(Float64Array.from(r,x=>x/rmax),A,10,20),fc=engine.rawWorker.monitoringClassify(Float64Array.from(f,x=>x/fmax),A,10,20);const ids=[];let area=0;for(let i=0;i<N;i++)if(rc.classes[i]===3&&fc.classes[i]===3){ids.push(i);area+=A[i];}assert.deepEqual(c.intersectionOriginalFaceIds,ids);assert.equal(c.intersectionFaceCount,ids.length);near(c.intersectionAreaFt2,area);near(c.intersectionAreaPercent,100*area/total);for(const row of c.topFaces){assert.ok(ids.includes(row.faceId));assert.equal(row.referencePersistencePercent,r[row.faceId]);assert.equal(row.futurePersistencePercent,f[row.faceId]);}assert.equal(c.maximumFuturePersistenceFace.futurePersistencePercent,fmax);}
});

test('supplementary CSV histories serialize every actual selected-face daily value without rounding',()=>{
 const zlib=require('node:zlib'),manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'research/results/tables/manifest.json')));assert.equal(manifest.sourceMatrixSha256,summary.source.matrixSha256);assert.equal(manifest.sourceSummarySha256,sha(fs.readFileSync(path.join(out,'summary.json'))));for(const f of manifest.files)assert.equal(sha(fs.readFileSync(path.join(ROOT,f.path))),f.sha256,f.path);
 const h=JSON.parse(fs.readFileSync(path.join(out,'histories.json'))),map=new Map(h.records.map(r=>[`${r.key}~${r.year}~${r.method}`,r]));const csv=zlib.gunzipSync(fs.readFileSync(path.join(ROOT,'research/results/tables/representative-face-histories.csv.gz'))).toString().trimEnd().split('\n');const header=csv.shift().split(','),column=k=>header.indexOf(k);let expected=0;for(const r of h.records)expected+=Object.keys(r.selectedFaces).length*r.days;assert.equal(csv.length,expected);for(const line of csv){const row=line.split(','),r=map.get(`${row[column('key')]}~${row[column('year')]}~${row[column('solarMethod')]}`);assert.ok(r);const day=Math.round((Date.parse(row[column('date')]) - Date.UTC(r.year,0,1))/86400000);assert.equal(Number(row[column('moistureIndex')]),r.selectedFaces[row[column('faceId')]][day]);}
});

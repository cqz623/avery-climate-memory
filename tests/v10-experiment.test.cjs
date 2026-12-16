'use strict';
// Scientific aggregation fixtures only; these are not observations or a new moisture model.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const S=require('../tools/v10/statistics.cjs'),E=require('../tools/v10/experiment.cjs'),{readBundle}=require('../tools/research/io.cjs');
const root=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const near=(a,b,t=1e-12)=>assert.ok(Math.abs(a-b)<=t,`${a} vs ${b}`);
const config=read('outputs/V10.0/experiment-configurations.json'),areas=read('avery_spatial_data.json').geometry.face_areas;
function annualFixture(year,series){
 const days=E.daysInYear(year),n=series.length;assert.ok(series.every(s=>s.length===days));
 const r={days,history:new Float32Array(days*n),mean:new Float64Array(n),peak:new Float64Array(n),persistence:new Float64Array(n),longest:new Uint16Array(n),events:new Uint16Array(n)};
 for(let i=0;i<n;i++){const x=S.analyzeWetSeries(series[i],.4);r.mean[i]=series[i].reduce((s,v)=>s+v,0)/days;r.peak[i]=Math.max(...series[i]);r.persistence[i]=x.persistencePercent;r.longest[i]=x.longest;r.events[i]=x.events;for(let d=0;d<days;d++)r.history[d*n+i]=series[i][d];}return r;
}
test('the declared design seals source data, comparable periods and transparent classification rules',()=>{
 assert.equal(config.primaryCases.length,6);assert.equal(config.sensitivityCases.length,12);assert.equal(config.expectedDesign.uniqueOriginalAnnualInvocations,240);assert.deepEqual(config.representativeYears,[2026,2046]);assert.equal(config.solar.method,1);
 for(const arm of ['reference','future']){const p=config.periods[arm];assert.equal(p.years.length,10);assert.equal(p.validDays,3652);assert.equal(p.years.reduce((s,y)=>s+E.daysInYear(y),0),p.validDays);}
 assert.equal(sha(fs.readFileSync(path.join(root,config.classificationRules.path))),config.classificationRules.sha256);assert.equal(config.precision.changeSignTolerancePP,1e-9);
 assert.equal(E.validateDeclaredConfig(config),true);const incompatible=structuredClone(config);incompatible.parameters.a=.18;assert.throws(()=>E.validateDeclaredConfig(incompatible));
});
test('area ranks use original total area, preserve exact ties and keep raw zero separate',()=>{
 const r=S.areaRanks([0,1,1,2],[2,1,3,4]);[0,.4,.4,.8].forEach((v,i)=>near(r[i],v));assert.deepEqual(Array.from(S.highMembership(r,20)),[0,0,0,1]);assert.equal(r[1],r[2]);assert.deepEqual(Array.from(S.highMembership(r,10)),[0,0,0,0]);
});
test('high-area sensitivity is nested, boundary-inclusive and does not split a large exact tie',()=>{
 const a=[2,1,3,4],r=S.areaRanks([0,1,1,2],a),flags=[10,20,30].map(c=>S.highMembership(r,c));for(let i=0;i<r.length;i++)assert.ok(flags[0][i]<=flags[1][i]&&flags[1][i]<=flags[2][i]);near(flags[1].reduce((s,v,i)=>s+v*a[i],0),4);assert.ok(4/a.reduce((s,v)=>s+v,0)>.2);
});
test('weighted rank correlation handles monotonicity, reversal and zero variance',()=>{
 const a=[2,3,5];near(S.weightedSpearman([1,2,3],[10,20,30],a),1);near(S.weightedSpearman([1,2,3],[3,2,1],a),-1);assert.equal(S.weightedSpearman([1,1,1],[1,2,3],a),null);assert.equal(S.weightedSpearman([0,0,0],[0,0,0],a),null);
});
test('area overlap and transition totals use original area rather than face counts',()=>{
 const o=S.overlapJaccard([0,0,1,1],[0,1,1,0],[2,1,3,4]);near(o.jaccard,3/8);assert.deepEqual(o.transitions,{lowLow:2,lowHigh:1,highLow:4,highHigh:3});near(Object.values(o.transitions).reduce((s,x)=>s+x,0),10);assert.equal(S.overlapJaccard([0],[0],[2]).jaccard,null);
});
test('missing, negative and misaligned ranking or overlap inputs are rejected',()=>{
 assert.throws(()=>S.areaRanks([1,NaN],[1,1]));assert.throws(()=>S.areaRanks([-1],[1]));assert.throws(()=>S.areaRanks([1],[0]));assert.throws(()=>S.overlapJaccard([null],[0],[1]));assert.throws(()=>S.overlapJaccard([1,0],[1],[1,1]));
});
test('initially wet segments are included in duration without inventing an original wetting event',()=>{
 const s=S.analyzeWetSeries([.8,.9,.1,.7,.8],.4);assert.equal(s.wetDays,4);assert.equal(s.events,1);assert.equal(s.segments,2);assert.equal(s.longest,2);assert.equal(s.meanWetSpellDurationDays,2);
 const d=S.wetSegmentSummary({persistencePercent:80,days:5,events:1,firstValue:Math.fround(.8),threshold:.4});assert.equal(d.segments,2);assert.equal(d.meanDurationDays,2);
});
test('threshold equality qualifies and dry/no-event durations remain unavailable',()=>{
 const s=S.analyzeWetSeries([.4,.39,.4],.4);assert.equal(s.wetDays,2);assert.equal(s.events,1);assert.equal(s.segments,2);assert.equal(s.longest,1);assert.equal(S.analyzeWetSeries([.1,.2],.4).meanWetSpellDurationDays,null);assert.equal(S.analyzeWetSeries([.8,.9],.4).meanWetSpellDurationDays,2);
});
test('Float32 boundary ambiguity cannot overwrite authoritative annual persistence decisions',()=>{
 const d=S.wetSegmentSummary({persistencePercent:50,days:2,events:0,firstValue:.40000001,threshold:.4});assert.equal(d.wetDays,1);assert.equal(d.ambiguous,true);assert.equal(d.segments,null);assert.equal(d.meanDurationDays,null);assert.throws(()=>S.wetSegmentSummary({persistencePercent:33.3,days:3,events:0,firstValue:.8,threshold:.4}));
});
test('pooled-day persistence retains Gregorian leap weighting separately from equal-year means',()=>{
 const a=E.accumulator(1),r=annualFixture(2026,[Array(365).fill(.8)]),f=annualFixture(2028,[Array(366).fill(.1)]);E.accumulateYear(a,r,2026);E.accumulateYear(a,f,2028);const p=E.finalizePeriod(a,{start:2026,end:2028,years:[2026,2028],validDays:731},[1]);near(p.persistencePercent[0],100*365/731);assert.notEqual(p.persistencePercent[0],50);near(p.annualPersistenceSDPP[0],50);near(p.maximumAnnualLongestDays[0],365);near(p.meanAnnualLongestDays[0],182.5);near(p.meanWetSpellDurationDays[0],365);
});
test('period wet-segment durations pool actual segments and never join annual boundaries',()=>{
 const a=E.accumulator(1),x=Array(365).fill(.1),y=Array(366).fill(.1);x[364]=.8;y[0]=.8;E.accumulateYear(a,annualFixture(2026,[x]),2026);E.accumulateYear(a,annualFixture(2028,[y]),2028);const p=E.finalizePeriod(a,{start:2026,end:2028,years:[2026,2028],validDays:731},[1]);assert.equal(p.wetDays[0],2);assert.equal(p.wetSegments[0],2);assert.equal(p.maximumAnnualLongestDays[0],1);assert.equal(p.meanWetSpellDurationDays[0],1);
});
test('incomplete Gregorian annual or period coverage is rejected',()=>{
 const r=annualFixture(2028,[Array(366).fill(.1)]);r.days=365;assert.throws(()=>E.accumulateYear(E.accumulator(1),r,2028));assert.throws(()=>E.finalizePeriod(E.accumulator(1),{years:[2026],validDays:365,start:2026,end:2026},[1]));assert.throws(()=>S.analyzeWetSeries([.1,NaN],.4));
});
const resultPath=path.join(root,'outputs/V10.0/reference-inputs.json.gz'),ready=fs.existsSync(resultPath);
let raw,reproduction;
if(ready){raw=JSON.parse(zlib.gunzipSync(fs.readFileSync(resultPath)));reproduction=read('outputs/V10.0/engine-reproduction.json');}
test('executed raw results retain declared source identity and complete case coverage',{skip:!ready},()=>{
 assert.equal(raw.faceCount,29468);assert.equal(raw.cases.length,6);assert.equal(raw.sensitivityCases.length,12);assert.equal(raw.source.configurationSha256,sha(fs.readFileSync(path.join(root,'outputs/V10.0/experiment-configurations.json'))));assert.equal(raw.source.workerSha256,config.source.workerSha256);assert.equal(raw.source.runnerSha256,sha(fs.readFileSync(path.join(root,'tools/v10/experiment.cjs'))));assert.equal(raw.source.statisticsSha256,sha(fs.readFileSync(path.join(root,'tools/v10/statistics.cjs'))));assert.deepEqual(raw.cases.map(c=>c.key),config.keys);
});
test('all original face IDs retain finite day-pooled persistence and actual temporal summaries',{skip:!ready},()=>{
 for(const c of raw.cases)for(const arm of ['reference','future']){const p=c[arm];assert.equal(p.days,3652);for(const field of ['persistencePercent','pooledMeanIndex','annualPersistenceSDPP','meanAnnualPeakIndex','maximumAnnualLongestDays','meanAnnualLongestDays','eventsPerYear','relativeRank']){assert.equal(p[field].length,29468);assert.ok(p[field].every(Number.isFinite));}for(let i=0;i<29468;i++){assert.equal(p.persistencePercent[i],100*p.wetDays[i]/p.days);assert.ok(p.persistencePercent[i]>=0&&p.persistencePercent[i]<=100);assert.ok(p.maximumAnnualLongestDays[i]>=p.meanAnnualLongestDays[i]);assert.ok(p.meanWetSpellDurationDays[i]===null||p.meanWetSpellDurationDays[i]>=1);if(p.durationAmbiguousYears[i])assert.equal(p.meanWetSpellDurationDays[i],null);else if(p.wetSegments[i])assert.equal(p.meanWetSpellDurationDays[i],p.wetDays[i]/p.wetSegments[i]);}}
});
test('stored original-area period ranks and scenario-specific normalizations reproduce directly',{skip:!ready},()=>{
 const legacy=read('research/results/legacy/summary.json');for(const c of raw.cases){assert.deepEqual(c.normalization,legacy.normalization[c.key]);for(const arm of ['reference','future'])assert.deepEqual(c[arm].relativeRank,Array.from(S.areaRanks(c[arm].persistencePercent,areas)));}
});
test('new endpoint simulations match every archived matched-year metric without changing old outputs',{skip:!ready},()=>{
 const legacy=read('research/results/legacy/summary.json');for(const c of raw.cases){const old=legacy.E1.cases.find(x=>x.key===c.key&&x.method===1),b=readBundle(path.join(root,old.vectors));for(const year of [2026,2046])for(const [name,key]of [['meanIndex','mean'],['peakIndex','peak'],['persistencePercent','persistence'],['longestDays','longest'],['events','events']])assert.deepEqual(c.singleYears[year][name],Array.from(b.vectors[`matched.${key}.${year===2026?'reference':'comparison'}`]));}
});
test('actual factorial extrema, controlled effects and threshold classifications remain coherent',{skip:!ready},()=>{
 for(const c of raw.sensitivityCases)for(let i=0;i<29468;i++){near(c.rangePP[i],c.maxPPercent[i]-c.minPPercent[i]);assert.ok(c.minPPercent[i]<=c.baselinePPercent[i]&&c.baselinePPercent[i]<=c.maxPPercent[i]);assert.ok(c.alphaLowerDeltaPP[i]<=1e-12&&c.alphaUpperDeltaPP[i]>=-1e-12);assert.ok(c.betaLowerDeltaPP[i]>=-1e-12&&c.betaUpperDeltaPP[i]<=1e-12);assert.ok(c.thresholdLowPPercent[i]>=c.baselinePPercent[i]&&c.baselinePPercent[i]>=c.thresholdHighPPercent[i]);}
});
test('parameter and threshold membership masks preserve baseline alignment and nested ranking cutoffs',{skip:!ready},()=>{
 for(const c of raw.sensitivityCases)for(const cutoff of [10,20,30]){const base=S.highMembership(c.baselineRanks,cutoff),p=c.parameterMasks['top'+cutoff],t=c.thresholdMasks['top'+cutoff];for(let i=0;i<29468;i++){assert.ok(Number.isInteger(p[i])&&p[i]>=0&&p[i]<=511);assert.ok(Number.isInteger(t[i])&&t[i]>=0&&t[i]<=7);assert.equal(!!(p[i]&16),!!base[i]);assert.equal(!!(t[i]&2),!!base[i]);if(cutoff!==30){const next=c.parameterMasks['top'+(cutoff+10)][i];assert.equal(p[i]&next,p[i]);}}}
});
test('engine reproduction records all-face archive checks, Grasshopper precision and declared calls',{skip:!ready},()=>{
 assert.equal(reproduction.passed,true);assert.ok(reproduction.checks.length>=300);assert.ok(reproduction.checks.every(c=>c.passed&&c.maximumAbsoluteDifference<=c.tolerance));assert.equal(reproduction.grasshopper.passed,true);assert.ok(reproduction.grasshopper.maximumAbsoluteResidual<=5e-7);assert.equal(reproduction.execution.originalAnnualInvocations,240);assert.equal(reproduction.execution.reusedBaselineEndpointConfigurations,12);assert.equal(sha(fs.readFileSync(resultPath)),reproduction.rawArtifact.sha256);
});

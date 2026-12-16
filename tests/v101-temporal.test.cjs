'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const T=require('../explorer-temporal.js'),{readBundle}=require('../tools/research/io.cjs');
const sample=(values,year=2026)=>{const a=new Float64Array(T.daysInYear(year));a.set(values);return a;};
test('Gregorian dates retain leap days, century rules and UTC day identity',()=>{
 assert.equal(T.daysInYear(1900),365);assert.equal(T.daysInYear(2000),366);assert.equal(T.daysInYear(2028),366);assert.equal(T.daysInYear(2036),366);assert.equal(T.daysInYear(2046),365);
 assert.equal(T.isoDate(2028,59),'2028-02-29');assert.equal(T.isoDate(2028,60),'2028-03-01');assert.equal(T.isoDate(2036,365),'2036-12-31');assert.equal(T.isoDate(2046,364),'2046-12-31');
 assert.throws(()=>T.isoDate(2046,365));assert.throws(()=>T.isoDate(2046,-1));assert.throws(()=>T.daysInYear(2026.5));
});
test('inclusive window statistics clip wet spells at both actual date boundaries',()=>{
 const series=sample([.6,.7,.2,.8,.9,.1]),r=T.windowStats(series,2026,1,4,.4,'Float64');
 assert.equal(r.validDays,4);assert.equal(r.wetDays,3);assert.equal(r.persistencePercent,75);assert.equal(r.meanIndex,.65);assert.equal(r.longestDays,2);assert.equal(r.wetSpellSegments,2);assert.equal(r.wettingEvents,1);assert.equal(r.leftClippedSpell,true);assert.equal(r.rightClippedSpell,false);assert.equal(r.startDate,'2026-01-02');assert.equal(r.endDate,'2026-01-05');
});
test('single-day windows never import a neighboring long wet spell',()=>{
 const series=sample([.1,.8,.8,.8,.8,.1]),r=T.windowStats(series,2026,2,2,.4,'Float64');
 assert.equal(r.validDays,1);assert.equal(r.wetDays,1);assert.equal(r.longestDays,1);assert.equal(r.wetSpellSegments,1);assert.equal(r.wettingEvents,0);assert.equal(r.leftClippedSpell,true);assert.equal(r.rightClippedSpell,true);
});
test('initially wet analysis day is a clipped segment rather than an inferred new event',()=>{
 const r=T.windowStats(sample([.8,.8,.1,.8]),2026,0,3,.4,'Float64');assert.equal(r.wetSpellSegments,2);assert.equal(r.wettingEvents,1);assert.equal(r.leftBoundaryWet,true);assert.equal(r.leftClippedSpell,null);assert.equal(r.longestDays,2);
});
test('full-year dry and continuously wet cases retain zero and complete day coverage',()=>{
 const dry=T.windowStats(sample([]),2026,0,364,.4,'Float64');assert.equal(dry.wetDays,0);assert.equal(dry.persistencePercent,0);assert.equal(dry.longestDays,0);assert.equal(dry.wetSpellSegments,0);
 const wet=new Float64Array(366).fill(.7),r=T.windowStats(wet,2028,0,365,.4,'Float64');assert.equal(r.validDays,366);assert.equal(r.wetDays,366);assert.equal(r.longestDays,366);assert.equal(r.persistencePercent,100);assert.equal(r.wettingEvents,0);assert.equal(r.wetSpellSegments,1);assert.equal(r.rightClippedSpell,null);
});
test('full-precision threshold equality qualifies without an invented physical tolerance',()=>{
 const r=T.windowStats(sample([.3,.4,.5]),2026,0,2,.4,'Float64');assert.equal(r.wetDays,2);assert.equal(r.longestDays,2);assert.equal(r.ambiguousDays,0);assert.equal(T.dailyState(.4,.4,'Float64'),'above');assert.equal(T.dailyState(0,0,'Float32'),'above');
});
test('Float32 boundary ambiguity prevents false exact window persistence and duration claims',()=>{
 const a=new Float32Array(T.daysInYear(2026));a.set([.3,.4,.5]);const r=T.windowStats(a,2026,0,2,.4,'Float32');assert.equal(r.ambiguousDays,1);assert.equal(r.wetDays,null);assert.equal(r.persistencePercent,null);assert.equal(r.longestDays,null);assert.equal(r.wettingEvents,null);assert.equal(r.wetSpellSegments,null);assert.equal(r.minimumWetDays,1);assert.equal(r.maximumWetDays,2);assert.ok(Number.isFinite(r.meanIndex));
 assert.equal(T.dailyState(.4+1e-6,.4),'above');assert.equal(T.dailyState(.4-1e-6,.4),'below');
});
test('threshold spans retain actual gaps and explicit ambiguous intervals',()=>{
 const spans=T.intervals([.1,.6,.7,.2,Math.fround(.4)],.4,'Float32');assert.deepEqual(spans,[{start:0,end:0,status:'below'},{start:1,end:2,status:'above'},{start:3,end:3,status:'below'},{start:4,end:4,status:'ambiguous'}]);
});
test('missing data, invalid date windows and invalid threshold inputs are rejected',()=>{
 assert.throws(()=>T.validateSeries([.1],2026));const a=sample([]);a[2]=NaN;assert.throws(()=>T.windowStats(a,2026,0,3,.4));a[2]=-.1;assert.throws(()=>T.windowStats(a,2026,0,3,.4));a[2]=0;
 for(const [start,end]of[[-1,2],[2,1],[0,365],[0.5,3]])assert.throws(()=>T.windowStats(a,2026,start,end,.4));assert.throws(()=>T.windowStats(a,2026,0,3,Infinity));assert.throws(()=>T.dailyState(-1,.4));
});
test('annual records preserve authoritative wet-day counts, leap-year coverage and bridge-year scope',()=>{
 const a=T.annualRecord({year:2036,days:366,persistencePercent:100*92/366,meanIndex:.2,wetDays:92,longestDays:8,events:2,scope:'bridge',includedInPooledWindow:false,source:'original-worker-support-run'});assert.equal(a.year,2036);assert.equal(a.scope,'bridge');assert.equal(a.includedInPooledWindow,false);
 assert.throws(()=>T.annualRecord({...a,wetDays:91.5}));assert.throws(()=>T.annualRecord({...a,days:365}));assert.throws(()=>T.annualRecord({...a,persistencePercent:26}));assert.equal(T.annualRecord(null),null);assert.equal(T.annualRecord({...a,year:2050}),null);
});
test('actual archived Float32 histories reproduce original annual wet days, events and longest runs',()=>{
 const root=path.resolve(__dirname,'..'),history=require('../research/results/legacy/histories.json'),summary=require('../research/results/legacy/summary.json'),c=summary.E1.cases.find(c=>c.key==='ACCESS-CM2|ssp585'&&c.method===1),bundle=readBundle(path.join(root,c.vectors));
 let checked=0;for(const record of history.records.filter(r=>r.key===c.key&&r.method===1))for(const[face,values]of Object.entries(record.selectedFaces)){
  const year=record.year,arm=year===2026?'reference':'comparison',r=T.windowStats(values,year,0,record.days-1,.4,'Float32'),index=Number(face);
  if(r.ambiguousDays===0){assert.equal(r.wetDays,Math.round(bundle.vectors['matched.persistence.'+arm][index]*record.days/100));assert.ok(Math.abs(r.persistencePercent-bundle.vectors['matched.persistence.'+arm][index])<=1e-12);assert.equal(r.longestDays,bundle.vectors['matched.longest.'+arm][index]);assert.equal(r.wettingEvents,bundle.vectors['matched.events.'+arm][index]);}
  // This compares a display cache with its authoritative original summary; the
  // bound is IEEE Float32 rounding in [0,1], not a changed scientific tolerance.
  assert.ok(Math.abs(r.meanIndex-bundle.vectors['matched.mean.'+arm][index])<=2**-25);checked++;
 }
 assert.equal(checked,30);
});

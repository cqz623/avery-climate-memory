'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const API=require('../explorer-forcing.js'),{createEngine,block}=require('../tools/research/engine.cjs');
const ROOT=path.resolve(__dirname,'..'),engine=createEngine(),f=engine.spatial.face_data,key='ACCESS-CM2|ssp585',diagnostic=API.create(engine.climates,f),DAY=86400000,START=Date.UTC(2021,0,1),c=engine.climate(key),first=year=>(Date.UTC(year,0,1)-START)/DAY,max=a=>a.reduce((m,v)=>Math.max(m,v),0);
const Wmax=max(f.wdr_base),Smax=max(f.sr_base),Kmax=max(f.k_annual);
test('the diagnostic climate normalizer body is exactly the unchanged original worker function',()=>{
 const source=fs.readFileSync(path.join(ROOT,'explorer-forcing.js'),'utf8'),worker=block(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),'workerCode'),copied=source.split('/* V101_ORIGINAL_CLIMATE_START */\n')[1].split('\n/* V101_ORIGINAL_CLIMATE_END */')[0],original=worker.slice(worker.indexOf('function climate('),worker.indexOf('\nfunction simulate('));assert.equal(copied,original);
});
test('all applied daily exponents exactly reproduce original ACCESS-CM2 normalization and exposure terms',()=>{
 const face=14474,a=.15,b=.2,year=2046,r=diagnostic.get(face,year,1,a,b),raw=engine.climates[key];assert.equal(r.wetting.length,365);
 for(let day=0;day<r.wetting.length;day++){
  const j=first(year)+day,month=new Date(START+j*DAY).getUTCMonth()+1,season=month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter',W=f.wdr_base[face]/Wmax,k=f['k_'+season][face]/Kmax,rain=a*c.R[j]/c.rr,solar=.5*b*c.S[j]/c.sr,vpd=.5*b*c.V[j]/c.vr;
  assert.equal(r.wetting[day],rain*W);assert.equal(r.solarDrying[day],solar*k);assert.equal(r.vpdDrying[day],vpd);assert.equal(r.baseDrying[day],.03);assert.equal(r.totalDrying[day],.03+vpd+solar*k);
  for(const[name,index]of[['rainMM',0],['windMS',1],['solarKWhM2Day',2],['temperatureC',3],['rhPercent',4]])assert.equal(r[name][day],raw[j*5+index]);assert.equal(r.vpdKPa[day],c.V[j]);
 }
 const profile=engine.normalization(key);assert.equal(profile.rainWind,c.rr);assert.equal(profile.solar,c.sr);assert.equal(profile.vpd,c.vr);assert.equal(profile.referenceDays,4017);
});
test('Annual V1 and Seasonal V2.1 diagnostics keep the original distinct solar-transfer definitions',()=>{
 const face=23308,year=2026,annual=diagnostic.get(face,year,0),seasonal=diagnostic.get(face,year,1);let different=0;
 for(let d=0;d<365;d++){const j=first(year)+d;assert.equal(annual.solarDrying[d],.5*.2*c.S[j]/c.sr*(f.sr_base[face]/Smax));assert.equal(annual.wetting[d],seasonal.wetting[d]);assert.equal(annual.vpdDrying[d],seasonal.vpdDrying[d]);if(annual.solarDrying[d]!==seasonal.solarDrying[d])different++;}assert.ok(different>0);
});
test('leap-year2036 retains366 actual forcing records without altering either pooled window',()=>{
 const r=diagnostic.get(27916,2036),raw=engine.climates[key];assert.equal(r.wetting.length,366);assert.equal(r.rainMM[59],raw[(first(2036)+59)*5]);assert.equal(new Date(START+(first(2036)+59)*DAY).toISOString().slice(0,10),'2036-02-29');for(const values of Object.values(r).filter(ArrayBuffer.isView))assert.ok(Array.from(values).every(Number.isFinite));
});
test('wetting-zero source faces retain zero wetting while modeled drying terms remain available',()=>{
 const face=f.wdr_base.findIndex(v=>v===0);assert.ok(face>=0);const r=diagnostic.get(face,2046);assert.ok(r.wetting.every(v=>v===0));assert.ok(r.totalDrying.every(v=>v>=.03));assert.equal(r.baseDrying[0],.03);
});
test('forcing and raw climate units are explicit and remain separate from modeled index and causal attributions',()=>{
 const r=diagnostic.get(27916,2026);for(const name of['wetting','totalDrying','solarDrying','vpdDrying','baseDrying'])assert.equal(r.units[name],'dimensionless exponent per daily step');assert.equal(r.units.rainMM,'mm/day');assert.equal(r.units.windMS,'m/s');assert.equal(r.units.solarKWhM2Day,'kWh/m²/day');assert.equal(r.units.temperatureC,'°C');assert.equal(r.units.rhPercent,'%');assert.equal(r.units.vpdKPa,'kPa');assert.match(r.scope,/not causal contributions/);
});
test('diagnostic terms replay the next actual Float32 cached state within its own rounding bound',()=>{
 const h=require('../research/results/legacy/histories.json');let values=0,maxResidual=0;
 for(const record of h.records.filter(r=>r.key===key&&r.method===1))for(const face of[27916,2750,23307]){
  const series=record.selectedFaces[face],r=diagnostic.get(face,record.year);for(let day=1;day<record.days;day++){
   const expected=(1-(1-series[day-1])*Math.exp(-r.wetting[day]))*Math.exp(-r.totalDrying[day]),residual=Math.abs(expected-series[day]);maxResidual=Math.max(maxResidual,residual);assert.ok(residual<=1e-7);values++;
  }
 }
 assert.equal(values,2184);assert.ok(maxResidual>0,'The display cache is Float32, not falsely labeled full precision');
});
test('invalid original face IDs, unsupported years, methods and nonfinite coefficients fail explicitly',()=>{
 for(const args of[[-1,2026],[29468,2026],[.5,2026],[0,2025],[0,2047],[0,2026.5],[0,2026,2],[0,2026,1,NaN,.2],[0,2026,1,.15,Infinity]])assert.throws(()=>diagnostic.get(...args),/Invalid forcing/);
 assert.throws(()=>API.create({...engine.climates,[key]:null},f).get(27916,2026),/Climate record/);const before=diagnostic.get(27916,2046);diagnostic.clear();const after=diagnostic.get(27916,2046);assert.deepEqual(after.wetting,before.wetting);
});

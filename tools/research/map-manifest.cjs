#!/usr/bin/env node
'use strict';
// Figure selection and color metadata only. No environmental or moisture equations.
const fs=require('node:fs'),path=require('node:path');
const {readBundle,writeBundle,writeJSON,sha}=require('./io.cjs');
const root=path.resolve(__dirname,'../..');
const s=JSON.parse(fs.readFileSync(path.join(root,'research/results/legacy/summary.json')));
const spatial=JSON.parse(fs.readFileSync(path.join(root,'avery_spatial_data.json'))),areas=spatial.geometry.face_areas,total=areas.reduce((a,b)=>a+b,0);
const primary=s.E1.cases.find(c=>c.key==='ACCESS-CM2|ssp585'&&c.method===1);
const seq=['#F2EEE6','#D5E3E4','#83B1BC','#386E85','#203E54'];
const diverge=['#2D6A9F','#B4CCDF','#FBFAF7','#D9A99B','#A33C2C'];
const norm='α0.15 / β0.20 / θ0.40; fixed own-experiment 2021–2031 reference; independent preceding-year warm-up';
const period='2026–2035 → 2037–2046';
const maps=[];
function add(id,vectorFile,vectorField,title,units,minimum,maximum,caption,options={}){
 maps.push({id,vectorFile,vectorField,title,units,minimum,maximum,palette:options.signed?diverge:seq,experimentId:options.experimentId||primary.id,caption,context:options.context||'ACCESS-CM2 / SSP5-8.5 / Seasonal V2.1; '+period+'; '+norm,...options});
}
add('E1-reference',primary.vectors,'period.persistence.reference','E1 | Reference-period wetness persistence','% of days',0,100,'Mean annual face persistence, 2026–2035. Absolute scale is shared with the future map.');
add('E1-future',primary.vectors,'period.persistence.comparison','E1 | Future-period wetness persistence','% of days',0,100,'Mean annual face persistence, 2037–2046. The index is not material moisture content.');
add('E1-difference',primary.vectors,'period.persistence.difference','E1 | Persistence change','percentage points',-25,25,'Future minus reference annual persistence. Blue decrease / white zero / red increase.',{signed:true});
add('E1-mean-difference',primary.vectors,'period.mean.difference','E1 | Mean-index change','dimensionless index',-.1,.1,'Future minus reference mean index; same original face IDs and area weights.',{signed:true});
for(const c of s.E1.cases.filter(c=>c.method===1&&c.id!==primary.id))add('E2-'+c.model+'-'+c.scenario,c.vectors,'period.persistence.difference','E2 | '+c.model+' / '+c.scenario+' change','percentage points',-25,25,'Individual-model period persistence change; shared symmetric scale.',{signed:true,experimentId:c.id,context:c.model+' / '+c.scenario+' / Seasonal V2.1; '+period+'; '+norm,key:c.key});
const derived={};let spreadMax=0;
for(const c of s.E2.cases){const b=readBundle(path.join(root,c.vectors));for(const x of b.vectors['persistence.sd'])spreadMax=Math.max(spreadMax,x);if(c.method===1)derived[c.scenario+'.signBalance']=Float64Array.from(b.vectors['persistence.increasing'],(v,i)=>v-b.vectors['persistence.decreasing'][i]);}
const derivedFile='research/figures/map-derived-vectors.json.gz';writeBundle(path.join(root,derivedFile),{source:s.E2.cases.filter(c=>c.method===1).map(c=>c.vectors),rule:'Color encoding only: number of positive model changes minus number of negative changes; not probability'},derived);
const spreadBound=Math.max(1,Math.ceil(spreadMax));
for(const c of s.E2.cases.filter(c=>c.method===1)){
 const context='3 equally weighted models / '+c.scenario+' / Seasonal V2.1; '+period+'; '+norm;
 add('E2-ensemble-'+c.scenario,c.vectors,'persistence.mean','E2 | '+c.scenario+' ensemble change','percentage points',-25,25,'Facewise mean of three model period changes. The three models are not a probabilistic sample.',{signed:true,experimentId:c.id,context});
 add('E2-agreement-'+c.scenario,derivedFile,c.scenario+'.signBalance','E2 | '+c.scenario+' directional count balance','increase count − decrease count',-3,3,'Signed descriptive balance of three model directions: −3 all decrease, +3 all increase, 0 balance/unchanged. Not confidence.',{signed:true,experimentId:c.id,context});
 add('E2-spread-'+c.scenario,c.vectors,'persistence.sd','E2 | '+c.scenario+' inter-model spread','population SD (pp)',0,spreadBound,'Population SD of three per-face period changes. A common rounded maximum over all comparable ensembles determines the positive scale.',{experimentId:c.id,context});
}
const e3=s.E3.cases.find(c=>c.key==='ACCESS-CM2|ssp585');add('E3-transfer-difference',e3.vectors,'futurePeriod.persistence.difference','E3 | Seasonal minus annual persistence','percentage points',-25,25,'Identical forcing/parameters; future-period Seasonal V2.1 minus Annual V1. No accuracy ranking is implied.',{signed:true,experimentId:e3.id});
const e4=s.E4.cases.find(c=>c.key==='ACCESS-CM2|ssp585'&&c.method===1&&c.year===2046);
let rangeMax=0;for(const c of s.E4.cases){const b=readBundle(path.join(root,c.vectors));for(const v of b.vectors['persistence.range'])rangeMax=Math.max(rangeMax,v);}
const e4context='ACCESS-CM2 / SSP5-8.5 / 2046 / Seasonal V2.1; existing nine-cell α–β design / θ0.40; fixed 2021–2031 reference / 2045 warm-up';
add('E4-alpha-response',e4.vectors,'persistence.alphaUpper','E4 | Wetting-parameter response','percentage points',-25,25,'α0.20 minus baseline α0.15, with β0.20 and θ0.40. Computational response, not calibrated uncertainty.',{signed:true,experimentId:e4.id,context:e4context});
add('E4-beta-response',e4.vectors,'persistence.betaUpper','E4 | Drying-parameter response','percentage points',-25,25,'β0.25 minus baseline β0.20, with α0.15 and θ0.40. Same symmetric scale as α response.',{signed:true,experimentId:e4.id,context:e4context});
add('E4-factorial-range',e4.vectors,'persistence.range','E4 | Nine-cell persistence range','percentage points',0,Math.max(5,Math.ceil(rangeMax/5)*5),'Maximum minus minimum across the existing nine α–β cells. Common rounded maximum across all 24 designs.',{experimentId:e4.id,context:e4context});
const e5='research/results/events/e5-primary-spatial.json.gz';
for(const id of ['max-daily-rain','max-three-day-rain','longest-rainy-run','longest-dry-run'])add('E5-'+id,e5,'events.'+id+'.mean','E5 | '+id.replaceAll('-',' ')+' mean response','dimensionless index',0,1,'Mean of actual simulated end-of-day states over the objectively selected event; not measured masonry moisture.',{experimentId:'E5-HIST-2024-SEASONAL-REF2023',context:'NASA POWER gridded MERRA-2 + satellite/model solar / UTC 2024; event dates in E5 event-selection.json; Seasonal V2.1; α0.15/β0.20/θ0.40; frozen2023 reference / 2023warm-up'});
const m=JSON.parse(fs.readFileSync(path.join(root,'research/results/monitoring/e6-summary.json'))),source=m.sources.find(c=>c.sourceId===m.recommendedPlanRule.sourceId),budget=source.budgets.find(b=>b.budget===6);
for(const p of budget.plans)add('E6-method-'+p.method,'research/results/monitoring/e6-primary-spatial.json.gz','priority','E6 | Method '+p.method+' / six selected faces','dynamic priority index',0,1,'Same dynamic priority surface and fixed camera; black markers show original selected face IDs '+p.ids.join(', ')+'. Computational candidates, all field unverified.',{experimentId:p.experimentId,selectedFaceIds:p.ids,context:'Balanced / SSP5-8.5 / Seasonal / representative ACCESS-CM2 2046; periods2026–35→2037–46; '+norm});
// Publish exact data bounds and original-area clipping for every fixed scale.
for(const spec of maps){let d;const file=path.join(root,spec.vectorFile);if(spec.vectorFile.includes('/legacy/')||spec.vectorFile===derivedFile)d=readBundle(file).vectors[spec.vectorField];else{let obj=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync(file)));for(const k of spec.vectorField.split('.'))obj=obj[k];d=obj;}
 let min=Infinity,max=-Infinity,below=0,above=0;for(let i=0;i<d.length;i++){min=Math.min(min,d[i]);max=Math.max(max,d[i]);if(d[i]<spec.minimum)below+=areas[i];if(d[i]>spec.maximum)above+=areas[i];}
 spec.actualDataRange={minimum:min,maximum:max};spec.clipping={belowAreaFt2:below,aboveAreaFt2:above,belowPercent:100*below/total,abovePercent:100*above/total};spec.sourceFileSha256=sha(fs.readFileSync(file));
 if(spec.id.startsWith('E5-')){const events=JSON.parse(require('node:zlib').gunzipSync(fs.readFileSync(path.join(root,e5)))).events;const e=events[spec.id.slice(3)];spec.context=spec.context.replace('event dates in E5 event-selection.json',e.startDate+' → '+e.endDate);}
}
writeJSON(path.join(root,'research/map-manifest.json'),{schemaVersion:'avery-research-map-manifest/1.0',sourceCodeRevision:s.source.sourceRevision,matrixSha256:s.source.matrixSha256,outputDirectory:'research/figures/maps',generatorSha256:sha(fs.readFileSync(__filename)),maps});
console.log('Prepared',maps.length,'actual-data publication maps');

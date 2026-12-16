'use strict';
// V10 postprocessing and categorical decision heuristics; no moisture equation is defined here.
const S=require('./statistics.cjs');
const Selection=require('../../site-selection.js');
const RULES=require('../../outputs/V10.0/classification-rules.json');
const MODELS=['ACCESS-CM2','MRI-ESM2-0','MIROC6'],SCENARIOS=['ssp245','ssp585'];
const CATEGORY=Object.fromEntries(RULES.categories.map(c=>[c.code,c]));
const FLAGS=RULES.classificationStability.components;
const cutoffKey=c=>'top'+c;
function finiteVector(v,n,label,min=-Infinity,max=Infinity){S.vector(v,n,label);for(let i=0;i<n;i++)if(v[i]<min||v[i]>max)throw Error('Invalid '+label+' at face '+i);return v;}
function direction(x,tolerance=RULES.directionAgreement.numericalTolerancePP){if(!Number.isFinite(x))throw Error('Missing change');return x>tolerance?1:x< -tolerance?-1:0;}
function directionGroup(values,tolerance=RULES.directionAgreement.numericalTolerancePP){
 if(!values||values.length!==3)throw Error('Agreement requires three compatible models');
 const signs=values.map(v=>direction(v,tolerance));
 return {increasing:signs.filter(v=>v===1).length,decreasing:signs.filter(v=>v===-1).length,unchanged:signs.filter(v=>v===0).length,code:signs.every(v=>v===signs[0])?signs[0]:2};
}
function prepare(inputs,spatial){
 const n=spatial.metadata.face_count,areas=spatial.geometry.face_areas;S.areaTotal(areas,n);
 finiteVector(spatial.face_data.wdr_base,n,'original WDR',0);
 if(inputs.cases?.length!==6||inputs.sensitivityCases?.length!==12)throw Error('Incomplete declared experiment matrix');
 const cases=[],sensitivity=[];
 for(const scenario of SCENARIOS)for(const model of MODELS){
  const key=model+'|'+scenario,matches=inputs.cases.filter(c=>c.key===key);
  if(matches.length!==1)throw Error('Missing or duplicate climate case '+key);
  const c=matches[0];if(c.model!==model||c.scenario!==scenario)throw Error('Climate descriptors do not match the declared key');if(c.method!==1)throw Error('Primary reference must use Seasonal V2.1');
  const ranks={};
  for(const name of ['reference','future']){
   const w=c[name],start=name==='reference'?2026:2037;
   if(w?.days!==3652||w.start!==start||w.end!==start+9||JSON.stringify(w.years)!==JSON.stringify(Array.from({length:10},(_,i)=>start+i)))throw Error('Incomplete ten-year coverage '+key+' '+name);
   finiteVector(w.persistencePercent,n,key+' '+name+' persistence',0,100);
   finiteVector(w.pooledMeanIndex,n,key+' '+name+' mean',0,1);
   finiteVector(w.annualPersistenceSDPP,n,key+' '+name+' annual variability',0);
   ranks[name]=S.areaRanks(w.persistencePercent,areas);
  }
  for(const year of [2026,2046]){
   const w=c.singleYears?.[String(year)];if(!w||w.year!==year||w.days!==365)throw Error('Missing representative year '+key+' '+year);
   finiteVector(w.persistencePercent,n,key+' '+year+' persistence',0,100);
   ranks[year]=S.areaRanks(w.persistencePercent,areas);
   const matches=inputs.sensitivityCases.filter(s=>s.key===key&&s.year===year);
   if(matches.length!==1)throw Error('Missing or duplicate parameter case '+key+' '+year);
   const p=matches[0];
   for(const field of ['baselinePPercent','minPPercent','maxPPercent','rangePP','thresholdLowPPercent','thresholdHighPPercent'])finiteVector(p[field],n,key+' '+year+' '+field,0,100);
   for(const field of ['alphaLowerDeltaPP','alphaUpperDeltaPP','betaLowerDeltaPP','betaUpperDeltaPP'])finiteVector(p[field],n,key+' '+year+' '+field,-100,100);
   for(const cutoff of RULES.ranking.sensitivityUpperAreaPercents){
    const k=cutoffKey(cutoff);finiteVector(p.parameterMasks?.[k],n,key+' parameter mask',0,511);finiteVector(p.thresholdMasks?.[k],n,key+' threshold mask',0,7);
    const baselineHigh=S.highMembership(ranks[year],cutoff);
    for(let i=0;i<n;i++){
     if(!Number.isInteger(p.parameterMasks[k][i])||!Number.isInteger(p.thresholdMasks[k][i]))throw Error('Noninteger membership mask');
     if(Number(!!(p.parameterMasks[k][i]&16))!==baselineHigh[i]||Number(!!(p.thresholdMasks[k][i]&2))!==baselineHigh[i])throw Error('Misaligned baseline membership mask');
    }
   }
   for(let i=0;i<n;i++){
    if(p.baselinePPercent[i]!==w.persistencePercent[i])throw Error('Misaligned representative baseline persistence');
    if(p.minPPercent[i]>p.baselinePPercent[i]||p.maxPPercent[i]<p.baselinePPercent[i]||Math.abs(p.maxPPercent[i]-p.minPPercent[i]-p.rangePP[i])>1e-9)throw Error('Invalid parameter extrema');
    if(p.thresholdLowPPercent[i]<p.baselinePPercent[i]||p.thresholdHighPPercent[i]>p.baselinePPercent[i])throw Error('Nonmonotone moisture-threshold response');
    for(const masks of [p.parameterMasks,p.thresholdMasks])if((masks.top10[i]&~masks.top20[i])||(masks.top20[i]&~masks.top30[i]))throw Error('Nonnested area-cutoff membership masks');
   }
   sensitivity.push(p);
  }
  cases.push({...c,ranks});
 }
 const maxModeledMean=new Float64Array(n);for(const c of cases)for(let i=0;i<n;i++)maxModeledMean[i]=Math.max(maxModeledMean[i],c.reference.pooledMeanIndex[i],c.future.pooledMeanIndex[i]);
 return {inputs,spatial,n,areas,totalArea:S.areaTotal(areas),cases,sensitivity,maxModeledMean};
}
function categoryFromEvidence({wdr,meanResponse,referenceHighCount,futureHighCount,flags,available=true}){
 if(!available)return 6;
 if(![wdr,meanResponse,referenceHighCount,futureHighCount,flags].every(Number.isFinite))return 6;
 if(wdr===0||meanResponse===0)return 0;
 const high=referenceHighCount>=RULES.exposureSupport.highMinimumCasesPerPeriod&&futureHighCount>=RULES.exposureSupport.highMinimumCasesPerPeriod;
 const low=referenceHighCount<=RULES.exposureSupport.lowMaximumCasesPerPeriod&&futureHighCount<=RULES.exposureSupport.lowMaximumCasesPerPeriod;
 return high?(flags?2:1):low?(flags?3:4):5;
}
function classify(ctx,cutoff=20){
 if(!RULES.ranking.sensitivityUpperAreaPercents.includes(cutoff))throw Error('Undeclared ranking boundary');
 const {n,cases,sensitivity,areas,spatial}=ctx,k=cutoffKey(cutoff);
 const membership=cases.map(c=>Object.fromEntries(['reference','future',2026,2046].map(w=>[w,S.highMembership(c.ranks[w],cutoff)])));
 const index=Object.fromEntries(cases.map((c,i)=>[c.key,i]));
 const category=new Uint8Array(n),stabilityFlags=new Uint8Array(n),referenceHighCount=new Uint8Array(n),futureHighCount=new Uint8Array(n),bothHighCount=new Uint8Array(n);
 const modelAgreement={};
 for(const scenario of SCENARIOS)modelAgreement[scenario]={increasing:new Uint8Array(n),decreasing:new Uint8Array(n),unchanged:new Uint8Array(n),code:new Int8Array(n),meanChangePP:new Float64Array(n),rangeChangePP:new Float64Array(n),sdChangePP:new Float64Array(n)};
 const scenarioSpanPP=new Float64Array(n);
 for(let i=0;i<n;i++){
  let flags=0,maxMean=0;
  for(let c=0;c<cases.length;c++){
   referenceHighCount[i]+=membership[c].reference[i];futureHighCount[i]+=membership[c].future[i];bothHighCount[i]+=membership[c].reference[i]&&membership[c].future[i]?1:0;
   maxMean=ctx.maxModeledMean[i];
   if(membership[c][2026][i]!==membership[c].reference[i]||membership[c][2046][i]!==membership[c].future[i])flags|=8;
  }
  for(const scenario of SCENARIOS){
   const ids=MODELS.map(m=>index[m+'|'+scenario]);
   for(const w of ['reference','future'])if(!ids.every(c=>membership[c][w][i]===membership[ids[0]][w][i]))flags|=1;
   const values=ids.map(c=>cases[c].future.persistencePercent[i]-cases[c].reference.persistencePercent[i]);
   const d=directionGroup(values),a=modelAgreement[scenario],mean=values.reduce((s,v)=>s+v,0)/3;
   for(const field of ['increasing','decreasing','unchanged','code'])a[field][i]=d[field];
   a.meanChangePP[i]=mean;a.rangeChangePP[i]=Math.max(...values)-Math.min(...values);a.sdChangePP[i]=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/3);
  }
  for(const model of MODELS){
   const a=index[model+'|ssp245'],b=index[model+'|ssp585'];
   for(const w of ['reference','future'])if(membership[a][w][i]!==membership[b][w][i])flags|=2;
   scenarioSpanPP[i]=Math.max(scenarioSpanPP[i],Math.abs(cases[b].future.persistencePercent[i]-cases[a].future.persistencePercent[i]));
  }
  for(const s of sensitivity){const p=s.parameterMasks[k][i],t=s.thresholdMasks[k][i];if(p!==0&&p!==511)flags|=4;if(t!==0&&t!==7)flags|=16;}
  stabilityFlags[i]=flags;
  category[i]=categoryFromEvidence({wdr:spatial.face_data.wdr_base[i],meanResponse:maxMean,referenceHighCount:referenceHighCount[i],futureHighCount:futureHighCount[i],flags});
 }
 const categories=RULES.categories.map(c=>({code:c.code,key:c.key,label:c.label,faceCount:0,area:0,areaPercent:0}));
 for(let i=0;i<n;i++){categories[category[i]].faceCount++;categories[category[i]].area+=areas[i];}
 for(const c of categories)c.areaPercent=100*c.area/ctx.totalArea;
 const components=FLAGS.map(f=>({key:f.key,bit:f.bit,faceCount:0,area:0,areaPercent:0}));
 for(let i=0;i<n;i++)for(const f of components)if(stabilityFlags[i]&f.bit){f.faceCount++;f.area+=areas[i];}
 for(const f of components)f.areaPercent=100*f.area/ctx.totalArea;
 const agreementSummary=Object.fromEntries(SCENARIOS.map(s=>{const a=modelAgreement[s],out=[-1,0,1,2].map(code=>({code,label:code===-1?'all decreasing':code===0?'all numerically unchanged':code===1?'all increasing':'mixed directions',area:0,faceCount:0}));for(let i=0;i<n;i++){const r=out.find(x=>x.code===a.code[i]);r.area+=areas[i];r.faceCount++;}return[s,out.map(r=>({...r,areaPercent:100*r.area/ctx.totalArea}))];}));
 return {cutoff,category,stabilityFlags,referenceHighCount,futureHighCount,bothHighCount,membership,modelAgreement,scenarioSpanPP,summary:{categories,components,agreement:agreementSummary}};
}
function exactEdgeAdjacency(spatial){
 const {vertices,triangles,triangle_face_ids}=spatial.geometry,n=spatial.metadata.face_count;
 if(!vertices||vertices.length%3||!triangles||triangles.length!==3*triangle_face_ids.length)throw Error('Invalid original triangle geometry');
 const vertexMap=new Map(),canonical=new Uint32Array(vertices.length/3),edges=new Map(),neighbors=Array.from({length:n},()=>new Set());
 for(let i=0;i<canonical.length;i++){
  const p=vertices.slice(i*3,i*3+3);if(!p.every(Number.isFinite))throw Error('Nonfinite original coordinate');const key=p.join(',');
  if(!vertexMap.has(key))vertexMap.set(key,vertexMap.size);canonical[i]=vertexMap.get(key);
 }
 for(let t=0;t<triangle_face_ids.length;t++){
  const face=triangle_face_ids[t];if(!Number.isInteger(face)||face<0||face>=n)throw Error('Misaligned original face ID');
  const v=triangles.slice(t*3,t*3+3).map(id=>{if(!Number.isInteger(id)||id<0||id>=canonical.length)throw Error('Invalid triangle vertex');return canonical[id];});
  for(const[a,b]of[[v[0],v[1]],[v[1],v[2]],[v[2],v[0]]])if(a!==b){const k=a<b?a+':'+b:b+':'+a;if(!edges.has(k))edges.set(k,new Set());edges.get(k).add(face);}
 }
 let shared=0,nonmanifold=0;
 for(const faces of edges.values())if(faces.size>1){shared++;if(faces.size>2)nonmanifold++;for(const a of faces)for(const b of faces)if(a!==b)neighbors[a].add(b);}
 return {neighbors:neighbors.map(s=>[...s].sort((a,b)=>a-b)),diagnostics:{exportedVertices:canonical.length,exactDistinctCoordinates:vertexMap.size,edges:edges.size,sharedEdges:shared,nonmanifoldEdges:nonmanifold,weldingTolerance:0}};
}
function makeRegions(ctx,result,adjacency=exactEdgeAdjacency(ctx.spatial)){
 const {spatial,n,areas}=ctx,orientation=spatial.face_data.orientation_ids,centers=spatial.geometry.face_centers;
 finiteVector(orientation,n,'original orientation IDs');finiteVector(centers,n*3,'supplied original centers');
 const primary=ctx.cases.find(c=>c.model===RULES.primaryConfiguration.model&&c.scenario===RULES.primaryConfiguration.scenario);
 const seen=new Uint8Array(n),regionIndex=new Uint32Array(n),regions=[];
 for(let seed=0;seed<n;seed++)if(!seen[seed]){
  const code=result.category[seed],group=orientation[seed],faces=[seed];seen[seed]=1;
  for(let head=0;head<faces.length;head++)for(const v of adjacency.neighbors[faces[head]])if(!seen[v]&&result.category[v]===code&&orientation[v]===group){seen[v]=1;faces.push(v);}
  faces.sort((a,b)=>a-b);const index=regions.length,id='R'+code+'-'+String(faces[0]).padStart(5,'0');
  let area=0,ref=0,fut=0,rank=0,rhigh=0,fhigh=0,positive=0;const center=[0,0,0];
  for(const face of faces){const a=areas[face];area+=a;regionIndex[face]=index;for(let k=0;k<3;k++)center[k]+=a*centers[face*3+k];ref+=a*primary.reference.persistencePercent[face];fut+=a*primary.future.persistencePercent[face];rank+=a*primary.ranks.future[face];rhigh+=a*result.referenceHighCount[face]/6;fhigh+=a*result.futureHighCount[face]/6;if(spatial.face_data.wdr_base[face]>0&&ctx.maxModeledMean[face]>0)positive++;}
  for(let k=0;k<3;k++)center[k]/=area;
  const eligible=[1,2,3,4].includes(code)&&faces.length>=2&&positive>0;
  regions.push({index,id,category:code,purpose:CATEGORY[code].label,orientationGroup:group,faces,faceCount:faces.length,area,areaPercent:100*area/ctx.totalArea,center,referencePersistencePercent:ref/area,futurePersistencePercent:fut/area,futureRelativeRank:rank/area,referenceHighFrequency:rhigh/area,futureHighFrequency:fhigh/area,eligible,eligibilityReason:eligible?'Connected monitoring-purpose region with positive modeled exposure':!([1,2,3,4].includes(code))?'No supported monitoring-purpose classification':faces.length<2?'Isolated single analysis face; retained for inspection':'No positive modeled exposure'});
 }
 return {regions,regionIndex,adjacency:adjacency.diagnostics};
}
const FUTURE_OBSERVATIONS=['Surface moisture readings with documented instrument/method and units','Local air temperature and relative humidity','Rainfall/exposure context','Post-rain drying observations'];
const FIELD_REQUIREMENTS=['Verify exact façade location and material','Review access, heritage restrictions and installation safety','Check probe contact, obstructions and representativeness','Define instrument calibration, timing, units and quality-control protocol'];
function chooseCandidates(ctx,result,regionData){
 const geometry=Selection.spatialAudit(ctx.spatial),minimumSeparation=RULES.selection.minimumSeparationFractionOfOriginalDiagonal*geometry.diagonal;
 const primary=ctx.cases.find(c=>c.model===RULES.primaryConfiguration.model&&c.scenario===RULES.primaryConfiguration.scenario);
 const sensitivity=ctx.sensitivity.find(c=>c.key===primary.key&&c.year===2046),agreement=result.modelAgreement[primary.scenario];
 const selected=[],usedRegions=new Set(),orientationCounts=new Map(),heightCounts=new Map(),unfilled=[];
 const heightBand=z=>Math.min(2,Math.max(0,Math.floor(3*(z-geometry.minimum[2])/(geometry.maximum[2]-geometry.minimum[2]||1))));
 const purposeCodes={persistent:1,validation:2,exploratory:3,reference:4};
 for(const[purpose,quota]of Object.entries(RULES.selection.purposeQuotas))for(let slot=0;slot<quota;slot++){
  const candidates=regionData.regions.filter(r=>r.eligible&&r.category===purposeCodes[purpose]&&!usedRegions.has(r.index));
  candidates.sort((a,b)=>(orientationCounts.get(a.orientationGroup)||0)-(orientationCounts.get(b.orientationGroup)||0)||(heightCounts.get(heightBand(a.center[2]))||0)-(heightCounts.get(heightBand(b.center[2]))||0)||b.area-a.area||a.id.localeCompare(b.id));
  let choice;
  for(const r of candidates){
   const faces=r.faces.filter(i=>ctx.spatial.face_data.wdr_base[i]>0&&ctx.maxModeledMean[i]>0).map(i=>({i,d:Math.hypot(...r.center.map((v,k)=>v-geometry.centers[i*3+k]))})).sort((a,b)=>a.d-b.d||a.i-b.i);
   const match=faces.find(f=>selected.every(s=>Selection.distance(geometry,f.i,s.faceId)>=minimumSeparation));
   if(match){choice={region:r,face:match.i};break;}
  }
  if(!choice){unfilled.push({purpose,label:CATEGORY[purposeCodes[purpose]].label,slot:slot+1,reason:candidates.length?'No remaining region representative meets minimum separation':'No remaining eligible region of this purpose'});continue;}
  const {region:r,face:i}=choice,coordinates=geometry.centers.slice(i*3,i*3+3),band=heightBand(coordinates[2]),minimumDistance=selected.length?Math.min(...selected.map(s=>Selection.distance(geometry,i,s.faceId))):null;
  const instability=FLAGS.filter(f=>result.stabilityFlags[i]&f.bit).map(f=>f.key);
  const record={candidateId:'V10-'+String(selected.length+1).padStart(2,'0'),faceId:i,regionId:r.id,regionIndex:r.index,category:r.category,monitoringPurpose:r.purpose,coordinates:Array.from(coordinates),coordinateSystem:ctx.spatial.metadata.coordinate_system,units:ctx.spatial.metadata.model_units,orientationGroup:r.orientationGroup,heightBand:band,referencePersistencePercent:primary.reference.persistencePercent[i],futurePersistencePercent:primary.future.persistencePercent[i],persistenceDifferencePP:primary.future.persistencePercent[i]-primary.reference.persistencePercent[i],referenceHighSupportCases:result.referenceHighCount[i],futureHighSupportCases:result.futureHighCount[i],testedClimateCases:6,classificationStable:result.stabilityFlags[i]===0,classificationInstabilitySources:instability,modelAgreement:{scenario:primary.scenario,increasing:agreement.increasing[i],decreasing:agreement.decreasing[i],numericallyUnchanged:agreement.unchanged[i]},parameterSensitivityRangePP:sensitivity.rangePP[i],minimumDistanceToEarlierCandidate:minimumDistance,regionArea:r.area,selectionRationale:`${r.purpose}; relative high support ${result.referenceHighCount[i]}/6 reference and ${result.futureHighCount[i]}/6 future. ${instability.length?'Membership changes under '+instability.join(', '):'Membership stable across tested source families; absolute response uncertainty remains separately reported'}. One representative from connected region ${r.id}, using orientation/height representation, region area and distance rules.`,suggestedObservationVariables:FUTURE_OBSERVATIONS.slice(),fieldVerificationRequirements:FIELD_REQUIREMENTS.slice(),fieldVerified:false,selectionMethod:'prospectively declared categorical region representative; not a weighted uncertainty index',custom:false};
  selected.push(record);usedRegions.add(r.index);orientationCounts.set(r.orientationGroup,(orientationCounts.get(r.orientationGroup)||0)+1);heightCounts.set(band,(heightCounts.get(band)||0)+1);
 }
 for(let a=0;a<selected.length;a++)for(let b=a+1;b<selected.length;b++)if(Selection.distance(geometry,selected[a].faceId,selected[b].faceId)<minimumSeparation)throw Error('Candidate separation invariant failed');
 return {schemaVersion:'avery-v10-monitoring-plan/1.0',protocolId:RULES.protocolId,source:'Reference Research Results',primaryConfiguration:RULES.primaryConfiguration,scalarEvidenceScope:'Reported persistence and differences use the declared primary climate experiment and pooled periods; parameter range uses that experiment in 2046. Classification stability separately spans all six climate cases and twelve representative-year sensitivity cases.',selectionMethod:'prospectively declared categorical region representative',purposeOrder:Object.keys(RULES.selection.purposeQuotas),budget:RULES.selection.budget,purposeQuotas:RULES.selection.purposeQuotas,minimumSeparation,originalDiagonal:geometry.diagonal,units:geometry.units,candidates:selected,unfilledSlots:unfilled,fieldVerified:false,limitations:'Computational candidate locations only; no physical accessibility, installation feasibility or deterioration is inferred'};
}
function classTransitions(a,b,areas){
 finiteVector(a,areas.length,'reference categories',0,6);finiteVector(b,areas.length,'comparison categories',0,6);
 const matrix=Array.from({length:7},()=>new Float64Array(7));let unchanged=0;
 for(let i=0;i<areas.length;i++){matrix[a[i]][b[i]]+=areas[i];if(a[i]===b[i])unchanged+=areas[i];}
 return {areaMatrix:matrix.map(r=>Array.from(r)),unchangedArea:unchanged,unchangedAreaPercent:100*unchanged/S.areaTotal(areas)};
}
module.exports={RULES,MODELS,SCENARIOS,CATEGORY,FLAGS,prepare,direction,directionGroup,categoryFromEvidence,classify,exactEdgeAdjacency,makeRegions,chooseCandidates,classTransitions,FUTURE_OBSERVATIONS,FIELD_REQUIREMENTS};

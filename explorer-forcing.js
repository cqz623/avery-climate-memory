/* V10.1 diagnostic inputs only. The climate() function below is extracted
 * byte-for-byte from the unchanged original worker. No response is simulated here. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AveryForcingDiagnostics=api;})(globalThis,function(){
'use strict';
const DAY=86400000,START=Date.UTC(2021,0,1);
function create(climates,faceData){
 const smax=faceData.sr_base.reduce((m,v)=>Math.max(m,v),0);
 const cache=new Map(),wmax=faceData.wdr_base.reduce((m,v)=>Math.max(m,v),0),kmax=faceData.k_annual.reduce((m,v)=>Math.max(m,v),0);
 if(!(wmax>0&&kmax>0))throw Error('Original exposure normalization is unavailable');
/* V101_ORIGINAL_CLIMATE_START */
function climate(key){const raw=climates[key];if(!raw)throw Error('Climate record unavailable');const count=raw.length/5,R=new Float64Array(count),S=new Float64Array(count),V=new Float64Array(count);let rr=0,sr=0,vr=0;for(let i=0;i<count;i++){let p=i*5;R[i]=raw[p]*raw[p+1];S[i]=raw[p+2];let t=raw[p+3];V[i]=.6108*Math.exp(17.27*t/(t+237.3))*(1-raw[p+4]/100);if(i<4017){rr+=R[i];sr+=S[i];vr+=V[i]}}return {R,S,V,rr:rr/4017,sr:sr/4017,vr:vr/4017};}
/* V101_ORIGINAL_CLIMATE_END */
 function get(face,year,method=1,a=.15,b=.2){
  if(!Number.isInteger(face)||face<0||face>=faceData.wdr_base.length||!Number.isInteger(year)||year<2026||year>2046||![0,1].includes(method)||![a,b].every(Number.isFinite))throw Error('Invalid forcing diagnostic request');
  const key='ACCESS-CM2|ssp585';let c=cache.get(key);if(!c){c=climate(key);cache.set(key,c);}
  const first=Math.round((Date.UTC(year,0,1)-START)/DAY),days=Math.round((Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/DAY),raw=climates[key];
  const names=['wetting','totalDrying','solarDrying','vpdDrying','baseDrying','rainMM','windMS','solarKWhM2Day','temperatureC','rhPercent','vpdKPa'];
  const out=Object.fromEntries(names.map(k=>[k,new Float64Array(days)])),W=faceData.wdr_base[face]/wmax;
  for(let t=0;t<days;t++){
   const j=first+t,p=j*5,month=new Date(START+j*DAY).getUTCMonth()+1;
   const season=month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
   const k=method?faceData['k_'+season][face]/kmax:faceData.sr_base[face]/smax;
   const r=a*c.R[j]/c.rr,s=.5*b*c.S[j]/c.sr,vpd=.5*b*c.V[j]/c.vr,d=.03+vpd;
   out.wetting[t]=r*W;out.totalDrying[t]=d+s*k;out.solarDrying[t]=s*k;out.vpdDrying[t]=vpd;out.baseDrying[t]=.03;
   out.rainMM[t]=raw[p];out.windMS[t]=raw[p+1];out.solarKWhM2Day[t]=raw[p+2];out.temperatureC[t]=raw[p+3];out.rhPercent[t]=raw[p+4];out.vpdKPa[t]=c.V[j];
  }
  for(const values of Object.values(out))if(!values.every(Number.isFinite))throw Error('Nonfinite original forcing diagnostic');
  return {...out,units:{wetting:'dimensionless exponent per daily step',totalDrying:'dimensionless exponent per daily step',solarDrying:'dimensionless exponent per daily step',vpdDrying:'dimensionless exponent per daily step',baseDrying:'dimensionless exponent per daily step',rainMM:'mm/day',windMS:'m/s',solarKWhM2Day:'kWh/m²/day',temperatureC:'°C',rhPercent:'%',vpdKPa:'kPa'},scope:'Actual climate inputs and original recurrence exponent terms; not causal contributions or material moisture fluxes'};
 }
 return Object.freeze({get,clear:()=>cache.clear()});
}
return Object.freeze({create});
});

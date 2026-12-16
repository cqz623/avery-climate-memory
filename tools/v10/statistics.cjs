'use strict';
// V10.0 postprocessing only. No moisture-response equation is defined here.
const RANK_POLICY='Positive exact ties use descending original-total-area midranks; relative rank is one minus that fraction. Exact zero has separate rank zero. High-class boundary equality is inclusive.';
function vector(values,length,label='values'){
 if(!values||values.length!==length)throw Error('Missing or misaligned '+label);
 for(let i=0;i<length;i++)if(!Number.isFinite(values[i]))throw Error('Nonfinite '+label+' at original face '+i);
 return values;
}
function areaTotal(areas,length=areas?.length){
 vector(areas,length,'areas');let total=0;
 for(let i=0;i<length;i++){if(!(areas[i]>0))throw Error('Original face areas must be positive');total+=areas[i];}
 if(!(total>0)||!Number.isFinite(total))throw Error('No valid original area');return total;
}
function areaRanks(values,areas){
 const total=areaTotal(areas),n=areas.length;vector(values,n);
 const order=[],ranks=new Float64Array(n);
 for(let i=0;i<n;i++){if(values[i]<0)throw Error('Area ranks require nonnegative values');if(values[i]>0)order.push(i);}
 order.sort((i,j)=>values[j]-values[i]||i-j);
 let higher=0;
 for(let start=0;start<order.length;){
  let end=start,tiedArea=0;while(end<order.length&&values[order[end]]===values[order[start]])tiedArea+=areas[order[end++]];
  const rank=1-(higher+.5*tiedArea)/total;
  for(let j=start;j<end;j++)ranks[order[j]]=rank;
  higher+=tiedArea;start=end;
 }
 return ranks;
}
function highMembership(ranks,cutoffPercent=20){
 if(!Number.isFinite(cutoffPercent)||cutoffPercent<0||cutoffPercent>100)throw Error('Invalid high-area cutoff');
 const flags=new Uint8Array(ranks.length),boundary=1-cutoffPercent/100;
 for(let i=0;i<ranks.length;i++){
  const r=ranks[i];if(!Number.isFinite(r)||r<0||r>1)throw Error('Invalid area rank');
  flags[i]=r>0&&r>=boundary?1:0;
 }
 return flags;
}
function weightedMean(values,areas){
 const total=areaTotal(areas);vector(values,areas.length);let sum=0;
 for(let i=0;i<areas.length;i++)sum+=values[i]*areas[i];return sum/total;
}
function weightedSummary(values,areas){
 const mean=weightedMean(values,areas);let minimum=Infinity,maximum=-Infinity,variance=0;
 for(let i=0;i<areas.length;i++){minimum=Math.min(minimum,values[i]);maximum=Math.max(maximum,values[i]);variance+=areas[i]*(values[i]-mean)**2;}
 return {mean,minimum,maximum,populationSD:Math.sqrt(variance/areaTotal(areas))};
}
function weightedSpearman(valuesA,valuesB,areas){
 // Weighted Pearson correlation of the explicitly declared, zero-separate area ranks.
 const a=areaRanks(valuesA,areas),b=areaRanks(valuesB,areas),ma=weightedMean(a,areas),mb=weightedMean(b,areas);
 let covariance=0,va=0,vb=0;
 for(let i=0;i<areas.length;i++){const x=a[i]-ma,y=b[i]-mb;covariance+=areas[i]*x*y;va+=areas[i]*x*x;vb+=areas[i]*y*y;}
 if(!(va>0)||!(vb>0))return null;
 return Math.max(-1,Math.min(1,covariance/Math.sqrt(va*vb)));
}
function overlapJaccard(reference,comparison,areas){
 const total=areaTotal(areas),n=areas.length;vector(reference,n,'reference flags');vector(comparison,n,'comparison flags');
 let referenceArea=0,comparisonArea=0,intersectionArea=0,unionArea=0;
 const transitions={lowLow:0,lowHigh:0,highLow:0,highHigh:0};
 for(let i=0;i<n;i++){
  const r=reference[i],f=comparison[i];if(![0,1].includes(r)||![0,1].includes(f))throw Error('Unknown high-area membership');
  const a=areas[i];if(r)referenceArea+=a;if(f)comparisonArea+=a;if(r&&f)intersectionArea+=a;if(r||f)unionArea+=a;
  transitions[r?(f?'highHigh':'highLow'):(f?'lowHigh':'lowLow')]+=a;
 }
 return {totalArea:total,referenceArea,comparisonArea,intersectionArea,unionArea,jaccard:unionArea?intersectionArea/unionArea:null,retainedReferenceFraction:referenceArea?intersectionArea/referenceArea:null,agreementFraction:(transitions.lowLow+transitions.highHigh)/total,transitions};
}
function wetSegmentSummary({persistencePercent,days,events,firstValue,threshold,tolerance=1e-7}){
 if(!Number.isInteger(days)||days<1||!Number.isInteger(events)||events<0||events>days)throw Error('Invalid annual event accounting');
 if(!Number.isFinite(persistencePercent)||persistencePercent<0||persistencePercent>100)throw Error('Invalid authoritative persistence');
 if(!Number.isFinite(firstValue)||firstValue<0||firstValue>1||!Number.isFinite(threshold)||threshold<0||threshold>1||!Number.isFinite(tolerance)||tolerance<0)throw Error('Missing or invalid time-resolved first day');
 const wetDays=Math.round(persistencePercent*days/100);
 if(Math.abs(100*wetDays/days-persistencePercent)>1e-9)throw Error('Persistence does not identify an integer wet-day count');
 if(Math.abs(firstValue-threshold)<=tolerance)return {wetDays,firstDayWet:null,segments:null,meanDurationDays:null,ambiguous:true};
 const firstDayWet=firstValue>=threshold,segments=events+(firstDayWet?1:0);
 if(segments>wetDays||(!segments&&wetDays))throw Error('Inconsistent annual wet-segment boundaries');
 return {wetDays,firstDayWet,segments,meanDurationDays:segments?wetDays/segments:null,ambiguous:false};
}
function analyzeWetSeries(values,threshold){
 if(!values?.length||!Number.isFinite(threshold))throw Error('Missing daily series or threshold');
 let wetDays=0,events=0,segments=0,run=0,longest=0,previous=false;
 for(let d=0;d<values.length;d++){
  const v=values[d];if(!Number.isFinite(v))throw Error('Missing simulated day');const wet=v>=threshold;
  if(wet){wetDays++;run++;longest=Math.max(longest,run);if(!previous){segments++;if(d>0)events++;}}else run=0;previous=wet;
 }
 return {days:values.length,wetDays,persistencePercent:100*wetDays/values.length,events,segments,longest,meanWetSpellDurationDays:segments?wetDays/segments:null};
}
module.exports={RANK_POLICY,vector,areaTotal,areaRanks,highMembership,weightedMean,weightedSummary,weightedSpearman,overlapJaccard,wetSegmentSummary,analyzeWetSeries};

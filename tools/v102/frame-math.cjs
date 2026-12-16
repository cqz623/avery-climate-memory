'use strict';
// V10.2 read-only postprocessing. Scientific ranking and numerical tolerance are
// imported from the frozen V10 implementation; no recurrence is defined here.
const S=require('../v10/statistics.cjs');
const RULES=require('../../outputs/V10.0/classification-rules.json');
const TOLERANCE=RULES.directionAgreement.numericalTolerancePP;
function difference(reference,comparison){if(reference.length!==comparison.length)throw Error('Misaligned comparison');return Float64Array.from(comparison,(v,i)=>v-reference[i]);}
function weightedDifferenceStats(reference,comparison,areas){
 const vector=difference(reference,comparison),total=S.areaTotal(areas);let signed=0,absolute=0,increasing=0,decreasing=0,unchanged=0,minimum=Infinity,maximum=-Infinity;
 for(let i=0;i<areas.length;i++){const v=vector[i],a=areas[i];if(!Number.isFinite(v))throw Error('Nonfinite comparison');signed+=a*v;absolute+=a*Math.abs(v);minimum=Math.min(minimum,v);maximum=Math.max(maximum,v);if(v>TOLERANCE)increasing+=a;else if(v< -TOLERANCE)decreasing+=a;else unchanged+=a;}
 return{referenceMean:S.weightedMean(reference,areas),comparisonMean:S.weightedMean(comparison,areas),signedDifferencePP:signed/total,absoluteDifferencePP:absolute/total,increasingAreaPercent:100*increasing/total,decreasingAreaPercent:100*decreasing/total,unchangedAreaPercent:100*unchanged/total,minimumDifferencePP:minimum,maximumDifferencePP:maximum,numericalDirectionTolerancePP:TOLERANCE};
}
function membershipChange(reference,comparison){if(reference.length!==comparison.length)throw Error('Misaligned membership');return Uint8Array.from(reference,(v,i)=>v?(comparison[i]?3:2):(comparison[i]?1:0));}
function membershipStats(reference,comparison,areas){const overlap=S.overlapJaccard(reference,comparison,areas);return{...overlap,jaccardPercent:overlap.jaccard===null?null:100*overlap.jaccard,changedAreaPercent:100*(overlap.transitions.lowHigh+overlap.transitions.highLow)/overlap.totalArea,enteringAreaPercent:100*overlap.transitions.lowHigh/overlap.totalArea,leavingAreaPercent:100*overlap.transitions.highLow/overlap.totalArea};}
function response(values,areas){const rank=S.areaRanks(values,areas),membership=S.highMembership(rank,20),s=S.weightedSummary(values,areas),total=S.areaTotal(areas);let zeroArea=0,upperArea=0;for(let i=0;i<areas.length;i++){if(values[i]===0)zeroArea+=areas[i];if(membership[i])upperArea+=areas[i];}return{vector:Float64Array.from(values),rank,membership,stats:{areaWeightedMean:s.mean,minimum:s.minimum,maximum:s.maximum,populationSD:s.populationSD,zeroResponseAreaPercent:100*zeroArea/total,upper20AreaPercent:100*upperArea/total,totalOriginalArea:total,faceCount:areas.length}};}
module.exports={TOLERANCE,difference,weightedDifferenceStats,membershipChange,membershipStats,response};

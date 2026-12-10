#!/usr/bin/env node
'use strict';
/* Reporting-only matched-axis summaries from the executed original plans. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),sourcePath='research/results/monitoring/e6-summary.json',sourceBytes=fs.readFileSync(path.join(ROOT,sourcePath)),study=JSON.parse(sourceBytes);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const out={schemaVersion:'avery-research-monitoring-controlled-stability/1.0',matrixSha256:study.provenance.matrixSha256,sourceCodeRevision:study.provenance.sourceCodeRevision,sourceResult:sourcePath,sourceResultSha256:sha(sourceBytes),postprocessorSha256:sha(fs.readFileSync(__filename)),definition:'Exact selected-face set Jaccard in matched pairs differing in only one registered axis; all other source configuration/budget/method settings equal. These are descriptive computational stability statistics, not probabilities.',axes:['scenario','solarMethod','representativeYear'],comparisons:[],summary:[]};
for(const method of ['A','B','C','D'])for(const budget of [4,6,8,12]){
 const rows=[];
 for(let i=0;i<study.sources.length;i++)for(let j=i+1;j<study.sources.length;j++){
  const a=study.sources[i],b=study.sources[j],axes=[];
  if(a.configuration.scenario!==b.configuration.scenario)axes.push('scenario');
  if(a.configuration.method!==b.configuration.method)axes.push('solarMethod');
  if(a.configuration.year!==b.configuration.year)axes.push('representativeYear');
  if(axes.length!==1)continue;
  const pa=a.budgets.find(x=>x.budget===budget).plans.find(x=>x.method===method),pb=b.budgets.find(x=>x.budget===budget).plans.find(x=>x.method===method),A=new Set(pa.ids),B=new Set(pb.ids),intersection=pa.ids.filter(x=>B.has(x)).length,union=new Set([...A,...B]).size;
  const row={selectionMethod:method,budget,comparisonAxis:axes[0],referenceSourceId:a.sourceId,comparisonSourceId:b.sourceId,intersectionCount:intersection,unionCount:union,faceSetJaccard:union?intersection/union:null};rows.push(row);out.comparisons.push(row);
 }
 for(const axis of out.axes){const p=rows.filter(x=>x.comparisonAxis===axis),values=p.map(x=>x.faceSetJaccard);out.summary.push({selectionMethod:method,budget,comparisonAxis:axis,matchedPairs:p.length,meanFaceSetJaccard:values.reduce((s,x)=>s+x,0)/values.length,minFaceSetJaccard:Math.min(...values),maxFaceSetJaccard:Math.max(...values)});}
}
fs.writeFileSync(path.join(ROOT,'research/results/monitoring/e6-controlled-stability.json'),JSON.stringify(out,null,2)+'\n');
const columns=['selectionMethod','budget','comparisonAxis','matchedPairs','meanFaceSetJaccard','minFaceSetJaccard','maxFaceSetJaccard'];fs.writeFileSync(path.join(ROOT,'research/results/monitoring/controlled-stability.csv'),[columns.join(','),...out.summary.map(r=>columns.map(k=>r[k]).join(','))].join('\n')+'\n');
console.log('Summarized',out.comparisons.length,'matched single-axis comparisons.');

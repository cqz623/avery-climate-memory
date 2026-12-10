#!/usr/bin/env node
'use strict';
// Verify two independently executed batches. Runtime timestamps and output-root
// paths are execution metadata, not numerical results; all result bytes are checked.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {ROOT}=require('./engine.cjs');const {sha,writeJSON}=require('./io.cjs');
const primary=path.resolve(ROOT,process.argv[2]||'research/results/legacy');
const repeated=path.resolve(ROOT,process.argv[3]||'../v92-repeat-legacy');
function inventory(dir,prefix=''){return fs.readdirSync(path.join(dir,prefix)).flatMap(name=>{const p=path.join(prefix,name);return fs.statSync(path.join(dir,p)).isDirectory()?inventory(dir,p):[p];}).sort();}
const ignore=new Set(['summary.json','file-manifest.json','progress.json']);
const aFiles=inventory(primary).filter(p=>!ignore.has(p)),bFiles=inventory(repeated).filter(p=>!ignore.has(p));assert.deepEqual(aFiles,bFiles);
const differingFiles=[],records=[];for(const file of aFiles){const a=fs.readFileSync(path.join(primary,file)),b=fs.readFileSync(path.join(repeated,file)),same=sha(a)===sha(b);records.push({path:file,bytes:a.length,sha256:sha(a),identical:same});if(!same)differingFiles.push(file);}
const relA=path.relative(ROOT,primary),relB=path.relative(ROOT,repeated);
function normalize(value){if(typeof value==='string')return value.replaceAll(relA,'__OUTPUT_ROOT__').replaceAll(relB,'__OUTPUT_ROOT__');if(Array.isArray(value))return value.map(normalize);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([k])=>k!=='startedUtc'&&k!=='finishedUtc').map(([k,v])=>[k,normalize(v)]));return value;}
const a=JSON.parse(fs.readFileSync(path.join(primary,'summary.json'))),b=JSON.parse(fs.readFileSync(path.join(repeated,'summary.json')));let numericSummaryIdentical=true;try{assert.deepEqual(normalize(a),normalize(b));}catch(error){numericSummaryIdentical=false;console.error(error.message.slice(0,2000));}
const report={schemaVersion:'avery-research-determinism/1.0',matrixSha256:a.source.matrixSha256,checkedUtc:new Date().toISOString(),primary:path.relative(ROOT,primary),repeated:path.relative(ROOT,repeated),primaryExecution:a.execution,repeatedExecution:b.execution,checkedFiles:records.length,differingFiles,numericSummaryIdentical,policy:'Full independently executed E1–E4 batches; every scientific result gzip/CSV/history byte compared. Only execution timestamps and output-root paths are excluded from semantic summary comparison. Manifest file paths and summary-timestamp hash are not scientific results.',records,passed:numericSummaryIdentical&&differingFiles.length===0};
writeJSON(path.join(ROOT,'validation/v9.2/research-determinism.json'),report);console.log(JSON.stringify({passed:report.passed,checkedFiles:report.checkedFiles,differingFiles,numericSummaryIdentical}));if(!report.passed)process.exitCode=1;

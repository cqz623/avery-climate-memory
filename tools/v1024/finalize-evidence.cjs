#!/usr/bin/env node
'use strict';
// Run only after validation writers stop. Normalize local diagnostics in the NEW
// V10.2.4 evidence tree, leaving original archives and scientific assets untouched.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),VALIDATION=path.join(ROOT,'validation/v10.2.4'),OUTPUT=path.join(ROOT,'outputs/V10.2.4');
const textExt=new Set(['.json','.txt','.log','.md','.csv','.svg','.html','.js','.cjs','.css','.py']);
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const replacements=[[ROOT,'${CHECKOUT}'],[path.dirname(ROOT),'${TASK_WORKSPACE}'],[os.homedir()+path.sep,'${USER_HOME}/']];
let normalized=0;
for(const file of files(VALIDATION)){
 if(!['.json','.txt','.log','.md'].includes(path.extname(file)))continue;
 const before=fs.readFileSync(file,'utf8');let after=before;
 for(const [original,alias]of replacements)after=after.replaceAll(original,alias);
 if(after!==before){fs.writeFileSync(file,after);normalized++;}
}
const leaks=[],brokenLinks=[];let scanned=0,checkedLinks=0;
const tokenPatterns=[['GitHub token',/\bgh[pousr]_[A-Za-z0-9_]{24,}\b/],['fine-grained token',/\bgithub_pat_[A-Za-z0-9_]{24,}\b/],['API secret',/\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],['Slack token',/\bxox[baprs]-[A-Za-z0-9-]{24,}\b/]];
const newSources=['explorer-context.js','explorer-help.js','explorer-playback.js','explorer-research.js','explorer-research-panel.js','explorer-research-panel.css','explorer-ui-v102.js','explorer-v102.css','explorer-candidate-labels.js','explorer-candidate-labels.css','tools/v102/build-site.cjs'].map(p=>path.join(ROOT,p));
for(const file of [...files(OUTPUT),...files(VALIDATION),...files(path.join(ROOT,'tools/v1024')),...newSources,...fs.readdirSync(path.join(ROOT,'tests')).filter(p=>p.startsWith('v1024')&&p.endsWith('.cjs')).map(p=>path.join(ROOT,'tests',p))]){
 if(!textExt.has(path.extname(file)))continue;
 scanned++;const text=fs.readFileSync(file,'utf8'),relative=path.relative(ROOT,file);
 if(text.includes(os.homedir()+path.sep))leaks.push({file:relative,type:'local user path'});
 for(const [type,pattern]of tokenPatterns)if(pattern.test(text))leaks.push({file:relative,type});
 if(file.startsWith(OUTPUT+path.sep)&&file.endsWith('.md'))for(const m of text.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)){
  const href=m[1].replace(/^<|>$/g,'');if(/^(?:https?:|mailto:|#)/.test(href))continue;
  const target=href.split('#')[0];if(!target)continue;checkedLinks++;
  if(!fs.existsSync(path.resolve(path.dirname(file),target)))brokenLinks.push({file:relative,target});
 }
}
const report={schemaVersion:'avery-v10.2.4-public-evidence-audit/1.0',completedUtc:new Date().toISOString(),scope:'Only new V10.2.4 diagnostic logs/reports normalized; original archives, original source data, scientific binaries and CSV/media bytes untouched.',normalizedDiagnosticFiles:normalized,scannedTextFiles:scanned,checkedReportLinks:checkedLinks,leaks,brokenLinks,passed:leaks.length===0&&brokenLinks.length===0};
fs.writeFileSync(path.join(VALIDATION,'public-evidence-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:report.passed,normalizedDiagnosticFiles:normalized,scannedTextFiles:scanned,checkedReportLinks:checkedLinks,leaks,brokenLinks}));
assert.equal(report.passed,true,'Public evidence must not contain private paths/tokens or broken local report links');

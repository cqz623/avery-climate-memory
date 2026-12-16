#!/usr/bin/env node
'use strict';
// Compare current bytes with the actual merged starting tree, without rewriting it.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),BASE='88fa3ff9e876c3fa76339b12844d4dc0fbfc733a',OUT=path.join(ROOT,'validation/v10.0');
const hash=(b,algorithm='sha256')=>crypto.createHash(algorithm).update(b).digest('hex');
const blob=b=>hash(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
const changes={
 'README.md':'V10 entry workflow, executed findings, reproducibility and limitations; historical numerical overview retained',
 'index.html':'Static Explorer assets and exact additive bridge; all six original inline blocks are recovered byte-for-byte',
 'findings.html':'Executed V10 findings and eight new figures; all original scientific content retained in a dated disclosure archive',
 'methodology.html':'V10 method foreword and resources; thirteen original chapters/formula/provenance anchors retained',
 'publication.js':'Disclosure-aware deep links, dynamic skip target and V10 section navigation only',
 'tools/publication/build.cjs':'Optional V10 presentation adapter; no simulation execution',
 'tests/publication-browser.cjs':'Only intentional three-link primary navigation order contract migrated',
 'tests/publication-documentation.test.cjs':'Dated V9.3 audit hashes checked against their frozen historical snapshot for later presentation files',
 'tests/publication-preservation.test.cjs':'Exact addon removal before original application hash comparison; no scientific assertion waived',
};
function audit(){
 const entries=cp.execFileSync('git',['ls-tree','-r','-z',BASE],{cwd:ROOT,maxBuffer:5*1048576}).toString().split('\0').filter(Boolean).map(s=>{const m=s.match(/^\d+ blob ([a-f0-9]+)\t([\s\S]+)$/);if(!m)throw Error('Unsupported baseline tree entry');return{path:m[2],baselineBlob:m[1]};});
 const records=entries.map(e=>{const p=path.join(ROOT,e.path),exists=fs.existsSync(p),bytes=exists?fs.readFileSync(p):null;return{...e,status:!exists?'missing':blob(bytes)===e.baselineBlob?'identical':'changed',...(bytes?{bytes:bytes.length,sha256:hash(bytes)}:{}),...(changes[e.path]?{authorizedPresentationChange:changes[e.path]}:{})};});
 const unexpected=records.filter(r=>r.status!=='identical'&&!changes[r.path]);
 const original=cp.execFileSync('git',['show',BASE+':index.html'],{cwd:ROOT,maxBuffer:20*1048576,encoding:'utf8'}),current=fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),addon='\n'+fs.readFileSync(path.join(ROOT,'tools/v10/explorer-bridge.js'),'utf8')+'\n';
 if(current.split(addon).length!==2)throw Error('The reviewable bridge must occur exactly once');
 const scripts=s=>[...s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!(/\bsrc=/.test(m[1]))).map(m=>({id:m[1].match(/\bid="([^"]+)"/)?.[1]||null,bytes:Buffer.byteLength(m[2]),sha256:hash(m[2])}));
 const baselineScripts=scripts(original),recovered=scripts(current.replace(addon,''));
 const inline=baselineScripts.map((s,i)=>({...s,index:i,identical:JSON.stringify(s)===JSON.stringify(recovered[i])}));
 const result={schemaVersion:'avery-v10-current-preservation/1.0',baselineCommit:BASE,baselineTrackedFiles:records.length,identicalBaselineFiles:records.filter(r=>r.status==='identical').length,expectedChangedFiles:records.filter(r=>r.status!=='identical'&&changes[r.path]),unexpectedChanges:unexpected,originalInlineScripts:inline,bridge:{path:'tools/v10/explorer-bridge.js',sha256:hash(addon.slice(1,-1)),role:'Separate presentation/worker-history lifecycle adapter. Every original function body, scientific formula and packed dataset remains exact.'},scientificRoots:['avery_spatial_data.json','research/','data/','methodology/','validation/v9.1/','validation/v9.2/','validation/v9.3/'],files:records};
 result.passed=unexpected.length===0&&inline.length===6&&inline.every(s=>s.identical);
 fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(path.join(OUT,'preservation.json'),JSON.stringify(result,null,2)+'\n');if(!result.passed)throw Error('Unexplained baseline mutation');
 console.log(JSON.stringify({baselineFiles:records.length,unchanged:result.identicalBaselineFiles,expectedChanges:result.expectedChangedFiles.map(r=>r.path),originalInlineBlocks:inline.length,passed:result.passed}));return result;
}
if(require.main===module)audit();module.exports={audit};

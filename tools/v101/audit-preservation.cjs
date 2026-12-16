#!/usr/bin/env node
'use strict';
// Read-only comparison with merged main and the before-run source freeze.
// This writes only a new V10.1 audit report. It never runs scientific experiments.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),BASE='4c2d418be4e1c9999d91ebd18de61ef77be2c95d';
const FREEZE='validation/v10.1/before/source-freeze.json',OUTPUT='validation/v10.1/preservation.json';
const AUTHORIZED=Object.freeze({
 'README.md':'V10.1 workflow, explicit scientific scopes, supporting replay and documentation links.',
 'index.html':'Additive V10.1 adapter and external assets. Recover every baseline inline byte by removing the exact new adapter; recover original inline bytes by removing both exact adapters.',
 'tools/publication/build.cjs':'Add the separate V10.1 static presentation adapter to the existing reproducible builder.',
 'tests/publication-preservation.test.cjs':'Remove both exact additive adapters before retaining original inline-script hash assertions.',
 'tests/v10-explorer-browser.cjs':'Narrow presentation migration: native disclosure actions for lazy paired histories/manual plan, primary-tab selector scoping and animation-frame synchronization. All79 original assertions and their thresholds remain exact after only two selector scopes are normalized.',
});
const sha=(value,algorithm='sha256')=>crypto.createHash(algorithm).update(value).digest('hex');
const blob=value=>sha(Buffer.concat([Buffer.from('blob '+value.length+'\0'),value]),'sha1');
const bytes=file=>fs.readFileSync(path.join(ROOT,file));
const read=file=>JSON.parse(bytes(file));
const historical=file=>cp.execFileSync('git',['show',BASE+':'+file],{cwd:ROOT,maxBuffer:25*1048576});
function requireTrue(value,label){if(!value)throw Error(label);}
function inlineScripts(html){return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!(/\bsrc\s*=/.test(m[1]))).map((m,index)=>({index,id:m[1].match(/\bid="([^"]+)"/)?.[1]||null,bytes:Buffer.byteLength(m[2]),sha256:sha(m[2])}));}
function removeExact(html,file){const addon='\n'+bytes(file).toString('utf8')+'\n';requireTrue(html.split(addon).length===2,'Adapter must occur exactly once: '+file);return html.replace(addon,'');}
function compareScripts(before,after){const a=inlineScripts(before),b=inlineScripts(after);requireTrue(a.length===6&&b.length===6,'Expected exactly six original inline blocks');return a.map((s,i)=>({...s,currentSha256:b[i].sha256,identical:JSON.stringify(s)===JSON.stringify(b[i])}));}
// Balanced call extraction retains complete assertion arguments, string literals,
// numeric tolerances and messages. It is an assertion inventory, not a JS evaluator.
function assertions(source){const out=[],pattern=/\bassert\.\w+\(/g;let match;
 while((match=pattern.exec(source))){let i=pattern.lastIndex,depth=1,quote=null;
  for(;i<source.length&&depth;i++){const c=source[i];if(quote){if(c==='\\')i++;else if(c===quote)quote=null;continue;}if(c==='"'||c==="'"||c==='`'){quote=c;continue;}if(c==='(')depth++;else if(c===')')depth--;}
  requireTrue(depth===0,'Unterminated original assertion inventory');out.push(source.slice(match.index,i));pattern.lastIndex=i;
 }return out;
}
function normalizeTabScope(value){return value.replaceAll("'#explorerMapBar [role=tab]'","'[role=tab]'").replaceAll("'#explorerMapBar [role=tab][tabindex=\"0\"]'","'[role=tab][tabindex=\"0\"]'");}
function audit(){
 const startedUtc=new Date().toISOString(),freeze=read(FREEZE),freezeMap=new Map(freeze.files.map(f=>[f.path,f]));
 requireTrue(freeze.startingMain===BASE&&freeze.trackedFiles===2485&&freezeMap.size===2485,'Unexpected before source freeze');
 const tree=cp.execFileSync('git',['ls-tree','-r','-z',BASE],{cwd:ROOT,maxBuffer:5*1048576}).toString().split('\0').filter(Boolean).map(line=>{const m=line.match(/^(\d+) blob ([a-f0-9]{40})\t([\s\S]+)$/);requireTrue(m,'Unsupported baseline tree entry');return{mode:m[1],path:m[3],baselineBlob:m[2]};});
 requireTrue(tree.length===2485&&tree.every(e=>freezeMap.has(e.path)),'Freeze paths differ from actual merged main tree');
 const records=tree.map(entry=>{const file=path.join(ROOT,entry.path),frozen=freezeMap.get(entry.path);let current=null;
  if(fs.existsSync(file)&&fs.lstatSync(file).isFile())current=fs.readFileSync(file);
  const status=!current?'missing':blob(current)===entry.baselineBlob?'identical':'changed';
  // For identical files, their actual baseline Git blob and current SHA verify the
  // freeze together. Only the five authorized changed files need a git-show read.
  const original=status==='identical'?current:historical(entry.path),baselineSha256=sha(original),freezeMatchesBaseline=baselineSha256===frozen.sha256&&original.length===frozen.bytes;
  return{...entry,status,baselineBytes:original.length,baselineSha256,freezeSha256:frozen.sha256,freezeMatchesBaseline,currentBytes:current?.length??null,currentSha256:current?sha(current):null,...(AUTHORIZED[entry.path]?{authorizedPresentationChange:AUTHORIZED[entry.path]}:{})};
 });
 const unexpectedChanges=records.filter(r=>r.status!=='identical'&&!AUTHORIZED[r.path]),missingFiles=records.filter(r=>r.status==='missing'),freezeMismatches=records.filter(r=>!r.freezeMatchesBaseline),expectedChangedFiles=records.filter(r=>r.status!=='identical'&&AUTHORIZED[r.path]);
 const originalIndex=historical('index.html').toString('utf8'),currentIndex=bytes('index.html').toString('utf8');
 const newAdapter='tools/v101/explorer-bridge.js',priorAdapter='tools/v10/explorer-bridge.js';
 const baselineInlineScripts=compareScripts(originalIndex,removeExact(currentIndex,newAdapter));
 const originalInlineScripts=compareScripts(removeExact(originalIndex,priorAdapter),removeExact(removeExact(currentIndex,newAdapter),priorAdapter));
 const blocks=html=>Object.fromEntries([...html.matchAll(/<script\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>[m[1],m[2]])),baselineBlocks=blocks(originalIndex),currentBlocks=blocks(currentIndex);
 const protectedBlocks=Object.fromEntries(['geomData','climateData','workerCode'].map(id=>[id,{bytes:Buffer.byteLength(currentBlocks[id]),sha256:sha(currentBlocks[id]),baselineSha256:sha(baselineBlocks[id]),identical:currentBlocks[id]===baselineBlocks[id]}]));
 const climate=JSON.parse(currentBlocks.climateData),baselineClimate=JSON.parse(baselineBlocks.climateData);
 const climateDatasets=Object.keys(climate).map(key=>({key,encodedBytes:Buffer.byteLength(climate[key]),encodedSha256:sha(climate[key]),identical:climate[key]===baselineClimate[key]}));
 const spatial=JSON.parse(bytes('avery_spatial_data.json')),faceIds=spatial.geometry.triangle_face_ids,seen=new Set(faceIds);
 const originalFaces={count:spatial.metadata.face_count,minimum:Math.min(...seen),maximum:Math.max(...seen),distinctTriangleFaceIds:seen.size,originalAreaCount:spatial.geometry.face_areas.length,allOriginalFacesRepresented:seen.size===29468&&Math.min(...seen)===0&&Math.max(...seen)===29467,registrationAndImportedPriority:'The entire original spatial JSON and original viewer inline scripts are byte-identical; registration, source coordinates and imported priority records are preserved.'};
 const protocol=read('outputs/V10.0/experiment-configurations.json'),baselineProtocol=JSON.parse(historical('outputs/V10.0/experiment-configurations.json'));
 const plan=read('outputs/V10.0/monitoring-plan.json'),baselinePlan=JSON.parse(historical('outputs/V10.0/monitoring-plan.json'));
 const execution=read('outputs/V10.0/engine-reproduction.json'),summary=read('outputs/V10.0/experiment-summary.json');
 const original240Configurations={scope:'Preservation of the actual archived execution report and entire raw artifact; this audit does not rerun or newly claim240 scientific executions.',protocolId:plan.protocolId,expectedDesign:protocol.expectedDesign,execution:execution.execution,rawArtifact:execution.rawArtifact,rawArtifactIdenticalToBaseline:records.find(r=>r.path===execution.rawArtifact.path)?.status==='identical',rawArtifactMatchesExecutionSha256:sha(bytes(execution.rawArtifact.path))===execution.rawArtifact.sha256,primaryCases:protocol.primaryCases.length,sensitivityCases:protocol.sensitivityCases.length,summaryCases:summary.cases.length,uniqueOriginalAnnualInvocations:execution.execution.originalAnnualInvocations,designCount:protocol.primaryCases.length*(protocol.periods.reference.years.length+protocol.periods.future.years.length)+protocol.sensitivityCases.length*10};
 const scientificTolerances={protocolPrecision:protocol.precision,protocolDurationGuard:protocol.duration.firstDayAmbiguityTolerance,unchanged:JSON.stringify(protocol.precision)===JSON.stringify(baselineProtocol.precision)&&JSON.stringify(protocol.duration)===JSON.stringify(baselineProtocol.duration),grasshopper:execution.grasshopper};
 const oldBrowser=historical('tests/v10-explorer-browser.cjs').toString(),newBrowser=bytes('tests/v10-explorer-browser.cjs').toString(),oldAssertions=assertions(oldBrowser),newAssertions=assertions(newBrowser).map(normalizeTabScope);
 const retainedBrowserAssertions={baselineCount:oldAssertions.length,currentCount:newAssertions.length,identicalAfterOnlyTwoPrimaryTabSelectorScopes:JSON.stringify(oldAssertions)===JSON.stringify(newAssertions),normalization:["'#explorerMapBar [role=tab]' → '[role=tab]'","'#explorerMapBar [role=tab][tabindex=\"0\"]' → '[role=tab][tabindex=\"0\"]'"],baselineAssertionSha256:sha(JSON.stringify(oldAssertions)),normalizedCurrentAssertionSha256:sha(JSON.stringify(newAssertions)),scope:'Native disclosure and frame waits migrate actions only. This inventory compares every original assertion argument and numeric threshold, not merely assertion counts.'};
 const candidatePlan={budget:plan.budget,candidates:plan.candidates.map(c=>({candidateId:c.candidateId,faceId:c.faceId,regionIndex:c.regionIndex})),candidateCount:plan.candidates.length,byteIdenticalToBaseline:records.find(r=>r.path==='outputs/V10.0/monitoring-plan.json')?.status==='identical',sameCandidateRecords:JSON.stringify(plan.candidates)===JSON.stringify(baselinePlan.candidates),fieldVerified:plan.fieldVerified};
 const protectedRoots=['outputs/','outputs/V10.0/','research/','data/','methodology/','validation/'],protectedRootSummary=protectedRoots.map(root=>{const all=records.filter(r=>r.path.startsWith(root));return{root,baselineFiles:all.length,identicalFiles:all.filter(r=>r.status==='identical').length,unexpectedChanges:all.filter(r=>r.status!=='identical').map(r=>r.path)};});
 const allowedDiffs=Object.entries(AUTHORIZED).map(([file,reason])=>{const diff=cp.execFileSync('git',['diff','--no-ext-diff','--no-color',BASE,'--',file],{cwd:ROOT,encoding:'utf8',maxBuffer:2*1048576});return{path:file,reason,diffSha256:sha(diff),diff};});
 const newPaths=[...new Set([
  ...cp.execFileSync('git',['ls-files','--others','--exclude-standard','-z'],{cwd:ROOT,maxBuffer:5*1048576}).toString().split('\0'),
  ...cp.execFileSync('git',['diff','--name-only','--diff-filter=A','-z',BASE],{cwd:ROOT,maxBuffer:5*1048576}).toString().split('\0'),
 ].filter(Boolean))].sort();
 const prerequisitePath='validation/v10.1/before/deployed-prerequisite.json',prerequisite=read(prerequisitePath);
 const result={schemaVersion:'avery-v101-current-preservation/1.0',startedUtc,baselineCommit:BASE,sourceFreeze:{path:FREEZE,sha256:sha(bytes(FREEZE)),startingMain:freeze.startingMain,capturedUtc:freeze.capturedUtc,trackedFiles:freeze.trackedFiles,baselineTreeMatchesFreeze:freezeMismatches.length===0},baselineTrackedFiles:records.length,identicalBaselineFiles:records.filter(r=>r.status==='identical').length,authorizedExistingFileWhitelist:AUTHORIZED,expectedChangedFiles,unexpectedChanges,missingFiles,freezeMismatches,protectedRootSummary,baselineInlineScripts,originalInlineScripts,adapters:{old:{path:priorAdapter,sha256:sha(bytes(priorAdapter)),baselineFileUnchanged:records.find(r=>r.path===priorAdapter)?.status==='identical'},added:{path:newAdapter,sha256:sha(bytes(newAdapter))},comparison:'Remove only the exact V10.1 addon from current to recover all six merged-main inline scripts. For pre-adapter scientific scripts, remove both exact addons from current and the existing exact V10 addon from main; all six remaining blocks match byte-for-byte.'},protectedBlocks,climateDatasets,spatialJson:records.find(r=>r.path==='avery_spatial_data.json'),originalFaces,scientificTolerances,original240Configurations,candidatePlan,retainedBrowserAssertions,allowedDiffs,newFileScope:{comparedBaselinePathsOnly:true,note:'New V10.1 modules, support data, tests, documentation and validation artifacts are not baseline mutations. This audit and its generated report are intentionally excluded from source-freeze comparison and their own recursive hashes.',newPathCount:newPaths.length,newPathList:newPaths.filter(p=>p!==OUTPUT)},prerequisiteEvidence:{path:prerequisitePath,sha256:sha(bytes(prerequisitePath)),recordedCheckUtc:prerequisite.checkedUtc,startingMain:prerequisite.startingMain,passed:prerequisite.passed,prerequisite:prerequisite.prerequisite,note:'The preserved baseline session contains the GitHub PR16/main verification and deployed-byte checks. This local audit performs no network request; it validates that recorded merged commit and the actual Git tree.'},files:records,finishedUtc:new Date().toISOString()};
 result.passed=records.length===2485&&missingFiles.length===0&&prerequisite.passed&&prerequisite.prerequisite?.merged===true&&prerequisite.prerequisite.mergeCommit===BASE&&prerequisite.prerequisite.verifiedMain===BASE&&expectedChangedFiles.length===5&&unexpectedChanges.length===0&&freezeMismatches.length===0&&baselineInlineScripts.every(r=>r.identical)&&originalInlineScripts.every(r=>r.identical)&&Object.values(protectedBlocks).every(r=>r.identical)&&climateDatasets.length===6&&climateDatasets.every(r=>r.identical)&&originalFaces.count===29468&&originalFaces.allOriginalFacesRepresented&&originalFaces.originalAreaCount===29468&&scientificTolerances.unchanged&&retainedBrowserAssertions.baselineCount===79&&retainedBrowserAssertions.identicalAfterOnlyTwoPrimaryTabSelectorScopes&&candidatePlan.budget===6&&candidatePlan.candidateCount===6&&candidatePlan.sameCandidateRecords&&original240Configurations.uniqueOriginalAnnualInvocations===240&&original240Configurations.designCount===240&&original240Configurations.rawArtifactIdenticalToBaseline&&original240Configurations.rawArtifactMatchesExecutionSha256&&protectedRootSummary.every(r=>!r.unexpectedChanges.length);
 fs.mkdirSync(path.dirname(path.join(ROOT,OUTPUT)),{recursive:true});fs.writeFileSync(path.join(ROOT,OUTPUT),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({baselineFiles:records.length,identicalFiles:result.identicalBaselineFiles,authorizedChanges:expectedChangedFiles.map(r=>r.path),unexpectedChanges:unexpectedChanges.map(r=>r.path),originalInlineScripts:originalInlineScripts.length,originalBrowserAssertions:retainedBrowserAssertions.baselineCount,passed:result.passed}));
 requireTrue(result.passed,'V10.1 preservation audit failed; inspect '+OUTPUT);return result;
}
if(require.main===module)audit();module.exports={audit,inlineScripts,removeExact,assertions,normalizeTabScope};

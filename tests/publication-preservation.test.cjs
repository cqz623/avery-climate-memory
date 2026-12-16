'use strict';
// V9.3 live scientific preservation. No model equations or research experiments are added.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),base='b2e123fb7c304b10b96fc7951e32d4ca862b93a4';
const bytes=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(bytes(p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const audit=json('validation/v9.3/preservation.json'),spatial=json('avery_spatial_data.json');
const currentIndex=()=>bytes('index.html').toString();
function script(id){const m=currentIndex().match(new RegExp('<script\\b[^>]*\\bid="'+id+'"[^>]*>([\\s\\S]*?)</script>'));assert.ok(m,id);return m[1];}

test('V9.3 whole-baseline audit has no unexplained scientific or original-evidence edits',()=>{
 assert.equal(audit.baselineCommit,base);assert.equal(audit.baselineFileCount,1293);assert.equal(audit.passed,true);assert.deepEqual(audit.unexpectedChanges,[]);assert.deepEqual(audit.newScientificAssets,[]);
 for(const f of audit.files.filter(f=>f.protected)){assert.equal(f.status,'identical',f.path);assert.equal(sha(bytes(f.path)),f.baselineSha256,f.path);}
});

test('every original inline block remains exact after removing the three separately tested presentation adapters',()=>{
 let original=currentIndex();
 for(const file of ['tools/v10/explorer-bridge.js','tools/v101/explorer-bridge.js','tools/v102/explorer-bridge.js']){
  const addon='\n'+bytes(file).toString()+'\n';assert.equal(original.split(addon).length,2,'exactly one reviewable addon: '+file);original=original.replace(addon,'');
 }
 const all=[...original.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!(/\bsrc=/.test(m[1]))).map(m=>m[2]);
 assert.equal(audit.originalInlineScripts.length,6);
 for(const record of audit.originalInlineScripts){assert.equal(record.identical,true,record.id);assert.ok(all.some(body=>sha(Buffer.from(body))===record.baselineSha256),record.id);}
});

test('all29,468 original face fields, areas, triangle ownership, supplied centers and seven site IDs are preserved',()=>{
 const n=spatial.metadata.face_count;assert.equal(n,29468);assert.equal(spatial.metadata.model_units,'Feet');assert.equal(spatial.metadata.coordinate_system,'Rhino Z-up');
 assert.equal(spatial.geometry.face_areas.length,n);assert.equal(spatial.geometry.face_centers.length,3*n);
 assert.equal(spatial.geometry.face_areas.reduce((s,a)=>s+a,0),46502.70309410289);
 for(const field of Object.values(spatial.face_data)){assert.equal(field.length,n);assert.ok(field.every(Number.isFinite));}
 assert.ok(spatial.geometry.triangle_face_ids.every(i=>Number.isInteger(i)&&i>=0&&i<n));
 assert.deepEqual(spatial.monitoring_sites.map(s=>s.face_id),[27916,10650,15665,2750,15238,9693,13450]);
 for(const site of spatial.monitoring_sites)assert.deepEqual(site.position,spatial.geometry.face_centers.slice(3*site.face_id,3*site.face_id+3));
});

test('the six original CMIP6 inputs retain exact packed bytes and Gregorian daily coverage',()=>{
 const data=JSON.parse(script('climateData'));assert.equal(Object.keys(data).length,6);
 const expected=Object.keys(json('research/config/legacy-experiments.json').normalizationByExperiment).sort();assert.deepEqual(Object.keys(data).sort(),expected);
 for(const value of Object.values(data)){const b=Buffer.from(value,'base64');assert.equal(b.length,11322*5*8);const a=new Float64Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));assert.ok(a.every(Number.isFinite));}
 const original=audit.originalInlineScripts.find(r=>r.id==='climateData');assert.equal(sha(Buffer.from(script('climateData'))),original.baselineSha256);
});

test('all executed research results, protocol seals, frozen references and findings remain byte-identical',()=>{
 const records=audit.files.filter(f=>f.path.startsWith('research/')||f.path.startsWith('data/')||f.path.startsWith('methodology/'));
 assert.ok(records.length>150);for(const f of records){assert.equal(f.status,'identical',f.path);assert.equal(sha(bytes(f.path)),f.baselineSha256,f.path);}
 assert.equal(sha(bytes('research/experiment-matrix.json')),'19717eddf3137d5381a6f2767afcdd873cf467ea63528d25fc579313dc681e86');
});

test('all44 original scientific figures retain their exact vector/raster assets and provenance',()=>{
 const charts=json('research/figures/chart-manifest.json').figures,maps=json('research/figures/maps/publication-manifest.json').maps;
 assert.equal(charts.length,17);assert.equal(maps.length,27);assert.equal(new Set([...charts,...maps].map(x=>x.id)).size,44);
 for(const f of [...charts,...maps])for(const ext of ['svg','png'])assert.equal(sha(bytes(f[ext])),f.sha256[ext],f.id+' '+ext);
});

test('published methodology and research archives/manifests remain immutable snapshots',()=>{
 const names=['methodology/avery-v9.1-traceability.zip','methodology/package-manifest.json','research/avery-v9.2-research.zip','research/artifact-manifest.json'];
 assert.equal(audit.archivesPreserved,true);for(const name of names){const record=audit.files.find(f=>f.path===name);assert.ok(record);assert.equal(sha(bytes(name)),record.baselineSha256,name);}
});

test('all original scientific tests remain unchanged and the two migrated contract sources remain accessible',()=>{
 const migrated=new Set(['tests/methodology-package.test.cjs','tests/research-publication.test.cjs']);
 for(const f of audit.files.filter(f=>f.path.startsWith('tests/'))){if(migrated.has(f.path)){assert.equal(sha(bytes('validation/v9.3/baseline-contract-tests/'+path.basename(f.path))),f.baselineSha256,f.path);}else assert.equal(sha(bytes(f.path)),f.baselineSha256,f.path);}
});

test('complete live methodology keeps thirteen chapters, exact formula anchors and seven unresolved sources',()=>{
 const html=bytes('methodology.html').toString(),chapters=['objective','geometry','climate-data','wind-driven-rain','solar-radiation','climate-memory','temporal-simulation','normalization','sensitivity','monitoring','verification','limitations','references'];
 for(const id of chapters)assert.ok(html.includes('id="'+id+'"'),id);
 const formulas=json('methodology/formulas.json').formulas;assert.equal(formulas.length,32);for(const f of formulas)assert.ok(html.includes('id="formula-'+f.id+'"'),f.id);
 assert.equal(json('methodology/unresolved-sources.json').issues.length,7);for(const issue of json('methodology/unresolved-sources.json').issues)assert.ok(html.includes('id="unresolved-'+issue.id+'"'),issue.id);
});

test('the consolidated overview references only existing findings and reused publication figures',()=>{
 const overview=json('publication/overview.json'),findings=json('research/findings-data.json'),assertions=new Map(findings.assertions.map(a=>[a.id,a]));
 assert.equal(overview.version,'V9.3');assert.equal(overview.scientificSource,'research/findings-data.json');assert.equal(overview.sourceSha256,sha(bytes(overview.scientificSource)));
 assert.deepEqual(overview.items.map(i=>i.groupId),['E1','E2','E3','E4','E5','E6']);
 const chapters=new Set(['objective','geometry','climate-data','wind-driven-rain','solar-radiation','climate-memory','temporal-simulation','normalization','sensitivity','monitoring','verification','limitations','references']);
 for(const item of overview.items){assert.ok(item.assertionIds.length);for(const id of item.assertionIds){assert.ok(assertions.has(id),id);assert.equal(assertions.get(id).group,item.groupId,id);}for(const chapter of item.methodChapters)assert.ok(chapters.has(chapter),chapter);}
 const figures=json('research/figures/chart-manifest.json').figures;assert.equal(overview.figures.length,2);
 for(const f of overview.figures){const original=figures.find(x=>x.id===f.id);assert.ok(original);assert.equal(f.svg,original.svg);assert.equal(f.png,original.png);assert.equal(sha(bytes(f.svg)),original.sha256.svg);assert.equal(sha(bytes(f.png)),original.sha256.png);}
});

test('E4 overview keeps mean face-level sensitivity range separate from a building-wide climate effect size',()=>{
 const item=json('publication/overview.json').items.find(i=>i.groupId==='E4');assert.ok(item);
 assert.match(item.qualification,/face.level/i);assert.match(item.qualification,/building/i);assert.match(item.qualification,/not.*compar|not.*equiv/i);
 const html=bytes('findings.html').toString();assert.ok(html.includes('publication-overview-table'));assert.ok(html.includes(item.qualification.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')));
});

test('the optional V9.3 presentation builder is byte-deterministic and leaves every protected baseline file exact',()=>{
 const outputs=['index.html','methodology.html','findings.html','publication/overview.json','publication/configurations.json'];
 const before=new Map(outputs.map(p=>[p,bytes(p)]));
 execFileSync(process.execPath,['tools/publication/build.cjs'],{cwd:root,stdio:'pipe'});
 for(const p of outputs)assert.deepEqual(bytes(p),before.get(p),p);
 for(const f of audit.files.filter(f=>f.protected))assert.equal(sha(bytes(f.path)),f.baselineSha256,f.path);
});

module.exports={};

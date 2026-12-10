'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p));const json=p=>JSON.parse(read(p));const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const f=json('research/findings-data.json'),report=read('research/report.txt').toString();
function resolve(p,ptr){const source=json(p);return ptr.split('/').slice(1).reduce((v,k)=>v[k.replace(/~1/g,'/').replace(/~0/g,'~')],source);}

test('all six research groups keep question, method, results, interpretation and conditional implication separate',()=>{
 assert.equal(f.schemaVersion,'avery-research-findings/1.0');assert.deepEqual(f.groups.map(g=>g.id),['E1','E2','E3','E4','E5','E6']);const ids=new Map(f.assertions.map(a=>[a.id,a]));assert.equal(ids.size,f.assertions.length);
 for(const g of f.groups){assert.ok(g.question&&g.method);for(const [field,level]of [['directResults','A'],['interpretation','B'],['conditionalImplications','C']]){assert.ok(g[field].length);for(const id of g[field]){assert.equal(ids.get(id).group,g.id);assert.equal(ids.get(id).level,level);assert.ok(report.includes(ids.get(id).text));}}assert.ok(g.limitations.length>=2);}
});

test('every numerical assertion and compound evidence value exactly resolves to executed JSON source with its declared checksum',()=>{
 for(const a of f.assertions){if(a.level!=='A')continue;assert.deepEqual(a.value,resolve(a.support.path,a.support.pointer),a.id);assert.equal(sha(read(a.support.path)),a.support.sha256,a.id);assert.ok(a.evidence.length);for(const e of a.evidence){assert.deepEqual(e.value,resolve(e.support.path,e.support.pointer),a.id+' '+e.support.pointer);assert.equal(sha(read(e.support.path)),e.support.sha256);if(typeof e.value==='number')assert.ok(Number.isFinite(e.value));}}
});

test('all human table cells containing numerical quantities retain direct source assertion IDs',()=>{
 assert.equal(f.tables.length,9);const ids=new Map(f.assertions.map(a=>[a.id,a]));for(const t of f.tables){assert.equal(t.rows.length,t.cells.length);for(let i=0;i<t.rows.length;i++){assert.equal(t.rows[i].length,t.headers.length);assert.equal(t.cells[i].length,t.headers.length);for(let j=0;j<t.rows[i].length;j++){const id=t.cells[i][j],display=t.rows[i][j];if(!Number.isNaN(Number(display)))assert.ok(id,'Unreferenced numeric table cell '+t.id+' '+i+','+j);if(id){assert.ok(ids.has(id));const actual=ids.get(id).value;const expected=typeof actual==='number'?(Number.isInteger(actual)?String(actual):actual.toFixed(6)):Array.isArray(actual)?actual.join(', '):String(actual);assert.equal(display,expected);}}}}
});

test('interpretations and implications are explicitly nonmeasurement claims derived from identified direct results',()=>{
 const ids=new Map(f.assertions.map(a=>[a.id,a]));for(const a of f.assertions.filter(a=>a.level==='B'||a.level==='C')){assert.equal(a.value,null);assert.ok(a.derivedFrom.length);for(const id of a.derivedFrom)assert.equal(ids.get(id).level,'A');assert.ok(fs.existsSync(path.join(root,a.support.path)));}assert.match(report,/physically uncalibrated/);assert.match(report,/No material moisture measurement/);assert.match(report,/fieldVerified=false/);
});

test('ensemble median, single-date wetness transitions and post hoc ranking are not mislabeled',()=>{
 assert.match(f.assertions.find(a=>a.id==='E2-median').text,/means of facewise three-model median/);assert.match(report,/not medians of the three building-wide/);assert.match(report,/not an annual class-transition matrix/);assert.match(report,/Exploratory persistent-ranking criteria were declared after/);assert.match(f.assertions.find(a=>a.id==='E1-persistent-exploratory').text,/Exploratory post hoc/);
});

test('historical events retain dates, gridded forcing and actual subsequent-weather limitations',()=>{
 const a=f.assertions.find(a=>a.id==='E5-max-rain');assert.ok(a.text.includes('2024-03-23'));assert.ok(a.evidence.some(e=>e.support.pointer==='/events/0/start'));assert.match(a.text,/actual subsequent forcing/);assert.match(report,/not controlled dry-down experiments/);assert.match(report,/maximum-day and maximum-three-day selections overlap/);assert.match(report,/not direct Avery or masonry observations/);
});

test('monitoring report uses controlled one-axis comparisons and preserves the preregistered unverified proposal',()=>{
 const a=f.assertions.find(a=>a.id==='E6-proposal'),s=json('research/results/monitoring/e6-summary.json');assert.deepEqual(a.value,s.recommendedPlan.ids);assert.equal(a.evidence[1].value,false);assert.match(a.text,/not chosen as a data-selected best plan/);const stable=f.assertions.find(a=>a.id==='E6-controlled-stability');assert.ok(stable.evidence.every(e=>e.support.path==='research/results/monitoring/e6-controlled-stability.json'));assert.match(stable.text,/one registered configuration factor at a time/);
});

test('all seven unresolved provenance records remain explicit in the report and methodology stays the source of limitations',()=>{
 for(const issue of json('methodology/unresolved-sources.json').issues){assert.ok(report.includes(issue.id));assert.ok(report.includes(issue.title));}assert.match(report,/No direct masonry moisture measurement, physical calibration, independent field validation/);assert.match(report,/V9.3 remains future/);
});

test('report and machine-readable findings regenerate byte-identically from executed results',()=>{
 const before=[read('research/report.txt'),read('research/findings-data.json')];execFileSync(process.execPath,['tools/research/report.cjs'],{cwd:root,stdio:'pipe'});assert.deepEqual(read('research/report.txt'),before[0]);assert.deepEqual(read('research/findings-data.json'),before[1]);assert.equal(f.generatorSha256,sha(read('tools/research/report.cjs')));for(const s of f.sources)assert.equal(sha(read(s.path)),s.sha256);
});

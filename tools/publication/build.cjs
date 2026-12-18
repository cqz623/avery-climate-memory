#!/usr/bin/env node
'use strict';
// V9.3 publication presentation. Scientific inputs, results and archived packages
// are read-only. The committed site does not require this optional generator.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const {member}=require('./archive.cjs');
const V10=require('../v10/build-site.cjs');
const V101=require('../v101/build-site.cjs');
const V102=require('../v102/build-site.cjs');
const V103=require('../v103/build-site.cjs');
const V1031=require('../v1031/build-site.cjs');
const ROOT=path.resolve(__dirname,'../..'),BASE='b2e123fb7c304b10b96fc7951e32d4ca862b93a4';
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const write=(p,s)=>fs.writeFileSync(path.join(ROOT,p),p.endsWith('.html')?V1031.adaptPage(V103.adaptPage(s,p),p):s);
const resources=read('publication/resources.json'),findingData=read('research/findings-data.json'),legacy=read('research/results/legacy/summary.json');
const assertions=new Map(findingData.assertions.map(a=>[a.id,a]));
const title='Avery Hall Climate Memory',subtitle='Climate-driven modeling of masonry moisture response and conservation priorities';
const author='An academic computational research project by Qizhen Chen at Columbia GSAPP.';
const description='Grasshopper-derived environmental exposure fields inform dynamic annual and seasonal climate-memory models, future climate comparisons, sensitivity, uncertainty and computational monitoring recommendations.';
const navigation=current=>`<nav class="publication-nav${current==='simulation'?' publication-sidebar-nav':''}" id="publicationNav" aria-label="Primary research sections">${[['simulation','index.html','Simulation'],['methodology','methodology.html','Methodology'],['findings','findings.html','Research Findings']].map(([id,url,label])=>`<a href="${url}"${id===current?' aria-current="page"':''}${current==='simulation'&&id!=='simulation'?` id="${id==='methodology'?'researchMethodologyLink':'researchFindingsLink'}" target="_blank" rel="noopener"`:''}>${label}</a>`).join('')}</nav>`;
const identity=`<div class="publication-project-identity"><p class="publication-subtitle">${subtitle}</p><p class="publication-credit">${author}</p><p class="publication-description">${description}</p></div>`;
const limitation=`<p class="publication-limit">Dimensionless, physically uncalibrated index. No field measurements, physical calibration or independent physical validation. <a href="methodology.html#limitations">Scientific limitations</a>.</p>`;
function footer(){return `<footer class="publication-footer" id="publicationResources"><p><strong>${title}</strong><br>${author}</p><details id="publicationDownloads"><summary>Downloads &amp; reproducibility resources</summary><div class="publication-resource-grid">${resources.groups.map(g=>`<div><h3>${h(g.title)}</h3><ul>${g.resources.map(r=>`<li><a href="${h(r.path||r.url)}"${r.download?' download':''}>${h(r.title)}</a>${r.bytes?`<span class="publication-resource-size">${h(r.format)} · ${h(r.sizeLabel||((r.bytes/1048576).toFixed(2)+' MiB'))}${r.largeDownload?' · large download':''}</span>`:''}</li>`).join('')}</ul></div>`).join('')}</div></details><p><a href="publication/V9.3-release-notes.txt">V9.3 release summary</a> · <a href="publication/project-inventory.txt">Project inventory</a> · <a href="publication/publication-readiness.txt">Publication readiness</a></p><p>Computational research only; conservation and monitoring implications require independent site review. Original imported monitoring scores remain fixed. No physical observation or calibration module is introduced.</p></footer>`;}
const chapterLinks={objective:['questions','design'],geometry:['E1','E6'],'climate-data':['E1','E2','E5'],'wind-driven-rain':['E1','E5'],'solar-radiation':['E3'],'climate-memory':['E3','E5'],'temporal-simulation':['E1','E3','E5'],normalization:['E1','E2','E5'],sensitivity:['E2','E4'],monitoring:['E6'],verification:['limitations'],limitations:['limitations'],references:['downloads']};
const groupLinks={E1:['geometry','temporal-simulation','normalization'],E2:['climate-data','normalization','sensitivity'],E3:['solar-radiation','climate-memory'],E4:['sensitivity'],E5:['climate-data','temporal-simulation'],E6:['monitoring','sensitivity']};
const linksForMethod=id=>`<div class="publication-crossrefs">Related research: ${(chapterLinks[id]||[]).map(g=>`<a href="findings.html#${g}">${h(g.startsWith('E')?'Experiment '+g:g==='questions'?'Research questions':g==='design'?'Experimental design':g==='downloads'?'Research resources':'Verification and limitations')}</a>`).join('')}</div>`;
const linksForGroup=id=>`<div class="publication-crossrefs">Relevant methodology: ${(groupLinks[id]||[]).map(c=>`<a href="methodology.html#${c}">${h(c.replaceAll('-',' '))}</a>`).join('')}</div>`;
const overview={schemaVersion:'avery-publication-overview/1.0',version:'V9.3',scientificSource:'research/findings-data.json',sourceSha256:sha(fs.readFileSync(path.join(ROOT,'research/findings-data.json'))),policy:'Reuse verified V9.2 assertions verbatim. Different metrics are not common-scale effect sizes; no new experiment or result.',items:[
 {groupId:'E1',assertionIds:['E1-mean','E1-persistence'],methodChapters:groupLinks.E1,qualification:'A finite individual-year contrast and a matched-period contrast are different designs; neither isolates long-term emissions forcing.'},
 {groupId:'E2',assertionIds:['E2-agreement'],methodChapters:groupLinks.E2,qualification:'The three models are grouped within each scenario. Agreement is descriptive, not calibrated probability.'},
 {groupId:'E3',assertionIds:['E3-transfer-range'],methodChapters:groupLinks.E3,qualification:'Differences concern model formulation under identical forcing; they do not rank physical accuracy.'},
 {groupId:'E4',assertionIds:['E4-rank-robustness'],methodChapters:groupLinks.E4,qualification:'The E4 area-weighted mean face-level sensitivity range is not a building-level climate-change effect size and is not directly comparable with E1 changes. Parameter ranges are computational assumptions.'},
 {groupId:'E5',assertionIds:['E5-max-rain'],methodChapters:groupLinks.E5,qualification:'NASA POWER is gridded reanalysis meteorology and satellite/model solar. The trajectories are modeled, not measured masonry wetting or drying.'},
 {groupId:'E6',assertionIds:['E6-nearest-distance'],methodChapters:groupLinks.E6,qualification:'Computational proximity is distinct from actual measurement coverage, installation feasibility and field verification.'}],figures:[],narrativeStages:['Research question','Environmental exposure','Climate memory simulation','Spatial and temporal response','Sensitivity and uncertainty','Monitoring and conservation implications']};
const chartManifest=read('research/figures/chart-manifest.json');
for(const id of ['E1-annual-trajectory','E6-budget-comparison']){const f=chartManifest.figures.find(f=>f.id===id);overview.figures.push({id,title:f.title,svg:f.svg,png:f.png,caption:f.caption,context:f.context,sha256:f.sha256});}
write('publication/overview.json',JSON.stringify(overview,null,2)+'\n');
function overviewHTML(){return `<div class="publication-overview" id="researchOverview"><h3>Verified research overview</h3><p class="publication-narrative">${overview.narrativeStages.map(h).join(' → ')}</p><p>These studies answer different questions with different quantities. Building-wide means do not describe every localized modeled response; full spatial distributions, orientation groups and individual faces remain available in E1–E6.</p><div class="table-scroll"><table class="publication-overview-table"><caption>Selected verified V9.2 findings; metrics retain their own definitions and units.</caption><thead><tr><th>Study</th><th>Direct computational result and interpretation boundary</th></tr></thead><tbody>${overview.items.map(item=>`<tr><td><a href="#${item.groupId}">${item.groupId}</a></td><td>${item.assertionIds.map(id=>{const a=assertions.get(id);if(!a)throw Error('Unverified assertion '+id);return `<p data-publication-assertion="${id}">${h(a.text)} <a href="${h(a.support.path)}" title="${h(a.support.pointer)}">Data ↗</a></p>`;}).join('')}<p class="methods-note">${h(item.qualification)}</p></td></tr>`).join('')}</tbody></table></div><div class="publication-figure-overview">${overview.figures.map(f=>{const b=fs.readFileSync(path.join(ROOT,f.svg),'utf8').match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);return `<figure data-publication-figure="${f.id}"><a href="${f.png}"><img src="${f.svg}" loading="lazy" width="${Math.round(b[2])}" height="${Math.round(b[3])}" style="aspect-ratio:${b[2]} / ${b[3]}" alt="${h(f.title)}"></a><figcaption>${h(f.title)}. ${h(f.caption)} ${h(f.context)}</figcaption></figure>`;}).join('')}</div><p><a href="#E1">Explore all E1–E6 studies</a> · <a href="#downloads">All original scientific figures and quantitative exports</a> · <a href="methodology.html#limitations">Detailed scientific limitations</a></p></div>`;}
function documentPresentation(html,current){
 html=html.replace(/<title>[^<]*<\/title>/,`<title>${current==='methodology'?'Methodology':'Research Findings'} | ${title}</title>`);
 html=html.replace('</head>','<link rel="stylesheet" href="publication.css"><script src="publication.js" defer></script></head>');
 html=html.replace(/<header class="masthead">[\s\S]*?<\/header>/,`<header class="masthead publication-masthead"><a class="brand" href="index.html">${title}</a>${navigation(current)}</header>`);
 html=html.replace(/(<header class="document-header">[\s\S]*?<\/h1>)/,'$1'+identity);
 html=html.replace(/<div class="document-meta">/,limitation+'<div class="document-meta">');
 html=html.replace(/<footer class="page-footer">[\s\S]*?<\/footer>/,footer());
 return html;
}
let methodology=member(path.join(ROOT,'methodology/avery-v9.1-traceability.zip'),'methodology.html').toString('utf8');
methodology=documentPresentation(methodology,'methodology');
methodology=methodology.replace(/(<section id="([^"]+)"[\s\S]*?)(<\/section>)/g,(_,body,id,end)=>body+linksForMethod(id)+end);
write('methodology.html',V10.adaptMethodology(methodology));
let findings=member(path.join(ROOT,'research/avery-v9.2-research.zip'),'findings.html').toString('utf8');
findings=documentPresentation(findings,'findings');
findings=findings.replace(/(<section id="questions"[\s\S]*?)(<\/section>)/,(_,body,end)=>body+overviewHTML()+end);
findings=findings.replace(/(<section id="(E[1-6])"[\s\S]*?)(<\/section>)/g,(_,body,id,end)=>body+linksForGroup(id)+end);
const bindings=[],bindingNames=['E1-reference','E1-comparison','E3-annual','E3-seasonal','E4-wetting-upper','E4-drying-upper'];let bindingIndex=0;
findings=findings.replace(/(<section id="(E[1-6])"[\s\S]*?)(<\/section>)/g,(_,body,group,end)=>{
 body=body.replace(/(<a class="config-link" href=")([^"]+)(")/g,(_,prefix,encoded,suffix)=>{
  const url=encoded.replaceAll('&amp;','&'),params=new URLSearchParams(url.slice(url.indexOf('#')+1)),id=bindingNames[bindingIndex++];if(!id)throw Error('Unexpected published link');
  const fields=Object.fromEntries(['model','scenario','year','solar','metric','alpha','beta','threshold','day'].map(k=>[k,params.get(k)]));
  const list=legacy[group].cases;const found=list.find(c=>c.key===fields.model+'|'+fields.scenario&&(group==='E3'||c.method===Number(fields.solar))&&(group!=='E4'||c.year===Number(fields.year)));if(!found)throw Error('Missing source experiment '+id);
  bindings.push({id,experimentId:found.id,group,returnPath:'findings.html#'+group,fields,sourceResult:{path:'research/results/legacy/summary.json',pointer:`/${group}/cases/${list.indexOf(found)}`},normalization:legacy.normalization[fields.model+'|'+fields.scenario],initialization:{initialIndex:0,warmup:'complete preceding calendar year; target-year metrics exclude warm-up'},interpretation:'Existing single-year controls for a published experiment arm; the published multi-year experiment definitions and results are unchanged.'});
  params.set('publication',id);return prefix+h('index.html#'+params.toString())+suffix;
 });return body+end;
});
if(bindings.length!==6)throw Error('Expected six preserved experiment links');
write('publication/configurations.json',JSON.stringify({schemaVersion:'avery-publication-configurations/1.0',version:'V9.3',sourceRevision:BASE,policy:'Presentation bindings only. Read-only published definitions; manual settings are exploratory. Original simulation handlers are authoritative.',configurations:bindings},null,2)+'\n');
write('findings.html',V10.adaptFindings(findings));
let index=cp.execFileSync('git',['show',BASE+':index.html'],{cwd:ROOT,encoding:'utf8',maxBuffer:20*1024*1024});
index=index.replace('<title>Avery Hall | Climate Memory</title>',`<title>${title} | Simulation</title>`);
index=index.replace('</head>','<link rel="stylesheet" href="publication.css"></head>');
index=index.replace('<body><div class="wrap">','<body><a class="publication-skip" href="#simulationControls">Skip to simulation controls</a><div class="wrap">');
index=index.replace('</main><aside>','</main><aside class="publication-sidebar control-first-sidebar" id="simulationControls" tabindex="-1">');
const start=index.indexOf('<p class="eyebrow">Tropicalizing Avery Hall · GSAPP</p>');const end=index.indexOf('<div id="status"',start);if(start<0||end<0)throw Error('Original simulator identity not found');
const intro=`<header class="simulation-heading"><h1>${title}</h1>${navigation('simulation')}</header><p id="researchConfigNote" class="note" hidden></p><div id="publicationConfigStatus" class="publication-context" hidden><p id="publicationConfigMessage" role="status" aria-live="polite"></p><p>Source experiment: <span id="publicationExperimentId"></span></p><details><summary>Published settings &amp; fixed assumptions</summary><p id="publicationConfigParameters"></p><p id="publicationConfigAssumptions"></p></details><a id="publicationReturn" href="findings.html">Return to corresponding research findings ↗</a></div>\n`;
index=index.slice(0,start)+intro+index.slice(end);
// Presentation order only. Original control IDs, defaults and event handlers stay intact.
// Keep the direct 02/03/04/06/07 heading anchors used by the historical-weather adapter.
const upload=index.match(/<div class="actions" style="margin-top:8px"><label class="filelabel" for="file"[\s\S]*?<\/div>/);
if(!upload)throw Error('Original optional spatial import not found');
index=index.replace(upload[0],'');
index=index.replace('Reference geometry · Load the Grasshopper spatial export to activate analysis.','Loading built-in spatial data · six climate datasets are included.');
const viewStart=index.indexOf('<h2>01 / View</h2>'),viewEnd=index.indexOf('<h2>02 / Visualization</h2>');
const view=index.slice(viewStart+'<h2>01 / View</h2>'.length,viewEnd),viewActions=view.match(/<div class="actions">[\s\S]*?<\/div>/);
if(!viewActions)throw Error('Original camera buttons not found');
index=index.slice(0,viewStart)+'<h2>01 / View</h2>'+viewActions[0]+'<details id="viewOptions"><summary>Layers &amp; navigation</summary>'+view.replace(viewActions[0],'')+'</details>\n'+index.slice(viewEnd);
const legendStart=index.indexOf('<p id="fixedNote"'),legendEnd=index.indexOf('<h2>03 / Climate & time</h2>',legendStart);
if(legendStart<0||legendEnd<0)throw Error('Original display legend not found');
const displayLegend=index.slice(legendStart,legendEnd);
index=index.slice(0,legendStart)+index.slice(legendEnd);
index=index.replace('<details><summary>Simulation parameters</summary>','<details id="simulationParameters" open><summary>Simulation parameters</summary>');
const parameterNote=index.match(/<p>Fixed priority and six-experiment maps use[^<]*<\/p>/);
if(!parameterNote)throw Error('Original fixed-parameter disclosure not found');
index=index.replace('<details id="simulationParameters" open><summary>Simulation parameters</summary>','<details id="simulationParameters" open><summary>Simulation parameters</summary><div class="simulation-parameter-grid">').replace(parameterNote[0],'</div>');
index=index.replace('<details id="temporalPanel">',displayLegend+'<p class="note control-caveat">Modeled, physically uncalibrated index · <a href="methodology.html#limitations" target="_blank" rel="noopener">limitations ↗</a></p>\n<details id="temporalPanel">');
const dataStart=index.indexOf('<h2>07 / Data</h2>'),dataEnd=index.indexOf('<details><summary>Method & limitations</summary>',dataStart);
if(dataStart<0||dataEnd<0)throw Error('Original data documentation not found');
const spatialNotes=index.slice(dataStart+'<h2>07 / Data</h2>'.length,dataEnd).replace(/<p class="note" style="margin-top:9px">[\s\S]*?<\/p>/,'<p class="note">The building spatial JSON and six CMIP6 datasets load automatically. Replace the spatial JSON only for a custom study or a loading fallback.</p>');
const advanced=`<details id="advancedDataControls"><summary>Advanced · custom data &amp; historical weather</summary><p class="note">Optional research inputs. No uploads are needed to use the built-in building and climate simulations.</p><details id="customSpatialData"><summary>Replace spatial JSON · optional</summary>${spatialNotes}${upload[0]}</details></details>`;
const about=`<details id="projectAbout"><summary>About this research project</summary><p class="eyebrow">Academic computational research · V9.3</p><p class="publication-subtitle">${subtitle}</p><p class="publication-credit">Qizhen Chen · Columbia GSAPP</p><p class="publication-description">${description}</p>${limitation}${parameterNote[0]}<p class="publication-crossrefs"><a href="methodology.html#climate-memory" target="_blank" rel="noopener">Model &amp; initialization ↗</a><a href="findings.html#researchOverview" target="_blank" rel="noopener">Research overview ↗</a></p></details>`;
// This host precedes 07, outside the adapter's legacy/footnote hiding ranges.
index=index.slice(0,dataStart)+advanced+'<h2>07 / Project &amp; methods</h2>'+about+index.slice(dataEnd);
for(const heading of ['01 / View','02 / Visualization','03 / Climate & time'])index=index.replace('<h2>'+heading+'</h2>','<h2 class="control-anchor">'+heading+'</h2>');
index=index.replace('</aside></div>',footer()+'</aside></div>');
index=index.replace('</body></html>','<script src="publication.js"></script><script src="publication-config.js"></script></body></html>');
write('index.html',V102.adaptSimulator(V101.adaptSimulator(V10.adaptSimulator(index))));
console.log('Generated V10.2 animated research Explorer and preserved Advanced Simulation/documents; original scientific assets unchanged.');

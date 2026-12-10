#!/usr/bin/env node
'use strict';
// Publication metadata only: no scientific calculations or result regeneration.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const ROOT=path.resolve(__dirname,'../..'),BASE='b2e123fb7c304b10b96fc7951e32d4ca862b93a4';
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const size=b=>b>=1048576?(b/1048576).toFixed(2)+' MiB':b>=1024?(b/1024).toFixed(1)+' KiB':b+' B';
const file=(id,title,p,format,note='',download=true)=>{const b=fs.readFileSync(path.join(ROOT,p));return{id,title,path:p,format,bytes:b.length,sizeLabel:size(b.length),sha256:sha(b),largeDownload:b.length>=5*1048576,download,note};};
const remote=(id,title,url,note='')=>({id,title,url,format:'Website',bytes:null,sha256:null,largeDownload:false,download:false,note});
const group=(id,title,resources)=>({id,title,resources});
const project={title:'Avery Hall Climate Memory',subtitle:'Climate-driven modeling of masonry moisture response and conservation priorities',author:'Qizhen Chen',affiliation:'Columbia GSAPP',type:'Academic computational research project',website:'https://cqz623.github.io/avery-climate-memory/',repository:'https://github.com/cqz623/avery-climate-memory'};
const groups=[
 group('methodology','Methodology',[
  file('methodology-document','Methodology document','methodology/methodology.txt','TXT','Complete scientific explanations, including expandable details.'),
  file('methodology-package','Methodology traceability package','methodology/avery-v9.1-traceability.zip','ZIP','Preserved V9.1 archival package; scientific provenance and limitations remain unchanged.'),
  file('formula-registry','Exact formula registry','methodology/formulas.json','JSON'),
  file('parameter-registry','Parameter definitions and units','methodology/parameters.json','JSON'),
  file('data-registry','Data sources and processing','methodology/data-sources.json','JSON'),
  file('verified-references','Verified references','methodology/references.json','JSON'),
  file('implementation-map','Pinned implementation anchors','methodology/implementation-map.json','JSON'),
  file('unresolved-sources','Seven unresolved provenance issues','methodology/unresolved-sources.json','JSON','Original scientific-source gaps remain open.')]),
 group('research','Research',[
  file('research-report','Completed E1–E6 research report','research/report.txt','TXT','Direct results, interpretation and conditional conservation implications are separated.'),
  file('experiment-matrix','Sealed experiment matrix','research/experiment-matrix.json','JSON'),
  file('experiment-legacy','E1–E4 experiment configurations','research/config/legacy-experiments.json','JSON'),
  file('experiment-events-monitoring','E5–E6 experiment configurations','research/config/events-monitoring-experiments.json','JSON'),
  file('research-package','Core research reproducibility package','research/avery-v9.2-research.zip','ZIP','Large download. Full legacy face-vector bundles remain separate to avoid duplication.'),
  file('reproduction','Reproduction instructions','research/reproduction.txt','TXT','Optional batch/figure commands; no build is needed to use the static website.')]),
 group('data','Data and statistical summaries',[
  file('legacy-summary','E1–E4 quantitative results','research/results/legacy/summary.json','JSON'),
  file('canonical-face-results','Canonical 29,468-face results','research/results/legacy/E1-ACCESS-CM2-ssp585-seasonal-faces.csv','CSV','ACCESS-CM2 / SSP5-8.5 / Seasonal; original Face ID and face area retained.'),
  file('annual-building-series','Annual building-level series','research/results/legacy/annual-building-series.csv','CSV'),
  file('event-summary','Historical event results','research/results/events/e5-summary.json','JSON'),
  file('event-forcing-history','Historical forcing and modeled building history','research/results/events/weather-building-history.csv','CSV','NASA POWER gridded estimates; not measured masonry response.'),
  file('monitoring-summary','All monitoring strategy results','research/results/monitoring/e6-summary.json','JSON'),
  file('monitoring-table','Monitoring strategy table','research/results/monitoring/strategy-summary.csv','CSV'),
  file('representative-histories','Representative-face daily histories','research/results/tables/representative-face-histories.csv.gz','CSV.gz'),
  file('artifact-manifest','Complete V9.2 output manifest','research/artifact-manifest.json','JSON','Includes separately downloadable full-face result paths and checksums.')]),
 group('figures','Publication figures',[
  file('chart-manifest','All 17 statistical plot records','research/figures/chart-manifest.json','JSON','SVG and high-resolution PNG paths, plotted values, source pointers and hashes.'),
  file('map-manifest','All 27 spatial map records','research/figures/maps/publication-manifest.json','JSON','Original-viewer captures, fixed scales, contexts and hashes.'),
  file('model-figure-svg','Model comparison figure','research/figures/E2-model-change.svg','SVG'),
  file('event-figure-png','Historical event response figure','research/figures/E5-event-trajectories.png','PNG')]),
 group('validation','Validation and verification',[
  file('methodology-validation','V9.1 methodology validation','validation/v9.1/VALIDATION.txt','TXT'),
  file('research-validation','V9.2 experiment/publication validation','validation/v9.2/VALIDATION.txt','TXT'),
  file('research-checks','V9.2 machine-readable check summary','validation/v9.2/all-checks-summary.json','JSON'),
  file('original-source-audit','Original research-source audit','methodology/source-audit.txt','TXT')]),
 group('repository','Repository',[
  remote('repository','Original research repository',project.repository),
  remote('live-simulation','Published simulation entry',project.website,'The final V9.3 candidate remains subject to review and deployment verification.')])
];
const legacy=read('research/results/legacy/summary.json');
const faceVectors=legacy.files.map((r,i)=>file(r.id,r.id,r.path,'JSON.gz','Lossless Float64 payload; original face indexing.'));
const chart=read('research/figures/chart-manifest.json'),maps=read('research/figures/maps/publication-manifest.json');
const figures=[...chart.figures,...maps.maps].map(r=>{
 const svg=file(r.id+'-svg',r.title,r.svg,'SVG'),png=file(r.id+'-png',r.title,r.png,'PNG');
 if(r.sha256){if(svg.sha256!==r.sha256.svg||png.sha256!==r.sha256.png)throw Error('Protected figure changed: '+r.id);}
 return{id:r.id,title:r.title,svg,png,source:'preserved V9.2 experiment output'};
});
if(faceVectors.length!==46||figures.length!==44||chart.figures.length!==17||maps.maps.length!==27)throw Error('Scientific resource counts changed');
const catalog={schemaVersion:'avery-publication-resources/1.0',version:'V9.3',baselineCommit:BASE,project,policy:'Links and metadata only. Existing scientific documents, registries, results and packages are preserved; large assets are not copied.',groups,collections:{faceVectors:{count:46,totalBytes:faceVectors.reduce((s,r)=>s+r.bytes,0),sizeLabel:size(faceVectors.reduce((s,r)=>s+r.bytes,0)),items:faceVectors},figures:{count:44,chartCount:17,mapCount:27,formats:['SVG','PNG'],items:figures}}};
fs.mkdirSync(path.join(ROOT,'publication'),{recursive:true});
fs.writeFileSync(path.join(ROOT,'publication/resources.json'),JSON.stringify(catalog,null,2)+'\n');
const baseline=cp.execFileSync('git',['ls-tree','-rl',BASE],{cwd:ROOT,encoding:'utf8'}).trim().split('\n').map(line=>{const [meta,p]=line.split('\t');const bits=meta.trim().split(/\s+/);return{path:p,gitBlobSha1:bits[2],bytes:Number(bits[3])};});
function role(p){if(p.startsWith('validation/'))return'archived validation';if(p.startsWith('research/results/'))return'executed research result';if(p.startsWith('research/figures/'))return'publication figure or figure provenance';if(p.startsWith('research/config/'))return'experiment definition';if(p.startsWith('methodology/'))return'methodology and traceability';if(p.startsWith('data/'))return'original weather source/profile/schema';if(p.startsWith('tests/'))return'validation source';if(p.startsWith('tools/'))return'optional reproduction utility';return'platform presentation/runtime';}
const registryCounts={formulas:read('methodology/formulas.json').formulas.length,parameters:read('methodology/parameters.json').parameters.length,dataSources:read('methodology/data-sources.json').sources.length,references:read('methodology/references.json').references.length,implementationAnchors:read('methodology/implementation-map.json').implementations.length,unresolvedSources:read('methodology/unresolved-sources.json').issues.length};
const spatial=JSON.parse(fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'),'utf8'));
const immutablePaths=baseline.filter(e=>e.path.startsWith('data/')||e.path.startsWith('research/results/')||e.path.startsWith('research/config/')||e.path.startsWith('research/figures/')||(/^methodology\/.+\.(?:json|txt|zip)$/.test(e.path))).map(e=>e.path);
const immutable=immutablePaths.map(p=>{const b=fs.readFileSync(path.join(ROOT,p));return{path:p,bytes:b.length,sha256:sha(b),role:role(p)};});
const metadata={schemaVersion:'avery-final-project-inventory/1.0',version:'V9.3',baselineCommit:BASE,project,status:'Final planned computational consolidation; candidate subject to final review and deployment verification. Not physically calibrated or independently field validated.',primarySections:[{id:'simulation',title:'Simulation',path:'index.html',mainEntry:true},{id:'methodology',title:'Methodology',path:'methodology.html',chapters:13},{id:'findings',title:'Research Findings',path:'findings.html',experiments:['E1','E2','E3','E4','E5','E6']}],scientificInventory:{originalFaces:spatial.metadata.face_count,originalSites:spatial.monitoring_sites.length,originalAreaFt2:spatial.geometry.face_areas.reduce((s,a)=>s+a,0),cmip6Experiments:Object.keys(legacy.source.datasetChecksums),historicalForcing:'NASA POWER gridded MERRA-2 plus satellite/model solar; no on-site observations',frozenHistoricalProfiles:2,scientificFigureObjects:44,statisticalPlots:17,spatialMaps:27,losslessLegacyFaceBundles:46,registryCounts},directoryRoles:[{path:'data/',purpose:'Preserved historical forcing, raw-source records, schemas and frozen profiles'},{path:'methodology/',purpose:'Preserved scientific documents, registries and original traceability package'},{path:'research/',purpose:'Preserved sealed protocols, executed E1–E6 results, figures and reproducibility package'},{path:'publication/',purpose:'V9.3 presentation/resource metadata, inventory, readiness and release summary'},{path:'tools/',purpose:'Optional reproducibility/publication tools; not required by static hosting'},{path:'tests/',purpose:'Scientific and interface verification sources'},{path:'validation/',purpose:'Versioned actual execution evidence; historical environment traces retained'}],baselineTrackedFileCount:baseline.length,baselineFileInventory:baseline.map(e=>({...e,role:role(e.path)})),protectedResourceFiles:immutable,originalSpatialSha256:sha(fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'))),resourceCatalog:'publication/resources.json',scope:'Complete baseline file inventory plus scientific-resource checksums and final section structure. It does not self-hash this inventory or create a new scientific result.'};
fs.writeFileSync(path.join(ROOT,'publication/project-inventory.json'),JSON.stringify(metadata,null,2)+'\n');
const lines=['AVERY HALL CLIMATE MEMORY — V9.3 FINAL PROJECT INVENTORY','',project.subtitle,'Academic computational research by '+project.author+' at '+project.affiliation+'.','','Architecture:','- Simulation: index.html remains the direct main entry.','- Methodology: methodology.html, all 13 original chapters.','- Research Findings: findings.html, all E1–E6 detail and 44 original scientific figures.','','Scientific resource inventory:',`- ${spatial.metadata.face_count.toLocaleString('en-US')} original analysis face IDs; ${spatial.monitoring_sites.length} original candidate monitoring sites.`,`- Original modeled analysis area ${metadata.scientificInventory.originalAreaFt2} ft² (source units; not an independent survey).`,'- Six original CMIP6 model/scenario experiments; actual-date NASA POWER historical forcing and two frozen reference profiles.',`- ${registryCounts.formulas} formula/rule records, ${registryCounts.parameters} parameter definitions, ${registryCounts.dataSources} data-source entries, ${registryCounts.references} verified reference records, ${registryCounts.implementationAnchors} implementation anchors.`,`- ${registryCounts.unresolvedSources} unresolved original provenance issues remain open.`,'- 17 statistical plots and 27 spatial maps; all 44 preserve SVG and high-resolution PNG.',`- 46 separately downloadable lossless legacy face bundles (${catalog.collections.faceVectors.sizeLabel}); no duplicate large source assets.`, '',`Baseline source inventory: ${baseline.length} tracked files at ${BASE}.`,`Protected scientific resource checksum records: ${immutable.length}.`,'Machine-readable paths, sizes, checksums and roles: publication/project-inventory.json.','Primary downloads and exact sizes: publication/resources.json.','','Readiness: final planned computational stage, subject to final review/deployment verification.','Numerical consistency does not establish measured masonry moisture, physical calibration,','validated vulnerability/deterioration probability, independent field validation or institutional endorsement.','No release, license change or GitHub Pages settings change is performed by this metadata utility.'];
fs.writeFileSync(path.join(ROOT,'publication/project-inventory.txt'),lines.join('\n')+'\n');
console.log(JSON.stringify({resources:groups.reduce((s,g)=>s+g.resources.length,0),figures:44,faceBundles:46,baselineFiles:baseline.length,protectedResourceFiles:immutable.length,registryCounts}));

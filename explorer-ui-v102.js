/* V10.2 research integration; detailed V10.1 location evidence and plan rules retained. All scientific reference
 * values are loaded from the executed, immutable V10 bundle; daily curves are
 * requested from the existing scientific worker through its additive adapter. */
(() => {
  'use strict';
  const bridge = window.AveryAnimatedBridge;
  if (!bridge || !window.V10ReferenceData) return;
  const $ = id => document.getElementById(id);
  const wrap = document.querySelector('.wrap'), aside = wrap?.querySelector(':scope > aside');
  const main = wrap?.querySelector(':scope > main'), heading = aside?.querySelector('.simulation-heading');
  if (!wrap || !aside || !main || !heading) return;
  const nav = $('publicationNav'), h1 = heading.querySelector('h1');
  const originalTitle = h1.textContent;
  const headingHome = document.createComment('Original Advanced Simulation heading position');
  heading.before(headingHome);
  const state = {
    reference: bridge.getSnapshot().workspace === 'reference', bundle: null, ready: false,
    spatial: bridge.getSnapshot(), map: 'monitoring', variants: {}, selected: null,
    selectionToken: 0, workingPlan: [], edited: false, curves: null, disposed: false,
    paintedEpoch: -1, paintIdentity: null, interaction:null, interactionFace:null, spatialController:null, temporalController:null,
    researchController:null,researchStarting:null,researchReady:false,syncLegacy:false,advancedEntered:bridge.getSnapshot().workspace!=='reference',
  };
  const FLAGS = [
    {bit:1, key:'models', label:'Climate models', scope:'Three models within each SSP, in both pooled periods.'},
    {bit:2, key:'scenarios', label:'SSP scenarios', scope:'Paired SSPs within each of the three models, in both pooled periods.'},
    {bit:4, key:'parameters', label:'Wetting / drying assumptions', scope:'Nine α–β combinations in each of six cases, for 2026 and 2046.'},
    {bit:8, key:'temporal', label:'Temporal sampling', scope:'Representative 2026 / 2046 compared with their corresponding ten-year windows.'},
    {bit:16, key:'threshold', label:'Moisture threshold', scope:'Thresholds 0.30, 0.40 and 0.50 in twelve representative-year cases.'},
  ];
  const OBSERVATIONS = [
    'Surface moisture readings with documented instrument, method and units',
    'Local air temperature and relative humidity', 'Rainfall / exposure context', 'Post-rain drying observations',
  ];
  const FIELD_CHECKS = [
    'Verify the exact façade location and material.',
    'Review access, heritage restrictions and installation safety.',
    'Check probe contact, obstructions and representativeness.',
    'Define instrument calibration, timing, units and quality control.',
  ];
  function el(tag, attrs, ...children) {
    const node = tag==='svg' ? document.createElementNS('http://www.w3.org/2000/svg',tag) : document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
      else if (key === 'hidden') {if(value)node.setAttribute('hidden','');}
      else if (value != null) node.setAttribute(key, String(value));
    }
    for (const child of children.flat()) if (child != null) node.append(child.nodeType ? child : document.createTextNode(String(child)));
    return node;
  }
  const p = (text, cls='explorer-note') => el('p', {class:cls}, text);
  const button = (text, action, attrs={}) => el('button', {type:'button', onclick:action, ...attrs}, text);
  const fmt = (value, digits=2) => Number.isFinite(value) ? value.toLocaleString('en-US', {minimumFractionDigits:digits, maximumFractionDigits:digits}) : 'Unavailable';
  const pp = value => Number.isFinite(value) ? `${value > 0 ? '+' : ''}${fmt(value)} pp` : 'Unavailable';
  const percent = value => Number.isFinite(value) ? `${fmt(value)}%` : 'Unavailable';
  const scenario = value => value === 'ssp245' ? 'SSP2-4.5' : value === 'ssp585' ? 'SSP5-8.5' : value;
  const list = items => el('ul', {class:'explorer-list'}, items.map(text=>el('li', {}, text)));
  const table = rows => el('table', {class:'explorer-table'}, el('tbody', {}, rows.map(([key,value])=>el('tr', {}, el('th',{scope:'row'},key),el('td',{},value)))));
  const status = el('p', {id:'explorerStatus',class:'explorer-status',role:'status','aria-live':'polite'}, 'Loading the executed reference research results…');
  function reportError(error) {
    const text = typeof error === 'string' ? error : error?.message || 'Reference research could not be loaded.';
    status.textContent = text; status.dataset.state = 'error';
  }
  function category(code) { const original=state.bundle?.manifest.categories.find(c=>c.code===code);return original?{...original,color:window.AveryScientificPalettes.categoryColor(code)}:original; }
  function configurationText() {
    const q=state.bundle.manifest.primaryConfiguration;
    return `${q.model} · ${scenario(q.scenario)} · ${q.solarLabel || 'Seasonal V2.1'} · α ${fmt(q.alpha)} / β ${fmt(q.beta)} / threshold ${fmt(q.threshold)}`;
  }
  function periodText() {
    const q=state.bundle.manifest.primaryConfiguration;
    return `${q.referenceYears?.join('–') || '2026–2035'} → ${q.futureYears?.join('–') || '2037–2046'}`;
  }
  const subtitle = p('Avery Hall · Historic masonry under uncertain future climate.', 'explorer-subtitle');
  heading.classList.add('explorer-shared-heading'); heading.append(subtitle);
  const navExplore = nav.querySelector('a[href="index.html"]') || nav.querySelector('a');
  const navFindings = $('researchFindingsLink'), navMethods = $('researchMethodologyLink');
  if (navExplore && navFindings && navMethods) {
    navExplore.id='returnReference';navExplore.textContent = 'Explore'; nav.replaceChildren(navExplore, navFindings, navMethods);
    navExplore.addEventListener('click', event=>{event.preventDefault();void returnReference();});
  }
  const evidence = el('section', {id:'explorerEvidence','aria-label':'Location evidence and monitoring plan'}, status);
  aside.append(evidence);
  const mapBar = el('div', {id:'explorerMapBar',class:'explorer-mapbar'},
    el('div', {class:'explorer-map-tabs',role:'tablist','aria-label':'Research maps'},
      ['persistence','uncertainty','monitoring'].map((name,index)=>button(el('span',{class:'explorer-mode-label'},el('span',{class:'explorer-mode-number','aria-hidden':'true'},String(index+1).padStart(2,'0')),name[0].toUpperCase()+name.slice(1)),()=>switchMap(name),{
        id:'explorerMap-'+name, role:'tab','aria-label':name[0].toUpperCase()+name.slice(1),title:'Step '+(index+1)+' of 3','aria-selected':name==='monitoring'?'true':'false','aria-controls':'view',tabindex:name==='monitoring'?0:-1,
      }))),
    el('div', {class:'explorer-view-actions'},button('Advanced simulation',enterAdvanced,{id:'openAdvanced'})));
  const resetView=button(el('span',{'aria-hidden':'true'},'↺'),()=>bridge.resetView('iso'),{id:'v102ResetView',class:'v1025-view-reset','aria-label':'Reset view',title:'Reset view'});$('view').append(resetView);
  const referenceAction=button('Return to reference',()=>void returnReference(),{id:'v101ReturnReference',class:'v1025-context-return',hidden:true});
  function updateReferenceAction(){const research=state.researchController?.getSnapshot();referenceAction.hidden=!(state.reference&&(research?.archive||state.edited||state.spatial.inputSource==='custom'));}
  const viewerInstruction = p('Play a research experiment; select a location for secondary evidence.', 'explorer-view-instruction');
  const legend = el('section', {id:'explorerLegend',class:'explorer-legend','aria-label':'Research map legend'});
  const navigationNote = p('Drag to orbit · Scroll to zoom · Right-drag to pan', 'explorer-navigation-note');
  const workspaceHeader=el('div',{id:'v102WorkspaceHeader',class:'v102-workspace-header'},mapBar,viewerInstruction);
  main.prepend(workspaceHeader);workspaceHeader.append(legend);main.append(navigationNote);
  // V10.2.4: numbered annotations project existing candidates; no source positions change.
  const candidateLabels=window.AveryCandidateLabels.create({host:$('view'),bridge,onSelect:face=>bridge.select(face,{focus:false})});
  function syncCandidateLabels(current){
    const snapshot=state.researchController?.getSnapshot(),frame=current?.frame||snapshot?.player?.frame,visible=state.reference&&!state.edited&&!snapshot?.archive&&frame?.stage==='candidates';
    const candidates=(state.bundle?.plan?.candidates||[]).map(c=>({...c,color:category(c.category)?.color||'#647174'}));
    candidateLabels.update({candidates,visible,selectedFace:state.selected?.faceId??null});
  }
  const overview = el('section',{id:'explorerOverview'}), selectedPanel = el('section',{id:'explorerSelected',hidden:true});
  const planPanel = el('section',{id:'explorerPlan','aria-label':'Candidate monitoring plan'});
  const resources = el('details',{id:'explorerResources'},el('summary',{},'Research scope & downloads'));
  const researchHolder=el('section',{id:'v102ResearchOverview','aria-label':'Current research interpretation'});
  const localDetails=el('details',{id:'v102LocalEvidence',hidden:true},el('summary',{},'Detailed selected-location evidence · original V10.1'),p('Local daily history and brush retain their own primary configuration and year. The active full-building frame is identified above.'),selectedPanel);
  const archiveControls=el('div',{id:'v102ArchiveControls'});
  const archiveDetails=el('details',{id:'v102ArchivedEvidence'},el('summary',{},'Archived map controls & monitoring plan'),p('The original V10.1 interactive maps, numerical evidence and manual plan exports remain available. Showing an archived map pauses animated research; the archived plan remains unchanged.'),button('Show archived map',()=>{state.researchController?.activateArchiveMap();},{id:'v102ArchiveMap'}),archiveControls,overview,planPanel,resources);
  evidence.append(researchHolder,localDetails,archiveDetails);
  const skip=document.querySelector('.publication-skip');
  function moveHeader(reference) {
    if(reference) {
      h1.textContent='Where should we monitor?'; heading.classList.add('explorer-masthead');wrap.prepend(heading);
      if(navExplore){navExplore.textContent='Explore';navExplore.classList.remove('explorer-return-nav');navExplore.removeAttribute('title');navExplore.setAttribute('aria-label','Explore reference research results');}
      if(skip){skip.href='#explorerEvidence';skip.textContent='Skip to location evidence';}
      document.title='Where should we monitor? | Avery Hall Climate Memory';
    }else{
      h1.textContent=originalTitle;heading.classList.remove('explorer-masthead');headingHome.after(heading);
      if(navExplore){navExplore.replaceChildren(el('span',{},'Custom simulation'),el('span',{},'Return to reference'));navExplore.classList.add('explorer-return-nav');navExplore.title='Custom Exploratory Simulation · return to archived Reference Research Results';navExplore.setAttribute('aria-label',navExplore.title);}
      if(skip){skip.href='#simulationControls';skip.textContent='Skip to simulation controls';}
      document.title='Avery Hall Climate Memory | Advanced Simulation';
    }
    subtitle.hidden=!reference;evidence.hidden=!reference;
    resetView.hidden=!reference;updateReferenceAction();mapBar.hidden=!reference;viewerInstruction.hidden=!reference;legend.hidden=!reference;navigationNote.hidden=!reference;if(state.spatialController)state.spatialController.element.hidden=!reference;
  }
  function setWorkspaceURL(reference) {
    const url=new URL(location.href);
    if(reference){url.searchParams.delete('workspace');if(new URLSearchParams(url.hash.slice(1)).get('research')==='V9.2')url.hash='';}
    else url.searchParams.set('workspace','advanced');
    history.replaceState(null,'',url);
  }
  function enterAdvanced() {
    if(!state.reference)return;
    state.advancedEntered=true;state.reference=false;state.selectionToken++;state.temporalController?.destroy();state.temporalController=null;state.researchController?.suspend();moveHeader(false);setWorkspaceURL(false);bridge.enterAdvanced();candidateLabels.update({visible:false});aside.scrollTop=0;
  }
  async function returnReference() {
    if(state.disposed)return;
    status.textContent='Restoring the verified reference inputs…';delete status.dataset.state;
    state.reference=true;state.selectionToken++;moveHeader(true);setWorkspaceURL(true);
    try { await bridge.enterReference();state.spatial=bridge.getSnapshot();await loadReference();state.spatialController?.reset();state.temporalController?.reset();if(state.edited)resetPlan();await tryReady();await state.researchController?.reset();if(state.researchController&&state.reference)state.researchReady=true;aside.scrollTop=0; }
    catch(error){reportError(error);}
  }
  function paintInteraction({state:settings,map}) {
    if(!state.ready || !state.reference || !map)return;
    if(state.researchController&&!state.researchController.getSnapshot().archive)return;
    state.map=settings.mode;
    const spec=map.config,q=state.bundle.manifest.primaryConfiguration;
    bridge.showReference(map.vector,{...spec,id:'archive:'+spec.field,key:q.model+'|'+q.scenario,
      method:q.solarMethod,a:q.alpha,b:q.beta,th:q.threshold,year:2046});
    state.paintIdentity=spec.field;
    for(const tab of mapBar.querySelectorAll('[role=tab]')){
      const active=tab.id==='explorerMap-'+settings.mode;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    }
    viewerInstruction.textContent=settings.mode==='persistence'?'Compare actual endpoints; the slider blends their visualization.':settings.mode==='uncertainty'?'Inspect one uncertainty source at a time.':'Select a location to explore its evidence.';
    status.textContent=settings.cutoff!==20?'Interactive Sensitivity Preview · upper-area boundary '+settings.cutoff+'%. Archived V10.0 results and candidates are unchanged.':settings.mode==='persistence'&&!settings.difference&&settings.blend>0&&settings.blend<1?'Visual interpolation between computed endpoints · no intermediate simulated year or climate state.':'Archived Reference Results · V10.0 maps; interactive evidence uses actual supported calculations.';
    if(state.researchController)state.researchController.showArchived(settings,map);
    else if(state.spatialController)legend.replaceChildren(state.spatialController.legendElement);
  }
  function switchMap(name) {
    if(!state.ready || !state.reference)return;
    aside.scrollTop=0;
    if(state.researchController)state.researchController.setMode(name);
    else state.spatialController.setMode(name);
  }
  mapBar.querySelector('[role=tablist]').addEventListener('keydown',event=>{
    const names=['persistence','uncertainty','monitoring'],index=names.indexOf(state.map);
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
    switchMap(names[next]);$('explorerMap-'+names[next]).focus();
  });
  function renderLegend(spec) {
    const content=[el('h2',{},spec.label),p(spec.context || '')];
    if(spec.categorical){
      const categories=window.AveryScientificPalettes.monitoringCategories(state.bundle.manifest.categories);
      content.push(el('ul',{class:'explorer-category-legend'},categories.map(c=>el('li',{},
        el('span',{class:'explorer-swatch',style:`background:${c.color || spec.palette[c.code]}`}),c.label))));
    }else{
      content.push(el('div',{class:'explorer-colorbar',style:`background:linear-gradient(90deg,${spec.palette.join(',')})`}),
        el('div',{class:'explorer-scale'},el('span',{},fmt(spec.min)),el('span',{},spec.units),el('span',{},fmt(spec.max))));
    }
    const variants=state.bundle.manifest.maps[state.map].variants || [];
    if(variants.length){
      const choices=[state.bundle.manifest.maps[state.map],...variants].filter((v,i,all)=>all.findIndex(a=>a.field===v.field)===i);
      content.push(el('details',{class:'explorer-map-evidence'},el('summary',{},state.map==='uncertainty'?'Inspect uncertainty components':'Supporting spatial evidence'),
        el('div',{class:'explorer-variant-choices'},choices.map(v=>button(v.label,()=>switchMap(state.map,v.field),{'aria-pressed':String(v.field===spec.field)})))));
    }
    legend.replaceChildren(...content);
  }
  function renderOverview() {
    overview.replaceChildren(el('p',{class:'explorer-workspace-label'},'Archived Reference Results'),
      el('h3',{},'Archived monitoring classification'),p('Original top20 reference evidence; actual alternative boundaries remain sensitivity previews.'),
      state.spatialController.overviewElement,
      el('details',{},el('summary',{},'Classification scope'),p('Upper-area membership is a relative research rule, not a physical moisture or damage threshold. Class stability is distinct from absolute uncertainty and direction agreement. All candidates require field verification.')));
  }
  function renderResources() {
    const m=state.bundle.manifest;
    resources.replaceChildren(el('summary',{},'Research scope & downloads'),
      p(`${periodText()} · six compatible climate experiments. Continuous persistence and local scalar summaries use ${configurationText()}.`),
      p('Each experiment uses its own fixed 2021–2031 climate normalization. These comparisons are modeled indices, not absolute material moisture differences. Two pooled windows do not establish a long-term climate trend.'),
      p('The moisture-response index is physically uncalibrated. No field observations, material calibration, validated deterioration probabilities or verified installation constraints are provided. Imported six-experiment monitoring priority scores remain unchanged.'),
      p('Rain × wind, solar transfer and vapor-pressure deficit are implemented. The model does not compute material-specific moisture transport, damage or a measured local temperature / relative-humidity field.'),
      el('ul',{class:'explorer-downloads'},(m.downloads || []).map(item=>el('li',{},el('a',{href:state.bundle.resolve(item.path),download:''},item.label),item.bytes?el('span',{},` · ${fmt(item.bytes/1024,1)} KiB`):null))),
      el('p',{class:'explorer-note'},el('a',{href:'outputs/V10.2/IMPLEMENTATION_REPORT.md'},'V10.2 implementation'), ' · ',el('a',{href:'outputs/V10.2/DATA_AVAILABILITY.md'},'Animation data availability'), ' · ',el('a',{href:'outputs/V10.2/VALIDATION.txt'},'Animation validation')),
      el('p',{class:'explorer-note'},el('a',{href:'findings.html'},'Research Findings'), ' · ',el('a',{href:'methodology.html'},'Methodology')));
  }
  function interpretation(face) {
    switch(face.monitoringCategory){
      case 0:return 'No wetting mechanism is represented here by the supplied exposure inputs. This is a structural model result, not evidence that the masonry is physically dry.';
      case 1:return 'Relatively high persistence recurs across the tested climate cases, and its upper-class membership remains stable across the tested source families. Monitoring would document persistent exposure.';
      case 2:return 'Relatively high persistence recurs, but upper-class membership changes under at least one tested condition. Monitoring could help evaluate conflicting model assumptions.';
      case 3:return 'This face is usually outside the upper persistence class, while that membership changes under tested conditions. It is useful for exploratory observation rather than an inferred damage hotspot.';
      case 4:return 'This face stays outside the upper class across the tested conditions while retaining a modeled wetting response. It can provide a contrasting reference observation.';
      case 5:return 'The tested evidence does not meet the declared high or low support rules in both periods. Its intermediate classification is retained without assigning a priority purpose.';
      default:return 'Required evidence is unavailable. No monitoring classification is inferred.';
    }
  }
  function evidenceLayer(number,title,...contents) {
    return el('details',{class:'explorer-evidence-layer','data-evidence-layer':number,open:number===2?'':null},
      el('summary',{},el('span',{class:'explorer-layer-number'},String(number).padStart(2,'0')),title),...contents);
  }
  function uncertaintyEvidence(face) {
    const flags=face.classificationFlags || 0;
    const rows=FLAGS.map(f=>el('div',{class:'explorer-stability-row','data-component':f.key},
      el('div',{},el('strong',{},f.label),el('span',{class:flags&f.bit?'explorer-varies':'explorer-consistent'},flags&f.bit?'Membership changes':'No tested membership change')),p(f.scope)));
    const cases=face.cases || [];
    const max=100;
    const bars=el('div',{class:'explorer-case-bars','aria-label':'Future persistence by climate experiment'},cases.map(c=>
      el('div',{class:'explorer-case-row'},el('span',{},`${c.model} · ${scenario(c.scenario)}`),
        el('span',{class:'explorer-case-track'},el('span',{style:`width:${Math.max(0,Math.min(max,c.futurePersistencePercent))}%`})),el('span',{},percent(c.futurePersistencePercent)))));
    return [p('These five indicators test upper-class membership. They are separate from agreement on whether the absolute persistence change is positive or negative.'),...rows,
      table([
        ['Model period-change variability (population SD)',`${fmt(face.modelSpreadPP)} pp`],
        ['Paired-SSP span in future persistence',`${fmt(face.scenarioSpanPP)} pp`],
        ['α–β range · ACCESS-CM2 / SSP5-8.5 / 2046',`${fmt(face.parameterRangePP)} pp`],
        ['Annual variability · ACCESS-CM2 / SSP5-8.5 / 2037–2046 (SD)',`${fmt(face.temporalSDPP)} pp`],
        ['Threshold response range · ACCESS-CM2 / SSP5-8.5 / 2046',`${fmt(face.thresholdRangePP)} pp`],
      ]),p('Model spread concerns three models within SSP5-8.5; scenario span is the greatest paired future-persistence difference across the three models. No opaque combined uncertainty score is used.'),
      p(`Direction of period change · SSP5-8.5: ${face.modelIncreasingCount}/3 increasing, ${face.modelDecreasingCount}/3 decreasing, ${face.modelUnchangedCount}/3 numerically unchanged. Tolerance: 10⁻⁹ pp; agreement is not probability.`),
      bars,p('These are future pooled persistence values, not measured façade conditions. Membership stability does not imply stable absolute values or accurate predictions.')];
  }
  function spatialEvidence(face,region) {
    return [table([
      ['Original face ID',String(face.faceId)],['Connected region',region?.id || 'Unavailable'],
      ['Reference persistence · 2026–2035',String(face.referencePersistencePercent)+' %'],
      ['Future persistence · 2037–2046',String(face.futurePersistencePercent)+' %'],
      ['Future − reference',String(face.persistenceDifferencePP)+' pp'],
      ['Relative rank · reference / future',`${fmt(100*face.referenceRelativeRank,1)} / ${fmt(100*face.futureRelativeRank,1)} percentile`],
      ['High-class support · reference / future',`${face.referenceHighCount}/6 / ${face.futureHighCount}/6 cases`],
      ['High in both periods',`${face.bothHighCount}/6 cases`],
    ]),p(`${configurationText()}. Persistence is the proportion of actual simulated days at or above the threshold, pooled within each ten-year window.`),
      p('Relative ranks use original total face area, positive modeled persistence and exact tied midranks; exact zero is separate. The nominal upper 20% is a relative classification, not a physical damage threshold.')];
  }
  function mechanismEvidence(face,source) {
    return [p('The original recurrence combines a wetting input proportional to the rain × wind proxy and supplied WDR exposure, then exponential drying using solar transfer and vapor-pressure deficit.'),
      table([
        ['Original orientation group',source.orientation],
        ['Original WDR exposure coefficient',fmt(source.wdrBase,6)],
        ['Original annual solar radiation',fmt(source.annualSolarRadiation,3)],
        ['Annual solar-transfer coefficient',fmt(source.annualSolarTransfer,6)],
        ...Object.entries(source.seasonalSolarTransfer).map(([name,value])=>[`${name[0].toUpperCase()+name.slice(1)} solar transfer`,fmt(value,6)]),
      ]),p('These are original supplied model inputs, not newly measured material properties. Solar transfer coefficients use the unchanged original annual normalization.'),
      el('h4',{},'Controlled recurrence-parameter contrasts'),
      table([
        ['α 0.10 − α 0.15, β fixed 0.20',pp(face.alphaLowerDeltaPP)],
        ['α 0.20 − α 0.15, β fixed 0.20',pp(face.alphaUpperDeltaPP)],
        ['β 0.15 − β 0.20, α fixed 0.15',pp(face.betaLowerDeltaPP)],
        ['β 0.25 − β 0.20, α fixed 0.15',pp(face.betaUpperDeltaPP)],
      ]),p('Contrasts use the same ACCESS-CM2 / SSP5-8.5 / 2046 forcing and threshold 0.40. They describe controlled behavior of the implemented model; they do not establish physical causal attribution or statistical confidence intervals.')];
  }
  function endpointEvidence(face) {
    return [p('Illustrative daily histories · ACCESS-CM2 / SSP5-8.5 · 2026 and 2046 · Seasonal V2.1 · α 0.15 / β 0.20 / threshold 0.40.'),
      el('p',{id:'explorerHistoryStatus',class:'explorer-note',role:'status'},'Requesting the two actual annual histories from the original simulation worker…'),
      el('svg',{id:'explorerHistoryChart',viewBox:'0 0 400 190',role:'img','aria-label':`Actual modeled daily moisture histories for face ${face.faceId}`,hidden:true}),
      p('The example years are separate from the pooled 2026–2035 and 2037–2046 statistics. Curves retain the original preceding-year warm-up and moisture recurrence; no values are interpolated between simulations.'),
      el('details',{},el('summary',{},'Pooled temporal statistics'),table([
        ['Mean moisture-response index · reference / future',`${fmt(face.referenceMeanIndex,4)} / ${fmt(face.futureMeanIndex,4)}`],
        ['Wetting events per year · reference / future',`${fmt(face.referenceEventsPerYear)} / ${fmt(face.futureEventsPerYear)}`],
        ['Maximum within-year wet spell · reference / future',`${fmt(face.referenceMaxLongestDays,0)} / ${fmt(face.futureMaxLongestDays,0)} days`],
        ['Mean above-threshold spell · reference / future',`${fmt(face.referenceMeanWetSpellDurationDays)} / ${fmt(face.futureMeanWetSpellDurationDays)} days`],
      ]),p('Spells are clipped at independent annual simulation boundaries. Qualifying days and dry-to-wet events retain the original full-precision classification; clipped segment counts add the actual first-day state from the Float32 cache. A mean duration is unavailable when there is no wet segment or that first-day state is within 10⁻⁷ of the threshold; no rounded cache replaces the original persistence.'),
      p(`First-day duration ambiguity · reference: ${face.referenceDurationAmbiguousYears || 0} annual records; future: ${face.futureDurationAmbiguousYears || 0}.`))];
  }
  function decisionEvidence(face,region) {
    const candidate=state.workingPlan.find(c=>c.faceId===face.faceId);
    const eligible=!!region?.eligible;
    return [p(candidate?`Selected candidate ${candidate.candidateId} in the ${state.edited?'custom':'reference'} monitoring plan.`:eligible?'This face belongs to an eligible archived top20 region; it is not a selected location in the current plan.':'This archived top20 region is retained for evidence inspection and is not eligible for the reference monitoring plan.'),
      candidate?p(candidate.selectionRationale || interpretation(face)):p(region?.eligibilityReason || 'No region eligibility information is available.'),
      table([['Archived top20 monitoring purpose',category(face.monitoringCategory)?.label || 'Unavailable'],['Original orientation group',String(region?.orientationGroup ?? 'Unavailable')],
        ['Source coordinates · '+(state.bundle.plan.units || 'original units'),bridge.getFace(face.faceId).coordinates.map(v=>fmt(v,3)).join(', ')],
        ['Archived top20 region size',region?`${region.faceCount} faces · ${percent(region.areaPercent)} of analyzed area`:'Unavailable']]),
      el('h4',{},'Proposed future observations'),list(candidate?.suggestedObservationVariables || OBSERVATIONS),
      p('These are suggested observations, not existing measurements or computed local temperature / relative-humidity data.'),
      el('h4',{},'Field verification required'),list(candidate?.fieldVerificationRequirements || FIELD_CHECKS),
      button(candidate?'Remove selected candidate':'Add this face to custom plan',()=>candidate?removeCandidate(face.faceId):addCandidate(face),{id:'explorerEditCandidate',disabled:!candidate&&!eligible?'':null}),
      p('Manual edits preserve the six-location budget, one candidate per connected region and minimum source-coordinate separation. They do not re-optimize the reference purpose quotas.')];
  }
  async function onSelected(source) {
    if(!state.reference || !state.ready)return;
    const token=++state.selectionToken;state.selected=null;state.interactionFace=null;state.curves=null;state.temporalController?.destroy();state.temporalController=null;
    state.researchController?.selectFace(source.faceId);localDetails.hidden=false;overview.hidden=true;selectedPanel.hidden=false;aside.scrollTop=0;
    selectedPanel.replaceChildren(el('div',{class:'explorer-selection-title'},el('h2',{},`Face ${source.faceId}`),button('Overview',clearSelection)),p('Loading actual face-indexed evidence…'));
    try{
      const [found,interactionFace]=await Promise.all([state.bundle.face(source.faceId),state.interaction.face(source.faceId)]);
      if(token!==state.selectionToken || !state.reference)return;
      const face={...found,faceId:source.faceId},region=state.bundle.regions[face.regionIndex];
      state.selected=face;state.interactionFace=interactionFace;state.spatialController.select(face,interactionFace);
      const temporal=window.AveryTemporalEvidence.create({faceId:face.faceId,pooled:face,annualRecords:interactionFace.annualRecords,
        representativeThresholdPersistence:interactionFace.representativeThresholdPersistence,
        requestDaily:(id,q)=>bridge.requestDaily(id,q),onState:()=>{}});
      state.temporalController=temporal;
      const endpoints=el('details',{id:'v101EndpointComparison'},el('summary',{},'Compare actual 2026 and 2046 daily histories · V10.0'),...endpointEvidence(face));
      endpoints.addEventListener('toggle',()=>{
        if(!endpoints.open || endpoints.dataset.requested==='true')return;endpoints.dataset.requested='true';
        bridge.requestHistory(face.faceId).then(result=>{
          if(token===state.selectionToken && state.reference && state.selected?.faceId===result.faceId){state.curves=result;renderHistory(result);}
        }).catch(error=>{if(error.name!=='AbortError'&&token===state.selectionToken&&$('explorerHistoryStatus'))$('explorerHistoryStatus').textContent=error.message;});
      });
      selectedPanel.replaceChildren(el('p',{class:'explorer-workspace-label'},'Why should we monitor here?'),
        el('div',{class:'explorer-selection-title'},el('h2',{},`Face ${face.faceId}`),button('Overview',clearSelection)),
        state.spatialController.summaryElement,
        evidenceLayer(1,'Spatial evidence',state.spatialController.spatialElement,
          el('details',{},el('summary',{},'Exact reference values & methodology'),...spatialEvidence(face,region))),
        evidenceLayer(2,'Temporal evidence',temporal.element,endpoints),
        evidenceLayer(3,'Mechanistic evidence',temporal.mechanismElement,
          el('details',{},el('summary',{},'Original inputs & controlled parameter contrasts'),...mechanismEvidence(face,source))),
        evidenceLayer(4,'Uncertainty evidence',state.spatialController.uncertaintyElement,
          el('details',{},el('summary',{},'Continuous evidence & full source scopes'),...uncertaintyEvidence(face))),
        evidenceLayer(5,'Monitoring decision',state.spatialController.stabilityElement,...decisionEvidence(face,region)));
      selectedPanel.querySelector('[data-evidence-layer="5"]').append(planPanel);renderPlan();
    }catch(error){if(token===state.selectionToken)reportError(error);}
  }
  function clearSelection() {
    candidateLabels.update({selectedFace:null});
    state.selectionToken++;state.selected=null;state.interactionFace=null;state.curves=null;state.temporalController?.destroy();state.temporalController=null;
    state.spatialController?.clearSelection();state.researchController?.selectFace(null);bridge.clearSelection();overview.hidden=false;selectedPanel.hidden=true;localDetails.hidden=true;localDetails.open=false;archiveDetails.insertBefore(planPanel,resources);renderPlan();
  }
  function renderHistory(result) {
    const svg=$('explorerHistoryChart'),message=$('explorerHistoryStatus');if(!svg||!message)return;
    const q=result.configuration,ref=result.reference,fut=result.comparison;
    if(!ref.length||ref.some(v=>!Number.isFinite(v))||!fut.length||fut.some(v=>!Number.isFinite(v))){message.textContent='Actual daily history is unavailable.';return;}
    const W=400,H=190,L=34,R=10,T=15,B=32,x=d=>L+d*(W-L-R),y=v=>H-B-v*(H-T-B);
    const leap=year=>year%4===0&&(year%100!==0||year%400===0);
    if(ref.length!==(leap(q.referenceYear)?366:365)||fut.length!==(leap(q.comparisonYear)?366:365)){
      message.textContent='Daily history length does not match its calendar year.';return;
    }
    // Every actual daily value is retained. A normalized annual axis handles
    // unequal leap-year lengths explicitly; it does not fabricate February 29.
    const path=values=>Array.from(values,(v,i)=>`${i?'L':'M'}${x(i/(values.length-1)).toFixed(3)},${y(v).toFixed(3)}`).join(' ');
    const ns='http://www.w3.org/2000/svg';
    const sv=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;return n;};
    svg.replaceChildren(sv('title',{},`Face ${result.faceId}: actual ${q.referenceYear} and ${q.comparisonYear} daily modeled moisture-response index`));
    for(const value of [0,.5,1])svg.append(sv('line',{x1:L,x2:W-R,y1:y(value),y2:y(value),class:'explorer-chart-grid'}),sv('text',{x:L-6,y:y(value)+3,'text-anchor':'end'},fmt(value,1)));
    svg.append(sv('line',{x1:L,x2:W-R,y1:y(q.th),y2:y(q.th),class:'explorer-chart-threshold'}),
      sv('path',{d:path(ref),class:'explorer-history-reference','data-series':'reference','data-days':ref.length,fill:'none'}),
      sv('path',{d:path(fut),class:'explorer-history-future','data-series':'comparison','data-days':fut.length,fill:'none'}),
      sv('text',{x:L,y:H-14},'Jan 1'),sv('text',{x:W-R,y:H-14,'text-anchor':'end'},'Dec 31'),
      sv('text',{x:L,y:10,class:'explorer-chart-reference-label'},String(q.referenceYear)),
      sv('text',{x:L+58,y:10,class:'explorer-chart-future-label'},String(q.comparisonYear)),
      sv('text',{x:W-R,y:10,'text-anchor':'end'},`Threshold ${fmt(q.th)}`));
    svg.removeAttribute('hidden');svg.dataset.faceId=result.faceId;svg.dataset.referenceDays=ref.length;svg.dataset.comparisonDays=fut.length;
    message.textContent=`${q.referenceYear}: ${ref.length} actual days · ${q.comparisonYear}: ${fut.length} actual days. ${ref.length===fut.length?'Shared calendar length.':'Normalized annual position; leap days remain in their own year.'} Original Float32 daily cache; full-precision period summaries above.`;
  }
  function renderPlan() {
    if(!state.bundle)return;
    const plan=state.bundle.plan;
    const nodes=[el('div',{class:'explorer-plan-heading'},el('h2',{},'Candidate monitoring plan'),el('span',{},`${state.workingPlan.length} / ${plan.budget}`)),
      p(state.edited?'Custom plan · archived reference findings remain unchanged.':'Reference plan · computational candidates requiring field verification.','explorer-workspace-label'),
      el('ol',{class:'explorer-candidates'},state.workingPlan.map(c=>el('li',{},
        button(`${c.candidateId} · Face ${c.faceId}`,()=>bridge.select(c.faceId,{focus:false}),{'aria-pressed':String(state.selected?.faceId===c.faceId)}),
        el('span',{},c.monitoringPurpose || category(c.category)?.label || 'Monitoring candidate'),
        button('Remove',()=>removeCandidate(c.faceId),{class:'explorer-remove','aria-label':`Remove candidate face ${c.faceId}`})))),
      p(`Minimum separation ${fmt(plan.minimumSeparation,2)} ${plan.units || 'original units'} · one candidate per connected region.`),
      el('div',{class:'explorer-plan-actions'},button('Export JSON',()=>exportPlan('json'),{id:'explorerExportJSON'}),button('Export CSV',()=>exportPlan('csv'),{id:'explorerExportCSV'}),
        button('Reset reference plan',resetPlan,{id:'explorerResetPlan',disabled:state.edited?null:''})),
      el('p',{id:'explorerPlanMessage',class:'explorer-note',role:'status','aria-live':'polite'})];
    if(plan.unfilledSlots?.length)nodes.push(p(`${plan.unfilledSlots.length} reference purpose slots could not satisfy the declared rules; quotas were not relaxed.`));
    planPanel.replaceChildren(...nodes);
    if(state.reference && state.spatial.inputSource==='bundled')bridge.setCandidates(state.workingPlan.map(c=>({faceId:c.faceId,color:category(c.category)?.color||'#26343d'})));syncCandidateLabels();updateReferenceAction();
    state.researchController?.syncMarkers();
  }
  function refreshDecision() {
    if(!state.selected)return;
    const old=selectedPanel.querySelector('[data-evidence-layer="5"]');if(!old)return;
    const open=old.open,next=evidenceLayer(5,'Monitoring decision',state.spatialController.stabilityElement,...decisionEvidence(state.selected,state.bundle.regions[state.selected.regionIndex]));next.open=open;old.replaceWith(next);next.append(planPanel);
  }
  function removeCandidate(face) {
    state.workingPlan=state.workingPlan.filter(c=>c.faceId!==face);state.edited=true;renderPlan();refreshDecision();state.researchController?.onPlanChanged(true);
    $('explorerPlanMessage').textContent=`Face ${face} removed from the custom plan. Reference results remain unchanged.`;
  }
  function addCandidate(face) {
    const plan=state.bundle.plan,region=state.bundle.regions[face.regionIndex],source=bridge.getFace(face.faceId);
    // In the validated classification, codes1..4 can exist only after WDR>0
    // and max(mean response across all six cases / both periods)>0. Using only
    // the canonical future mean would exclude otherwise eligible evidence.
    const modeledExposure=source.wdrBase>0&&[1,2,3,4].includes(face.monitoringCategory);
    let reason='';
    if(state.workingPlan.length>=plan.budget)reason=`The ${plan.budget}-location budget is full. Remove a candidate first.`;
    else if(!region?.eligible || !modeledExposure)reason='This face is not eligible under the declared region and all-case positive modeled-exposure rules.';
    else if(state.workingPlan.some(c=>c.faceId===face.faceId))reason='This original face is already in the plan.';
    else if(state.workingPlan.some(c=>c.regionIndex===face.regionIndex))reason='Another candidate already represents this connected region.';
    else if(state.workingPlan.some(c=>Math.hypot(...c.coordinates.map((v,i)=>v-source.coordinates[i]))<plan.minimumSeparation))reason=`This face is closer than ${fmt(plan.minimumSeparation)} ${plan.units} to an existing candidate.`;
    if(reason){$('explorerPlanMessage').textContent=reason;return;}
    state.workingPlan.push({candidateId:`CUSTOM-${face.faceId}`,faceId:face.faceId,regionId:region.id,regionIndex:region.index,
      category:face.monitoringCategory,monitoringPurpose:category(face.monitoringCategory).label,coordinates:source.coordinates.slice(),
      coordinateSystem:'Rhino Z-up',units:plan.units,orientationGroup:source.orientationId,
      referencePersistencePercent:face.referencePersistencePercent,futurePersistencePercent:face.futurePersistencePercent,
      persistenceDifferencePP:face.persistenceDifferencePP,referenceHighSupportCases:face.referenceHighCount,futureHighSupportCases:face.futureHighCount,
      testedClimateCases:6,classificationStable:!face.classificationFlags,
      classificationInstabilitySources:FLAGS.filter(f=>face.classificationFlags&f.bit).map(f=>f.key),
      modelAgreement:{scenario:'ssp585',increasing:face.modelIncreasingCount,decreasing:face.modelDecreasingCount,numericallyUnchanged:face.modelUnchangedCount},
      parameterSensitivityRangePP:face.parameterRangePP,regionArea:region.area,selectionRationale:'Manual candidate from an eligible reference region; budget, region uniqueness and source-coordinate spacing checked. '+interpretation(face),
      suggestedObservationVariables:OBSERVATIONS.slice(),fieldVerificationRequirements:FIELD_CHECKS.slice(),fieldVerified:false,custom:true});
    state.edited=true;renderPlan();refreshDecision();state.researchController?.onPlanChanged(true);$('explorerPlanMessage').textContent=`Face ${face.faceId} added to the custom plan. This manual plan does not claim optimized purpose quotas.`;
  }
  function resetPlan() {
    state.workingPlan=JSON.parse(JSON.stringify(state.bundle.plan.candidates));state.edited=false;renderPlan();refreshDecision();state.researchController?.onPlanChanged(false);
    $('explorerPlanMessage').textContent='The original reference candidate plan is restored.';
  }
  function exportedPlan() {
    const candidates=JSON.parse(JSON.stringify(state.workingPlan));
    if(state.edited)for(let i=0;i<candidates.length;i++)candidates[i].minimumDistanceToEarlierCandidate=i?Math.min(...candidates.slice(0,i).map(c=>Math.hypot(...c.coordinates.map((v,k)=>v-candidates[i].coordinates[k])))):null;
    return {...state.bundle.plan,source:state.edited?'Custom Exploratory Monitoring Plan':'Reference Research Results',
      exportedUtc:new Date().toISOString(),referenceProtocolId:state.bundle.manifest.protocolId,
      custom:state.edited,purposeQuotasEnforced:!state.edited,fieldVerified:false,
      candidates};
  }
  function exportPlan(type) {
    const plan=exportedPlan();let content,mime;
    if(type==='json'){content=JSON.stringify(plan,null,2)+'\n';mime='application/json';}
    else{
      const keys=['candidateId','faceId','regionId','monitoringPurpose','x','y','z','units','orientationGroup','referencePersistencePercent','futurePersistencePercent','persistenceDifferencePP','referenceHighSupportCases','futureHighSupportCases','classificationStable','classificationInstabilitySources','parameterSensitivityRangePP','selectionRationale','suggestedObservationVariables','fieldVerificationRequirements','fieldVerified','custom','planSource','customPlan','protocolId','model','scenario','solarMethod','alpha','beta','threshold','referencePeriod','futurePeriod'];
      const q=plan.primaryConfiguration;
      const quote=value=>'"'+String(value??'').replace(/"/g,'""')+'"';
      content=[keys.map(quote).join(','),...plan.candidates.map(c=>{const row={...c,x:c.coordinates[0],y:c.coordinates[1],z:c.coordinates[2],
        classificationInstabilitySources:c.classificationInstabilitySources?.join('; '),suggestedObservationVariables:c.suggestedObservationVariables?.join('; '),fieldVerificationRequirements:c.fieldVerificationRequirements?.join('; '),
        planSource:plan.source,customPlan:plan.custom,protocolId:plan.protocolId,model:q.model,scenario:q.scenario,solarMethod:q.solarLabel,alpha:q.alpha,beta:q.beta,threshold:q.threshold,referencePeriod:q.referenceYears.join('–'),futurePeriod:q.futureYears.join('–')};return keys.map(key=>quote(row[key])).join(',');})].join('\r\n')+'\r\n';mime='text/csv;charset=utf-8';
    }
    const url=URL.createObjectURL(new Blob([content],{type:mime})),anchor=el('a',{href:url,download:`avery-v10-${state.edited?'custom':'reference'}-monitoring-plan.${type}`});
    document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function loadReference() {
    if(!state.interaction){state.interaction=await window.V101Data.open();state.bundle=state.interaction.reference;}
    return tryReady();
  }
  async function tryReady() {
    if(!state.bundle || !state.interaction || !state.reference || state.spatial.inputSource!=='bundled')return;
    const first=!state.spatialController;state.ready=true;
    if(first){
      state.spatialController=window.AverySpatialEvidence.create({reference:state.bundle,interaction:state.interaction,areas:bridge.getAreas(),onChange:paintInteraction});
      archiveControls.append(state.spatialController.element);legend.replaceChildren(state.spatialController.legendElement);
      const archiveIntent=()=>{if(!state.syncLegacy&&state.reference&&state.researchController&&!state.researchController.getSnapshot().archive)state.researchController.activateArchiveMap(state.spatialController.getState().mode);};
      // Bubble after the original control handler reads the native value. A
      // capture-phase activation would re-render and overwrite that input first.
      archiveControls.addEventListener('input',event=>{if(event.target.matches('input[type=range]'))archiveIntent();});
      archiveControls.addEventListener('change',archiveIntent);
      archiveControls.addEventListener('click',event=>{if(event.target.closest('button'))archiveIntent();});
      selectedPanel.addEventListener('click',event=>{if(event.target.closest('.v101-uncertainty-fingerprint button'))archiveIntent();});
      resetPlan();renderOverview();renderResources();
    }
    if(!state.researchController){
      if(!state.researchStarting)state.researchStarting=startResearch().catch(error=>{reportError(error);throw error;}).finally(()=>{if(!state.researchController)state.researchStarting=null;});
      await state.researchStarting;if(!state.reference||state.spatial.inputSource!=='bundled')return;if(!state.researchController)return tryReady();
    }
    status.textContent='Actual research frames · original scientific model and archived reference results preserved.';delete status.dataset.state;renderPlan();
  }
  async function startResearch(){
    const animationData=await window.V102Data.open({reference:state.bundle,interaction:state.interaction,areas:bridge.getAreas()});
    if(state.disposed||!state.reference||state.spatial.inputSource!=='bundled')return;
    const controller=window.AveryAnimatedResearch.create({data:animationData,reference:state.bundle,interaction:state.interaction,areas:bridge.getAreas(),bridge,
      secondaryControls:referenceAction,onState:updateReferenceAction,onSelectFace:id=>bridge.select(id,{focus:false}),
      onOpenDetails:()=>{if(state.selected){localDetails.hidden=false;localDetails.open=true;localDetails.scrollIntoView({block:'nearest'});}},
      onError:reportError,
      onMode:mode=>{state.map=mode;for(const tab of mapBar.querySelectorAll('[role=tab]')){const active=tab.id==='explorerMap-'+mode;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}viewerInstruction.textContent=mode==='persistence'?'Actual annual states and pooled-period evidence.':mode==='uncertainty'?'Choose one experiment; it plays independently and stops here.':'Play the documented evidence-to-monitoring decision stages.';},
      onArchiveMode:mode=>{state.spatialController.setMode(mode);},
      onContextChange:()=>{aside.scrollTop=0;},
      onArchiveReveal:()=>{archiveDetails.open=true;requestAnimationFrame(()=>{$('v101PeriodBlend')?.focus();archiveControls.scrollIntoView({block:'nearest'});});},
      onFrame:current=>{updateReferenceAction();syncCandidateLabels(current);state.paintIdentity=current.map.config.field;legend.replaceChildren(current.archived?state.spatialController.legendElement:controller.legendElement);if(current.monitoring){const input=$('v101Cutoff');if(Number(input.value)!==current.monitoring.cutoff){state.syncLegacy=true;input.value=current.monitoring.cutoff;input.dispatchEvent(new Event('input',{bubbles:true}));state.syncLegacy=false;}}},
    });
    state.researchController=controller;workspaceHeader.append(controller.controlsElement,controller.frameLabel);researchHolder.append(controller.panelElement);main.append(controller.playerElement);legend.replaceChildren(controller.legendElement);
    await controller.started;if(state.disposed||!state.reference||state.spatial.inputSource!=='bundled')return;if(!state.advancedEntered)bridge.resetView('iso');await bridge.afterRender();if(!state.disposed&&state.reference)state.researchReady=true;
  }
  moveHeader(state.reference);
  const hover=el('div',{id:'v101Hover',class:'v101-hover',hidden:true,role:'tooltip'});main.append(hover);
  const detach=bridge.attach({
    onHover(hit){if(!hit||!state.ready||!state.reference){hover.hidden=true;return;}const id=hit.faceId,m=state.bundle.maps;const research=state.researchController?.getSnapshot();hover.textContent=`Face ${id} · Reference ${fmt(m.referencePersistencePercent[id],6)}% · Future ${fmt(m.futurePersistencePercent[id],6)}% · Δ ${fmt(m.persistenceDifferencePP[id],6)} pp`;const r=main.getBoundingClientRect();hover.title=`Original Float64 outputs: reference=${m.referencePersistencePercent[id]}; future=${m.futurePersistencePercent[id]}; difference=${m.persistenceDifferencePP[id]}`;hover.dataset.faceId=id;hover.style.left=Math.max(10,Math.min(hit.x-r.left+12,r.width-290))+'px';hover.style.top=Math.max(10,Math.min(hit.y-r.top+15,r.height-65))+'px';if(research&&!research.archive){const active=state.researchController.getFaceValue?.(id);if(active&&Number.isFinite(active.value)){hover.textContent='Face '+id+' · '+active.label+' · '+String(active.value)+' '+active.units;hover.title=hover.textContent;}}hover.hidden=false;},
    onSpatialChanged(snapshot){
      state.spatial=snapshot;updateReferenceAction();
      if(state.reference && snapshot.selectedFace<0 && state.selected)clearSelection();
      if(state.reference && snapshot.inputSource==='custom')reportError('Custom spatial inputs are active. Return to reference research to restore the validated bundled source.');
      else if(state.reference && snapshot.inputSource==='bundled')void tryReady().catch(reportError);
    },
    onFace:face=>{onSelected(face);candidateLabels.update({selectedFace:face?.faceId??null});},
    onError:reportError,
  });
  if(state.reference)loadReference().catch(reportError);
  window.addEventListener('pagehide',()=>{state.disposed=true;state.selectionToken++;state.temporalController?.destroy();state.researchController?.destroy();state.spatialController?.destroy();candidateLabels.destroy();detach();},{once:true});
  // Read-only diagnostics support actual viewport/selection regression tests.
  Object.defineProperty(window,'AveryMonitoringExplorer',{value:Object.freeze({
    getSnapshot:()=>({ready:state.ready&&state.researchReady,workspace:state.reference?'reference':'advanced',map:state.map,mapField:state.paintIdentity,
      selectedFace:state.selected?.faceId??null,customPlan:state.edited,candidates:state.workingPlan.map(c=>c.faceId),
      candidateLabels:candidateLabels.getSnapshot(),research:state.researchController?.getSnapshot()??null,animation:bridge.getAnimationSnapshot(),interaction:state.spatialController?.getState()??null,temporal:state.temporalController?.getSnapshot()??null,curveFace:state.curves?.faceId??null,referenceDays:state.curves?.referenceDays??null,comparisonDays:state.curves?.comparisonDays??null}),
  }),writable:false,configurable:false});
})();

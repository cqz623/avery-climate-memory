/* V10.2.3: on-demand explanations; no scientific state or data mutation. */
(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else{root.AveryHelp=api;const boot=()=>{root.AveryContextualHelp=api.create(document);};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();}
})(globalThis,function(){
 'use strict';
 const CONTENT=Object.freeze(Object.fromEntries(Object.entries({
  persistence:{title:'Persistence',what:'How often the modeled response counts as wet over valid simulated days.',why:'It combines weather and response history, rather than rainfall alone. The response is a dimensionless, uncalibrated indicator, not measured material moisture.'},
  uncertainty:{title:'Uncertainty',what:'How results change across tested models, scenarios, parameters, time samples and wet-day definitions.',why:'It identifies predictions that need verification; it does not mean the research is invalid or give a probability of error.'},
  monitoring:{title:'Monitoring',what:'Uses persistence and uncertainty evidence to propose field-observation locations.',why:'Measurements can check repeated exposure and test less settled predictions. Proposed locations still require on-site verification.'},
  annualEvolution:{title:'Annual Evolution',what:'Plays the actual simulated years from 2026 through 2046, one year at a time.',why:'Look for changing wet-day shares and relatively stable spatial patterns. These are computed annual results, not blended endpoints.'},
  longTermComparison:{title:'Long-term Comparison',what:'Compares the archived 2026–2035 and 2037–2046 pooled periods.',why:'Pooled evidence differs from an individual year. The actual year 2036 belongs to neither pool.'},
  absolute:{title:'Absolute persistence',what:'The percentage of valid simulated days whose modeled response meets or exceeds the selected wetness threshold.',why:'It describes modeled wet-day frequency, not measured masonry moisture or deterioration probability.'},
  relativeRank:{title:'Relative Rank',what:'A location’s position relative to the rest of the analyzed building, weighted by original face area.',why:'Equal values share a rank and zero response stays separate. A high rank is not a calibrated physical moisture value.'},
  change:{title:'Change',what:'The displayed comparison minus its stated reference, in percentage points.',why:'Annual Evolution uses 2026 as its baseline; Long-term Comparison uses future pool minus reference pool. Percentage points are not relative percent change.'},
  climateModel:{title:'Climate Model',what:'Compares responses from three climate models under compatible conditions.',why:'Look for both magnitude and spatial agreement. Each experiment retains its own climate normalization, which limits cross-model interpretation.'},
  scenario:{title:'Scenario',what:'Compares two climate-pathway realizations with the same model, period and response assumptions.',why:'Weather variability and each experiment’s normalization remain. This does not isolate emissions forcing or assume SSP5-8.5 is wetter.'},
  parameters:{title:'Parameters',what:'Tests the response to wetting and drying assumptions.',why:'One-factor views keep the other coefficient fixed; the matrix uses nine actual combinations. These are model assumptions, not calibrated material properties.'},
  time:{title:'Time',what:'Compares an actual annual sample with its matching archived pooled period.',why:'A single year can differ from a multi-year pattern. The simulated leap year 2036 has no matching pooled comparator.'},
  threshold:{title:'Threshold',what:'Sets how large the modeled response must be for a day to count as wet.',why:'Changing θ changes qualifying-day counts, not the underlying daily response. It is not a measured material-moisture threshold.'},
  wetting:{title:'Wetting assumption α',what:'Controls the response to the model’s wetting input.',why:'The three executed settings hold drying fixed at β0.20. Their differences describe sensitivity, not measured absorption rates.'},
  drying:{title:'Drying assumption β',what:'Controls the model’s drying response.',why:'The three executed settings hold wetting fixed at α0.15. Their differences describe sensitivity, not calibrated masonry drying rates.'},
  modelSpread:{title:'Model spread',what:'The largest minus smallest persistence across the three displayed compatible model responses, in percentage points.',why:'A larger spread means greater variation among these tested responses. It is separate from direction or membership disagreement.'},
  membership:{title:'Membership change or disagreement',what:'Shows where membership in the relative upper-20% footprint changes between the declared conditions.',why:'This is a spatial classification comparison, separate from response magnitude and predictive accuracy.'},
  range:{title:'Tested response range',what:'The maximum minus minimum persistence over the configurations named in this view.',why:'This is variation across executed assumptions, not a confidence interval or a new combined uncertainty score.'},
  scenarioDifference:{title:'Scenario difference',what:'SSP5-8.5 persistence minus SSP2-4.5 under the same model and pooled period, in percentage points.',why:'Both are own-normalized scenario realizations; the difference does not isolate an emissions-forcing effect.'},
  parameterDifference:{title:'Difference from the parameter reference',what:'The active response minus α0.15 / β0.20 in the same representative year, in percentage points.',why:'The spatial pattern shows sensitivity to the stated assumption; it is not a measured material-property difference.'},
  persistentExposure:{title:'Persistent Exposure Monitoring',what:'High relative persistence support in both archived periods, with stable membership across tested assumptions.',why:'Monitoring here checks repeated exposure. The modeled classification is not a field measurement.'},
  modelValidation:{title:'Model Validation Monitoring',what:'High relative support in both periods, but membership changes under at least one tested assumption.',why:'Measurements here help test a less settled prediction. The category itself does not establish model accuracy.'},
  exploratory:{title:'Exploratory Monitoring',what:'Lower relative support in both periods, with changing membership under tested assumptions.',why:'These locations can investigate behavior outside the most consistently high group; they are not simply another high-persistence target.'},
  reference:{title:'Reference Monitoring',what:'Lower relative support and stable membership, with positive modeled exposure.',why:'Comparison locations help interpret differences across the building. Reference does not mean physically dry or safe.'},
  intermediate:{title:'Intermediate evidence',what:'Mixed or partial support that does not meet the declared high- or low-support pattern in both periods.',why:'It does not strongly support one monitoring purpose under the existing rules.'},
  noWetting:{title:'No modeled wetting mechanism',what:'Original wind-driven-rain input is zero, or every supported modeled mean response is zero.',why:'This is a model limitation or modeled-zero condition, not proof of physical dryness on site.'},
  evidenceUnavailable:{title:'Evidence unavailable',what:'The available inputs or tested results do not support an interpretation here.',why:'Missing evidence is not zero wetness and does not imply safety.'},
  overviewPersistence:{title:'What am I looking at? — Persistence',what:'The building colors show actual modeled wet-day persistence, rank or change for the selected view.',why:'Look for areas that remain relatively high across years. The chart separates individual annual samples from pooled-period evidence.'},
  overviewUncertainty:{title:'What am I looking at? — Uncertainty',what:'Colors show a response or a distinct comparison as one tested assumption changes.',why:'Look for locations that shift across experiments and may need verification. Spread, direction and membership answer different questions.'},
  overviewMonitoring:{title:'What am I looking at? — Monitoring',what:'The stages explain how persistence and uncertainty evidence lead to the archived reference plan.',why:'Look at the purpose of each category and the six proposed locations. These are computational proposals requiring field checks.'},
  chartAnnual:{title:'Annual persistence chart',what:'Horizontal axis: actual year. Vertical axis: original-area-weighted annual persistence (%). Dashed lines are pooled summaries.',why:'Read individual weather-year variation separately from pooled change; the line is not a fabricated smooth climate trend.'},
  chartPooled:{title:'Pooled-period comparison chart',what:'The bars show original-area-weighted modeled persistence for the two archived periods, on the same absolute scale.',why:'Their difference is future minus reference in percentage points; neither bar is an individual simulated year.'},
  chartResponses:{title:'Experiment response chart',what:'Rows are executed configurations; bar length is original-area-weighted persistence on a common percentage scale.',why:'Compare their actual response magnitudes. These bars are not probabilities that a prediction is wrong.'},
  chartTemporal:{title:'Annual-to-pool overlap chart',what:'Horizontal axis: actual year. Vertical axis: area-weighted overlap of its upper-20% footprint with the matching pool.',why:'High overlap means similar spatial membership, not equal moisture amounts or validated accuracy. The gap at 2036 is an unavailable comparator.'},
  diagramMonitoring:{title:'Monitoring-purpose decision diagram',what:'The counts identify original faces, connected regions, eligible regions and reference candidate locations.',why:'They explain the existing method, not progressive geometry reduction or an invented optimization history.'},
  chartCategory:{title:'Monitoring category area chart',what:'Each segment is the share of original analyzed face area assigned to a monitoring category.',why:'The colors identify purposes, not an ordered risk score. Alternate boundaries are sensitivity previews and do not move the reference candidates.'},
  parameterRange:{title:'Nine-condition mean face range',what:'Each surface has a largest-minus-smallest persistence across the nine actual wetting/drying combinations.',why:'This 2046 finding is the original-area-weighted mean of those surface ranges. It is not a range of building-wide means or a confidence interval.'},
  parameterMatrix:{title:'Nine-configuration parameter matrix',what:'Columns vary wetting α and rows vary drying β; each cell is an actual executed response in the same representative year.',why:'Compare the cells with the outlined reference. The matrix is sensitivity evidence for 2026 or 2046, not a multi-year confidence interval.'},
  pooledChange:{title:'Pooled future minus reference',what:'The future pool’s modeled wet-day share minus the reference pool’s share, in percentage points.',why:'It summarizes the two archived periods and is distinct from a single-year difference or a relative percent change.'},
  spatialOverlap:{title:'Within-case spatial overlap',what:'How much the two periods’ relative upper-20% footprints share within one climate case, weighted by original face area.',why:'Similar footprints can coexist with different wet-day percentages. This is not agreement among all models or physical validation.'},
  directionAgreement:{title:'Direction agreement map',what:'Each surface shows whether the three tested models all increase, all decrease, remain numerically unchanged, or have mixed directions of pooled-period change.',why:'These are nominal agreement classes. The associated finding reports the area with mixed directions; neither is an error probability.'},
  directionDisagreement:{title:'Direction disagreement',what:'The share of analyzed area where the three tested models do not agree on the direction of pooled-period persistence change.',why:'Increasing, decreasing and numerically unchanged are distinct directions. Disagreement is not an error probability.'},
  candidatePlan:{title:'Final candidate monitoring plan',what:'Six original computational proposals cover two Persistent Exposure, two Model Validation, one Exploratory and one Reference purpose.',why:'Six is the reference budget under the original quotas, eligibility and spacing rules, not a proven optimal sensor count. Every location needs on-site verification.'},
  decisionFormation:{title:'Decision Formation',what:'Plays the documented analytical stages from persistence and uncertainty to classification, connected regions and the six reference proposals.',why:'The stages explain an existing decision method; they do not simulate candidate optimization or simplify the original mesh.'},
  classificationSensitivity:{title:'Classification Sensitivity',what:'Tests the existing upper-area boundaries at10%,20% and30% using the original classification procedure.',why:'Top20% remains the archived reference. Previewing another boundary does not replace or move the six reference proposals.'}
 }).map(([key,value])=>[key,Object.freeze(value)])));

 function create(doc=globalThis.document){
  const win=doc.defaultView,markers=new Map();let raf=0,active=null,disposed=false;
  const layer=doc.createElement('div');layer.className='v1023-help-layer';
  const popover=doc.createElement('aside');popover.id='v1023HelpPopover';popover.className='v1023-help-popover';popover.setAttribute('role','tooltip');popover.hidden=true;
  const title=doc.createElement('strong'),what=doc.createElement('p'),why=doc.createElement('p');title.id='v1023HelpTitle';popover.setAttribute('aria-labelledby',title.id);popover.append(title,what,why);layer.append(popover);doc.body.append(layer);
  const rectVisible=r=>r&&r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<win.innerWidth&&r.top<win.innerHeight;
  function visible(node,r=node?.getBoundingClientRect()){
   if(!node?.isConnected||!rectVisible(r)||!rectVisible(node.getBoundingClientRect()))return false;
   for(let p=node;p&&p!==doc.body;p=p.parentElement){
    if(p.getAttribute('aria-hidden')==='true'||p.classList.contains('v1025-sr-only')||p.classList.contains('v1025-visually-hidden')||p.classList.contains('v1025-redundant-heading'))return false;
    const s=win.getComputedStyle(p);if(p.hidden||s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse'||s.contentVisibility==='hidden')return false;
    // Closed details can retain nonzero Range rectangles in Chrome. Only the
    // direct summary is visible; descendants must not leave orphan badges.
    if(p.tagName==='DETAILS'&&!p.open){const summary=[...p.children].find(n=>n.tagName==='SUMMARY');if(!summary?.contains(node))return false;}
    if(/hidden|auto|scroll/.test(s.overflow+s.overflowY+s.overflowX)){const b=p.getBoundingClientRect();if(r.bottom<=b.top||r.top>=b.bottom||r.right<=b.left||r.left>=b.right)return false;}
   }
   return true;
  }
  function textRect(node,text){
   if(!text)return node.getBoundingClientRect();const walker=doc.createTreeWalker(node,win.NodeFilter.SHOW_TEXT);let n;
   while((n=walker.nextNode())){const at=n.textContent.toLowerCase().indexOf(text.toLowerCase());if(at<0)continue;const range=doc.createRange();range.setStart(n,at);range.setEnd(n,at+text.length);const rects=[...range.getClientRects()].filter(r=>r.width&&r.height);if(rects.length)return rects[rects.length-1];}
   return node.getBoundingClientRect();
  }
  function contentRect(node){const range=doc.createRange();range.selectNodeContents(node);const rects=[...range.getClientRects()].filter(r=>r.width&&r.height);return rects[rects.length-1]||node.getBoundingClientRect();}
  function descriptors(){
   const list=[],add=(slot,key,selector,kind='inline',text=null)=>{const anchor=typeof selector==='string'?doc.querySelector(selector):selector;if(!anchor||!CONTENT[key])return;const r=kind==='inline'?contentRect(anchor):textRect(anchor,text);if(visible(anchor,r))list.push({slot,key,anchor,kind,text,rect:r});};
   for(const mode of['persistence','uncertainty','monitoring'])add('mode-'+mode,mode,'#explorerMap-'+mode+'[aria-selected="true"]','control');
   for(const[source,key]of Object.entries({models:'climateModel',scenarios:'scenario',parameters:'parameters',temporal:'time',threshold:'threshold'}))add('source-'+source,key,'#v102Source-'+source+'[aria-selected="true"]','control');
   const selected=(id,map)=>{const node=doc.querySelector(id);if(node)add('control-'+node.id,map[node.value],node,'control');};
   selected('#v102PersistenceMode',{annual:'annualEvolution',pooled:'longTermComparison'});selected('#v102PersistenceView',{absolute:'absolute',rank:'relativeRank',change:'change'});
   const source=doc.querySelector('#v102ResearchControls')?.dataset.source;
   selected('#v102ExperimentView',{response:'absolute',spread:'modelSpread',direction:'directionAgreement',membership:'membership',range:'range',difference:source==='scenarios'?'scenarioDifference':'parameterDifference'});
   for(const axis of['wetting','drying'])add('axis-'+axis,axis,'#v102Axis-'+axis+'[aria-selected="true"]','control');selected('#v102TemporalView',{difference:'time',membership:'membership'});
   selected('#v102MonitoringMode',{decision:'decisionFormation',sensitivity:'classificationSensitivity'});selected('#v102ClassificationView',{purpose:'monitoring',changes:'classificationSensitivity'});
   const panel=doc.querySelector('#v102ResearchPanel'),mode=panel?.dataset.mode||'monitoring';add('overview','overview'+mode[0].toUpperCase()+mode.slice(1),'#v102ResearchPanel h2');
   for(const[id,key]of Object.entries({v102AnnualResearchChart:'chartAnnual',v102PooledComparisonChart:'chartPooled',v102ExperimentResponseChart:'chartResponses',v102ParameterResponseChart:'chartResponses',v102ThresholdResponseChart:'chartResponses',v102TemporalResearchChart:'chartTemporal',v102ModelDirectionChart:'directionDisagreement',v102DecisionDiagram:'diagramMonitoring',v102CategoryDistribution:'chartCategory',v102ParameterMatrix:'parameterMatrix'}))add('chart-'+id,key,'#'+id,'chart');
   for(const node of doc.querySelectorAll('#v102ResearchFindings .v102-finding>span')){const t=node.textContent;if(t.includes('Pooled future'))add('finding-pool','pooledChange',node);else if(t.includes('Within-case'))add('finding-overlap','spatialOverlap',node);else if(t.includes('Mixed directions'))add('finding-'+t,'directionDisagreement',node);else if(t.includes('nine-condition'))add('finding-parameter-range','parameterRange',node);}
   const labels=[...doc.querySelectorAll('#v102ResearchPanel .v102-finding>span,#v102PurposeMatrix strong,.v102-category-key li,.v102-candidate-list span,.v102-legend-row,.v102-zero-key,#v102SelectedResearchValue p')];
   for(const[key,terms]of Object.entries({persistentExposure:['Persistent Exposure'],modelValidation:['Model Validation'],exploratory:['Exploratory'],reference:['Reference Monitoring','Exploratory / Reference','Reference'],intermediate:['Intermediate evidence'],noWetting:['No modeled wetting mechanism'],evidenceUnavailable:['Evidence unavailable']})){
    outer:for(const node of labels)for(const term of terms){if(key==='reference'&&term==='Reference'&&!node.matches('#v102PurposeMatrix strong,.v102-candidate-list span,.v102-legend-row,.v102-category-key li'))continue;let text=term;if(term==='Exploratory / Reference')text='Reference';if(node.textContent.toLowerCase().includes(term.toLowerCase())&&visible(node,textRect(node,text))){add('category-'+key,key,node,'inline',text);break outer;}}
   }
   const plan=[...doc.querySelectorAll('#v102ResearchFindings h3,#v102CandidateDisclosure>summary')].find(n=>/six.*reference|six.*archived/i.test(n.textContent));add('candidate-plan','candidatePlan',plan);
   // One annotation per visible concept; selecting another tab reveals its own help.
   const concepts=new Set();return list.filter(item=>{if(concepts.has(item.key))return false;concepts.add(item.key);return true;});
  }
  const area=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  function placePopover(){
   if(!active||popover.hidden)return;const marker=markers.get(active);if(!marker||marker.button.hidden){close();return;}
   const r=marker.button.getBoundingClientRect(),gap=8,pad=12;
   // A touch/focus reveal must never put the card over its own trigger. Bound
   // long cards to the larger vertical space first; existing overflow scrolls.
   popover.style.maxHeight=Math.max(48,Math.floor(Math.max(r.top-pad-gap,win.innerHeight-pad-r.bottom-gap)))+'px';
   const b=popover.getBoundingClientRect(),w=b.width,h=b.height,origin={left:r.left-3,top:r.top-3,right:r.right+3,bottom:r.bottom+3};
   const protectedRects=[...doc.querySelectorAll('#explorerMapBar,#v102ResearchControls,#v102Playback,#v102ResearchCharts svg,#v102CategoryDistribution,#v102DecisionDiagram,#v102ParameterMatrix,#v102ResetView,#v1025ReferenceActions,#v101ReturnReference')].filter(n=>visible(n)).map(n=>n.getBoundingClientRect());
   const choices=[[r.left,r.bottom+gap],[r.right-w,r.bottom+gap],[r.left,r.top-h-gap],[r.right-w,r.top-h-gap],[r.right+gap,r.top],[r.left-w-gap,r.top]];
   const header=doc.querySelector('#v102WorkspaceHeader')?.getBoundingClientRect();if(header&&r.left<header.right&&r.top<header.bottom)choices.push([r.left,header.bottom+gap]);
   for(const q of protectedRects)choices.push([r.left,q.top-h-gap],[r.right-w,q.top-h-gap],[r.left,q.bottom+gap],[r.right-w,q.bottom+gap],[q.left-w-gap,r.top],[q.right+gap,r.top]);
   let best=null;for(const[x,y]of choices){const left=Math.max(pad,Math.min(win.innerWidth-w-pad,x)),top=Math.max(pad,Math.min(win.innerHeight-h-pad,y)),box={left,top,right:left+w,bottom:top+h},own=area(box,origin),rank=own>0?1:0;const score=protectedRects.reduce((sum,q)=>sum+area(box,q),0)*100+Math.abs(left-r.left)+Math.abs(top-r.top);if(!best||rank<best.rank||rank===best.rank&&(own<best.own||own===best.own&&score<best.score))best={left,top,score,own,rank};}
   popover.style.left=best.left+'px';popover.style.top=best.top+'px';
  }
  function close(){if(active){const m=markers.get(active);m?.button.setAttribute('aria-expanded','false');m?.button.removeAttribute('aria-describedby');}active=null;popover.hidden=true;delete popover.dataset.helpKey;}
  function open(slot){const marker=markers.get(slot);if(!marker||marker.button.hidden)return;const entry=CONTENT[marker.key];if(active!==slot)close();active=slot;title.textContent=entry.title;what.textContent=entry.what;why.textContent=entry.why;popover.dataset.helpKey=marker.key;popover.hidden=false;marker.button.setAttribute('aria-expanded','true');marker.button.setAttribute('aria-describedby',popover.id);placePopover();}
  function makeMarker(slot){
   const button=doc.createElement('button');button.type='button';button.className='v1023-help-marker';button.textContent='i';button.dataset.helpSlot=slot;button.setAttribute('aria-controls',popover.id);button.setAttribute('aria-expanded','false');
   button.addEventListener('pointerenter',()=>open(slot));button.addEventListener('focus',()=>open(slot));button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();open(slot);});
   button.addEventListener('pointerleave',event=>{if(!popover.contains(event.relatedTarget))close();});button.addEventListener('blur',()=>close());layer.append(button);return{button,key:null};
  }
  function refresh(){
   raf=0;if(disposed)return;if(doc.body.dataset.workspace!=='explore'){for(const m of markers.values())m.button.hidden=true;close();return;}
   const present=new Set(),placed=[];for(const d of descriptors()){present.add(d.slot);let m=markers.get(d.slot);if(!m){m=makeMarker(d.slot);markers.set(d.slot,m);}if(m.key!==d.key&&active===d.slot)close();m.key=d.key;m.anchor=d.anchor;const e=CONTENT[d.key];m.button.dataset.helpKey=d.key;m.button.setAttribute('aria-label','Explain '+e.title);m.button.hidden=false;
    const r=d.rect,hit=parseFloat(win.getComputedStyle(layer).getPropertyValue('--v1025-help-hit'))||18;let left,top;
    if(d.kind==='control'){left=r.right-hit-(d.anchor.tagName==='SELECT'?15:3);top=r.top+(r.height-hit)/2;}
    else if(d.kind==='chart'){left=r.right-hit;top=r.top-hit/2;}
    else{left=r.right+4;top=r.top+(r.height-hit)/2;}
    left=Math.max(4,Math.min(win.innerWidth-hit-4,left));top=Math.max(4,Math.min(win.innerHeight-hit-4,top));
    for(let attempts=0;attempts<8&&placed.some(b=>area({left,top,right:left+hit,bottom:top+hit},b)>0);attempts++){if(left+hit*2+4<win.innerWidth)left+=hit+2;else top=Math.max(4,top-hit-2);}
    placed.push({left,top,right:left+hit,bottom:top+hit});m.button.style.left=left+'px';m.button.style.top=top+'px';
   }
   for(const[slot,m]of markers)if(!present.has(slot)){m.button.hidden=true;if(active===slot)close();}placePopover();
  }
  function schedule(){if(!disposed&&!raf)raf=win.requestAnimationFrame(refresh);}
  const observer=new win.MutationObserver(records=>{if(records.some(r=>!layer.contains(r.target)))schedule();});observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-workspace','data-mode','data-source','open','hidden','class','value']});
  const outside=event=>{if(!layer.contains(event.target))close();},escape=event=>{if(event.key==='Escape'&&active){event.preventDefault();close();}};
  popover.addEventListener('pointerleave',event=>{if(!event.relatedTarget?.closest?.('.v1023-help-marker'))close();});doc.addEventListener('pointerdown',outside,true);doc.addEventListener('keydown',escape,true);doc.addEventListener('scroll',schedule,true);win.addEventListener('resize',schedule);doc.addEventListener('change',schedule,true);doc.addEventListener('input',schedule,true);
  function destroy(){if(disposed)return;disposed=true;observer.disconnect();if(raf)win.cancelAnimationFrame(raf);doc.removeEventListener('pointerdown',outside,true);doc.removeEventListener('keydown',escape,true);doc.removeEventListener('scroll',schedule,true);win.removeEventListener('resize',schedule);doc.removeEventListener('change',schedule,true);doc.removeEventListener('input',schedule,true);markers.clear();layer.remove();}
  win.addEventListener('pagehide',destroy,{once:true});schedule();
  return Object.freeze({getSnapshot:()=>({activeKey:active?markers.get(active)?.key:null,visiblePopover:!popover.hidden,markerCount:[...markers.values()].filter(m=>!m.button.hidden).length,explanationCount:Object.keys(CONTENT).length,disposed}),refresh:schedule,destroy});
 }
 return Object.freeze({CONTENT,create});
});

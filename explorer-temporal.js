/* V10.1 selected-location temporal evidence. It consumes original-engine outputs;
 * it neither defines a moisture recurrence nor changes any archived result. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AveryTemporalEvidence=api;})(globalThis,function(){
 'use strict';
 const DAY=86400000,THRESHOLDS=[.3,.4,.5],CACHE_GUARD=1e-7;
 function daysInYear(year){if(!Number.isInteger(year)||year<100||year>9998)throw Error('Invalid Gregorian year');return (Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/DAY;}
 function isoDate(year,day){if(!Number.isInteger(day)||day<0||day>=daysInYear(year))throw Error('Day outside the selected year');return new Date(Date.UTC(year,0,1)+day*DAY).toISOString().slice(0,10);}
 function validateSeries(series,year){if(!series||series.length!==daysInYear(year))throw Error('Daily history does not match the Gregorian year');for(const x of series)if(!Number.isFinite(x)||x<0||x>1)throw Error('Daily response is missing or outside the modeled index range');return series;}
 function dailyState(value,threshold,precision='Float32'){
  if(!Number.isFinite(value)||value<0||value>1||!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error('Invalid threshold evidence');
  if(threshold===0)return 'above';
  return precision==='Float64'||Math.abs(value-threshold)>CACHE_GUARD?(value>=threshold?'above':'below'):'ambiguous';
 }
 function windowStats(series,year,start,end,threshold,precision='Float32'){
  validateSeries(series,year);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>=series.length||end<start)throw Error('Invalid inclusive date window');
  if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw Error('Invalid threshold');
  let sum=0,wet=0,longest=0,run=0,events=0,segments=0,ambiguous=0,previous=false,minimumWetDays=0,maximumWetDays=0;
  for(let d=start;d<=end;d++){
   const value=series[d],status=dailyState(value,threshold,precision),qualifies=value>=threshold;sum+=value;
   if(status==='ambiguous')ambiguous++;if(status==='above')minimumWetDays++;if(status!=='below')maximumWetDays++;
   if(qualifies){wet++;run++;longest=Math.max(longest,run);if(!previous){segments++;if(d>start)events++;}}else run=0;previous=qualifies;
  }
  const exact=ambiguous===0,n=end-start+1,left=dailyState(series[start],threshold,precision),right=dailyState(series[end],threshold,precision);
  return Object.freeze({start,end,startDate:isoDate(year,start),endDate:isoDate(year,end),validDays:n,threshold,precision,
   meanIndex:sum/n,wetDays:exact?wet:null,persistencePercent:exact?100*wet/n:null,longestDays:exact?longest:null,
   wettingEvents:exact?events:null,wetSpellSegments:exact?segments:null,ambiguousDays:ambiguous,minimumWetDays,maximumWetDays,
   leftBoundaryWet:left==='ambiguous'?null:left==='above',rightBoundaryWet:right==='ambiguous'?null:right==='above',
   leftClippedSpell:start===0?null:(left==='ambiguous'||dailyState(series[start-1],threshold,precision)==='ambiguous'?null:left==='above'&&dailyState(series[start-1],threshold,precision)==='above'),
   rightClippedSpell:end===series.length-1?null:(right==='ambiguous'||dailyState(series[end+1],threshold,precision)==='ambiguous'?null:right==='above'&&dailyState(series[end+1],threshold,precision)==='above'),
   scope:'Inclusive actual cached days; spells clipped at the selected boundaries; no joining or extrapolation across calendar years.'});
 }
 function intervals(series,threshold,precision='Float32'){
  const spans=[];let start=0,last=null;
  for(let i=0;i<=series.length;i++){const status=i===series.length?null:dailyState(series[i],threshold,precision);if(status!==last){if(last!==null)spans.push({start,end:i-1,status:last});start=i;last=status;}}
  return spans;
 }
 function annualRecord(record){
  if(!record||!Number.isInteger(record.year)||record.year<2026||record.year>2046)return null;
  const r={year:record.year,days:record.days,persistencePercent:record.persistencePercent,meanIndex:record.meanIndex??record.mean,wetDays:record.wetDays,longestDays:record.longestDays??record.longest,events:record.events,peakIndex:record.peakIndex??record.peak,source:record.source,scope:record.scope,includedInPooledWindow:record.includedInPooledWindow};
  if(r.days!==daysInYear(r.year)||![r.persistencePercent,r.meanIndex,r.wetDays,r.longestDays,r.events].every(Number.isFinite)||r.persistencePercent<0||r.persistencePercent>100||r.meanIndex<0||r.meanIndex>1||![r.wetDays,r.longestDays,r.events].every(Number.isInteger)||r.wetDays<0||r.wetDays>r.days||r.longestDays<0||r.longestDays>r.wetDays||r.events<0||r.events>r.days||Math.abs(100*r.wetDays/r.days-r.persistencePercent)>1e-9)throw Error('Invalid original annual evidence');
  return r;
 }
 function create(options){
  if(typeof document==='undefined')throw Error('A document is required for temporal interaction');
  if(!options||!Number.isInteger(options.faceId)||options.faceId<0||options.faceId>=29468||typeof options.requestDaily!=='function')throw Error('Original face ID and original-engine history callback are required');
  const records=new Map();for(const input of options.annualRecords||[]){const r=annualRecord(input);if(r){if(records.has(r.year))throw Error('Duplicate annual evidence');records.set(r.year,r);}}
  const pooled=options.pooled||{},faceId=options.faceId,state={year:2046,day:0,threshold:.4,start:0,end:364,daily:null,loading:false,error:null,token:0,disposed:false};
  const cache=new Map(),listeners=[],svgNS='http://www.w3.org/2000/svg';let timer=null,drag=null;
  const $=(tag,attrs,...children)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs||{})){if(v!==null&&v!==undefined){if(k==='class')n.className=v;else n.setAttribute(k,String(v));}}for(const child of children.flat())if(child!==null&&child!==undefined)n.append(child?.nodeType?child:document.createTextNode(String(child)));return n;};
  const S=(tag,attrs,text)=>{const n=document.createElementNS(svgNS,tag);for(const[k,v]of Object.entries(attrs||{}))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;};
  const on=(n,type,fn)=>{n.addEventListener(type,fn);listeners.push(()=>n.removeEventListener(type,fn));};
  const text=(id,cls='v101-temporal-note')=>$('p',{id,class:cls});
  const number=(v,n=2)=>Number.isFinite(v)?v.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n}):'Unavailable';
  const summary=$('div',{id:'v101AnnualSummary',class:'v101-temporal-summary'}),requestStatus=text('v101HistoryStatus');requestStatus.setAttribute('role','status');requestStatus.setAttribute('aria-live','polite');
  const annualChart=S('svg',{id:'v101AnnualChart',viewBox:'0 0 400 170',role:'img','aria-label':'Actual annual persistence and fixed pooled reference periods, 2026 through 2046'});
  const yearInput=$('input',{id:'v101Year',type:'range',min:2026,max:2046,step:1,value:2046,'aria-label':'Selected annual history year'}),yearValue=$('output',{for:'v101Year',id:'v101YearValue'},'2046');
  const yearControl=$('div',{class:'v101-temporal-control'},$('label',{for:'v101Year'},'Selected year'),yearValue,yearInput,$('div',{class:'v101-temporal-range-labels'},$('span',{},'2026'),$('span',{},'2046')));
  const thresholdInput=$('input',{id:'v101Threshold',type:'range',min:0,max:2,step:1,value:1,'aria-label':'Wet-day threshold sensitivity: 0.30, 0.40 or 0.50'}),thresholdValue=$('output',{for:'v101Threshold',id:'v101ThresholdValue'},'θ 0.40'),thresholdScope=text('v101ThresholdScope');
  const thresholdControl=$('div',{class:'v101-temporal-control v101-threshold-control'},$('label',{for:'v101Threshold'},'Wet-day threshold'),thresholdValue,thresholdInput,$('div',{class:'v101-temporal-range-labels'},...THRESHOLDS.map(v=>$('span',{},v.toFixed(2)))),thresholdScope);
  const dailyChart=S('svg',{id:'v101DailyChart',viewBox:'0 0 400 175',role:'img','aria-label':'Actual daily modeled response; drag to select an inclusive date interval'});
  const dayInput=$('input',{id:'v101Day',type:'range',min:0,max:364,step:1,value:0,'aria-label':'Selected day in the actual annual moisture history'}),dayValue=$('output',{for:'v101Day',id:'v101DayValue'}),daySummary=$('div',{id:'v101DaySummary',class:'v101-day-summary'});
  const dayControl=$('div',{class:'v101-temporal-control'},$('label',{for:'v101Day'},'Inspect a day'),dayValue,dayInput);
  const startInput=$('input',{id:'v101WindowStart',type:'range',min:0,max:364,step:1,value:0,'aria-label':'Inclusive interval start date'}),endInput=$('input',{id:'v101WindowEnd',type:'range',min:0,max:364,step:1,value:364,'aria-label':'Inclusive interval end date'});
  const windowSummary=$('div',{id:'v101WindowSummary',class:'v101-window-summary'}),windowNote=text('v101WindowNote');
  const fullYear=$('button',{id:'v101FullYear',type:'button'},'Reset interval to full year');
  const windowControls=$('details',{class:'v101-window-controls'},$('summary',{},'Selected date interval'),$('p',{class:'v101-temporal-note'},'Drag across the daily chart, or use the two keyboard-accessible date sliders.'),$('label',{for:'v101WindowStart'},'Start date'),startInput,$('label',{for:'v101WindowEnd'},'End date'),endInput,windowSummary,windowNote,fullYear);
  const precisionNote=text('v101TemporalPrecision'),mapNote=$('p',{class:'v101-temporal-scope',id:'v101TemporalMapScope'},'Daily date and interval affect this face only; the main map retains its pooled-period or sensitivity result.');
  const element=$('section',{class:'v101-temporal',id:'v101TemporalEvidence','aria-label':`Actual temporal evidence for original face ${faceId}`},
   $('p',{class:'v101-temporal-scope'},'ACCESS-CM2 · SSP5-8.5 · Seasonal V2.1 · α 0.15 / β 0.20. Annual timeline and pooled values use reference θ 0.40.'),annualChart,$('p',{class:'v101-temporal-note',id:'v101AnnualCoverage'},records.has(2036)?'2036 is a separately executed annual result. It is included in neither pooled comparison window.':'2036 is unavailable in the annual archive and appears as a gap; no value is interpolated.'),yearControl,summary,requestStatus,thresholdControl,mapNote,dailyChart,dayControl,daySummary,windowControls,precisionNote);
  const forcingChart=S('svg',{id:'v101ForcingChart',viewBox:'0 0 400 145',role:'img','aria-label':'Actual applied wetting and drying inputs from the unchanged recurrence'}),forcingStatus=text('v101ForcingStatus'),forcingSummary=$('div',{id:'v101ForcingSummary',class:'v101-forcing-summary'}),environmentSummary=$('div',{id:'v101EnvironmentalSummary',class:'v101-forcing-summary'});
  const mechanismElement=$('section',{class:'v101-mechanism',id:'v101MechanisticEvidence'},$('p',{class:'v101-temporal-note'},'The same selected date and interval apply here. These are model inputs and response diagnostics, not measured masonry moisture or material properties.'),forcingChart,forcingStatus,forcingSummary,$('details',{id:'v101EnvironmentalInputs'},$('summary',{},'Selected-date climate inputs'),environmentSummary,$('p',{class:'v101-temporal-note'},'Original CMIP6 climate forcing record; not on-site façade/weather observations. VPD uses the unchanged implemented climate formula. Input units follow the original source registries.')),
   $('details',{},$('summary',{},'Implemented factors and interpretation'),$('p',{class:'v101-temporal-note'},'Applied rain × wind wetting includes the assumed α coefficient and original WDR exposure. Solar-transfer, VPD and the fixed base term enter the drying exponent with the assumed β coefficient. These curves expose the implemented recurrence inputs; they do not allocate physical causal contributions or compute unimplemented material transport.')));
  const chart={W:400,L:36,R:12,T:22,B:31,H:175},x=(d,n)=>chart.L+d/Math.max(1,n-1)*(chart.W-chart.L-chart.R),y=v=>chart.H-chart.B-v*(chart.H-chart.T-chart.B);
  const row=(label,value)=>$('div',{class:'v101-summary-item'},$('span',{},label),$('strong',{},value));
  function snapshot(){return {faceId,year:state.year,day:state.day,date:isoDate(state.year,state.day),threshold:state.threshold,window:[state.start,state.end],loading:state.loading,loadedYear:state.daily?.year??null,loadedThreshold:state.daily?.annual?state.daily.threshold:null,thresholdPreview:!!state.daily?.preview,error:state.error,precision:state.daily?.precision??null,windowStats:state.daily?windowStats(state.daily.series,state.year,state.start,state.end,state.threshold,state.daily.precision):null,annual:state.daily?.annual?{...state.daily.annual}:records.has(state.year)?{...records.get(state.year)}:null};}
  function emit(){if(!state.disposed)options.onState?.(snapshot());}
  function annualRender(){
   const maximum=Math.max(0,...Array.from(records.values(),r=>r.persistencePercent),...['referencePersistencePercent','futurePersistencePercent'].map(k=>pooled[k]).filter(Number.isFinite)),yMax=Math.min(100,Math.max(10,Math.ceil(maximum/10)*10));
   const L=36,R=12,T=24,B=28,H=170,X=year=>L+(year-2026)/20*(400-L-R),Y=v=>H-B-v/yMax*(H-T-B),body=[S('title',{},`Face ${faceId}: actual annual reference-threshold persistence, 2026–2046`),S('desc',{},'Each point is an actual annual output. Shaded bands identify the two pooled windows. 2036 is a separate annual year and belongs to neither pooled window.')];
   for(const [start,end,label,cls]of[[2026,2035,'Reference 2026–2035','v101-annual-reference-band'],[2037,2046,'Future 2037–2046','v101-annual-future-band']])body.push(S('rect',{x:X(start)-4,y:T,width:X(end)-X(start)+8,height:H-B-T,class:cls}),S('text',{x:X((start+end)/2),y:12,'text-anchor':'middle'},label));
   for(const v of[0,yMax/2,yMax])body.push(S('line',{x1:L,x2:400-R,y1:Y(v),y2:Y(v),class:'v101-chart-grid'}),S('text',{x:L-5,y:Y(v)+3,'text-anchor':'end'},String(v)));
   for(const [key,start,end,cls]of[['referencePersistencePercent',2026,2035,'v101-pooled-reference'],['futurePersistencePercent',2037,2046,'v101-pooled-future']])if(Number.isFinite(pooled[key]))body.push(S('line',{x1:X(start),x2:X(end),y1:Y(pooled[key]),y2:Y(pooled[key]),class:cls,'data-pooled':key,'data-value':pooled[key]}));
   let segment='';for(let year=2026;year<=2046;year++){const r=records.get(year);if(!r){if(segment){body.push(S('path',{d:segment,class:'v101-annual-line',fill:'none'}));segment='';}body.push(S('text',{x:X(year),y:H-B-3,'text-anchor':'middle',class:'v101-annual-gap'},'gap'));continue;}segment+=`${segment?'L':'M'}${X(year).toFixed(3)},${Y(r.persistencePercent).toFixed(3)} `;body.push(S('circle',{cx:X(year),cy:Y(r.persistencePercent),r:year===state.year?4:2.5,class:'v101-annual-point','data-year':year,'data-persistence':r.persistencePercent}));}
   if(segment)body.push(S('path',{d:segment,class:'v101-annual-line',fill:'none'}));
   body.push(S('line',{x1:X(state.year),x2:X(state.year),y1:T,y2:H-B,class:'v101-current-marker','data-selected-year':state.year}));
   for(const year of[2026,2030,2036,2040,2046])body.push(S('text',{x:X(year),y:H-10,'text-anchor':'middle'},String(year)));
   body.push(S('text',{x:L,y:T-3},`Local axis 0–${yMax}% · θ0.40`));annualChart.replaceChildren(...body);annualChart.dataset.yMax=yMax;annualChart.dataset.year=state.year;annualChart.dataset.faceId=faceId;
   const record=records.get(state.year),r=state.daily?.annual;
   if(r){summary.replaceChildren(row(`${state.year} · θ${number(state.threshold)}`,`${number(r.persistencePercent)}%`),row('Qualifying / valid days',`${r.wetDays} / ${state.daily.days}`),row('Annual mean index',number(r.mean,4)),row('Longest / wetting events',`${r.longest} days / ${r.events}`));}
   else if(record){summary.replaceChildren(row(`${state.year} reference θ0.40`,`${number(record.persistencePercent)}%`),row('Qualifying / valid days',`${record.wetDays} / ${record.days}`),row('Annual mean index',number(record.meanIndex,4)),row('Longest / wetting events',`${record.longestDays} days / ${record.events}`));}
   else summary.replaceChildren($('p',{class:'v101-temporal-note'},'Annual face-level evidence is unavailable for this year. No line or value is interpolated.'));
  }
  function normalizeDaily(input,year,threshold){
   if(!input||input.faceId!==faceId||input.year!==year||input.threshold!==threshold||input.days!==daysInYear(year))throw Error('Daily result belongs to a different original face, year or threshold');
   validateSeries(input.series,year);const a=input.annual;
   if(!a||![a.mean,a.peak,a.wetDays,a.longest,a.events].every(Number.isFinite)||!Number.isInteger(a.wetDays)||a.wetDays<0||a.wetDays>input.days||a.mean<0||a.mean>1||a.peak<0||a.peak>1||!Number.isInteger(a.longest)||a.longest<0||a.longest>a.wetDays||!Number.isInteger(a.events)||a.events<0||a.events>input.days)throw Error('Authoritative annual history statistics are unavailable or invalid');
   const annual={...a,persistencePercent:a.wetDays/input.days*100};const archived=options.representativeThresholdPersistence?.[String(year)]?.[String(threshold)];if(Number.isFinite(archived)&&Math.abs(annual.persistencePercent-archived)>1e-12)throw Error('Original-engine annual persistence disagrees with the archived representative-threshold result');if(Number.isFinite(a.persistencePercent)&&Math.abs(a.persistencePercent-annual.persistencePercent)>1e-9)throw Error('Annual wet-day count and percentage disagree');
   const precision=input.precision==='Float64'?'Float64':'Float32';let forcing=null;
   if(input.forcing&&(typeof input.forcing.units==='string'||typeof input.forcing.units?.wetting==='string')){
    forcing={units:typeof input.forcing.units==='string'?input.forcing.units:input.forcing.units.wetting,unitsByField:typeof input.forcing.units==='object'?input.forcing.units:{}};for(const k of['wetting','totalDrying','solarDrying','vpdDrying','baseDrying']){const raw=input.forcing[k];if(typeof raw==='number'&&Number.isFinite(raw)&&raw>=0)forcing[k]=Float64Array.from({length:input.days},()=>raw);else if(raw&&raw.length===input.days&&Array.from(raw).every(v=>Number.isFinite(v)&&v>=0))forcing[k]=raw;}
    for(const k of['rainMM','windMS','solarKWhM2Day','temperatureC','rhPercent','vpdKPa']){const values=input.forcing[k];if(values&&values.length===input.days&&Array.from(values).every(Number.isFinite)&&typeof forcing.unitsByField[k]==='string')forcing[k]=values;}
    if(!forcing.wetting||!forcing.totalDrying)forcing=null;
   }
   return {...input,annual,precision,forcing,preview:false};
  }
  function renderDaily(){
   const r=state.daily;if(!r){dailyChart.replaceChildren(S('title',{},'Daily history is loading or unavailable'));forcingChart.replaceChildren();for(const n of[dailyChart,forcingChart])for(const key of Object.keys(n.dataset))delete n.dataset[key];forcingSummary.replaceChildren();environmentSummary.replaceChildren();forcingStatus.textContent=state.loading?`Requesting actual inputs for ${state.year}…`:'Daily forcing evidence is unavailable.';precisionNote.textContent='';return;}
   const n=r.days,body=[S('title',{},`Face ${faceId}: actual ${state.year} daily moisture-response index`),S('desc',{},'Cyan curve is the actual modeled index. Shading indicates threshold intervals; drag to brush dates. The selected date also highlights the implemented input diagram.')];
   for(const span of intervals(r.series,state.threshold,r.precision))if(span.status!=='below')body.push(S('rect',{x:x(Math.max(0,span.start-.5),n),y:chart.T,width:Math.max(1,x(Math.min(n-1,span.end+.5),n)-x(Math.max(0,span.start-.5),n)),height:chart.H-chart.B-chart.T,class:span.status==='ambiguous'?'v101-threshold-ambiguous':'v101-above-interval','data-interval-start':span.start,'data-interval-end':span.end,'data-interval-state':span.status}));
   for(const v of[0,.5,1])body.push(S('line',{x1:chart.L,x2:400-chart.R,y1:y(v),y2:y(v),class:'v101-chart-grid'}),S('text',{x:chart.L-5,y:y(v)+3,'text-anchor':'end'},number(v,1)));
   body.push(S('line',{x1:chart.L,x2:400-chart.R,y1:y(state.threshold),y2:y(state.threshold),class:'v101-chart-threshold','data-threshold':state.threshold}));
   const d=Array.from(r.series,(v,i)=>`${i?'L':'M'}${x(i,n).toFixed(3)},${y(v).toFixed(3)}`).join(' ');body.push(S('path',{d,class:'v101-daily-line',fill:'none','data-series':'actual','data-days':n}));
   body.push(S('rect',{id:'v101BrushBand',x:x(state.start,n),y:chart.T,width:Math.max(1,x(state.end,n)-x(state.start,n)),height:chart.H-chart.B-chart.T,class:'v101-brush-band'}),S('line',{id:'v101DailyMarker',x1:x(state.day,n),x2:x(state.day,n),y1:chart.T,y2:chart.H-chart.B,class:'v101-current-marker'}),S('circle',{id:'v101DailyPoint',cx:x(state.day,n),cy:y(r.series[state.day]),r:3.5,class:'v101-daily-point'}));
   body.push(S('text',{x:chart.L,y:12},`${state.year} · dimensionless index`),S('text',{x:400-chart.R,y:12,'text-anchor':'end'},`θ ${number(state.threshold)}`),S('text',{x:chart.L,y:chart.H-10},'Jan 1'),S('text',{x:400-chart.R,y:chart.H-10,'text-anchor':'end'},'Dec 31'));
   dailyChart.replaceChildren(...body);dailyChart.dataset.faceId=faceId;dailyChart.dataset.year=state.year;dailyChart.dataset.days=n;dailyChart.dataset.precision=r.precision;
   precisionNote.textContent=r.precision==='Float64'?'Daily interval statistics use actual full-precision simulated states. Annual statistics remain the original engine summaries.':'Daily curves and brushed intervals use the original Float32 cache. Annual summaries use original full-precision classifications. Values within 10⁻⁷ of the threshold are marked ambiguous; no precise interval wet-day count is inferred there.';
   renderForcing();renderScrub();
  }
  function renderForcing(){
   const r=state.daily,f=r?.forcing;
   if(!f){forcingChart.replaceChildren();forcingStatus.textContent='Daily forcing diagnostics are unavailable from this response. No wetting or drying inputs are fabricated.';forcingSummary.replaceChildren();environmentSummary.replaceChildren();return;}
   const keys=[['wetting','Applied rain-driven wetting','v101-forcing-wetting'],['totalDrying','Total applied drying','v101-forcing-drying'],['solarDrying','Solar drying term','v101-forcing-solar'],['vpdDrying','VPD drying term','v101-forcing-vpd']],H=145,T=20,B=30,L=36,R=12,max=Math.max(1e-9,...keys.flatMap(([k])=>f[k]?Array.from(f[k]):[])),Y=v=>H-B-v/max*(H-T-B),body=[S('title',{},`Face ${faceId}: actual applied input exponents in ${state.year}`)];
   for(const v of[0,max/2,max])body.push(S('line',{x1:L,x2:400-R,y1:Y(v),y2:Y(v),class:'v101-chart-grid'}),S('text',{x:L-5,y:Y(v)+3,'text-anchor':'end'},number(v,v<1?2:1)));
   for(const[k,label,cls]of keys)if(f[k])body.push(S('path',{d:Array.from(f[k],(v,i)=>`${i?'L':'M'}${x(i,r.days).toFixed(3)},${Y(v).toFixed(3)}`).join(' '),class:cls,fill:'none','data-input':k,'aria-label':label}));
   body.push(S('rect',{id:'v101ForcingBrush',x:x(state.start,r.days),y:T,width:Math.max(1,x(state.end,r.days)-x(state.start,r.days)),height:H-B-T,class:'v101-brush-band'}),S('line',{id:'v101ForcingMarker',x1:x(state.day,r.days),x2:x(state.day,r.days),y1:T,y2:H-B,class:'v101-current-marker'}),S('text',{x:L,y:12},'Applied input exponents'),S('text',{x:L,y:H-10},'Jan 1'),S('text',{x:400-R,y:H-10,'text-anchor':'end'},'Dec 31'));
   forcingChart.replaceChildren(...body);forcingChart.dataset.year=state.year;forcingChart.dataset.faceId=faceId;forcingStatus.textContent=`${f.units}. Applied wetting (blue), total drying (red), solar term (gold) and VPD term (green) retain their own input meaning; the response index has its separate chart and axis above.`;
  }
  function renderScrub(){
   dayValue.textContent=isoDate(state.year,state.day);dayInput.value=state.day;
   const r=state.daily;if(!r){daySummary.replaceChildren();windowSummary.replaceChildren();return;}
   const value=r.series[state.day],f=r.forcing,status=dailyState(value,state.threshold,r.precision),statusText=status==='ambiguous'?'Threshold boundary uncertain at cache precision':status==='above'?'At or above the selected threshold':'Below the selected threshold';
   daySummary.replaceChildren(row('Modeled response index',number(value,7)),row('Threshold state',statusText),...(f?[row('Applied wetting exponent',number(f.wetting[state.day],6)),row('Applied drying exponent',number(f.totalDrying[state.day],6))]:[row('Applied input diagnostics','Unavailable')]));
   for(const[id,attrs]of[['v101DailyMarker',{x1:x(state.day,r.days),x2:x(state.day,r.days)}],['v101DailyPoint',{cx:x(state.day,r.days),cy:y(value)}],['v101ForcingMarker',{x1:x(state.day,r.days),x2:x(state.day,r.days)}]]){const n=(id==='v101ForcingMarker'?forcingChart:dailyChart).querySelector('#'+id);if(n)for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);}
   if(f){environmentSummary.replaceChildren(...['rainMM','windMS','solarKWhM2Day','temperatureC','rhPercent','vpdKPa'].filter(k=>f[k]).map(k=>row({rainMM:'Rainfall',windMS:'Wind speed',solarKWhM2Day:'Daily solar input',temperatureC:'Air temperature',rhPercent:'Relative humidity',vpdKPa:'Implemented VPD'}[k],`${number(f[k][state.day],3)} ${f.unitsByField[k]}`)));forcingSummary.replaceChildren(row('Selected date',isoDate(state.year,state.day)),...['wetting','totalDrying','solarDrying','vpdDrying','baseDrying'].filter(k=>f[k]).map(k=>row({wetting:'Applied wetting',totalDrying:'Total drying',solarDrying:'Solar term',vpdDrying:'VPD term',baseDrying:'Fixed base term'}[k],number(f[k][state.day],6))));}
   const stats=windowStats(r.series,state.year,state.start,state.end,state.threshold,r.precision);startInput.value=state.start;endInput.value=state.end;startInput.setAttribute('aria-valuetext',stats.startDate);endInput.setAttribute('aria-valuetext',stats.endDate);dayInput.setAttribute('aria-valuetext',`${isoDate(state.year,state.day)}, index ${number(value,7)}`);
   windowSummary.replaceChildren(row('Inclusive interval',`${stats.startDate} → ${stats.endDate}`),row('Qualifying / valid days',stats.ambiguousDays?`${stats.minimumWetDays}–${stats.maximumWetDays} / ${stats.validDays} (cache ambiguity)`:`${stats.wetDays} / ${stats.validDays}`),row('Window persistence',Number.isFinite(stats.persistencePercent)?`${number(stats.persistencePercent)}%`:'Unavailable at cache threshold precision'),row('Window mean index',number(stats.meanIndex,4)),row('Longest within-window spell',Number.isFinite(stats.longestDays)?`${stats.longestDays} days`:'Unavailable at cache threshold precision'));
   windowNote.textContent=stats.ambiguousDays?`${stats.ambiguousDays} cached days fall within the 10⁻⁷ guard. Exact interval classification is not inferred. The annual full-precision result above remains authoritative.`:`${stats.wetSpellSegments} clipped wet-spell segments; ${stats.wettingEvents} dry-to-wet transitions inside the interval. A wet first day starts a clipped segment, not an inferred new event. Runs stop at both selected boundaries; they are not joined beyond the year.`;
   for(const n of[dailyChart.querySelector('#v101BrushBand'),forcingChart.querySelector('#v101ForcingBrush')])if(n){n.setAttribute('x',x(state.start,r.days));n.setAttribute('width',Math.max(1,x(state.end,r.days)-x(state.start,r.days)));}
   dailyChart.dataset.day=state.day;dailyChart.dataset.windowStart=state.start;dailyChart.dataset.windowEnd=state.end;forcingChart.dataset.day=state.day;emit();
  }
  function loadingRender(){
   const busy=state.loading,hasSeries=!!state.daily;for(const input of[dayInput,startInput,endInput,fullYear])input.disabled=!hasSeries;
   dailyChart.toggleAttribute('hidden',!hasSeries);daySummary.hidden=!hasSeries;windowControls.hidden=!hasSeries;forcingChart.toggleAttribute('hidden',!state.daily?.forcing);
   thresholdInput.disabled=![2026,2046].includes(state.year);thresholdInput.value=THRESHOLDS.indexOf(state.threshold);thresholdValue.textContent=`θ ${number(state.threshold)}`;
   thresholdScope.textContent=[2026,2046].includes(state.year)?`Representative-year threshold sensitivity · ${state.year} only. The annual timeline and pooled research remain fixed at θ0.40; this preview does not recalculate a pooled period.`:'The archived threshold experiment covers only 2026 and 2046. Other years retain reference θ0.40; no representative-year sensitivity is extrapolated.';
   requestStatus.textContent=busy?(state.daily?.preview?`Threshold preview θ${number(state.threshold)} updates the actual cached curve and intervals immediately. Confirming original-engine annual statistics for ${state.year}…`:`Requesting actual ${state.year} daily history for original face ${faceId} at θ${number(state.threshold)}…`):state.error?state.error:state.daily?`${state.year}: ${state.daily.days} actual days. ${state.threshold===.4?'Reference wet-day threshold.':'Interactive representative-year threshold preview.'}`:'';
   requestStatus.dataset.state=state.error?'error':busy?'loading':'ready';element.dataset.loading=String(busy);element.dataset.year=state.year;element.dataset.threshold=state.threshold;
  }
  async function request(){
   clearTimeout(timer);timer=null;const token=++state.token,year=state.year,threshold=state.threshold,key=year+'|'+threshold;state.error=null;
   try{let daily=cache.get(key);if(!daily){const result=await options.requestDaily(faceId,{year,threshold});daily=normalizeDaily(result,year,threshold);cache.set(key,daily);while(cache.size>6)cache.delete(cache.keys().next().value);}else{cache.delete(key);cache.set(key,daily);}
    if(state.disposed||token!==state.token||year!==state.year||threshold!==state.threshold)return;
    state.daily=daily;state.loading=false;loadingRender();annualRender();renderDaily();emit();
   }catch(error){if(state.disposed||token!==state.token)return;state.loading=false;state.error=error.name==='AbortError'?'The requested history was superseded or cancelled; choose a year to request it again.':error.message||'Actual daily history is unavailable.';state.daily=null;loadingRender();annualRender();renderDaily();emit();}
  }
  function chooseYear(year,immediate=false){
   if(state.disposed||!Number.isInteger(year)||year<2026||year>2046)return;state.year=year;state.day=Math.min(state.day,daysInYear(year)-1);state.start=0;state.end=daysInYear(year)-1;if(![2026,2046].includes(year))state.threshold=.4;
   state.token++;state.daily=null;state.loading=true;state.error=null;yearInput.value=year;yearValue.textContent=year;for(const input of[dayInput,startInput,endInput])input.max=state.end;dayValue.textContent=isoDate(year,state.day);loadingRender();annualRender();renderDaily();emit();clearTimeout(timer);if(immediate)void request();else timer=setTimeout(request,90);
  }
  function chooseThreshold(threshold){if(state.disposed||![2026,2046].includes(state.year)||!THRESHOLDS.includes(threshold))return;state.threshold=threshold;state.token++;if(state.daily)state.daily={...state.daily,threshold,annual:null,preview:true};state.loading=true;state.error=null;loadingRender();annualRender();renderDaily();emit();clearTimeout(timer);timer=setTimeout(request,60);}
  function brush(start,end){if(!state.daily)return;state.start=Math.max(0,Math.min(start,end));state.end=Math.min(state.daily.days-1,Math.max(start,end));renderScrub();}
  on(yearInput,'input',()=>chooseYear(Number(yearInput.value)));on(yearInput,'change',()=>{if(state.loading)void request();});on(thresholdInput,'input',()=>chooseThreshold(THRESHOLDS[Number(thresholdInput.value)]));on(thresholdInput,'change',()=>{if(state.loading)void request();});
  on(dayInput,'input',()=>{if(state.daily){state.day=Number(dayInput.value);renderScrub();}});on(startInput,'input',()=>brush(Number(startInput.value),Math.max(Number(startInput.value),state.end)));on(endInput,'input',()=>brush(Math.min(Number(endInput.value),state.start),Number(endInput.value)));on(fullYear,'click',()=>brush(0,daysInYear(state.year)-1));
  on(annualChart,'click',event=>{const rect=annualChart.getBoundingClientRect(),position=(event.clientX-rect.left)/rect.width*400;chooseYear(Math.max(2026,Math.min(2046,Math.round(2026+(position-36)/(400-36-12)*20))),true);});
  const dayFromPointer=event=>{const rect=dailyChart.getBoundingClientRect();return Math.max(0,Math.min(daysInYear(state.year)-1,Math.round(((event.clientX-rect.left)/rect.width*400-chart.L)/(400-chart.L-chart.R)*(daysInYear(state.year)-1))));};
  on(dailyChart,'pointerdown',event=>{if(!state.daily||event.button!==0)return;drag={pointer:event.pointerId,start:dayFromPointer(event),x:event.clientX,previous:[state.start,state.end]};dailyChart.setPointerCapture?.(event.pointerId);});
  on(dailyChart,'pointermove',event=>{if(!drag||event.pointerId!==drag.pointer||!state.daily)return;if(Math.abs(event.clientX-drag.x)>3){windowControls.open=true;state.day=dayFromPointer(event);brush(drag.start,state.day);}});
  const endDrag=event=>{if(!drag||event.pointerId!==drag.pointer)return;const saved=drag;drag=null;dailyChart.releasePointerCapture?.(event.pointerId);if(!state.daily)return;state.day=dayFromPointer(event);if(Math.abs(event.clientX-saved.x)<=3)brush(...saved.previous);else{windowControls.open=true;brush(saved.start,state.day);}};on(dailyChart,'pointerup',endDrag);on(dailyChart,'pointercancel',()=>{drag=null;});
  chooseYear(2046,true);
  return Object.freeze({element,mechanismElement,getSnapshot:snapshot,setYear:year=>chooseYear(year,true),reset(){state.threshold=.4;state.day=0;chooseYear(2046,true);},destroy(){state.disposed=true;state.token++;clearTimeout(timer);for(const detach of listeners)detach();cache.clear();state.daily=null;drag=null;}});
 }
 return Object.freeze({daysInYear,isoDate,validateSeries,dailyState,windowStats,intervals,annualRecord,create,CACHE_GUARD});
});

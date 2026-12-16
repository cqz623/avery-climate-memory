'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../explorer-research-panel.js');
const facts=require('../outputs/V10.2/research-panel-sources.json'),skeleton=require('../outputs/V10.2/animation-frame-manifest.json');
const q={key:'ACCESS-CM2|ssp585',model:'ACCESS-CM2',scenario:'ssp585',year:2046,method:1,solarLabel:'Seasonal V2.1',a:.15,b:.2,th:.4};
const frame=(id='annual-2046',configuration=q)=>({id,kind:'response',family:'annual',label:id,configuration});
test('mode and source overview are meaningful without selecting a face or fabricating a valid frame',()=>{
 for(const mode of ['persistence','uncertainty','monitoring']){const v=P.prepare({mode},{data:{manifest:{research:facts}}});assert.equal(v.intro,P.INTRO[mode]);assert.equal(v.selected,null);assert.equal(v.current,null);assert.ok(v.intro.question.length>20);assert.ok(P.currentInterpretation(v).length>20);}
 const v=P.prepare({mode:'uncertainty',source:'time'});assert.equal(v.source,'temporal');assert.equal(v.stats,null);assert.deepEqual(v.annualSeries,[]);
});
test('tour episode IDs never replace actual scientific descriptor identity or metadata',()=>{
 const actual=frame(),v=P.prepare({mode:'persistence',current:{frame:{id:'tour-step-29',dataId:'annual-2046'},data:{descriptor:actual,stats:{areaWeightedMean:facts.threshold.values[1].value}}}},{data:{manifest:{frames:{},research:facts}}});assert.equal(v.activeId,'annual-2046');assert.equal(v.configuration.year,2046);assert.equal(v.stats.areaWeightedMean,facts.threshold.values[1].value);
});
test('actual source configuration selects only compatible model/scenario rows and one-factor parameter axis',()=>{
 const v=P.prepare({mode:'uncertainty',source:'models',current:{data:{descriptor:frame('pooled',{...q,year:undefined,period:'future'})}}},{data:{manifest:skeleton}});assert.equal(v.responses.length,3);assert.ok(v.responses.every(r=>r.descriptor.configuration.scenario==='ssp585'&&r.descriptor.configuration.period==='future'));
 for(const axis of['wetting','drying']){const p=P.prepare({mode:'uncertainty',source:'parameters',axis,current:{data:{descriptor:frame()}}},{data:{manifest:skeleton}});assert.equal(p.responses.length,3);assert.equal(p.axis,axis);assert.ok(p.responses.every(r=>axis==='wetting'?r.descriptor.configuration.b===.2:r.descriptor.configuration.a===.15));}
});
test('nine-cell matrix stays β rows and α columns at exact executed configurations',()=>{
 const v=P.prepare({mode:'uncertainty',source:'parameters',current:{data:{descriptor:frame()}}},{data:{manifest:skeleton}});assert.equal(v.experiment.matrix.length,3);assert.equal(new Set(v.experiment.matrix.flat()).size,9);v.experiment.matrix.forEach((row,i)=>row.forEach((id,j)=>{const c=v.frames[id].configuration;assert.equal(c.a,v.experiment.alpha[j]);assert.equal(c.b,v.experiment.beta[i]);assert.equal(c.th,.4);}));
});
test('2036 temporal comparison remains explicitly missing rather than zero or silently pooled',()=>{
 const v=P.prepare({mode:'uncertainty',source:'temporal',current:{data:{descriptor:{...frame('annual-2036',{...q,year:2036,days:366}),period:null,stats:{temporal:null}}}}},{data:{manifest:skeleton}});assert.equal(v.temporal,null);assert.ok(P.currentInterpretation(v).includes('no corresponding pooled comparator'));assert.ok(P.currentInterpretation(v).includes('unavailable'));
});
test('actual annual axis includes pooled lines and labels a local percentage domain without changing values',()=>{
 const rows=[{year:2026,areaWeightedMean:22.079894},{year:2046,areaWeightedMean:33.609748}],copy=JSON.stringify(rows);assert.deepEqual(P.annualAxis(rows,[40.1]),{min:0,max:50});assert.deepEqual(P.annualAxis([],[]),{min:0,max:10});assert.equal(JSON.stringify(rows),copy);
});
test('annual and temporal interpretations use actual data and do not turn an individual year into a trend',()=>{
 const descriptor=frame('annual-2027',{...q,year:2027}),data={manifest:{annualSeries:[{year:2027,areaWeightedMean:21,differenceFrom2026PP:-1}]}};const v=P.prepare({mode:'persistence',current:{data:{descriptor}}},{data});assert.ok(P.currentInterpretation(v).includes('lower persistence than 2026'));assert.ok(!P.currentInterpretation(v).includes('trend'));
 const t=P.prepare({mode:'uncertainty',source:'temporal',current:{data:{descriptor:{...descriptor,stats:{temporal:{jaccardPercent:98.5,changedAreaPercent:1.1}}}}}},{data});assert.ok(P.currentInterpretation(t).includes('98.5000%'));assert.ok(P.currentInterpretation(t).includes('1.1000%'));
});
test('selected-face values use actual displayed vector and categorical legend, never original response by accident',()=>{
 const vector=new Float64Array(29468);vector[23308]=-4.25;const ctx={selectedFace:{faceId:23308},current:{map:{vector,config:{field:'difference',units:'pp'}}}};assert.deepEqual(P.selectedValue(ctx),{faceId:23308,available:true,value:-4.25,label:null,units:'pp',field:'difference'});
 vector[23308]=2;ctx.current.map.config={field:'category',units:'category',legendEntries:[{value:2,label:'Entered upper class'}]};assert.equal(P.selectedValue(ctx).label,'Entered upper class');assert.equal(P.selectedValue({selectedFace:29468}),null);assert.equal(P.selectedValue({selectedFace:12}).available,false);
});
test('archived pp/rank maps retain authoritative map context and are never described as annual persistence',()=>{
 for(const kind of['archived','visual-interpolation']){const v=P.prepare({mode:'persistence',archive:true,current:{data:{descriptor:{id:'fixed-old-map',kind,configuration:q},stats:{areaWeightedMean:3}},map:{config:{units:'pp',label:'Original model spread'}}}});assert.equal(v.archive,true);assert.equal(v.current.map.config.units,'pp');assert.ok(P.currentInterpretation(v).includes('no new annual experiment'));assert.ok(!P.currentInterpretation(v).includes('This actual year'));}
});
test('categorical disagreement has area rows but never an ordinal-code mean',()=>{
 const stats={categoryAreas:[{value:0,areaPercent:40},{value:2,areaPercent:60}]},v=P.prepare({mode:'uncertainty',source:'models',current:{data:{descriptor:{id:'direction',kind:'summary',operation:'directionDisagreement',sources:[]},stats}}});assert.equal(v.stats.areaWeightedMean,undefined);assert.deepEqual(v.stats.categoryAreas,stats.categoryAreas);
});
test('summary held configuration omits the varied identity/parameter and direction summary spans both periods',()=>{
 const base={configuration:{...q,period:'reference',start:2026,end:2035},descriptor:{kind:'summary',operation:'range'}};
 assert.ok(!P.heldConfigurationText({...base,source:'models'}).includes('ACCESS-CM2'));assert.ok(P.heldConfigurationText({...base,source:'models'}).includes('SSP5-8.5'));
 assert.ok(!P.heldConfigurationText({...base,source:'scenarios'}).includes('SSP5-8.5'));assert.ok(!P.heldConfigurationText({...base,source:'parameters'}).includes('α'));
 const text=P.heldConfigurationText({...base,source:'models',descriptor:{kind:'summary',operation:'directionDisagreement'}});assert.ok(text.includes('Both pooled periods'));assert.ok(!text.includes('2026–2035'));
});
test('verified source facts preserve exact archived values and reference candidate IDs',()=>{
 const v=P.prepare({mode:'monitoring'},{data:{manifest:{research:facts}}});assert.equal(v.facts,facts);assert.equal(facts.monitoring.faces.value,29468);assert.equal(facts.monitoring.regions.value,1136);assert.equal(facts.monitoring.eligibleRegions.value,626);assert.deepEqual(facts.monitoring.candidateFaceIds,[14474,14907,23094,14936,22904,20119]);assert.equal(facts.monitoring.purposeCounts.value[1],2);assert.equal(facts.persistence.difference.value,facts.persistence.future.value-facts.persistence.reference.value);
});

 test('original region index never collides with a monitoring-purpose legend code',()=>{
 const vector=new Uint16Array(29468);vector[42]=1;const context={selectedFace:42,current:{map:{vector,config:{units:'original region ID',categorical:true,legendEntries:[{value:1,label:'Eligible Persistent Exposure'}]}}}};
 const selected=P.selectedValue(context,{regions:[{}, {id:'R4-01136',eligible:true,purpose:'Reference Monitoring'}]});assert.equal(selected.value,1);assert.ok(selected.label.includes('R4-01136'));assert.ok(selected.label.includes('Reference Monitoring'));assert.ok(!selected.label.includes('Persistent Exposure'));
 assert.ok(P.selectedValue(context).label.includes('metadata unavailable'));
 });

 test('direction disagreement uses raw scientific codes or declared sourceValue mapping, never display indices',()=>{
 const v={stats:null,current:{map:{categoricalAreas:[{value:2,areaPercent:30},{value:3,areaPercent:70}],config:{legendEntries:[{value:2,sourceValue:1},{value:3,sourceValue:2}]}}}};assert.equal(P.scientificCategoryPercent(v,[2]),70);v.stats={categoryAreas:[{value:1,areaPercent:40},{value:2,areaPercent:60}]};assert.equal(P.scientificCategoryPercent(v,[2]),60);
 });
 test('pooled variant stays a long-term comparison even if a legacy wrapper supplies a year',()=>{
 const v=P.prepare({mode:'persistence',variant:'pooled',current:{data:{descriptor:frame('legacy-pooled',q)}}});assert.equal(v.variant,'pooled');assert.ok(P.currentInterpretation(v).includes('Actual pooled-period comparison'));assert.ok(!P.currentInterpretation(v).includes('This actual year'));
 });

 test('summary metadata uses the supplied common configuration before any individual source',()=>{
 const common={scenario:'ssp585',period:'future',method:1,a:.15,b:.2,th:.4},data={manifest:{frames:{'model-one':{configuration:q}}}};const v=P.prepare({mode:'uncertainty',source:'models',current:{frame:{id:'tour-model-summary',configuration:common},data:{descriptor:{id:'spread',kind:'summary',sources:['model-one']}}}},{data});assert.deepEqual(v.configuration,common);assert.equal(v.configuration.model,undefined);assert.equal(v.configuration.key,undefined);
 });
 test('selected day counts come only from actual annual response arrays and explicit valid-day metadata',()=>{
 const vector=new Float64Array(29468),wetDays=new Uint16Array(29468);vector[23308]=-1.5;wetDays[23308]=159;const context={selectedFace:23308,current:{map:{vector,config:{units:'pp'}},data:{descriptor:frame('threshold-2046-t040',{...q,days:365}),wetDays}}};const value=P.selectedValue(context);assert.equal(value.value,-1.5);assert.equal(value.wetDays,159);assert.equal(value.validDays,365);assert.equal(value.threshold,.4);
 context.current.data.descriptor.configuration={...q,year:undefined,days:3652};assert.equal(P.selectedValue(context).wetDays,undefined);context.current.data.descriptor.configuration={...q,days:365};context.current.data.wetDays=null;assert.equal(P.selectedValue(context).wetDays,undefined);
 });
test('actual response annotations distinguish positive, negative and zero contrasts against the compatible reference',()=>{
 const samples=[['models','pooled-MRI-ESM2-0-ssp585-future','lower than','ACCESS-CM2'],['scenarios','pooled-ACCESS-CM2-ssp585-future','higher than','SSP2-4.5'],['parameters','parameter-2046-a010-b020','lower than','α 0.15 / β 0.20'],['parameters','parameter-2046-a020-b020','higher than','α 0.15 / β 0.20'],['threshold','threshold-2046-t040','numerically equal to','θ 0.40']];
 for(const[source,id,relation,baseline]of samples){const descriptor=skeleton.frames[id],v=P.prepare({mode:'uncertainty',source,current:{data:{descriptor,stats:descriptor.stats}}},{data:{manifest:skeleton}}),text=P.currentInterpretation(v);assert.ok(text.includes(descriptor.stats.areaWeightedMean.toLocaleString('en-US',{minimumFractionDigits:6,maximumFractionDigits:6})+'%'));assert.ok(text.includes(relation),text);assert.ok(text.includes(baseline),text);assert.ok(text.includes(' pp '));assert.ok(P.sourceCaveat(v).length>40);}
});
test('model and scenario response reference selection follows the actual shared SSP/model and pooled period',()=>{
 const id='pooled-MRI-ESM2-0-ssp245-reference',descriptor=skeleton.frames[id],v=P.prepare({mode:'uncertainty',source:'models',current:{data:{descriptor,stats:descriptor.stats}}},{data:{manifest:skeleton}}),baseline=skeleton.frames['pooled-ACCESS-CM2-ssp245-reference'].stats.areaWeightedMean,delta=descriptor.stats.areaWeightedMean-baseline;
 assert.ok(P.responseAnnotation(v).includes(delta.toLocaleString('en-US',{minimumFractionDigits:6,maximumFractionDigits:6})));
 const scenarioId='pooled-MIROC6-ssp585-reference',scenario=skeleton.frames[scenarioId],s=P.prepare({mode:'uncertainty',source:'scenarios',current:{data:{descriptor:scenario,stats:scenario.stats}}},{data:{manifest:skeleton}}),expected=scenario.stats.areaWeightedMean-skeleton.frames['pooled-MIROC6-ssp245-reference'].stats.areaWeightedMean;assert.ok(P.responseAnnotation(s).includes(expected.toLocaleString('en-US',{minimumFractionDigits:6,maximumFractionDigits:6})));
});
test('range and categorical annotations use actual summary quantities without averaging codes or inventing a reference',()=>{
 const d=skeleton.frames['parameters-2046-range'],v=P.prepare({mode:'uncertainty',source:'parameters',current:{frame:{configuration:{year:2046}},data:{descriptor:d,stats:{areaWeightedMean:facts.parameters.range.value}}}},{data:{manifest:skeleton}});assert.ok(P.responseAnnotation(v).includes('22.523845 pp'));assert.ok(P.responseAnnotation(v).includes('nine executed'));
 const direction=P.prepare({mode:'uncertainty',source:'models',current:{data:{descriptor:skeleton.frames['models-ssp585-direction'],stats:{categoryAreas:[{value:2,areaPercent:facts.models.directionDisagreement.ssp585.value}]}}}},{data:{manifest:skeleton}});assert.ok(P.responseAnnotation(direction).includes('56.6740%'));assert.ok(P.responseAnnotation(direction).includes('mixed three-model directions'));assert.ok(!P.responseAnnotation(direction).includes('mean'));
 assert.ok(P.responseAnnotation({...v,stats:null}).includes('unavailable'));
});
test('monitoring sensitivity reports real top-two off-diagonal transitions using original total area',()=>{
 const interaction=require('../outputs/V10.1/interaction-manifest.json'),summary=interaction.classification.summaries[10],original=JSON.stringify(summary.transitions),v=P.prepare({mode:'monitoring',variant:'sensitivity',current:{monitoring:{stage:'sensitivity',cutoff:10,categories:summary.categories,transitions:summary.transitions}}},{data:{manifest:skeleton},interaction:{manifest:interaction}}),result=P.monitoringTransitions(v);
 assert.equal(result.changedAreaPercent,100-summary.transitions.unchangedAreaPercent);assert.equal(result.totalOriginalArea,skeleton.originalAreas.total);assert.deepEqual(result.rows.map(r=>[r.from,r.to]),[[1,4],[1,2]]);assert.equal(result.rows[0].area,summary.transitions.areaMatrix[1][4]);assert.equal(result.rows[0].areaPercent,100*summary.transitions.areaMatrix[1][4]/skeleton.originalAreas.total);assert.equal(result.rows[0].fromLabel,'Persistent Exposure Monitoring');assert.equal(result.rows[0].toLabel,'Reference Monitoring');assert.equal(JSON.stringify(summary.transitions),original);
});
test('reference classification has exact zero transitions and unavailable original area never becomes fabricated percentages',()=>{
 const interaction=require('../outputs/V10.1/interaction-manifest.json'),summary=interaction.classification.summaries[20],v=P.prepare({mode:'monitoring',variant:'sensitivity',current:{monitoring:{stage:'sensitivity',cutoff:20,categories:summary.categories,transitions:summary.transitions}}},{data:{manifest:skeleton}}),result=P.monitoringTransitions(v);assert.equal(result.changedAreaPercent,100-summary.transitions.unchangedAreaPercent);assert.ok(Math.abs(result.changedAreaPercent)<skeleton.directionTolerancePP);assert.deepEqual(result.rows,[]);assert.equal(P.monitoringTransitions({...v,manifest:{}}).available,false);
});

 test('archive captions preserve multi-model source scope and ignore synthetic single-model PRIMARY metadata',()=>{
 const context='Three models within SSP5-8.5; population SD of future-minus-reference pooled changes, not one-model persistence.';const view=P.prepare({mode:'uncertainty',source:'models',archive:true,current:{data:{descriptor:{id:'modelSpreadPP',kind:'archived',configuration:q}},map:{config:{label:'Models: SD of changes',context,units:'pp'}}}});assert.equal(P.heldConfigurationText(view),context);assert.ok(!P.heldConfigurationText(view).includes('ACCESS-CM2'));assert.equal(view.current.map.config.context,context);
 view.configuration={archivedScope:context,model:'synthetic-single-model'};assert.equal(P.heldConfigurationText(view),context);view.configuration={model:'synthetic-single-model'};view.current.map.config={legendNote:'Actual archived membership scope across six experiments.'};assert.equal(P.heldConfigurationText(view),'Actual archived membership scope across six experiments.');
 });

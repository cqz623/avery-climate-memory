/* V9.3 published-link provenance only. Original V9.2 adapter/handlers calculate everything. */
(function(){
 'use strict';
 const query=new URLSearchParams(location.hash.slice(1)),bindingId=query.get('publication');
 if(query.get('research')!=='V9.2'||!bindingId)return;
 const panel=document.getElementById('publicationConfigStatus'),message=document.getElementById('publicationConfigMessage'),source=document.getElementById('publicationExperimentId'),parameters=document.getElementById('publicationConfigParameters'),assumptions=document.getElementById('publicationConfigAssumptions'),back=document.getElementById('publicationReturn');
 const fields=['model','scenario','year','solar','metric','alpha','beta','threshold','day'];
 let definition,otherAnalysis=false,sourceChanged=false,applied=false;
 document.addEventListener('change',event=>{if(event.target.id==='file'){sourceChanged=true;otherAnalysis=true;show();}},true);
 function show(){
  if(!definition||!applied)return;
  const matched=fields.every(id=>{
   const actual=document.getElementById(id).value,expected=definition.fields[id];
   return ['model','scenario','metric'].includes(id)?actual===expected:Number(actual)===Number(expected);
  });
  const observed=document.getElementById('owMode')?.value==='observed';
  const published=matched&&!otherAnalysis&&!observed&&!sourceChanged;
  document.body.dataset.publicationState=published?'published':'exploratory';panel.dataset.state=published?'published':'exploratory';
  const nextMessage=published?'Published experiment link · the single-year settings match the declared experiment arm.':'Exploratory settings or view · the published experiment definition and results remain unchanged.';
  if(message.textContent!==nextMessage)message.textContent=nextMessage;
  assumptions.textContent='Fixed '+definition.normalization.referenceStart+'–'+definition.normalization.referenceEnd+' normalization for this climate experiment; initial index 0 and one preceding-year warm-up. This single-year view is separate from published multi-year statistics.';
 }
 async function start(){
  try{
   const response=await fetch(new URL('publication/configurations.json',document.baseURI));if(!response.ok)throw Error('Configuration reference unavailable');
   const data=await response.json();definition=data.configurations.find(item=>item.id===bindingId);
   if(!definition){document.body.dataset.publicationState='unbound';return;}
   source.textContent=definition.group+' · '+definition.experimentId;
   const f=definition.fields;parameters.textContent='Published arm: '+f.model+' / '+f.scenario+' / '+f.year+' / '+(Number(f.solar)?'Seasonal V2.1':'Annual V1')+' / α '+f.alpha+' / β '+f.beta+' / threshold '+f.threshold+' / day '+f.day+'.';
   // Return destinations come only from the local, versioned binding catalog.
   if(!/^findings\.html#E[1-6]$/.test(definition.returnPath))throw Error('Invalid research return path');
   back.setAttribute('href',definition.returnPath);
   const started=performance.now();
   function wait(){
    if(document.body.dataset.researchConfig==='rejected'){document.body.dataset.publicationState='unbound';return;}
    if(document.body.dataset.researchConfig!=='applied'){
     if(performance.now()-started>32000){document.body.dataset.publicationState='unbound';return;}
     setTimeout(wait,100);return;
    }
    applied=true;panel.hidden=false;document.getElementById('researchConfigNote').hidden=true;show();
    // Existing chart/playback handlers can change the selected date without a form event.
    // Observe only the date output; repeated same-state updates do not re-announce status.
    const dateOutput=document.getElementById('timelineDate');
    if(dateOutput)new MutationObserver(show).observe(dateOutput,{childList:true,characterData:true,subtree:true});
    for(const id of fields){const element=document.getElementById(id);element.addEventListener('input',show);element.addEventListener('change',show);}
    for(const id of ['comparisonMode','referenceYear','comparisonYear','comparisonScenario','comparisonModel','scenarioReference','scenarioComparison','scenarioYear','ensembleReferenceStart','ensembleFutureStart','ensembleScenario','comparisonSolar','comparisonMetric','sensitivityMetric','monitoringMetric','owMode']){
     const element=document.getElementById(id);if(element)element.addEventListener('change',()=>{otherAnalysis=true;show();});
    }
    for(const id of ['runComparison','sensitivityRun','priorityRun','ssGenerate','ssCompare','ssRegenerate','owRun']){
     document.getElementById(id)?.addEventListener('click',()=>{otherAnalysis=true;show();});
    }
    document.getElementById('simulationControls').addEventListener('change',event=>{
     const id=event.target.id;
     if(!fields.includes(id)&&/^(priority|ss|ow|comparison|ensemble|scenarioReference|scenarioComparison|scenarioYear)/.test(id)){otherAnalysis=true;show();}
    });
    document.getElementById('run').addEventListener('click',()=>{otherAnalysis=false;show();});
   }
   wait();
  }catch(error){document.body.dataset.publicationState='unbound';}
 }
 start();
})();

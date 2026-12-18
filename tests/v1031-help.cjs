'use strict';
const {assert,state,mode,select,seek,ready,twoFrames}=require('../tools/v1031/browser.cjs');
// Selectors and concept keys intentionally match the published help component contract.
const MARKER='button[data-help-key]',CARD='#v1023HelpPopover';
const hidden=p=>p.locator(CARD).evaluate(n=>n.hidden||getComputedStyle(n).display==='none');
async function anchorSnapshot(p){return p.evaluate(()=>{const rect=n=>{const r=n.getBoundingClientRect();return[r.x,r.y,r.width,r.height];};return [...document.querySelectorAll('#v102ResearchPanel h2,#v102ResearchCurrent,#v102ResearchCharts,#v102ResearchFindings,#v102Playback,#explorerMapBar button,#v102CurrentExperiment select')].filter(n=>n.getBoundingClientRect().width>0).map(n=>({id:n.id||n.tagName,rect:rect(n)}));});}
async function shown(p,key){await p.waitForFunction(({s,key})=>{const n=document.querySelector(s);return n&&!n.hidden&&getComputedStyle(n).display!=='none'&&n.dataset.helpKey===key;},{s:CARD,key});const q=await p.locator(CARD).evaluate(n=>{const r=n.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,text:n.innerText,role:n.getAttribute('role'),id:n.id};});assert.equal(q.role,'tooltip');assert.ok(q.text.length>25&&q.text.length<650);assert.ok(q.x>=5&&q.y>=5&&q.right<=await p.evaluate(()=>innerWidth)-5&&q.bottom<=await p.evaluate(()=>innerHeight)-5,'Explanation stays inside viewport');assert.ok(q.width<=355,'Explanation is compact');assert.equal(await p.locator('[role=tooltip]:visible').count(),1,'Only one explanation at a time');return q;}
module.exports.contextualHelp=async function(browser,{fresh,shot,ok,report,exact}){
 const {c,p}=await fresh(browser);const testedKeys=new Set(),focusedKeys=new Set();
 try{
  const inventory=async()=>{await twoFrames(p);for(const key of await p.locator(MARKER+':visible').evaluateAll(ns=>ns.map(n=>n.dataset.helpKey))){testedKeys.add(key);if(!focusedKeys.has(key)){const marker=p.locator(MARKER+'[data-help-key='+key+']:visible').first();await p.locator('#v102PlayPause').focus();await marker.focus();try{await shown(p,key);}catch(error){error.message+=' [help key '+key+']';throw error;}if(['modelValidation','candidatePlan','chartAnnual','diagramMonitoring'].includes(key))await shot(p,'detail-'+key+'-help-open');await p.keyboard.press('Escape');focusedKeys.add(key);}}};
  for(const m of['persistence','uncertainty','monitoring']){
   await mode(p,m);assert.equal(await hidden(p),true,'Help hidden by default in '+m);await inventory();
   await shot(p,m+'-help-hidden');
   const marker=p.locator(MARKER+'[data-help-key='+m+']:visible').first();
   // Implementations may use an i symbol; select any visible help button if so.
   const target=await marker.count()?marker:p.locator(MARKER+':visible').first();
   assert.ok(await target.count(),'Discoverable help marker in '+m);const key=await target.getAttribute('data-help-key');await target.scrollIntoViewIfNeeded();
   const anchors=await anchorSnapshot(p);await target.hover();const card=await shown(p,key);await twoFrames(p);assert.deepEqual(await anchorSnapshot(p),anchors,'Hover explanation causes no layout shift');
   const blocked=await p.evaluate(selector=>{const card=document.querySelector(selector),a=card.getBoundingClientRect(),out=[];for(const n of document.querySelectorAll('#v102Playback button,#v102Playback input,#v102Playback select,#v102CurrentExperiment select,#explorerMapBar button')){const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(!r.width||!r.height||x<a.x||x>a.right||y<a.y||y>a.bottom)continue;const top=document.elementFromPoint(x,y);if(top&&top!==n&&!n.contains(top)&&card.contains(top))out.push(n.id);}return out;},CARD);assert.deepEqual(blocked,[],'Popover does not block critical control hit targets');
   const tooltipId=await target.getAttribute('aria-describedby');assert.equal(tooltipId,card.id,'Focused term has associated accessible description');
   await shot(p,m+'-help-open-hover');await p.mouse.move(5,5);await p.waitForFunction(s=>document.querySelector(s).hidden,CARD);assert.equal(await hidden(p),true,'Mouse leave dismisses '+m);
   await target.focus();await shown(p,key);await p.keyboard.press('Escape');assert.equal(await hidden(p),true,'Escape dismisses '+m);
   await p.locator('header h1').click();await target.focus();await shown(p,key);await p.locator('#v102PlayPause').focus();assert.equal(await hidden(p),true,'Blur to regular control dismisses '+m);
   await target.focus();await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');assert.equal(await target.evaluate(n=>document.activeElement===n),true,'Actual keyboard tab reaches help marker');await shown(p,key);await p.keyboard.press('Escape');
   await p.locator('header h1').click();const clickAnchors=await anchorSnapshot(p);await target.click();await shown(p,key);assert.deepEqual(await anchorSnapshot(p),clickAnchors,'Clicked explanation causes no layout shift');await shot(p,m+'-help-open-click');
   const other=p.locator(MARKER+':visible').nth(1);if(await other.count()){const otherKey=await other.getAttribute('data-help-key');await other.focus();await shown(p,otherKey);}
   await p.keyboard.press('Escape');await p.locator('header h1').click();await p.mouse.move(5,5);await exact(p,'Help interactions preserve '+m);
   ok('Help native hover/leave, focus/blur, actual keyboard tab, click and Escape: '+m,{key,card,layoutDisplacement:0});
  }
  await mode(p,'persistence');for(const investigation of['annual','pooled']){await select(p,'#v102PersistenceMode',investigation);for(const view of['absolute','rank','change']){await select(p,'#v102PersistenceView',view);await inventory();}}
  await mode(p,'uncertainty');for(const source of['models','scenarios','parameters','temporal','threshold']){await p.locator('#v102Source-'+source).click();await ready(p);await inventory();}
  await mode(p,'monitoring');await seek(p,4);await inventory();
  const disclosures=p.locator('#v102ResearchPanel details');for(let i=0;i<await disclosures.count();i++){const d=disclosures.nth(i);if(!await d.evaluate(n=>n.open))await d.locator(':scope > summary').click();}await inventory();
  const legend=p.locator('#v102ScientificLegend details');if(await legend.count()&&!await legend.evaluate(n=>n.open))await legend.locator(':scope > summary').click();await inventory();
  if(await legend.count()){for(const fraction of[0,.5,1]){await legend.evaluate((n,f)=>{n.scrollTop=(n.scrollHeight-n.clientHeight)*f;},fraction);await inventory();}}
  const anchors=p.locator('#v102PurposeMatrix strong,.v102-category-key li,#v102CandidateDisclosure > summary,#v102ResearchFindings h3');for(let i=0;i<await anchors.count();i++){await anchors.nth(i).scrollIntoViewIfNeeded();await inventory();}
  const required=['persistence','uncertainty','monitoring','annualEvolution','longTermComparison','absolute','relativeRank','change','climateModel','scenario','parameters','time','threshold','persistentExposure','modelValidation','exploratory','reference','intermediate','noWetting','evidenceUnavailable','overviewPersistence','overviewUncertainty','overviewMonitoring','chartAnnual','chartPooled','chartResponses','chartTemporal','diagramMonitoring','chartCategory','candidatePlan'];
  for(const key of required)assert.ok(testedKeys.has(key),'Required explanation discoverable in actual UI: '+key);
  // Native details descendants can retain nonzero text rectangles while closed.
  // Verify marker removal after real disclosure close rather than relying on rects alone.
  if(await legend.count()){await legend.locator(':scope > summary').click();await twoFrames(p);const hiddenLegendKeys=await p.evaluate(()=>{const detail=document.querySelector('#v102ScientificLegend details');return{closed:!detail.open,legendMarkers:[...document.querySelectorAll('.v1023-help-marker:not([hidden])')].filter(n=>n.dataset.helpSlot?.startsWith('category-')).map(n=>n.dataset.helpKey)};});assert.equal(hiddenLegendKeys.closed,true);await shot(p,'monitoring-legend-closed-no-orphans');}
  report.help={observedKeys:[...testedKeys].sort(),requiredKeys:required,actuallyFocusedKeys:[...focusedKeys].sort()};
  ok('Collected help markers across all investigations, map views, sources and monitoring evidence',report.help);
 }finally{await c.close();}
 const touch=await fresh(browser,{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 try{await mode(touch.p,'persistence');const marker=touch.p.locator(MARKER+':visible').first(),key=await marker.getAttribute('data-help-key');assert.equal(await hidden(touch.p),true);await marker.tap();await shown(touch.p,key);await shot(touch.p,'touch-help-open-390-dpr2');await touch.p.touchscreen.tap(4,4);assert.equal(await hidden(touch.p),true,'Outside touch dismisses');await exact(touch.p,'Touch explanation retains actual science');ok('Actual touch opens and outside tap dismisses compact mobile explanation');}finally{await touch.c.close();}
};

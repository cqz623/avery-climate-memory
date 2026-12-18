'use strict';
const b=require('../tools/v1031/browser.cjs');
module.exports.archiveLegend=async function(browser,{fresh,shot,ok,report,STAGE}){
 const rows=[];for(const[width,height,dpr]of[[1440,900,2],[1024,768,1]]){const{c,p}=await fresh(browser,{viewport:{width,height},deviceScaleFactor:dpr});try{
  await b.mode(p,'persistence');const d=p.locator('#v102ArchivedEvidence');if(!await d.evaluate(n=>n.open))await d.locator(':scope>summary').click();await p.locator('#v102ArchiveMap').click();await b.ready(p);b.assert.equal((await b.state(p)).research.archive,true);await p.locator('#v101Contrast').check();await b.ready(p);await b.twoFrames(p);
  const before=await p.evaluate(()=>__v103.vector());const config=await p.evaluate(()=>AveryScientificPalettes.getDisplayConfig(AveryMonitoringExplorer.getSnapshot().research.field));b.assert.equal(config.min,0);b.assert.equal(config.max,50);b.assert.equal(config.units,'% of simulated days');
  const legend=p.locator('#explorerLegend');const details=legend.locator('details');if(await details.evaluate(n=>n.open))await details.locator(':scope>summary').click();await b.twoFrames(p);await shot(p,'archive-enhanced-legend-closed-'+width);
  const closed=await legend.evaluate(n=>{const r=n.getBoundingClientRect(),v=document.getElementById('view').getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height,scrollWidth:n.scrollWidth,clientWidth:n.clientWidth,view:{x:v.x,y:v.y,right:v.right,bottom:v.bottom},text:n.textContent};});
  await details.locator(':scope>summary').click();await b.twoFrames(p);const opened=await legend.innerText();b.assert.ok(opened.includes('Enhanced0–50% display'));b.assert.ok(opened.includes('not field-verified dryness'));b.assert.ok(opened.includes('Exact endpoint values retained'));await shot(p,'archive-enhanced-legend-open-'+width);b.assert.deepEqual(await p.evaluate(()=>__v103.vector()),before,'Disclosure does not change any scalar');
  if(STAGE==='after'){b.assert.ok(closed.x>=closed.view.x&&closed.right<=closed.view.right+1&&closed.y>=closed.view.y);b.assert.ok(closed.scrollWidth<=closed.clientWidth+1,'Archived legend no horizontal clipping/overflow');}
  rows.push({width,dpr,config:{min:config.min,max:config.max,units:config.units,palette:config.palette},closed,openText:opened});
 }finally{await c.close();}}
 report.archiveLegend=rows;ok('Archived enhanced0–50% legend retains exact domain, clipping disclosure, structural distinction and values', {cases:rows.length});
};

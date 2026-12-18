'use strict';
// Browser-only display context checks; source arrays are read through the observation hook.
const {fs,path,assert,PNG,ROOT,twoFrames,state,mode,layout}=require('../tools/v1031/browser.cjs');
const background=(p,k)=>Math.max(Math.abs(p.data[k]-p.data[0]),Math.abs(p.data[k+1]-p.data[1]),Math.abs(p.data[k+2]-p.data[2]))<=8;
module.exports.surroundingContext=async function(browser,{fresh,shot,ok,report,exact,OUT}){
 const {c,p}=await fresh(browser,{viewport:{width:1440,height:900},deviceScaleFactor:1});
 try{
  for(const m of ['persistence','uncertainty','monitoring']){
   await mode(p,m);await exact(p,'Context '+m);
   const info=await p.evaluate(()=>__v103.sceneInfo());
   assert.equal(info.visible,true,'Surrounding context visible by default in '+m);
   assert.equal(info.groundVisible,true,'Ground visible in '+m);
   assert.ok(info.objects.some(o=>o.type==='Mesh'&&o.positionCount>0),'Existing context contains real geometry');
   assert.ok(info.sourceVertexCount>0);assert.ok(info.sourceTriangleCount>0);assert.equal(info.contextSnapshot.displayOnly,true);assert.equal(info.contextSnapshot.analytical,false);assert.equal(info.contextSnapshot.nonPickable,true);
   for(const obj of info.objects)for(const material of obj.material){assert.equal(material.vertexColors,false,'Context has no scientific vertex colors');const rgb=material.color.match(/../g).map(v=>parseInt(v,16));assert.ok(Math.max(...rgb)-Math.min(...rgb)<=28,'Context muted color '+material.color);assert.ok(material.opacity<=1);}
   await shot(p,m+'-surrounding-context');
   if(m==='persistence'){
    const hit=await p.evaluate(()=>__v103.pick());await p.mouse.click(hit.x,hit.y);await p.waitForFunction(id=>AveryMonitoringExplorer.getSnapshot().research.selectedFace===id,hit.id);
    const before=(await state(p)).research.selectedFace,point=await p.evaluate(()=>__v103.contextPoint());
    await p.mouse.click(point.x,point.y);await twoFrames(p);assert.equal((await state(p)).research.selectedFace,before,'Click surrounding context does not select an analytical face');
    ok('Actual context-only pointer click leaves original selected face unchanged',{originalFace:before,contextPoint:point});
   }
   report.context??={};report.context[m]=info;
  }
  await mode(p,'persistence');
  const l=await layout(p),style=await p.addStyleTag({content:'#explorerLegend,#v102ScientificLegend,#v101Hover,#explorerMapBar,#v102CurrentExperiment,#v102Playback,.explorer-view-instruction,.explorer-navigation-note,.v101-spatial-dock,.v1023-help-layer,#v102CandidateLabels,#v102ResetView,#v101ReturnReference{visibility:hidden!important}'});
  const capture=async()=>{await twoFrames(p);return PNG.sync.read(await p.locator('#view canvas').screenshot({scale:'device'}));};
  const withContext=await capture();
  // The closure context remains available through an explicit read-only observation helper.
  await p.evaluate(()=>__v103.setContextVisible(false));const withoutContext=await capture();
  await p.evaluate(()=>{__v103.silhouette(true);__v103.architectureMask(true);});const mask=await capture();
  await p.evaluate(()=>{__v103.architectureMask(false);__v103.silhouette(false);__v103.setContextVisible(true);});await style.evaluate(n=>n.remove());
  let surroundingPixels=0,interiorBuildingPixels=0,changedInterior=0,maximumInteriorDelta=0;
  const w=mask.width,h=mask.height;
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
   const k=(y*w+x)*4,delta=Math.max(...[0,1,2].map(i=>Math.abs(withContext.data[k+i]-withoutContext.data[k+i])));
   if(background(mask,k)){if(delta>1)surroundingPixels++;continue;}
   let interior=true;for(const[dx,dy]of[[-2,0],[2,0],[0,-2],[0,2]])if(background(mask,((y+dy)*w+x+dx)*4))interior=false;
   if(interior){interiorBuildingPixels++;maximumInteriorDelta=Math.max(maximumInteriorDelta,delta);if(delta>5)changedInterior++;}
  }
  assert.ok(surroundingPixels>2000,'Adjacent context has actual visible pixels separate from ground');
  assert.ok(interiorBuildingPixels>10000);assert.ok(changedInterior/interiorBuildingPixels<.01,'Context does not recolor or wash out Avery science');
  ok('Surroundings visible in actual rendered pixels; analytical building colors preserved',{surroundingPixels,interiorBuildingPixels,changedInterior,changedInteriorFraction:changedInterior/interiorBuildingPixels,maximumInteriorDelta,canvas:l.canvas});
  const before=await p.evaluate(()=>__v103.camera()),box=await p.locator('#view canvas').boundingBox();
  await p.mouse.move(box.x+box.width*.55,box.y+box.height*.45);await p.mouse.down();await p.mouse.move(box.x+box.width*.61,box.y+box.height*.47,{steps:8});await p.mouse.up();await p.waitForTimeout(250);
  const after=await p.evaluate(()=>__v103.camera());assert.notDeepEqual(after,before,'Camera really orbits');assert.equal((await p.evaluate(()=>__v103.sceneInfo())).visible,true);await exact(p,'After actual orbit with context');await shot(p,'surrounding-context-orbited');
  ok('Surrounding context stays visible through an actual camera orbit and science values stay exact');
 }finally{await c.close();}
};

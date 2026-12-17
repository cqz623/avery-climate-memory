/* Display-only labels for the existing proposed monitoring locations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AveryCandidateLabels=api;})(globalThis,function(){
 'use strict';
 const SVG_NS='http://www.w3.org/2000/svg';
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
 const bounds=(x,y,r)=>({left:x-r,top:y-r,right:x+r,bottom:y+r});
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 function create({host,bridge,onSelect}={}){
  if(!host?.ownerDocument||typeof bridge?.projectFace!=='function')throw Error('Candidate labels require a host and face projection bridge');
  const doc=host.ownerDocument,win=doc.defaultView;
  const layer=doc.createElement('div');layer.id='v102CandidateLabels';layer.className='v1024-candidate-labels';layer.hidden=true;layer.setAttribute('role','group');layer.setAttribute('aria-label','Proposed monitoring locations; all require on-site verification');
  const svg=doc.createElementNS(SVG_NS,'svg');svg.classList.add('v1024-candidate-leaders');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');layer.append(svg);host.append(layer);
  let items=[],visible=false,selectedFace=null,raf=null,disposed=false,lastHost=null;
  function cancel(){if(raf!==null){win.cancelAnimationFrame(raf);raf=null;}}
  function hide(){layer.hidden=true;for(const item of items){item.button.hidden=true;item.line.setAttribute('visibility','hidden');item.dot.setAttribute('visibility','hidden');item.shown=false;}}
  function schedule(){if(!disposed&&visible&&!doc.hidden&&raf===null)raf=win.requestAnimationFrame(paint);}
  function obstacleRects(rect){
   return ['v102Playback','explorerMapBar','v102ResearchControls','v102ScientificLegend'].map(id=>doc.getElementById(id)).filter(node=>node&&!node.hidden).map(node=>node.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0&&r.right>rect.left&&r.left<rect.right&&r.bottom>rect.top&&r.top<rect.bottom).map(r=>({left:r.left-rect.left-5,top:r.top-rect.top-5,right:r.right-rect.left+5,bottom:r.bottom-rect.top+5}));
  }
  function labelPosition(anchor,rect,radius,occupied,obstacles,index){
   const padding=7,loX=Math.min(rect.width/2,radius+padding),hiX=Math.max(rect.width/2,rect.width-radius-padding),loY=Math.min(rect.height/2,radius+padding),hiY=Math.max(rect.height/2,rect.height-radius-padding);
   let best=null;
   // Only annotation offsets vary. The original projected face anchor is never
   // changed, even when nearby labels need additional spacing.
   for(const distance of [25,43,63,86,112])for(let step=0;step<8;step++){
    const angle=(-Math.PI/4)+(step+(index%2?4:0))*Math.PI/4;
    const x=clamp(anchor.x+Math.cos(angle)*distance,loX,hiX),y=clamp(anchor.y+Math.sin(angle)*distance,loY,hiY),box=bounds(x,y,radius+4);
    const score=occupied.reduce((sum,b)=>sum+overlap(box,b)*3000,0)+obstacles.reduce((sum,b)=>sum+overlap(box,b)*6000,0)+Math.hypot(x-anchor.x,y-anchor.y)+step*.01;
    if(!best||score<best.score)best={x,y,box,score};
   }
   return best;
  }
  function paint(){
   raf=null;if(disposed||!visible||doc.hidden){hide();return;}
   const rect=host.getBoundingClientRect();lastHost={x:rect.x,y:rect.y,width:rect.width,height:rect.height};
   if(!(rect.width>0&&rect.height>0)){hide();schedule();return;}
   layer.hidden=false;svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);
   const radius=(parseFloat(win.getComputedStyle(layer).getPropertyValue('--v1024-label-size'))||30)/2,obstacles=obstacleRects(rect),occupied=[];
   for(let index=0;index<items.length;index++){
    const item=items[index],point=bridge.projectFace(item.faceId);
    if(!point||point.withinClip===false||!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<rect.left||point.x>rect.right||point.y<rect.top||point.y>rect.bottom){item.button.hidden=true;item.line.setAttribute('visibility','hidden');item.dot.setAttribute('visibility','hidden');item.shown=false;item.anchor=null;item.label=null;continue;}
    const anchor={x:point.x-rect.left,y:point.y-rect.top},position=labelPosition(anchor,rect,radius,occupied,obstacles,index),dx=position.x-anchor.x,dy=position.y-anchor.y,length=Math.hypot(dx,dy),inset=length>radius?1-radius/length:0;
    occupied.push(position.box);item.anchor={x:point.x,y:point.y};item.label={x:rect.left+position.x,y:rect.top+position.y};item.shown=true;
    item.button.hidden=false;item.button.style.left=position.x+'px';item.button.style.top=position.y+'px';item.button.setAttribute('aria-pressed',String(item.faceId===selectedFace));
    item.line.setAttribute('x1',anchor.x);item.line.setAttribute('y1',anchor.y);item.line.setAttribute('x2',anchor.x+dx*inset);item.line.setAttribute('y2',anchor.y+dy*inset);item.line.setAttribute('visibility','visible');
    item.dot.setAttribute('cx',anchor.x);item.dot.setAttribute('cy',anchor.y);item.dot.setAttribute('visibility','visible');
   }
   schedule();
  }
  function makeItem(candidate,index){
   const faceId=candidate.faceId;if(!Number.isInteger(faceId)||faceId<0||faceId>=29468)throw Error('Candidate label requires an original analytical face ID');
   const number=String(index+1).padStart(2,'0'),candidateId=String(candidate.candidateId||number),purpose=String(candidate.monitoringPurpose||candidate.purpose||'Proposed monitoring'),color=String(candidate.color||'#2e6674');
   const button=doc.createElement('button');button.type='button';button.className='v1024-candidate-number';button.dataset.faceId=String(faceId);button.dataset.candidateNumber=number;button.textContent=number;button.style.setProperty('--candidate-color',color);button.setAttribute('aria-label','Proposed candidate '+number+', '+candidateId+', original face '+faceId+', '+purpose+'. Requires on-site verification.');button.title='Candidate '+number+' · '+purpose+' · Face '+faceId;button.hidden=true;
   button.addEventListener('pointerdown',event=>event.stopPropagation());button.addEventListener('click',event=>{event.stopPropagation();onSelect?.(faceId);});
   const line=doc.createElementNS(SVG_NS,'line'),dot=doc.createElementNS(SVG_NS,'circle');line.setAttribute('stroke',color);line.setAttribute('visibility','hidden');dot.setAttribute('fill',color);dot.setAttribute('r','2');dot.setAttribute('visibility','hidden');svg.append(line,dot);layer.append(button);
   return{faceId,number,candidateId,purpose,color,button,line,dot,shown:false,anchor:null,label:null};
  }
  function update(next={}){
   if(disposed)return;
   if(Object.prototype.hasOwnProperty.call(next,'candidates')){
    const candidates=next.candidates||[];if(!Array.isArray(candidates)||candidates.some(c=>!Number.isInteger(c?.faceId)||c.faceId<0||c.faceId>=29468))throw Error('Candidate labels require original analytical face IDs');
    const signature=candidates.map((c,i)=>[i,c.faceId,c.candidateId,c.monitoringPurpose||c.purpose,c.color].join('|')).join(';');
    if(signature!==layer.dataset.plan){for(const item of items){item.button.remove();item.line.remove();item.dot.remove();}items=candidates.map(makeItem);layer.dataset.plan=signature;}
   }
   if(Object.prototype.hasOwnProperty.call(next,'visible'))visible=!!next.visible;
   if(Object.prototype.hasOwnProperty.call(next,'selectedFace'))selectedFace=next.selectedFace??null;
   cancel();if(!visible||doc.hidden)hide();else paint();
  }
  function getSnapshot(){return{visible,visibleCount:items.filter(i=>i.shown).length,disposed,frameScheduled:raf!==null,host:lastHost,candidates:items.map(({faceId,number,candidateId,purpose,color,shown,anchor,label})=>({faceId,number,candidateId,purpose,color,visible:shown,selected:faceId===selectedFace,anchor:anchor?{...anchor}:null,label:label?{...label}:null,offset:anchor&&label?{x:label.x-anchor.x,y:label.y-anchor.y}:null}))};}
  function visibilityChange(){cancel();if(doc.hidden)hide();else schedule();}
  function destroy(){if(disposed)return;disposed=true;visible=false;cancel();doc.removeEventListener('visibilitychange',visibilityChange);win.removeEventListener('pagehide',destroy);layer.remove();items=[];}
  doc.addEventListener('visibilitychange',visibilityChange);win.addEventListener('pagehide',destroy);
  return Object.freeze({update,destroy,getSnapshot});
 }
 return Object.freeze({create});
});

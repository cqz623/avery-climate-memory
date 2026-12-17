/* V102_EXPLORER_BRIDGE_START */
// Presentation-only extension. Original geometry, registration, scientific worker
// and analytical values are neither replaced nor modified by color transitions.
(() => {
 'use strict';
 const base=globalThis.AveryInteractionBridge,oldFit=fit,originalRender=renderer.render;
 const state={epoch:0,raf:0,transition:null,config:null,vector:null,paintedFrame:null,paintedAt:null,renderCount:0,waiters:[],scratch:null,candidatesVisible:true,disposed:false};
 const abort=()=>Object.assign(Error('Superseded visual transition'),{name:'AbortError'});
 const inExplorer=()=>document.body.dataset.workspace==='explore';
 renderer.render=function(...args){const result=originalRender.apply(this,args);state.renderCount++;const waiting=state.waiters.splice(0);for(const waiter of waiting)waiter.resolve({renderCount:state.renderCount,renderedAt:performance.now()});return result;};
 function afterRender(){if(state.disposed)return Promise.reject(abort());return new Promise((resolve,reject)=>state.waiters.push({resolve,reject}));}
 function cancelTransition(){
  state.epoch++;if(state.raf)cancelAnimationFrame(state.raf);state.raf=0;
  if(state.transition){state.transition.resolve({superseded:true});state.transition=null;}
 }
 function stableDomain(a,b){return a&&b&&!a.categorical&&!b.categorical&&a.units===b.units&&a.min===b.min&&a.max===b.max&&JSON.stringify(a.palette)===JSON.stringify(b.palette);}
 function showReference(vector,config){cancelTransition();state.vector=vector;state.config=config;const epoch=state.epoch,result=base.showReference(vector,config);afterRender().then(paint=>{if(epoch===state.epoch&&!state.disposed){state.paintedFrame=config.id||config.field;state.paintedAt=paint.renderedAt;}}).catch(()=>{});return result;}
 function paintFrame(vector,config,{frameId,transitionGroup='',durationMs=120,onTransition}={}){
  const priorConfig=state.config,attribute=mesh?.geometry.attributes.color;
  const canBlend=inExplorer()&&attribute&&stableDomain(priorConfig,config)&&state.transitionGroup===transitionGroup&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&durationMs>0;
  const before=canBlend?Float32Array.from(attribute.array):null;
  cancelTransition();const epoch=state.epoch;state.vector=vector;state.config=config;state.transitionGroup=transitionGroup;
  base.showReference(vector,config);const target=mesh?.geometry.attributes.color;
  const finish=()=>afterRender().then(result=>{if(epoch===state.epoch&&!state.disposed){state.paintedFrame=frameId;state.paintedAt=result.renderedAt;}return result;});
  if(!canBlend||!target||before.length!==target.array.length){onTransition?.(false);return finish();}
  const end=Float32Array.from(target.array),start=performance.now();target.array.set(before);target.needsUpdate=true;onTransition?.(true);
  return new Promise((resolve,reject)=>{
   state.transition={resolve,frameId};
   function tick(now){
    if(epoch!==state.epoch||state.disposed)return;
    const blend=Math.min(1,Math.max(0,(now-start)/Math.min(200,durationMs)));
    for(let i=0;i<end.length;i++)target.array[i]=before[i]+(end[i]-before[i])*blend;
    target.needsUpdate=true;
    if(blend<1)state.raf=requestAnimationFrame(tick);
    else{target.array.set(end);target.needsUpdate=true;state.raf=0;state.transition=null;onTransition?.(false);finish().then(resolve,reject);}
   }
   state.raf=requestAnimationFrame(tick);
  });
 }
 // The V10.2 header and player have their own layout rows. Fit only the actual
 // expanded canvas and the floating dock inset, leaving the architecture clear.
 // Recovered footer space preserves architectural size; no geometry is scaled.
 function fitArchitecture(type='iso'){
  if(!mesh||!inExplorer())return oldFit(type);
  // Clear pending orbit/pan/zoom deltas before applying an explicit view fit.
  // Otherwise subsequent damped updates can move the freshly reset camera.
  const damping=controls.enableDamping;
  try{controls.enableDamping=false;controls.update();}finally{controls.enableDamping=damping;}
  const box=new THREE.Box3().setFromObject(mesh);if(referenceGroupVisible())box.expandByObject(reference);
  if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),radius=Math.max(size.length()/2,1),azimuth=145*Math.PI/180,elevation=24*Math.PI/180;
  const dir=type==='current'?camera.position.clone().sub(controls.target):type==='top'?new THREE.Vector3(0,-.001,1):type==='elevation'?new THREE.Vector3(Math.sin(azimuth),Math.cos(azimuth),.02):new THREE.Vector3(Math.sin(azimuth)*Math.cos(elevation),Math.cos(azimuth)*Math.cos(elevation),Math.sin(elevation));
  if(dir.lengthSq()<1e-12)dir.set(1,-1,1);dir.normalize();controls.target.copy(center);
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  const dock=document.getElementById('v102Playback')?.getBoundingClientRect(),hostBounds=host.getBoundingClientRect();
  const top=12,bottom=dock?.height?Math.min(Math.max(12,h-48),Math.max(12,hostBounds.bottom-dock.top+12)):12,right=new THREE.Vector3().crossVectors(camera.up,dir).normalize(),up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const f=1/Math.tan(camera.fov*Math.PI/360),xLimit=.82,yLimit=Math.max(.25,(h-top-bottom)/h)*.96;
  camera.aspect=w/h;scene.updateMatrixWorld(true);const objects=[...(mesh.visible?[mesh]:[]),...(referenceGroupVisible()?reference.children:[])];
  const count=objects.reduce((sum,obj)=>sum+(obj.geometry?.attributes.position?.count||0),0);
  if(!state.scratch||state.scratch.length<count*3)state.scratch=new Float64Array(count*3);
  const coords=state.scratch;let distance=radius*1.01,points=0,maxDepth=-Infinity;
  for(const obj of objects){if(!obj.geometry?.attributes.position)continue;const p=obj.geometry.attributes.position,e=obj.matrixWorld.elements;
   for(let i=0;i<p.count;i++){
    const px=p.getX(i),py=p.getY(i),pz=p.getZ(i),x=e[0]*px+e[4]*py+e[8]*pz+e[12]-center.x,y=e[1]*px+e[5]*py+e[9]*pz+e[13]-center.y,z=e[2]*px+e[6]*py+e[10]*pz+e[14]-center.z;
    const depth=x*dir.x+y*dir.y+z*dir.z,u=x*right.x+y*right.y+z*right.z,v=x*up.x+y*up.y+z*up.z,j=points++*3;
    coords[j]=u;coords[j+1]=v;coords[j+2]=depth;maxDepth=Math.max(maxDepth,depth);distance=Math.max(distance,depth+Math.abs(u)*f/(camera.aspect*xLimit),depth+Math.abs(v)*f/yLimit);
   }
  }
  function span(d){let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;for(let i=0;i<points*3;i+=3){const scale=f/(d-coords[i+2]),x=coords[i]*scale/camera.aspect,y=coords[i+1]*scale;xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}return{xmin,xmax,ymin,ymax};}
  let lo=maxDepth+Math.max(camera.near*1.1,radius*.02),hi=distance;
  for(let i=0;i<12;i++){const d=(lo+hi)/2,bounds=span(d);if(bounds.xmax-bounds.xmin>2*xLimit||bounds.ymax-bounds.ymin>2*yLimit)lo=d;else hi=d;}
  const bounds=span(hi),cx=(bounds.xmin+bounds.xmax)/2,cy=(bounds.ymin+bounds.ymax)/2;
  camera.position.copy(center).addScaledVector(dir,hi);camera.lookAt(center);camera.setViewOffset(w,h,cx*w/2,(bottom-top)/2-cy*h/2,w,h);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  controls.minDistance=radius*.025;controls.maxDistance=Math.max(radius*15,hi*2);controls.update();
 }
 function referenceGroupVisible(){return !!reference.visible;}
 // Keep the original THREE reference group and its registration unchanged.
 fit=function(type='iso'){return inExplorer()?fitArchitecture(type):oldFit(type);};
 function setCandidateVisibility(visible){state.candidatesVisible=!!visible;const group=scene.getObjectByName('V10 candidate monitoring locations');if(group)group.visible=state.candidatesVisible&&inExplorer();}
 const api={...base,showReference,paintFrame,afterRender,cancelTransition,setCandidateVisibility,
  enterAdvanced(){cancelTransition();return base.enterAdvanced();},
  getAnimationSnapshot(){const gl=renderer.getContext();return{transitioning:!!state.transition,targetFrame:state.transition?.frameId??null,paintedFrame:state.paintedFrame,paintedAt:state.paintedAt,renderCount:state.renderCount,candidatesVisible:state.candidatesVisible,faceCount:state.vector?.length??0,field:state.config?.field??null,scale:state.config?{min:state.config.min,max:state.config.max,units:state.config.units}:null,canvas:{cssWidth:host.clientWidth,cssHeight:host.clientHeight,width:renderer.domElement.width,height:renderer.domElement.height,dpr:renderer.getPixelRatio(),drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],viewport:Array.from(gl.getParameter(gl.VIEWPORT)),scissorTest:gl.isEnabled(gl.SCISSOR_TEST)}};},
 };
 Object.defineProperty(globalThis,'AveryAnimatedBridge',{value:Object.freeze(api),writable:false});
 window.addEventListener('pagehide',()=>{state.disposed=true;cancelTransition();for(const waiter of state.waiters.splice(0))waiter.reject(abort());state.scratch=null;renderer.render=originalRender;},{once:true});
})();
/* V102_EXPLORER_BRIDGE_END */

/* V1023_SURROUNDING_CONTEXT_START */
// Additive context presentation; the complete V10.2 bridge above is unchanged.
(() => {
 'use strict';
 const presentation=globalThis.AveryContextPresentation.create({
  THREE,context,ground,
  isExplore:()=>document.body.dataset.workspace==='explore',
  compatible:()=>!data||/feet|foot|ft/i.test(data.metadata.model_units),
 });
 const originalUpdateLayers=updateLayers;
 updateLayers=function(...args){const result=originalUpdateLayers(...args);presentation.sync();return result;};
 // Existing onchange handlers captured older functions; keep their behavior and
 // synchronize the display layer after those handlers finish.
 const synchronize=()=>presentation.sync();
 const layerControls=['context','referenceLayer','analysisLayer','edges'].map($);
 for(const control of layerControls)control.addEventListener('change',synchronize);
 const workspaceObserver=new MutationObserver(synchronize);
 workspaceObserver.observe(document.body,{attributes:true,attributeFilter:['data-workspace']});
 Object.defineProperty(globalThis,'AverySurroundingContext',{value:Object.freeze({getSnapshot:presentation.getSnapshot}),writable:false});
 presentation.sync();
 window.addEventListener('pagehide',()=>{
  workspaceObserver.disconnect();
  for(const control of layerControls)control.removeEventListener('change',synchronize);
  presentation.dispose();updateLayers=originalUpdateLayers;
 },{once:true});
})();
/* V1023_SURROUNDING_CONTEXT_END */

/* V103_DISPLAY_BACKGROUND_START */
(() => {
 'use strict';
 const originalBackground=scene.background,whiteBackground=new THREE.Color(globalThis.AveryScientificPalettes.states.background);
 const synchronize=()=>{scene.background=document.body.dataset.workspace==='explore'?whiteBackground:originalBackground;};
 const observer=new MutationObserver(synchronize);observer.observe(document.body,{attributes:true,attributeFilter:['data-workspace']});synchronize();
 Object.defineProperty(globalThis,'AveryPaletteRendering',{value:Object.freeze({getSnapshot:()=>({background:'#'+scene.background.getHexString(),outputEncoding:renderer.outputEncoding,toneMapping:renderer.toneMapping,analyticalMaterial:mesh?.material.type,analyticalToneMapped:mesh?.material.toneMapped})}),writable:false});
 window.addEventListener('pagehide',()=>{observer.disconnect();scene.background=originalBackground;},{once:true});
})();
/* V103_DISPLAY_BACKGROUND_END */

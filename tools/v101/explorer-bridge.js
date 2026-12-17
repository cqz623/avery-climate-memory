/* V101_EXPLORER_BRIDGE_START
 * Presentation and selected-year request adapter. The original worker, original
 * viewer function bodies and the V10 reference adapter remain unmodified.
 */
(() => {
 'use strict';
 const base=globalThis.AveryMonitoringBridge;
 const prior={fit,load,pump,onWorker};
 const state={active:null,pending:null,seq:0,epoch:0,cache:new Map(),materials:new Map(),forcing:null,forcingData:null,vector:null,config:null,hoverFrame:0,hoverEvent:null,disposed:false};
 const listeners=new Set(),observed=new WeakSet();
 const isReference=()=>document.body.dataset.workspace==='explore';
 const abort=message=>Object.assign(Error(message||'Superseded selected-year request'),{name:'AbortError'});
 const makePromise=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
 function emit(name,value){for(const l of listeners)if(typeof l[name]==='function')l[name](value);}
 function cancelDaily(message){state.epoch++;if(state.pending)state.pending.reject(abort(message));state.pending=null;if(state.active)state.active.stale=true;}
 function restoreStyles(){for(const[obj,record]of state.materials){obj.material=record.original;record.analytical?.dispose();}state.materials.clear();if(mesh&&mesh.userData.v101ToneMapped!==undefined){mesh.material.toneMapped=mesh.userData.v101ToneMapped;delete mesh.userData.v101ToneMapped;}}
 function applyStyles(){
  if(!isReference())return;
  if(mesh){if(mesh.userData.v101ToneMapped===undefined)mesh.userData.v101ToneMapped=mesh.material.toneMapped;mesh.material.toneMapped=false;}
  for(let i=0;i<reference.children.length;i++){const obj=reference.children[i];if(!obj.isMesh||state.materials.has(obj))continue;
   const analytical=new THREE.MeshBasicMaterial({color:i?globalThis.AveryScientificPalettes.states.detail:globalThis.AveryScientificPalettes.states.nonAnalytical,side:THREE.DoubleSide,toneMapped:false});state.materials.set(obj,{original:obj.material,analytical});obj.material=analytical;
  }
 }
 function fitArchitecture(type='iso'){
  if(!host.clientWidth||!host.clientHeight)return;
  const box=new THREE.Box3().setFromObject(mesh||reference);if(reference.visible)box.union(new THREE.Box3().setFromObject(reference));
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),radius=Math.max(size.length()/2,1),angle=145*Math.PI/180,elevation=38*Math.PI/180;
  const dir=type==='current'?camera.position.clone().sub(controls.target):type==='top'?new THREE.Vector3(0,-.001,1):type==='elevation'?new THREE.Vector3(Math.sin(angle),Math.cos(angle),.02):new THREE.Vector3(Math.sin(angle)*Math.cos(elevation),Math.cos(angle)*Math.cos(elevation),Math.sin(elevation));
  if(dir.lengthSq()<1e-12)dir.set(1,-1,1);dir.normalize();controls.target.copy(center);
  const w=host.clientWidth,h=host.clientHeight,top=w<600?105:70,bottom=w<600?130:112;
  camera.aspect=w/h;camera.setViewOffset(w,h,0,(bottom-top)/2,w,h);camera.updateProjectionMatrix();
  // Use actual displayed vertices, not empty corners of the world AABB.
  // A small perspective-span solve also centers the projected silhouette;
  // neither geometry nor scientific registration is changed.
  const right=new THREE.Vector3().crossVectors(camera.up,dir).normalize(),up=new THREE.Vector3().crossVectors(dir,right).normalize();
  const f=1/Math.tan(camera.fov*Math.PI/360),xLimit=.80,yLimit=Math.max(.25,(h-top-bottom)/h)*.96;
  scene.updateMatrixWorld(true);const objects=[...(mesh?.visible?[mesh]:[]),...(reference.visible?reference.children:[])];
  const count=objects.reduce((s,o)=>s+(o.geometry?.attributes.position?.count||0),0);
  if(!state.fitScratch||state.fitScratch.length<count*3)state.fitScratch=new Float64Array(count*3);
  const coords=state.fitScratch;let distance=radius*1.01,points=0,maxDepth=-Infinity;
  for(const obj of objects){if(!obj.geometry?.attributes.position)continue;const p=obj.geometry.attributes.position,e=obj.matrixWorld.elements;
   for(let i=0;i<p.count;i++){
    const px=p.getX(i),py=p.getY(i),pz=p.getZ(i),x=e[0]*px+e[4]*py+e[8]*pz+e[12]-center.x,y=e[1]*px+e[5]*py+e[9]*pz+e[13]-center.y,z=e[2]*px+e[6]*py+e[10]*pz+e[14]-center.z;
    const depth=x*dir.x+y*dir.y+z*dir.z,u=x*right.x+y*right.y+z*right.z,v=x*up.x+y*up.y+z*up.z,j=points++*3;
    coords[j]=u;coords[j+1]=v;coords[j+2]=depth;maxDepth=Math.max(maxDepth,depth);
    distance=Math.max(distance,depth+Math.abs(u)*f/(camera.aspect*xLimit),depth+Math.abs(v)*f/yLimit);
   }
  }
  function span(d){let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity;for(let i=0;i<points*3;i+=3){const scale=f/(d-coords[i+2]),x=coords[i]*scale/camera.aspect,y=coords[i+1]*scale;xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);}return{xmin,xmax,ymin,ymax};}
  let lo=maxDepth+Math.max(camera.near*1.1,radius*.02),hi=distance;
  for(let i=0;i<12;i++){const d=(lo+hi)/2,bounds=span(d);if(bounds.xmax-bounds.xmin>2*xLimit||bounds.ymax-bounds.ymin>2*yLimit)lo=d;else hi=d;}
  const bounds=span(hi),cx=(bounds.xmin+bounds.xmax)/2,cy=(bounds.ymin+bounds.ymax)/2;
  camera.position.copy(center).addScaledVector(dir,hi);camera.lookAt(center);camera.setViewOffset(w,h,cx*w/2,(bottom-top)/2-cy*h/2,w,h);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  controls.minDistance=radius*.025;controls.maxDistance=Math.max(radius*15,hi*2);controls.update();
 }
 fit=function(type='iso'){return isReference()?fitArchitecture(type):prior.fit(type);};
 function cloneDaily(value){const forcing={};for(const[k,v]of Object.entries(value.forcing||{}))forcing[k]=ArrayBuffer.isView(v)?Float64Array.from(v):v;return{...value,series:Float32Array.from(value.series),annual:{...value.annual},forcing};}
 function observeFailure(){if(!worker||observed.has(worker))return;const current=worker;observed.add(current);current.addEventListener('error',event=>{if(current!==worker||state.disposed)return;const error=Error('Daily history worker failed: '+(event.message||'unexpected worker error'));
  if(state.pending)state.pending.reject(error);if(state.active)state.active.reject(error);state.pending=state.active=null;state.epoch++;emit('onError',{message:error.message});
 });}
 function getForcing(face,year){if(!state.forcing||state.forcingData!==data){state.forcing=globalThis.AveryForcingDiagnostics.create(climates,data.face_data);state.forcingData=data;}return state.forcing.get(face,year,1,.15,.2);}
 function requestDaily(face,{year=2046,threshold=.4}={}){
  if(!isReference()||base.getSnapshot().inputSource!=='bundled')return Promise.reject(abort('Verified reference inputs are not ready'));
  if(!Number.isInteger(face)||face<0||face>=29468||!Number.isInteger(year)||year<2026||year>2046||![.3,.4,.5].includes(threshold))return Promise.reject(Error('Unsupported selected-year configuration'));
  if(threshold!==.4&&year!==2026&&year!==2046)return Promise.reject(Error('Archived threshold sensitivity covers2026 and2046 only'));
  if(base.getSnapshot().history.workerFailed)return Promise.reject(Error('The scientific worker is unavailable; return to reference to reinitialize it'));
  const key=[face,year,threshold].join('|');
  if(state.pending&&state.pending.key!==key){state.pending.reject(abort());state.pending=null;}if(state.active&&state.active.key!==key)state.active.stale=true;
  if(state.cache.has(key)){const cached=state.cache.get(key);state.cache.delete(key);state.cache.set(key,cached);return Promise.resolve(cloneDaily(cached));}
  if(state.active?.key===key&&!state.active.stale)return state.active.promise;if(state.pending?.key===key)return state.pending.promise;
  const task={...makePromise(),key,face,year,threshold,epoch:state.epoch,stale:false};state.pending=task;pump();return task.promise;
 }
 pump=function(...args){
  if(!busy&&isReference()&&state.pending&&worker&&data){const task=state.pending;state.pending=null;state.active=task;task.id=2000000000+(++state.seq);busy=true;activeTask='v101Daily';
   worker.postMessage({type:'history',id:task.id,face:task.face,key:'ACCESS-CM2|ssp585',year:task.year,method:1,a:.15,b:.2,th:task.threshold});return;
  }return prior.pump(...args);
 };
 onWorker=function(event){const task=state.active,message=event.data;if(!task||message.id!==task.id)return prior.onWorker(event);
  state.active=null;busy=false;activeTask=null;
  try{
   if(task.stale||task.epoch!==state.epoch||!isReference())throw abort();if(message.error)throw Error(message.error);
   const days=(Date.UTC(task.year+1,0,1)-Date.UTC(task.year,0,1))/86400000;
   if(message.face!==task.face||message.days!==days||message.series?.length!==days||!message.series.every(Number.isFinite))throw Error('Daily history does not match selected face/calendar');
   const result={faceId:task.face,year:task.year,threshold:task.threshold,days,series:Float32Array.from(message.series),precision:'Float32',annual:{mean:message.mean,peak:message.peak,wetDays:message.wetDays,persistencePercent:message.wetDays/days*100,longest:message.longest,events:message.events},forcing:getForcing(task.face,task.year)};
   state.cache.set(task.key,result);while(state.cache.size>32)state.cache.delete(state.cache.keys().next().value);task.resolve(cloneDaily(result));
  }catch(error){task.reject(error);}finally{$('run').disabled=false;pump();syncTimeline();}
 };
 load=function(...args){cancelDaily('Spatial inputs changed');if(state.active)state.active.reject(abort('Scientific worker replaced'));state.active=null;state.cache.clear();state.forcing?.clear();state.forcing=null;state.forcingData=null;restoreStyles();const value=prior.load(...args);observeFailure();applyStyles();return value;};
 function showReference(vector,config){const result=base.showReference(vector,config);state.vector=vector;state.config=config;applyStyles();
  if(config.zeroMask&&data&&mesh){const gray=new THREE.Color(globalThis.AveryScientificPalettes.states.structural),g=data.geometry,attr=mesh.geometry.attributes.color;
   for(let t=0;t<g.triangle_face_ids.length;t++)if(config.zeroMask[g.triangle_face_ids[t]])for(let k=0;k<9;k+=3){const j=t*9+k;attr.array[j]=gray.r;attr.array[j+1]=gray.g;attr.array[j+2]=gray.b;}attr.needsUpdate=true;
  }return result;
 }
 const ray=new THREE.Raycaster(),hoverPoint=new THREE.Vector2();
 function hover(){state.hoverFrame=0;const e=state.hoverEvent;if(!e||!isReference()||!mesh?.visible||e.buttons)return;const rect=renderer.domElement.getBoundingClientRect();hoverPoint.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(hoverPoint,camera);const hit=ray.intersectObject(mesh,false)[0];emit('onHover',hit?{faceId:data.geometry.triangle_face_ids[hit.faceIndex],x:e.clientX,y:e.clientY}:null);}
 function pointerMove(event){if(!isReference())return;if(event.buttons){state.hoverEvent=null;emit('onHover',null);return;}state.hoverEvent={clientX:event.clientX,clientY:event.clientY,buttons:event.buttons};if(!state.hoverFrame)state.hoverFrame=requestAnimationFrame(hover);}
 function pointerLeave(){state.hoverEvent=null;emit('onHover',null);}
 renderer.domElement.addEventListener('pointermove',pointerMove);renderer.domElement.addEventListener('pointerleave',pointerLeave);
 const api={...base,
  attach(callbacks){listeners.add(callbacks);const detach=base.attach(callbacks);return()=>{listeners.delete(callbacks);detach();};},
  showReference,requestDaily,clearSelection(){cancelDaily('Overview selected');return base.clearSelection();},getAreas(){if(!data)throw Error('Original areas are unavailable');return Float64Array.from(data.geometry.face_areas);},
  async enterReference(){cancelDaily('Returned to reference');const value=await base.enterReference();applyStyles();return value;},
  enterAdvanced(){cancelDaily('Opened custom simulation');restoreStyles();pointerLeave();return base.enterAdvanced();},
  resetView(type='iso'){if(!['iso','top','elevation','current'].includes(type))throw Error('Unsupported camera view');fit(type);return base.getSnapshot();},
  getInteractionSnapshot(){return{daily:{inFlight:!!state.active,queued:!!state.pending,cacheEntries:state.cache.size},analyticalMaterial:mesh?.material.type,lightingIndependent:mesh?.material.isMeshBasicMaterial&&mesh.material.toneMapped===false,outputEncoding:renderer.outputEncoding,display:state.config?{field:state.config.field,label:state.config.label,min:state.config.min,max:state.config.max,units:state.config.units}:null};},
 };
 Object.defineProperty(globalThis,'AveryInteractionBridge',{value:Object.freeze(api),writable:false});
 observeFailure();applyStyles();
 window.addEventListener('pagehide',()=>{state.disposed=true;cancelDaily('Page closed');if(state.active)state.active.reject(abort('Page closed'));state.active=null;state.cache.clear();state.fitScratch=null;state.forcing?.clear();restoreStyles();if(state.hoverFrame)cancelAnimationFrame(state.hoverFrame);renderer.domElement.removeEventListener('pointermove',pointerMove);renderer.domElement.removeEventListener('pointerleave',pointerLeave);listeners.clear();},{once:true});
})();
/* V101_EXPLORER_BRIDGE_END */

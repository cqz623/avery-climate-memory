/* V10_EXPLORER_BRIDGE_START
 * Additive viewer/UI adapter, injected immediately before the existing application
 * IIFE closes. It delegates to the original paint, picking and scientific worker.
 * No simulation equation, source field or original function body is replaced.
 */
(() => {
  const original = {load, paint, inspect, requestHistory, pump, onWorker, syncTimeline};
  const BUNDLED_SHA = 'c6579a0e9a38ee9a709a7eec04e297066eca7f8faaf43822afe1d3fd00a9f7ad';
  const CANONICAL_SHA = 'a77c11e6dfcde3284de39895a909334613c736625aaade3c7a58b677f2615a60';
  const GEOMETRY_SHA = '28c534333c528bd126dc7c51b9dddd70d5e54478af45d1660a8744c63abc5345';
  const query = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  const fieldIDs = ['metric','model','scenario','year','day','solar','alpha','beta','threshold'];
  const layerIDs = ['context','referenceLayer','analysisLayer','sites','edges'];
  const listeners = new Set(), chartCache = new Map();
  const observedWorkers = new WeakSet();
  const state = {
    reference: query.get('workspace') !== 'advanced' && hash.get('research') !== 'V9.2',
    epoch: 0, sequence: 0, pending: null, request: null, source: 'unloaded',
    sourceToken: 0, spatialCheck: Promise.resolve(), bundled: null, restoring: null, geometryMatches: false,
    latestHistoryKey: null,
    custom: null, lastFace: -1, referenceDisplay: null, disposed: false, failedWorker: null,
  };
  let markerGroup = null, markerGeometry = null, markerMaterials = [];
  let highlight = null, highlightGeometry = null, highlightMaterial = null;
  let markerDown = null;
  const abortError = message => Object.assign(new Error(message || 'Superseded face selection'), {name:'AbortError'});
  const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
  const deferred = () => { let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject}; };
  function emit(name,payload) {
    for (const callbacks of listeners) if (typeof callbacks[name] === 'function') {
      try { callbacks[name](payload); } catch (error) { console.error('Monitoring Explorer callback failed',error); }
    }
  }
  function validFace(face) {
    return !!data && Number.isInteger(face) && face >= 0 && face < data.metadata.face_count;
  }
  function getFace(face) {
    if (!validFace(face)) throw Error('Invalid original face ID');
    const f=data.face_data,g=data.geometry,coordinates=g.face_centers.slice(3*face,3*face+3);
    return {faceId:face,coordinates,displayCoordinates:displayPoint(...coordinates),area:g.face_areas[face],
      orientationId:f.orientation_ids[face],orientation:groups[f.orientation_ids[face]]||'Unknown orientation',
      wdrBase:f.wdr_base[face],annualSolarRadiation:f.sr_base[face],annualSolarTransfer:f.k_annual[face],
      seasonalSolarTransfer:{spring:f.k_spring[face],summer:f.k_summer[face],autumn:f.k_autumn[face],winter:f.k_winter[face]}};
  }
  function getSnapshot() {
    const gl=renderer.getContext();
    return {loaded:!!data,workspace:state.reference?'reference':'advanced',inputSource:state.source,
      selectedFace:selected,referenceDisplay:state.referenceDisplay?{...state.referenceDisplay,configuration:{...state.referenceDisplay.configuration}}:null,
      configuration:state.reference&&state.referenceDisplay?{...state.referenceDisplay.configuration}:current(),
      advancedSettings:state.custom?{...state.custom.fields}:null,
      faceCount:data?.metadata.face_count||0,meshId:data?.metadata.mesh_id||null,
      camera:{position:camera.position.toArray(),target:controls.target.toArray()},
      viewer:{css:[host.clientWidth,host.clientHeight],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        viewport:Array.from(gl.getParameter(gl.VIEWPORT)),scissor:gl.isEnabled(gl.SCISSOR_TEST)},
      history:{inFlight:!!state.request,queued:!!state.pending,faceCacheEntries:chartCache.size,workerFailed:state.failedWorker===worker},
      memory:{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,sceneObjects:scene.children.length}};
  }
  function rememberCustom() {
    return {fields:Object.fromEntries(fieldIDs.map(id=>[id,$(id).value])),layers:Object.fromEntries(layerIDs.map(id=>[id,$(id).checked]))};
  }
  function cameraState() { return {position:camera.position.toArray(),target:controls.target.toArray()}; }
  function retainCamera(view) {
    // Workspace CSS/hidden timeline may trigger the existing ResizeObserver. Keep
    // its correct projection/buffer update while preserving the user's view.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(state.disposed)return;
      camera.position.fromArray(view.position);controls.target.fromArray(view.target);camera.lookAt(controls.target);controls.update();
    }));
  }
  function cancelHistory(message) {
    state.epoch++;state.latestHistoryKey=null;
    if(state.pending)state.pending.reject(abortError(message));
    state.pending=null;
    // Existing annual recurrences finish synchronously inside their worker. Let
    // that run populate its bounded cache; ignore its stale result in the UI.
    if(state.request)state.request.stale=true;
  }
  function observeWorkerFailure() {
    if(!worker||observedWorkers.has(worker))return;
    const currentWorker=worker;observedWorkers.add(currentWorker);state.failedWorker=null;
    currentWorker.addEventListener('error',event=>{
      if(worker!==currentWorker||state.disposed)return;
      const error=Error('Daily history worker failed: '+(event.message||'unexpected worker error')+'. Return to reference research to reinitialize it.');
      // A queued latest face must receive a visible failure, rather than the
      // AbortError used for an ordinary superseded selection.
      if(state.pending)state.pending.reject(error);state.pending=null;
      cancelHistory(error.message);
      if(state.request)state.request.reject(error);state.request=null;
      state.failedWorker=currentWorker;busy=false;activeTask=null;
      emit('onError',{kind:'history-worker',message:error.message});syncTimeline();
    });
  }
  function clearCandidates() {
    if(markerGroup)scene.remove(markerGroup);
    markerGeometry?.dispose();for(const material of markerMaterials)material.dispose();
    markerGroup=null;markerGeometry=null;markerMaterials=[];
  }
  function updateOverlayVisibility() {
    const visible=state.reference&&state.source==='bundled'&&!!mesh?.visible;
    if(markerGroup)markerGroup.visible=visible;
    if(highlight)highlight.visible=visible&&validFace(selected);
    if(state.reference){if(siteGroup)siteGroup.visible=false;if(selectedMark)selectedMark.visible=false;}
  }
  function highlightFace(face) {
    if(!validFace(face))return;
    if(!highlight){
      highlightGeometry=new THREE.BufferGeometry();highlightGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3));
      highlightMaterial=new THREE.LineBasicMaterial({color:0x1f2d35,depthTest:false,depthWrite:false});
      highlight=new THREE.LineSegments(highlightGeometry,highlightMaterial);highlight.renderOrder=60;scene.add(highlight);
    }
    const g=data.geometry,edges=new Map();
    // Original triangle ownership is sorted by face ID. No display registration
    // or source coordinates are inferred or changed for the selection overlay.
    let lo=0,hi=g.triangle_face_ids.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(g.triangle_face_ids[mid]<face)lo=mid+1;else hi=mid;}
    for(let t=lo;t<g.triangle_face_ids.length&&g.triangle_face_ids[t]===face;t++){
      const vertices=g.triangles.slice(t*3,t*3+3);
      for(let k=0;k<3;k++){const a=vertices[k],b=vertices[(k+1)%3],ap=g.vertices.slice(a*3,a*3+3).join('|'),bp=g.vertices.slice(b*3,b*3+3).join('|'),key=ap<bp?ap+' / '+bp:bp+' / '+ap;const edge=edges.get(key);if(edge)edge.count++;else edges.set(key,{a,b,count:1});}
    }
    const positions=highlightGeometry.attributes.position.array;let count=0;
    for(const edge of edges.values())if(edge.count===1)for(const vertex of [edge.a,edge.b]){
      if(count>=12)throw Error('Original face boundary exceeds its two-triangle ownership');
      positions.set(displayPoint(...g.vertices.slice(vertex*3,vertex*3+3)),count++*3);
    }
    highlightGeometry.setDrawRange(0,count);highlightGeometry.attributes.position.needsUpdate=true;highlightGeometry.computeBoundingSphere();
    updateOverlayVisibility();
  }
  function notifyFace(face,force=false) {
    if(!state.reference||state.source!=='bundled'||!validFace(face))return;
    highlightFace(face);
    if(force||face!==state.lastFace){
      if(face!==state.lastFace){
        state.latestHistoryKey=null;
        if(state.pending&&state.pending.face!==face){state.pending.reject(abortError());state.pending=null;}
        if(state.request&&state.request.face!==face)state.request.stale=true;
      }
      state.lastFace=face;emit('onFace',getFace(face));
    }
  }
  async function verifySpatial(d,token) {
    try {
      const fingerprint=await digest(new TextEncoder().encode(JSON.stringify(d)));
      if(token!==state.sourceToken||d!==data||state.disposed)return;
      state.source=fingerprint===CANONICAL_SHA?'bundled':'custom';
      state.geometryMatches=state.source==='bundled'||(d.metadata.model_units==='Feet'&&d.metadata.coordinate_system==='Rhino Z-up'&&await digest(new TextEncoder().encode(JSON.stringify(d.geometry)))===GEOMETRY_SHA);
      if(token!==state.sourceToken||d!==data||state.disposed)return;
      if(state.source==='bundled')state.bundled=d;
      updateOverlayVisibility();
      emit('onSpatialChanged',getSnapshot());
      if(state.reference&&state.source==='bundled'&&validFace(selected))notifyFace(selected,true);
    }catch(error){if(token===state.sourceToken){state.source='unverified';emit('onError',{kind:'spatial',message:error.message});}}
  }
  function spatialLoaded(d) {
    state.source='verifying';state.geometryMatches=false;state.sourceToken++;state.lastFace=-1;chartCache.clear();clearCandidates();
    if(highlight)highlight.visible=false;
    state.spatialCheck=verifySpatial(d,state.sourceToken);
  }
  function cloneHistory(r) {
    return {...r,configuration:{...r.configuration},reference:Float32Array.from(r.reference),comparison:Float32Array.from(r.comparison)};
  }
  function historyConfig(input={}) {
    const q={key:'ACCESS-CM2|ssp585',comparisonKey:'ACCESS-CM2|ssp585',referenceYear:2026,comparisonYear:2046,
      method:1,a:0.15,b:0.20,th:0.40,metric:'persistence',...input};
    // Bounds/normalization authority remains the unchanged compareHistory worker.
    if(!climates[q.key]||!climates[q.comparisonKey||q.key])throw Error('Unsupported climate experiment');
    return q;
  }
  function requestHistoryForFace(face,input) {
    if(!state.reference||state.source!=='bundled')return Promise.reject(abortError('Reference inputs are not ready'));
    if(state.failedWorker===worker)return Promise.reject(Error('The daily history worker is unavailable. Return to reference research to reinitialize it.'));
    if(!validFace(face))return Promise.reject(Error('Invalid original face ID'));
    const q=historyConfig(input),key=JSON.stringify([face,q.key,q.comparisonKey,q.referenceYear,q.comparisonYear,q.method,q.a,q.b,q.th]);
    state.latestHistoryKey=key;
    if(state.pending&&state.pending.key!==key){state.pending.reject(abortError());state.pending=null;}
    if(state.request&&state.request.key!==key)state.request.stale=true;
    if(chartCache.has(key)){
      const cached=chartCache.get(key);chartCache.delete(key);chartCache.set(key,cached);
      const result=cloneHistory(cached);emit('onHistory',result);return Promise.resolve(result);
    }
    if(state.request?.key===key&&!state.request.stale)return state.request.promise;
    if(state.pending?.key===key)return state.pending.promise;
    if(state.pending)state.pending.reject(abortError());
    const request={...deferred(),face,q,key,epoch:state.epoch,stale:false};state.pending=request;pump();return request.promise;
  }
  function displayConfiguration(config) {
    const q={key:config.key||'ACCESS-CM2|ssp585',year:config.year??2046,day:config.day??276,
      method:config.method??1,a:config.a??0.15,b:config.b??0.20,th:config.th??0.40,mode:'v10Reference'};
    if(!climates[q.key])throw Error('Unsupported reference display climate experiment');
    return q;
  }
  function showReference(vector,config) {
    if(!state.reference||state.source!=='bundled')throw Error('Restore verified reference inputs before displaying archived results');
    if(vector.length!==data.metadata.face_count||!vector.every(Number.isFinite))throw Error('Reference values do not match original faces');
    const {label,min,max,units,palette}=config;
    if(typeof label!=='string'||typeof units!=='string'||!Number.isFinite(min)||!Number.isFinite(max)||max<=min||!Array.isArray(palette)||palette.length<2||palette.some(c=>!/^#[\da-f]{6}$/i.test(c)))throw Error('Invalid reference legend configuration');
    if(config.categorical&&(min!==0||max!==palette.length-1||!vector.every(v=>Number.isInteger(v)&&v>=min&&v<=max)))throw Error('Categorical reference values require one exact color per integer code');
    const q=displayConfiguration(config);
    configs.v10Reference=[label,min,max,units,palette.slice()];
    state.referenceDisplay={id:config.id||null,label,min,max,units,categorical:!!config.categorical,context:config.context||'',configuration:{...q}};
    original.paint(vector,q);updateOverlayVisibility();
    // The Explorer owns its visible scientific legend and contextual evidence.
    // Hidden legacy statistics retain the original aggregation implementation.
    set('resultContext',config.context||label);set('legendNote',config.legendNote||'');
    return getSnapshot();
  }
  async function restoreBundledInputs() {
    await state.spatialCheck;
    if(state.source==='bundled'&&state.failedWorker!==worker)return;
    if(state.restoring)return state.restoring;
    state.restoring=(async()=>{
      let d=state.bundled;
      if(!d){
        const response=await fetch(new URL('avery_spatial_data.json',document.baseURI));
        if(!response.ok)throw Error('Bundled reference spatial data is unavailable');
        const bytes=await response.arrayBuffer();
        if(await digest(bytes)!==BUNDLED_SHA)throw Error('Bundled spatial data does not match the validated research source');
        d=JSON.parse(new TextDecoder().decode(bytes));
      }
      load(d);await state.spatialCheck;
      if(state.source!=='bundled')throw Error('Reference spatial verification failed');
    })();
    try{await state.restoring;}finally{state.restoring=null;}
  }
  async function enterReference() {
    await state.spatialCheck;
    const preserveView=state.geometryMatches;
    const view=cameraState();
    if(!state.reference)state.custom=rememberCustom();
    if($('owMode')?.value==='observed'){$('owMode').value='legacy';$('owMode').dispatchEvent(new Event('change',{bubbles:true}));}
    pausePlayback();clearTimeout(debounce);leaveTemporal(true);revision++;queuedRun=null;historyWant=null;
    cancelHistory('Returned to reference research');state.reference=true;document.body.dataset.workspace='explore';
    try{await restoreBundledInputs();}catch(error){emit('onError',{kind:'reference',message:error.message});throw error;}
    if(!$('analysisLayer').checked){$('analysisLayer').checked=true;updateLayers();}
    updateOverlayVisibility();if(preserveView)retainCamera(view);
    emit('onSpatialChanged',getSnapshot());if(validFace(selected))notifyFace(selected,true);
    return getSnapshot();
  }
  function enterAdvanced() {
    if(!state.reference)return getSnapshot();
    const view=cameraState();cancelHistory('Opened Advanced Simulation');state.reference=false;
    document.body.dataset.workspace='advanced';updateOverlayVisibility();
    if(state.custom){
      for(const [id,value]of Object.entries(state.custom.fields))$(id).value=value;
      for(const [id,value]of Object.entries(state.custom.layers))$(id).checked=value;
    }
    updateLayers();if(siteGroup)siteGroup.visible=$('sites').checked;
    if(selectedMark)selectedMark.visible=$('analysisLayer').checked;
    values=null;shownMode=null;shownConfig=null;
    for(const id of ['mean','min','max','areaStat'])set(id,'—');
    $('legend').hidden=true;$('fixedNote').hidden=true;
    set('resultContext','Custom exploratory simulation · preparing the selected analysis.');
    $('alpha').dispatchEvent(new Event('input',{bubbles:true}));$('run').click();
    original.syncTimeline();retainCamera(view);return getSnapshot();
  }
  function setCandidates(candidates) {
    if(!data||state.source!=='bundled')throw Error('Reference geometry is not ready');
    if(!Array.isArray(candidates)||candidates.length>100)throw Error('Candidate overlay supports at most 100 proposed locations');
    const seen=new Set();for(const candidate of candidates){const face=candidate.faceId??candidate.face_id;
      if(!validFace(face)||seen.has(face)||!/^#[\da-f]{6}$/i.test(candidate.color||'#1f2d35'))throw Error('Invalid candidate location');seen.add(face);}
    clearCandidates();if(!candidates.length)return;
    markerGroup=new THREE.Group();markerGroup.name='V10 candidate monitoring locations';
    const radius=new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3()).length()*0.004;
    markerGeometry=new THREE.SphereGeometry(radius,12,8);const materials=new Map();
    for(const candidate of candidates){const face=candidate.faceId??candidate.face_id,color=candidate.color||'#1f2d35';
      if(!materials.has(color)){const material=new THREE.MeshBasicMaterial({color,depthWrite:false});materials.set(color,material);markerMaterials.push(material);}
      const point=new THREE.Mesh(markerGeometry,materials.get(color));point.position.set(...displayPoint(...data.geometry.face_centers.slice(face*3,face*3+3)));point.userData.face=face;point.renderOrder=40;markerGroup.add(point);
    }
    scene.add(markerGroup);updateOverlayVisibility();
  }
  function select(face,options={}) {
    if(!validFace(face))throw Error('Invalid original face ID');
    inspect(face,!!options.focus);return getFace(face);
  }
  function clearSelection() {
    if(!state.reference)return getSnapshot();
    cancelHistory('Opened research overview');selected=-1;state.lastFace=-1;
    if(highlight)highlight.visible=false;if(selectedMark)selectedMark.visible=false;
    set('faceInfo','Click a face on the analysis mesh to see its values.');$('moistureHistory').hidden=true;
    return getSnapshot();
  }
  function projectFace(face) {
    const point=new THREE.Vector3(...getFace(face).displayCoordinates).project(camera),rect=renderer.domElement.getBoundingClientRect();
    return {faceId:face,x:rect.left+(point.x+1)*rect.width/2,y:rect.top+(1-point.y)*rect.height/2,withinClip:Math.abs(point.x)<=1&&Math.abs(point.y)<=1&&point.z>=-1&&point.z<=1};
  }

  pump=function(...args){
    if(!busy&&state.reference&&state.pending&&data&&worker){
      const request=state.pending;state.pending=null;request.id=1000000000+(++state.sequence);state.request=request;
      busy=true;activeTask='explorerHistory';worker.postMessage({...request.q,type:'compareHistory',id:request.id,face:request.face});return;
    }
    return original.pump(...args);
  };
  onWorker=function(event){
    const request=state.request,message=event.data;
    if(request&&message.id===request.id){
      state.request=null;busy=false;activeTask=null;
      if(request.stale||!state.reference||request.epoch!==state.epoch||request.key!==state.latestHistoryKey)request.reject(abortError());
      else if(message.error){const error=Error(message.error);request.reject(error);emit('onError',{kind:'history',faceId:request.face,message:error.message});}
      else{
        const result={faceId:request.face,configuration:{...request.q},reference:Float32Array.from(message.reference),comparison:Float32Array.from(message.comparison),referenceDays:message.referenceDays,comparisonDays:message.comparisonDays,precision:'Original Float32 daily cache; period reference summaries retain Float64.'};
        chartCache.set(request.key,result);while(chartCache.size>32)chartCache.delete(chartCache.keys().next().value);
        const delivered=cloneHistory(result);request.resolve(delivered);emit('onHistory',delivered);
      }
      $('run').disabled=false;pump();syncTimeline();return;
    }
    return original.onWorker(event);
  };
  paint=function(...args){if(!state.reference)return original.paint(...args);dirty=false;};
  requestHistory=function(...args){if(!state.reference)return original.requestHistory(...args);};
  inspect=function(face,focus=false){const result=original.inspect(face,focus);notifyFace(face);return result;};
  load=function(...args){
    cancelHistory('Spatial data changed');if(state.request)state.request.reject(abortError('Scientific worker replaced'));state.request=null;
    const result=original.load(...args);observeWorkerFailure();spatialLoaded(data);return result;
  };
  syncTimeline=function(...args){
    const result=original.syncTimeline(...args);
    if(state.reference){$('play').disabled=true;$('pause').disabled=true;$('restart').disabled=true;$('timelineDay').disabled=true;$('speed').disabled=true;}
    return result;
  };
  function markerPointerDown(event){if(state.reference&&event.button===0)markerDown=[event.clientX,event.clientY];}
  function markerPointerUp(event){
    const down=markerDown;markerDown=null;
    if(!down||!state.reference||!markerGroup?.visible||event.button!==0||Math.hypot(event.clientX-down[0],event.clientY-down[1])>4)return;
    const rect=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),camera);
    const hits=ray.intersectObjects(markerGroup.children,false);
    if(hits.length){
      const wall=mesh?.visible?ray.intersectObject(mesh,false):[];
      if(wall.length&&wall[0].distance<hits[0].distance)return;
      select(hits[0].object.userData.face,{focus:false});
    }
  }
  renderer.domElement.addEventListener('pointerdown',markerPointerDown);
  renderer.domElement.addEventListener('pointerup',markerPointerUp);
  for(const id of layerIDs)$(id).addEventListener('change',updateOverlayVisibility);
  function disposeExplorer(){
    state.disposed=true;cancelHistory('Page closed');if(state.request)state.request.reject(abortError('Page closed'));state.request=null;
    clearCandidates();if(highlight)scene.remove(highlight);highlightGeometry?.dispose();highlightMaterial?.dispose();
    renderer.domElement.removeEventListener('pointerdown',markerPointerDown);renderer.domElement.removeEventListener('pointerup',markerPointerUp);listeners.clear();chartCache.clear();
  }
  window.addEventListener('pagehide',disposeExplorer,{once:true});
  // The unchanged original app also terminates its worker / resize observer on
  // pagehide. A restored BFCache page therefore needs a full static reinit.
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  const api={
    attach(callbacks){
      if(!callbacks||typeof callbacks!=='object')throw Error('Explorer callbacks are required');listeners.add(callbacks);
      if(data)callbacks.onSpatialChanged?.(getSnapshot());if(state.reference&&validFace(selected))callbacks.onFace?.(getFace(selected));
      return()=>listeners.delete(callbacks);
    },
    getSnapshot,getFace,showReference,select,clearSelection,requestHistory:requestHistoryForFace,enterReference,enterAdvanced,
    resetView(type='iso'){if(!['iso','top','elevation','current'].includes(type))throw Error('Unsupported camera view');fit(type);return getSnapshot();},
    setCandidates,clearCandidates,projectFace,
  };
  Object.defineProperty(globalThis,'AveryMonitoringBridge',{value:Object.freeze(api),writable:false,configurable:false});
  document.body.dataset.workspace=state.reference?'explore':'advanced';
  if(worker){worker.onmessage=onWorker;observeWorkerFailure();}if(data)spatialLoaded(data);
})();
/* V10_EXPLORER_BRIDGE_END */

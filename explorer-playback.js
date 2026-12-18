/* V10.2 shared discrete research player. No geometry or scientific computation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AveryResearchPlayback=api;})(globalThis,function(){
 'use strict';
 const SPEEDS=Object.freeze([.5,1,2]),TYPES=Object.freeze(['temporal','experimental','decision']);
 function validateSequence(input){
  if(!input||typeof input.id!=='string'||!input.id||!TYPES.includes(input.type)||!Array.isArray(input.frames)||!input.frames.length)throw Error('A nonempty discrete research sequence is required');
  const seen=new Set();for(const f of input.frames){if(!f||typeof f.id!=='string'||!f.id||seen.has(f.id)||typeof f.label!=='string'||!f.label)throw Error('Each discrete frame needs a unique ID and visible label');seen.add(f.id);if(f.playbackType!==undefined&&!TYPES.includes(f.playbackType))throw Error('Invalid per-frame playback type');if(f.durationMs!==undefined&&!(Number.isFinite(f.durationMs)&&f.durationMs>0))throw Error('Invalid frame duration');}
  if(input.frameDurationMs!==undefined&&!(Number.isFinite(input.frameDurationMs)&&input.frameDurationMs>0))throw Error('Invalid sequence duration');
  return Object.freeze({...input,direction:input.direction||input.id,label:input.label||input.id,frames:Object.freeze(input.frames.map(f=>Object.freeze({...f,...(f.configuration?{configuration:Object.freeze({...f.configuration})}:{})})))});
 }
 function createEngine(options={}){
  if(typeof options.loadFrame!=='function'||typeof options.commitFrame!=='function')throw Error('loadFrame and synchronous commitFrame callbacks are required');
  const clock=options.clock||{now:()=>performance.now(),setTimeout:(fn,ms)=>setTimeout(fn,ms),clearTimeout:id=>clearTimeout(id)};
  const observers=new Set(),seenDirections=new Set(),cache=new Map(),cacheLimit=Math.max(3,options.cacheSize||8),preloadCount=Math.max(0,Math.min(3,options.preloadCount??2));
  let sequence=null,namespace='',sequenceSerial=0,requestSerial=0,requested=null,displayed=null,completed=null,status='idle',error=null,playing=false,hidden=false,reducedMotion=!!options.reducedMotion,speed=1,loop=false,timer=null,scheduledAt=0,remaining=0,autoplayPending=false,disposed=false,tour=null;
  const metadata=(seq,index)=>{const frame=seq.frames[index];return{sequenceId:seq.id,direction:seq.direction,type:frame.playbackType||seq.type,index,frameId:frame.id,label:frame.label,sourceId:frame.sourceId||null,configuration:frame.configuration||null,frame};};
  function getSnapshot(){return{sequenceId:sequence?.id??null,sequenceLabel:sequence?.label??null,direction:sequence?.direction??null,type:sequence?.type??null,frameCount:sequence?.frames.length||0,index:displayed&&displayed.sequenceId===sequence?.id?displayed.index:0,requestedIndex:requested?.index??null,requested:requested?{...requested}:null,displayed:displayed?{...displayed}:null,lastCompleted:completed?{...completed}:null,frame:displayed?.frame??null,status,error:error?.message??null,playing,autoplayPending,speed,loop,hidden,suspended:hidden&&playing,reducedMotion,tour:tour?{id:tour.sequence.id,label:tour.sequence.label,active:tour.active,cursor:tour.cursor,completed:tour.completed}:null,cacheEntries:cache.size,disposed};}
  function emit(reason){const state={...getSnapshot(),reason};options.onState?.(state);for(const fn of observers)fn(state);return state;}
  function cancelTimer(account=true){if(timer!==null){clock.clearTimeout(timer);timer=null;if(account)remaining=Math.max(0,remaining-(clock.now()-scheduledAt)*speed);}}
  function clearCache(){for(const entry of cache.values())entry.controller.abort();cache.clear();}
  function cacheKey(index){return namespace+'|'+sequence.frames[index].id;}
  function load(index,preload=false){
   const key=cacheKey(index);if(cache.has(key)){const value=cache.get(key);cache.delete(key);cache.set(key,value);return value.promise;}
   const seq=sequence,frame=seq.frames[index],controller=new AbortController(),entry={controller,promise:null};
   const context={sequence:seq,index,preload,signal:controller.signal,isCurrent:()=>!disposed&&sequence===seq&&requested?.frameId===frame.id};
   entry.promise=Promise.resolve().then(()=>options.loadFrame(frame,context)).catch(e=>{if(cache.get(key)===entry)cache.delete(key);throw e;});entry.promise.catch(()=>{});cache.set(key,entry);
   while(cache.size>cacheLimit){const oldest=cache.keys().next().value;cache.get(oldest).controller.abort();cache.delete(oldest);}return entry.promise;
  }
  function preload(){if(!sequence||disposed||hidden)return;const start=requested?.index??displayed?.index??0;for(let n=1;n<=preloadCount;n++){let index=start+n;if(index>=sequence.frames.length){if(!loop)break;index%=sequence.frames.length;}if(index!==start)load(index,true).catch(()=>{});}}
  function schedule(){cancelTimer(false);if(!playing||hidden||disposed||status!=='ready'||!sequence||!displayed||displayed.sequenceId!==sequence.id)return;scheduledAt=clock.now();timer=clock.setTimeout(()=>{timer=null;remaining=0;advance();},Math.max(0,remaining/speed));}
  function finish(){playing=false;autoplayPending=false;if(tour?.active&&sequence===tour.sequence){tour.active=false;tour.completed=true;tour.cursor=sequence.frames.length-1;}emit('finished');}
  function advance(){if(!playing||hidden||!sequence||status!=='ready')return;const next=(displayed?.index??-1)+1;if(next>=sequence.frames.length){if(!loop){finish();return;}request(0,'loop');}else request(next,'advance');}
  async function request(index,reason,{keepRemaining=false,reload=false}={}){
   if(disposed||!sequence)return null;if(!Number.isInteger(index)||index<0||index>=sequence.frames.length)throw Error('Frame index outside the discrete sequence');
   cancelTimer();const seq=sequence,token=++requestSerial,started=clock.now();requested=metadata(seq,index);status='loading';error=null;if(reload){const key=cacheKey(index);cache.get(key)?.controller.abort();cache.delete(key);}emit(reason);
   try{
    const payload=await load(index);if(disposed||token!==requestSerial||seq!==sequence)return null;if(payload===undefined||payload===null)throw Error('Actual frame payload unavailable');
    const context={sequence:seq,index,token,signal:cache.get(cacheKey(index))?.controller.signal,isCurrent:()=>!disposed&&token===requestSerial&&sequence===seq,tour:!!tour?.active};
    // The callback must apply mesh, legend, statistics and interpretation in one
    // synchronous task. A returned promise may measure completed rendering only.
    const rendered=options.commitFrame(payload,seq.frames[index],context);
    if(!context.isCurrent())return null;
    displayed={...metadata(seq,index),committedAt:clock.now(),loadToCommitMs:clock.now()-started};status='rendering';if(!keepRemaining||!(remaining>0))remaining=seq.frames[index].durationMs||seq.frameDurationMs||1200;
    if(tour?.active&&seq===tour.sequence)tour.cursor=index;
    seenDirections.add(seq.direction);if(autoplayPending&&!reducedMotion)playing=true;autoplayPending=false;emit('frame-committed');
    if(rendered&&typeof rendered.then==='function')await rendered;
    if(!context.isCurrent())return null;
    status='ready';displayed={...displayed,renderedAt:clock.now(),loadToRenderMs:clock.now()-started};completed=displayed;emit('frame-rendered');preload();schedule();return getSnapshot();
   }catch(e){if(disposed||token!==requestSerial||seq!==sequence)return null;status='error';error=e instanceof Error?e:Error(String(e));playing=false;autoplayPending=false;cancelTimer(false);emit('frame-error');options.onError?.(error,getSnapshot());return null;}
  }
  function exitTour(reason='manual-exploration',{notify=true}={}){autoplayPending=false;playing=false;cancelTimer();if(tour?.active){tour.cursor=displayed?.sequenceId===tour.sequence.id?displayed.index:tour.cursor;tour.active=false;tour.completed=false;}if(notify)emit(reason);}
  function setSequence(input,settings={}){
   if(disposed)throw Error('Player is disposed');const next=validateSequence(input),wasPlaying=playing;cancelTimer();++requestSerial;clearCache();
   if(!settings.internalTour)exitTour('sequence-change',{notify:false});sequence=next;namespace=next.cacheKey||next.id+'@'+(++sequenceSerial);status='loading';error=null;requested=null;playing=!!settings.preservePlaying&&wasPlaying;autoplayPending=!reducedMotion&&(settings.autoplay===true||(settings.autoplay==='first-entry'&&!seenDirections.has(next.direction)));
   if(settings.internalTour&&tour)tour.sequence=next;
   return request(settings.index??0,'sequence-change');
  }
  function pause(reason='pause'){autoplayPending=false;playing=false;cancelTimer();return emit(reason);}
  function play(){if(disposed||!sequence)return getSnapshot();autoplayPending=false;playing=true;
   if(status==='error'||status==='suspended')request(requested?.index??0,'retry');else if(status==='ready'&&displayed?.sequenceId===sequence.id&&displayed.index===sequence.frames.length-1&&remaining===0){if(tour&&sequence.id===tour.sequence.id){tour.active=true;tour.completed=false;}request(0,'replay');}else{emit('play');schedule();}return getSnapshot();}
  function seek(index,settings={}){if(!sequence)return Promise.resolve(null);if(!Number.isInteger(index)||index<0||index>=sequence.frames.length)throw Error('Frame index outside the discrete sequence');const manual=settings.manual!==false;if(manual){pause('manual-pause');const wasTour=!!tour?.active;exitTour('manual-seek',{notify:false});const handled=options.onManualSeek?.(sequence.frames[index],index,{sequence,tour:wasTour});if(handled===true)return Promise.resolve(getSnapshot());}return request(index,manual?'manual-seek':'seek');}
  function step(delta){if(!sequence||!Number.isInteger(delta))return Promise.resolve(null);const current=requested?.index??0;return seek(Math.max(0,Math.min(sequence.frames.length-1,current+delta)));}
  function restart(settings={}){if(!sequence)return Promise.resolve(null);pause('restart');if(tour&&sequence.id===tour.sequence.id){tour.active=true;tour.completed=false;tour.cursor=0;}playing=settings.play!==false;return request(0,'restart');}
  function setSpeed(value){if(!SPEEDS.includes(value))throw Error('Playback speed must be0.5,1 or2');cancelTimer();speed=value;emit('speed-change');schedule();return getSnapshot();}
  function setLoop(value){loop=!!value;emit('loop-change');preload();return getSnapshot();}
  function setHidden(value){const next=!!value;if(next===hidden)return getSnapshot();cancelTimer();hidden=next;emit(next?'hidden':'visible');if(!hidden){preload();schedule();}return getSnapshot();}
  function setReducedMotion(value){reducedMotion=!!value;if(reducedMotion)pause('reduced-motion');else emit('reduced-motion');return getSnapshot();}
  function startTour(input,settings={}){const normalized=validateSequence(input);tour={sequence:normalized,active:true,cursor:settings.index??0,completed:false};const pending=setSequence(normalized,{index:settings.index??0,internalTour:true,autoplay:false});playing=settings.autoplay!==false&&!reducedMotion&&(settings.autoplay!=='first-entry'||!seenDirections.has(normalized.direction));emit('tour-start');return pending;}
  function resumeTour(){if(!tour)return Promise.resolve(null);const index=tour.completed?0:tour.cursor;tour.active=true;tour.completed=false;const pending=setSequence(tour.sequence,{index,internalTour:true,autoplay:false});playing=true;emit('tour-resume');return pending;}
  function restartTour(settings={}){if(!tour)return Promise.resolve(null);return startTour(tour.sequence,{index:0,autoplay:settings.autoplay!==false});}
  function refreshCurrent(settings={}){if(!sequence)return Promise.resolve(null);return request(requested?.index??displayed?.index??0,'refresh',{keepRemaining:true,reload:!!settings.reload});}
  function cancelPending(reason='request-canceled'){if(disposed)return getSnapshot();autoplayPending=false;playing=false;cancelTimer();++requestSerial;clearCache();if(status==='loading'||status==='rendering')status='suspended';requested=displayed?{...displayed}:null;return emit(reason);}
  function destroy(){if(disposed)return;disposed=true;playing=false;autoplayPending=false;++requestSerial;cancelTimer(false);clearCache();observers.clear();}
  return Object.freeze({setSequence,play,pause,seek,step,restart,setSpeed,setLoop,setHidden,setReducedMotion,startTour,resumeTour,restartTour,exitTour,refreshCurrent,cancelPending,getSnapshot,destroy,subscribe(fn){observers.add(fn);return()=>observers.delete(fn);}});
 }
 function create(options={}){
  const doc=options.document||globalThis.document;if(!doc)throw Error('A document is required for playback controls');
  const el=(tag,attrs={},...children)=>{const n=doc.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k==='class')n.className=v;else n.setAttribute(k,String(v));}for(const c of children.flat())n.append(c?.nodeType?c:doc.createTextNode(String(c)));return n;};
  const motion=options.matchMedia||globalThis.matchMedia?.bind(globalThis),preference=motion?.('(prefers-reduced-motion: reduce)');
  const engine=createEngine({...options,reducedMotion:options.reducedMotion??preference?.matches??false});
  const button=(label,action,id)=>el('button',{type:'button',id,'aria-label':label,onclick:action},label);
  const title=el('strong',{id:'v102FrameLabel'},'Loading research frame…'),kind=el('span',{id:'v102PlaybackType',class:'v102-playback-type'}),progress=el('span',{id:'v102FramePosition'});
  const playButton=button('Play',()=>{const s=engine.getSnapshot();return s.playing||s.autoplayPending?engine.pause():engine.play();},'v102PlayPause');
  const previous=button('Previous frame',()=>engine.step(-1),'v102Previous'),next=button('Next frame',()=>engine.step(1),'v102Next'),restart=button('Restart',()=>engine.restart(),'v102Restart');
  const slider=el('input',{id:'v102Timeline',type:'range',min:0,max:0,step:1,value:0,'aria-label':'Research frame',oninput:event=>engine.seek(Number(event.target.value))});
  const speed=el('select',{id:'v102Speed','aria-label':'Playback speed',onchange:event=>engine.setSpeed(Number(event.target.value))},SPEEDS.map(v=>el('option',{value:v},v+'×')));speed.value='1';
  const loop=el('input',{id:'v102Loop',type:'checkbox',onchange:event=>engine.setLoop(event.target.checked)}),loopLabel=el('label',{class:'v102-loop'},loop,'Loop');
  const loading=el('span',{id:'v102PlaybackStatus',class:'v102-playback-status',role:'status','aria-live':'polite'});
  const resumeTour=button('Resume research tour',()=>engine.resumeTour(),'v102ResumeTour'),restartTour=button('Restart tour',()=>engine.restartTour(),'v102RestartTour');
  const tourActions=el('div',{id:'v102TourActions',class:'v102-tour-actions'},resumeTour,restartTour);tourActions.hidden=true;
  const helpCopy=el('span',{id:'v1031PlaybackHelpCopy',class:'v1031-playback-help-copy'}),playbackHelp=el('details',{class:'v1031-playback-help'},el('summary',{'aria-label':'Playback information',title:'Playback information','aria-controls':'v1031PlaybackHelpCopy'},'i'),helpCopy);
  const transport=el('div',{id:'v1031Transport',class:'v1031-transport',role:'group','aria-label':'Playback transport'},playButton,previous,next,restart),settings=el('div',{id:'v1031Settings',class:'v1031-settings',role:'group','aria-label':'Playback settings'},el('label',{},'Speed ',speed),loopLabel);
  const element=el('section',{id:'v102Playback',class:'v102-playback','aria-label':'Unified research playback','aria-describedby':'v102PlaybackStatus'},el('div',{class:'v102-frame-heading'},kind,title,playbackHelp,progress),slider,el('div',{class:'v102-player-controls'},transport,settings),loading,...(options.allowLegacyTourControls?[tourActions]:[]));
  function placePlaybackHelp(){
   if(!playbackHelp.open)return;const win=doc.defaultView||globalThis,pad=12,gap=8,r=element.getBoundingClientRect(),w=Math.min(294,win.innerWidth-pad*2),space=Math.max(r.top-pad-gap,win.innerHeight-r.bottom-pad-gap);
   const anchor=playbackHelp.querySelector('summary').getBoundingClientRect();if(!anchor.width||!anchor.height||anchor.bottom<=0||anchor.top>=win.innerHeight||anchor.right<=0||anchor.left>=win.innerWidth){playbackHelp.open=false;return;}
   helpCopy.style.width=w+'px';helpCopy.style.maxHeight=Math.max(48,Math.min(180,space))+'px';const h=helpCopy.getBoundingClientRect().height,top=r.top-pad-gap>=h?r.top-h-gap:r.bottom+gap;
   helpCopy.style.left=Math.max(pad,Math.min(win.innerWidth-w-pad,r.right-w))+'px';helpCopy.style.top=Math.max(pad,Math.min(win.innerHeight-h-pad,top))+'px';
  }
  const closePlaybackHelp=event=>{if(event.type==='keydown'){if(event.key!=='Escape'||!playbackHelp.open)return;event.preventDefault();playbackHelp.open=false;playbackHelp.querySelector('summary').focus();}else if(!playbackHelp.contains(event.target))playbackHelp.open=false;};
  playbackHelp.addEventListener('toggle',placePlaybackHelp);doc.addEventListener('pointerdown',closePlaybackHelp,true);doc.addEventListener('keydown',closePlaybackHelp);doc.addEventListener('scroll',placePlaybackHelp,true);doc.defaultView?.addEventListener('resize',placePlaybackHelp);
  function render(s){
   if(s.frameCount===1&&(s.playing||s.autoplayPending)){engine.pause('single-summary');return;}
   const current=s.displayed;title.textContent=current?.label||'Loading first valid frame…';title.title=title.textContent;kind.textContent=current?.direction==='uncertainty'?(current.frame.axis==='wetting'?'Wetting α':current.frame.axis==='drying'?'Drying β':current.frame.sourceLabel||s.sequenceLabel):current?.type==='temporal'?'Actual time':current?.type==='decision'?'Decision stages':current?'Discrete experiments':'';
   progress.textContent=current&&current.sequenceId===s.sequenceId?(current.index+1)+' / '+s.frameCount:'';slider.max=String(Math.max(0,s.frameCount-1));slider.value=String(s.requestedIndex??0);const summary=s.frameCount===1;slider.disabled=s.frameCount<=1;slider.setAttribute('aria-valuetext',s.requested?.label||'No research frame');slider.style.setProperty('--timeline-progress',(s.frameCount>1?100*(s.requestedIndex??0)/(s.frameCount-1):0)+'%');
   const intendsPlayback=s.playing||s.autoplayPending;playButton.textContent=intendsPlayback?'Pause':'Play';playButton.setAttribute('aria-label',intendsPlayback?'Pause playback':'Play playback');playButton.setAttribute('aria-pressed',String(intendsPlayback));playButton.disabled=s.frameCount<=1;
   previous.disabled=!s.frameCount||(s.requestedIndex??0)<=0;next.disabled=!s.frameCount||(s.requestedIndex??0)>=s.frameCount-1;restart.disabled=s.frameCount<=1;speed.value=String(s.speed);speed.disabled=s.frameCount<=1;loop.checked=s.loop;loop.disabled=s.frameCount<=1;
   loading.textContent=s.error?'Frame unavailable: '+s.error:s.status==='loading'?'Loading '+(s.requested?.label||'research data')+'… Previous displayed frame retained.':s.status==='rendering'?'Completing rendered frame…':summary?(current?.frame.axis==='matrix'?'Matrix cell inspection · choose Wetting or Drying for playback.':'Computed summary; choose Response for configuration playback.'):s.suspended?'Playback suspended while this page is hidden.':s.reducedMotion&&!s.playing?'Reduced motion: paused; step manually or press Play.':options.allowLegacyTourControls&&s.tour?.active?'Research tour · '+(current?.frame.sourceLabel||current?.sourceId||'actual supported configurations'):s.reason==='finished'?'Playback complete.':options.allowLegacyTourControls&&s.tour&&!s.tour.active?'Individual exploration · use Resume research tour to continue.':s.direction==='uncertainty'?'Independent experiment; stops at its final frame.':'Discrete computed frames; no intermediate scientific states.';
   helpCopy.textContent=loading.textContent;if(s.error)playbackHelp.open=false;placePlaybackHelp();
   element.dataset.state=s.status;element.dataset.playing=String(s.playing);element.dataset.displayedFrame=current?.frameId||'';element.dataset.requestedFrame=s.requested?.frameId||'';tourActions.hidden=!options.allowLegacyTourControls||!s.tour||s.direction!=='uncertainty';resumeTour.disabled=!!s.tour?.active;resumeTour.textContent=s.tour?.completed?'Replay research tour':'Resume research tour';
  }
  const unsubscribe=engine.subscribe(render);render(engine.getSnapshot());
  const visibility=()=>engine.setHidden(doc.hidden),motionChange=event=>engine.setReducedMotion(event.matches);doc.addEventListener('visibilitychange',visibility);preference?.addEventListener?.('change',motionChange);visibility();
  const destroy=()=>{doc.removeEventListener('pointerdown',closePlaybackHelp,true);doc.removeEventListener('keydown',closePlaybackHelp);doc.removeEventListener('scroll',placePlaybackHelp,true);doc.defaultView?.removeEventListener('resize',placePlaybackHelp);playbackHelp.removeEventListener('toggle',placePlaybackHelp);unsubscribe();doc.removeEventListener('visibilitychange',visibility);preference?.removeEventListener?.('change',motionChange);engine.destroy();element.remove();};
  return Object.freeze({...engine,element,destroy});
 }
 return Object.freeze({create,createEngine,validateSequence,SPEEDS,TYPES});
});

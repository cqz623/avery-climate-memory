'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createEngine,validateSequence}=require('../explorer-playback.js');
const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
function fakeClock(){let time=0,id=0;const tasks=new Map();return{now:()=>time,setTimeout(fn,ms){const key=++id;tasks.set(key,{at:time+ms,fn});return key;},clearTimeout:key=>tasks.delete(key),tick(ms){const until=time+ms;for(;;){const next=[...tasks.entries()].filter(([,v])=>v.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;time=next[1].at;tasks.delete(next[0]);next[1].fn();}time=until;},get pending(){return tasks.size;}};}
const sequence=(id='annual',count=3,extra={})=>({id,direction:'persistence',type:'temporal',label:'Actual annual values',frameDurationMs:100,frames:Array.from({length:count},(_,i)=>({id:String(2026+i),label:String(2026+i),configuration:{year:2026+i}})),...extra});
function fixture(extra={}){const clock=fakeClock(),commits=[],loads=[],states=[];const engine=createEngine({clock,preloadCount:0,loadFrame:(frame,ctx)=>{loads.push({id:frame.id,preload:ctx.preload});return{value:frame.id};},commitFrame:(data,frame)=>commits.push({data,frame}),onState:s=>states.push(s),...extra});return{engine,clock,commits,loads,states};}

test('only explicit unique discrete frames and three narrative types are accepted',()=>{
 assert.equal(validateSequence(sequence()).frames.length,3);
 for(const type of ['temporal','experimental','decision'])assert.equal(validateSequence(sequence(type,2,{type})).type,type);
 assert.throws(()=>validateSequence(sequence('a',0)),/nonempty/);
 assert.throws(()=>validateSequence(sequence('a',2,{type:'interpolated'})),/discrete/);
 assert.throws(()=>validateSequence(sequence('a',2,{frames:[{id:'same',label:'A'},{id:'same',label:'B'}]})),/unique/);
 assert.throws(()=>validateSequence(sequence('a',2,{frameDurationMs:0})),/duration/);
});
test('first valid frame precedes one autoplay cycle; last frame stops and revisiting the direction stays paused',async()=>{
 const {engine,clock,commits}=fixture();await engine.setSequence(sequence(),{autoplay:'first-entry'});assert.equal(commits[0].frame.id,'2026');assert.equal(engine.getSnapshot().playing,true);
 clock.tick(100);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2027');clock.tick(100);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2028');clock.tick(100);await flush();assert.equal(engine.getSnapshot().playing,false);assert.equal(clock.pending,0);
 await engine.setSequence(sequence('alternate',2),{autoplay:'first-entry'});assert.equal(engine.getSnapshot().playing,false);engine.play();assert.equal(engine.getSnapshot().playing,true);engine.destroy();
});
test('pause before the first asynchronous frame prevents delayed autoplay',async()=>{
 const held=deferred(),{engine}=fixture({loadFrame:()=>held.promise});const first=engine.setSequence(sequence(),{autoplay:'first-entry'});await flush();engine.pause();held.resolve({actual:true});await first;assert.equal(engine.getSnapshot().playing,false);assert.equal(engine.getSnapshot().displayed.frameId,'2026');engine.destroy();
});
test('rapid asynchronous scrubbing is latest-wins and requested configuration never replaces displayed metadata early',async()=>{
 const pending=new Map(),commits=[];const {engine}=fixture({loadFrame:f=>{const d=deferred();pending.set(f.id,d);return d.promise;},commitFrame:(data,f)=>commits.push([data,f.id])});
 const initial=engine.setSequence(sequence());await flush();pending.get('2026').resolve('real2026');await initial;
 const second=engine.seek(1);await flush();assert.equal(engine.getSnapshot().requested.frameId,'2027');assert.equal(engine.getSnapshot().displayed.frameId,'2026');
 const third=engine.seek(2);await flush();pending.get('2028').resolve('real2028');await third;pending.get('2027').resolve('real2027');await second;
 assert.deepEqual(commits,[['real2026','2026'],['real2028','2028']]);assert.equal(engine.getSnapshot().displayed.configuration.year,2028);assert.equal(engine.getSnapshot().playing,false);engine.destroy();
});
test('next-frame timer waits for completed render promise and stale render completions cannot advance a replacement sequence',async()=>{
 const render=deferred(),{engine,clock}=fixture({commitFrame:(_,f)=>f.id==='2026'?render.promise:undefined});const first=engine.setSequence(sequence(),{autoplay:'first-entry'});await flush();assert.equal(engine.getSnapshot().status,'rendering');clock.tick(5000);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2026');assert.equal(clock.pending,0);
 await engine.setSequence(sequence('models',2,{direction:'uncertainty',type:'experimental',frames:[{id:'ACCESS',label:'ACCESS-CM2'},{id:'MIROC',label:'MIROC6'}]}));render.resolve();await first;clock.tick(5000);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'ACCESS');assert.equal(engine.getSnapshot().playing,false);engine.destroy();
});
test('speed changes account for elapsed visible dwell and hiding suspends rather than skipping wall-clock frames',async()=>{
 const {engine,clock}=fixture();await engine.setSequence(sequence(),{autoplay:'first-entry'});clock.tick(25);engine.setSpeed(2);clock.tick(37);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2026');clock.tick(.5);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2027');clock.tick(20);engine.setHidden(true);clock.tick(100000);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2027');assert.equal(engine.getSnapshot().suspended,true);
 engine.setHidden(false);clock.tick(29);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2027');clock.tick(1);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2028');engine.destroy();
});
test('loop, manual previous/next, restart, speed and final-frame replay have real effects',async()=>{
 const {engine,clock}=fixture();engine.setLoop(true);await engine.setSequence(sequence('loop',2),{autoplay:'first-entry'});clock.tick(100);await flush();clock.tick(100);await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2026');assert.equal(engine.getSnapshot().playing,true);
 await engine.step(1);assert.equal(engine.getSnapshot().displayed.frameId,'2027');assert.equal(engine.getSnapshot().playing,false);await engine.step(-1);assert.equal(engine.getSnapshot().displayed.frameId,'2026');await engine.restart({play:false});assert.equal(engine.getSnapshot().playing,false);assert.throws(()=>engine.setSpeed(5),/speed/);engine.setSpeed(.5);assert.equal(engine.getSnapshot().speed,.5);
 engine.setLoop(false);engine.play();clock.tick(200);await flush();clock.tick(200);await flush();assert.equal(engine.getSnapshot().playing,false);engine.play();await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2026');engine.destroy();
});
test('a complete uncertainty tour executes every internal configuration in source order, then stops',async()=>{
 const {engine,clock,commits}=fixture();const sourceIds=['models','models','models','model-summary','scenarios','scenarios','scenario-difference','wetting','wetting','wetting','reference','drying','drying','drying','parameter-range','time','time','threshold','threshold','threshold'];const tour=sequence('uncertainty-tour',sourceIds.length,{direction:'uncertainty',type:'experimental',frames:sourceIds.map((sourceId,i)=>({id:'experiment'+i,label:sourceId+' '+i,sourceId,durationMs:10}))});
 await engine.startTour(tour);for(let i=0;i<sourceIds.length;i++){clock.tick(10);await flush();}assert.deepEqual(commits.map(c=>c.frame.sourceId),sourceIds);assert.equal(engine.getSnapshot().playing,false);assert.equal(engine.getSnapshot().tour.completed,true);assert.equal(engine.getSnapshot().tour.active,false);engine.destroy();
});
test('manual tour scrubbing pauses/exits; explicit resume restores saved tour cursor and restart returns to first configuration',async()=>{
 const {engine,clock}=fixture();const tour=sequence('tour',4,{direction:'uncertainty',type:'experimental'});await engine.startTour(tour);clock.tick(100);await flush();await engine.seek(3);assert.equal(engine.getSnapshot().tour.active,false);assert.equal(engine.getSnapshot().playing,false);assert.equal(engine.getSnapshot().tour.cursor,1);assert.equal(engine.getSnapshot().displayed.index,3);
 await engine.resumeTour();assert.equal(engine.getSnapshot().displayed.index,1);assert.equal(engine.getSnapshot().tour.active,true);assert.equal(engine.getSnapshot().playing,true);await engine.restartTour({autoplay:false});assert.equal(engine.getSnapshot().displayed.index,0);assert.equal(engine.getSnapshot().playing,false);engine.destroy();
});
test('manual seek callback can atomically hand off from global tour to source-local experiment without stale override',async()=>{
 let engine,handled=false;const f=fixture({onManualSeek(frame,index,ctx){if(ctx.tour){handled=true;engine.setSequence(sequence('source-local',2,{direction:'uncertainty',type:'experimental',frames:[{id:'local0',label:'First actual condition'},{id:'local1',label:'Second actual condition'}]}),{index:1});return true;}}});engine=f.engine;
 await engine.startTour(sequence('tour',4,{direction:'uncertainty',type:'experimental'}));await engine.seek(2);await flush();assert.equal(handled,true);assert.equal(engine.getSnapshot().sequenceId,'source-local');assert.equal(engine.getSnapshot().displayed.frameId,'local1');assert.equal(engine.getSnapshot().tour.active,false);assert.equal(engine.getSnapshot().playing,false);engine.destroy();
});
test('reduced motion suppresses automatic entry/tour, keeps manual playback and pauses on preference change',async()=>{
 const {engine}=fixture({reducedMotion:true});await engine.setSequence(sequence(),{autoplay:'first-entry'});assert.equal(engine.getSnapshot().playing,false);engine.play();assert.equal(engine.getSnapshot().playing,true);engine.setReducedMotion(true);assert.equal(engine.getSnapshot().playing,false);await engine.startTour(sequence('tour',2,{direction:'uncertainty',type:'experimental'}));assert.equal(engine.getSnapshot().playing,false);await engine.resumeTour();assert.equal(engine.getSnapshot().playing,true);engine.destroy();
});
test('upcoming frames preload/cache without commit; refresh preserves current configuration, speed, loop and playing intent',async()=>{
 const {engine,loads,commits}=fixture({preloadCount:2});await engine.setSequence(sequence('annual',5),{autoplay:'first-entry'});await flush();assert.equal(commits.length,1);assert.deepEqual(loads.map(l=>l.id),['2026','2027','2028']);assert.equal(loads[1].preload,true);engine.setSpeed(2);engine.setLoop(true);await engine.refreshCurrent();assert.equal(engine.getSnapshot().playing,true);assert.equal(engine.getSnapshot().speed,2);assert.equal(engine.getSnapshot().loop,true);assert.equal(commits.at(-1).frame.id,'2026');assert.equal(loads.filter(l=>l.id==='2026').length,1);engine.destroy();
});
test('failed frame retains last displayed configuration, stops, and explicit Play retries actual data',async()=>{
 let fail=true;const {engine}=fixture({loadFrame:f=>{if(f.id==='2027'&&fail)throw Error('Actual frame unavailable');return f.id;}});await engine.setSequence(sequence());await engine.seek(1);assert.equal(engine.getSnapshot().status,'error');assert.equal(engine.getSnapshot().displayed.frameId,'2026');assert.equal(engine.getSnapshot().requested.frameId,'2027');assert.equal(engine.getSnapshot().playing,false);fail=false;engine.play();await flush();assert.equal(engine.getSnapshot().displayed.frameId,'2027');assert.equal(engine.getSnapshot().status,'ready');engine.destroy();
});
test('new sequences and destroy abort cached loads and reject every stale commit without accumulating timers',async()=>{
 const held=deferred(),signals=[],commits=[];const {engine,clock}=fixture({loadFrame:(f,ctx)=>{signals.push(ctx.signal);return f.id==='2026'?held.promise:f.id;},commitFrame:(_,f)=>commits.push(f.id)});const old=engine.setSequence(sequence());await flush();await engine.setSequence(sequence('new',1,{frames:[{id:'new',label:'New actual frame'}]}));assert.equal(signals[0].aborted,true);held.resolve('old');await old;assert.deepEqual(commits,['new']);engine.play();engine.destroy();assert.equal(clock.pending,0);assert.equal(engine.getSnapshot().cacheEntries,0);assert.equal(engine.getSnapshot().disposed,true);
});

test('explicit tour exit stops future source advancement; first-entry tour autoplay is not repeated',async()=>{
 const {engine,clock}=fixture();const tour=sequence('tour',3,{direction:'uncertainty',type:'experimental'});await engine.startTour(tour,{autoplay:'first-entry'});assert.equal(engine.getSnapshot().playing,true);engine.exitTour();clock.tick(10000);await flush();assert.equal(engine.getSnapshot().displayed.index,0);assert.equal(engine.getSnapshot().playing,false);await engine.startTour(tour,{autoplay:'first-entry'});assert.equal(engine.getSnapshot().playing,false);engine.destroy();
});

test('mixed-source tour identifies actual chronological frames individually and requires a real loaded payload',async()=>{
 const {engine}=fixture();await engine.startTour(sequence('mixed',2,{direction:'uncertainty',type:'experimental',frames:[{id:'experiment',label:'Executed model condition'},{id:'actual-year',label:'2036 actual year',playbackType:'temporal'}]}),{autoplay:false});await engine.seek(1,{manual:false});assert.equal(engine.getSnapshot().displayed.type,'temporal');assert.equal(engine.getSnapshot().type,'experimental');engine.destroy();const empty=fixture({loadFrame:()=>undefined}).engine;await empty.setSequence(sequence());assert.equal(empty.getSnapshot().status,'error');assert.equal(empty.getSnapshot().displayed,null);assert.ok(empty.getSnapshot().error.includes('payload unavailable'));empty.destroy();
});

 test('cancelPending invalidates held loads and consumer signals without a late commit or false frame error',async()=>{
 const held=deferred(),signals=[],{engine,clock,commits}=fixture({loadFrame:(f,ctx)=>{signals.push(ctx.signal);return f.id==='2027'?held.promise:f.id;}});await engine.setSequence(sequence());const pending=engine.seek(1);await flush();engine.cancelPending('advanced-simulation');assert.equal(engine.getSnapshot().status,'suspended');assert.equal(engine.getSnapshot().displayed.frameId,'2026');assert.equal(engine.getSnapshot().lastCompleted.frameId,'2026');assert.equal(signals.at(-1).aborted,true);held.resolve('late actual data');await pending;assert.deepEqual(commits.map(c=>c.frame.id),['2026']);assert.equal(engine.getSnapshot().error,null);assert.equal(clock.pending,0);engine.destroy();
 });
 test('cancelPending never promotes a committed but unfinished render to completed/ready',async()=>{
 const held=deferred(),{engine,clock}=fixture({commitFrame:(_,f)=>f.id==='2027'?held.promise:undefined});await engine.setSequence(sequence());const pending=engine.seek(1);await flush();assert.equal(engine.getSnapshot().status,'rendering');engine.cancelPending();assert.equal(engine.getSnapshot().status,'suspended');assert.equal(engine.getSnapshot().displayed.frameId,'2027');assert.equal(engine.getSnapshot().lastCompleted.frameId,'2026');held.resolve();await pending;assert.equal(engine.getSnapshot().status,'suspended');assert.equal(engine.getSnapshot().lastCompleted.frameId,'2026');assert.equal(clock.pending,0);engine.destroy();
 });

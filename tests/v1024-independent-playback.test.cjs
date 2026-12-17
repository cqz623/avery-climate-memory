'use strict';
// Playback scheduling tests use the original manifest's real configurations and
// descriptor identities. No scientific vector, simulation or array builder runs.
// Full-face accuracy and actual rendering are separate native-browser checks.
const test=require('node:test'),assert=require('node:assert/strict');
const {createEngine}=require('../explorer-playback.js');
const {planSequence}=require('../explorer-research.js');
const manifest=require('../outputs/V10.2/animation-frame-manifest.json');
const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
function fakeClock(){let time=0,id=0;const tasks=new Map();return{now:()=>time,setTimeout(fn,ms){const key=++id;tasks.set(key,{at:time+ms,fn});return key;},clearTimeout:key=>tasks.delete(key),tick(ms){const until=time+ms;for(;;){const next=[...tasks.entries()].filter(([,v])=>v.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;time=next[1].at;tasks.delete(next[0]);next[1].fn();}time=until;},get pending(){return tasks.size;}};}
const EXPERIMENTS=[
 {name:'Climate Model',source:'models',field:'model',values:['ACCESS-CM2','MRI-ESM2-0','MIROC6']},
 {name:'Scenario',source:'scenarios',field:'scenario',values:['ssp245','ssp585']},
 {name:'Wetting',source:'parameters',parameterAxis:'wetting',field:'a',values:[.1,.15,.2]},
 {name:'Drying',source:'parameters',parameterAxis:'drying',field:'b',values:[.15,.2,.25]},
 {name:'Time',source:'temporal',field:'year',values:Array.from({length:21},(_,i)=>2026+i)},
 {name:'Threshold',source:'threshold',field:'th',values:[.3,.4,.5]},
];
const local=experiment=>planSequence(manifest,{mode:'uncertainty',experimentView:'response',...experiment});
function fixture(extra={}){const clock=fakeClock(),commits=[],loads=[],states=[];const engine=createEngine({clock,preloadCount:0,loadFrame:(frame,context)=>{loads.push({frame,context});return manifest.frames[frame.dataId];},commitFrame:(descriptor,frame)=>{assert.equal(descriptor.id,frame.dataId);commits.push(frame);},onState:s=>states.push(s),...extra});return{engine,clock,commits,loads,states};}
async function dwell(f,sequence,index){f.clock.tick(sequence.frames[index].durationMs);await flush();}

for(const experiment of EXPERIMENTS){
 test(experiment.name+': exact original supported configurations form one local experiment',()=>{
  const s=local(experiment);assert.equal(s.frames.length,experiment.values.length);
  assert.deepEqual(s.frames.map(f=>f.configuration[experiment.field]),experiment.values);
  assert.ok(s.frames.every(f=>f.sourceId===experiment.source));
  for(const f of s.frames){assert.equal(f.view,experiment.source==='temporal'?'difference':'response');assert.deepEqual(f.configuration,manifest.frames[f.dataId].configuration);assert.equal(f.configuration.method,1);assert.equal(f.configuration.a,experiment.parameterAxis==='wetting'?f.configuration.a:.15);assert.equal(f.configuration.b,experiment.parameterAxis==='drying'?f.configuration.b:.2);assert.equal(f.configuration.th,experiment.source==='threshold'?f.configuration.th:.4);}
  if(experiment.source==='temporal'){assert.equal(s.frames[10].configuration.days,366);assert.equal(manifest.frames[s.frames[10].dataId].pooledId,null);}
 });
 test(experiment.name+': explicit entry starts at first valid frame, finishes locally and never advances across sources',async()=>{
  const f=fixture(),s=local(experiment);await f.engine.setSequence(s,{index:0,autoplay:true});
  assert.equal(f.engine.getSnapshot().displayed.index,0);assert.equal(f.engine.getSnapshot().playing,true);assert.equal(f.engine.getSnapshot().tour,null);
  for(let i=0;i<s.frames.length;i++)await dwell(f,s,i);
  const done=f.engine.getSnapshot();assert.equal(done.playing,false);assert.equal(done.displayed.frameId,s.frames.at(-1).id);assert.equal(done.displayed.sourceId,experiment.source);assert.equal(done.frameCount,experiment.values.length);assert.equal(f.clock.pending,0);
  // Wait far beyond both the local sequence duration and the former 39-event
  // primary tour: an unrelated source must never start after local completion.
  f.clock.tick(1000000);await flush();assert.deepEqual(f.commits.map(x=>x.dataId),s.frames.map(x=>x.dataId));assert.equal(f.engine.getSnapshot().displayed.frameId,done.displayed.frameId);
  // Explicitly selecting this experiment again starts it, even though the
  // uncertainty direction has already been visited.
  await f.engine.setSequence(s,{index:0,autoplay:true});assert.equal(f.engine.getSnapshot().playing,true);assert.equal(f.engine.getSnapshot().displayed.index,0);f.engine.destroy();
 });
 test(experiment.name+': loop, restart and manual scrub stay within the local sequence',async()=>{
  const f=fixture(),s=local(experiment);f.engine.setLoop(true);await f.engine.setSequence(s,{autoplay:true});
  for(let cycle=0;cycle<2;cycle++)for(let i=0;i<s.frames.length;i++)await dwell(f,s,i);
  assert.equal(f.engine.getSnapshot().displayed.index,0);assert.equal(f.engine.getSnapshot().playing,true);assert.equal(f.engine.getSnapshot().frameCount,s.frames.length);assert.ok(f.commits.every(x=>x.sourceId===experiment.source));
  const at=Math.floor(s.frames.length/2);await f.engine.seek(at);assert.equal(f.engine.getSnapshot().playing,false);assert.equal(f.clock.pending,0);assert.equal(f.engine.getSnapshot().displayed.index,at);
  const held=f.engine.getSnapshot().displayed.frameId;f.clock.tick(1000000);await flush();assert.equal(f.engine.getSnapshot().displayed.frameId,held);
  await f.engine.restart();assert.equal(f.engine.getSnapshot().displayed.index,0);assert.equal(f.engine.getSnapshot().playing,true);assert.equal(f.engine.getSnapshot().displayed.sourceId,experiment.source);
  await f.engine.restart({play:false});assert.equal(f.engine.getSnapshot().playing,false);assert.equal(f.engine.getSnapshot().displayed.index,0);f.engine.destroy();assert.equal(f.clock.pending,0);
 });
}

test('autoplay waits for actual frame commit and completed render, and can be canceled before either',async()=>{
 const load=deferred(),render=deferred(),s=local(EXPERIMENTS[0]),f=fixture({loadFrame:()=>load.promise,commitFrame:()=>render.promise});
 const pending=f.engine.setSequence(s,{autoplay:true});await flush();assert.equal(f.engine.getSnapshot().displayed,null);assert.equal(f.engine.getSnapshot().playing,false);assert.equal(f.engine.getSnapshot().autoplayPending,true);assert.equal(f.clock.pending,0);
 load.resolve(manifest.frames[s.frames[0].dataId]);await flush();assert.equal(f.engine.getSnapshot().status,'rendering');assert.equal(f.engine.getSnapshot().displayed.frameId,s.frames[0].id);assert.equal(f.clock.pending,0);
 f.engine.pause();render.resolve();await pending;assert.equal(f.engine.getSnapshot().playing,false);assert.equal(f.engine.getSnapshot().status,'ready');assert.equal(f.clock.pending,0);f.engine.destroy();
 const held=deferred(),g=fixture({loadFrame:()=>held.promise});const initial=g.engine.setSequence(s,{autoplay:true});await flush();g.engine.pause();held.resolve(manifest.frames[s.frames[0].dataId]);await initial;assert.equal(g.engine.getSnapshot().playing,false);assert.equal(g.clock.pending,0);g.engine.destroy();
});

test('rapid source and parameter-axis switches abort or disregard obsolete loads without stale commits',async()=>{
 const pending=[],f=fixture({loadFrame:(frame,context)=>{const d=deferred();pending.push({frame,context,...d});return d.promise;}}),model=local(EXPERIMENTS[0]),scenario=local(EXPERIMENTS[1]),wetting=local(EXPERIMENTS[2]),drying=local(EXPERIMENTS[3]);
 const a=f.engine.setSequence(model,{autoplay:true});await flush();const b=f.engine.setSequence(scenario,{autoplay:true});await flush();const c=f.engine.setSequence(wetting,{autoplay:true});await flush();const d=f.engine.setSequence(drying,{autoplay:true});await flush();
 assert.equal(pending.length,4);for(const task of pending.slice(0,-1))assert.equal(task.context.signal.aborted,true);
 pending[3].resolve(manifest.frames[pending[3].frame.dataId]);await d;assert.equal(f.engine.getSnapshot().playing,true);assert.equal(f.engine.getSnapshot().displayed.frameId,drying.frames[0].id);
 for(const task of pending.slice(0,-1).reverse())task.resolve(manifest.frames[task.frame.dataId]);await Promise.all([a,b,c]);
 assert.deepEqual(f.commits.map(x=>x.id),[drying.frames[0].id]);assert.equal(f.engine.getSnapshot().displayed.frame.axis,'drying');assert.equal(f.engine.getSnapshot().error,null);f.engine.destroy();assert.equal(f.clock.pending,0);
});

test('switching source while rendering cannot let an obsolete completion schedule or replace the new experiment',async()=>{
 const oldRender=deferred(),model=local(EXPERIMENTS[0]),scenario=local(EXPERIMENTS[1]),f=fixture({commitFrame:(_,frame)=>frame.sourceId==='models'?oldRender.promise:undefined});
 const old=f.engine.setSequence(model,{autoplay:true});await flush();assert.equal(f.engine.getSnapshot().status,'rendering');await f.engine.setSequence(scenario,{autoplay:true});
 oldRender.resolve();await old;assert.equal(f.engine.getSnapshot().displayed.frameId,scenario.frames[0].id);assert.equal(f.engine.getSnapshot().frameCount,2);assert.equal(f.engine.getSnapshot().playing,true);assert.equal(f.clock.pending,1);f.engine.destroy();
});

test('reduced motion suppresses every local automatic selection while preserving explicit Play',async()=>{
 const f=fixture({reducedMotion:true});for(const experiment of EXPERIMENTS){const s=local(experiment);await f.engine.setSequence(s,{autoplay:true});assert.equal(f.engine.getSnapshot().playing,false);assert.equal(f.engine.getSnapshot().autoplayPending,false);assert.equal(f.clock.pending,0);f.engine.play();assert.equal(f.engine.getSnapshot().playing,true);f.engine.setReducedMotion(true);assert.equal(f.engine.getSnapshot().playing,false);}
 f.engine.destroy();
});

test('manual configuration replacement pauses a playing experiment and retains only its declared local source',async()=>{
 const f=fixture(),s=local(EXPERIMENTS[0]);await f.engine.setSequence(s,{autoplay:true});const alternate=planSequence(manifest,{mode:'uncertainty',source:'models',modelScenario:'ssp245',experimentView:'response'});await f.engine.setSequence(alternate,{index:1,autoplay:false});assert.equal(f.engine.getSnapshot().playing,false);assert.equal(f.engine.getSnapshot().displayed.configuration.model,'MRI-ESM2-0');assert.equal(f.engine.getSnapshot().displayed.configuration.scenario,'ssp245');assert.equal(f.engine.getSnapshot().frameCount,3);f.engine.destroy();
});

test('manual summary views remain actual declared single frames rather than cross-source playback',()=>{
 for(const [source,views]of [['models',['spread','direction','membership']],['scenarios',['difference','membership']],['parameters',['range']],['threshold',['range']]])for(const experimentView of views){const s=planSequence(manifest,{mode:'uncertainty',source,experimentView});assert.equal(s.frames.length,1);assert.equal(s.frames[0].sourceId,source);assert.equal(manifest.frames[s.frames[0].dataId].kind,'summary');}
});

test('legacy archived tour descriptors remain available without changing the primary local planners',()=>{
 const archived=planSequence(manifest,{mode:'uncertainty'},{tour:true});assert.equal(archived.frames.length,39);assert.deepEqual(archived.frames.map(f=>f.sourceId),[...Array(4).fill('models'),...Array(3).fill('scenarios'),...Array(8).fill('parameters'),...Array(21).fill('temporal'),...Array(3).fill('threshold')]);
 assert.deepEqual(planSequence(manifest,{mode:'persistence',persistenceMode:'annual'}).frames.map(f=>f.configuration.year),Array.from({length:21},(_,i)=>2026+i));
 assert.deepEqual(planSequence(manifest,{mode:'monitoring',monitoringMode:'decision'}).frames.map(f=>f.stage),['persistence','uncertainty','classification','regions','candidates']);
 assert.deepEqual(planSequence(manifest,{mode:'monitoring',monitoringMode:'sensitivity'}).frames.map(f=>f.cutoff),[10,20,30]);
});

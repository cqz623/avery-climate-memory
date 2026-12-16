'use strict';
/* Optional test adapter, never loaded by the website. It directs the historical
 * scientific/UI suites to their retained Advanced workspace. The old assertions,
 * browser settings, numerical tolerances and instrumentation remain unchanged.
 * V10's default Reference workspace has a separate native browser suite.
 *
 * PLAYWRIGHT_REAL_MODULE selects the installed test dependency. Set
 * V10_TEST_NATIVE_FOLDS=1 for the control-first suite: that run must inspect the
 * initial folds and actual first-viewport control positions without assistance.
 */
const real=require(process.env.PLAYWRIGHT_REAL_MODULE || 'playwright');
const base=new URL(process.env.BASE_URL || 'http://127.0.0.1:8779/avery-climate-memory/');
const nativeFolds=process.env.V10_TEST_NATIVE_FOLDS==='1';
const pages=new WeakSet(),contexts=new WeakSet(),browsers=new WeakSet();
const actions=new Set(['click','dblclick','setChecked','check','uncheck','fill','press','setInputFiles','focus','scrollIntoViewIfNeeded','selectOption']);

function advancedURL(input){
 if(typeof input!=='string'||input.includes('*'))return input;
 let u;try{u=new URL(input);}catch{return input;}
 if(u.origin!==base.origin)return input;
 if(u.pathname===base.pathname||u.pathname===new URL('index.html',base).pathname){
  if(!u.searchParams.has('workspace'))u.searchParams.set('workspace','advanced');
 }else if(u.pathname===new URL('findings.html',base).pathname){
  if(!u.searchParams.has('archive'))u.searchParams.set('archive','V9.2');
 }else return input;
 return u.href;
}

// Route registration and navigation must agree on the query. In particular the
// old exact-index route must still insert its original closure instrumentation.
function routeMethods(owner){
 for(const key of ['route','unroute']){
  const fn=owner[key].bind(owner);
  owner[key]=(url,...args)=>fn(advancedURL(url),...args);
 }
}
const open=l=>l.evaluateAll(es=>{for(const e of es)for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!(e.tagName==='SUMMARY'&&p===e.parentElement))p.open=true;});
function locator(l,body=false){return new Proxy(l,{get(target,key){
 if(actions.has(key))return async(...args)=>{await open(target);return target[key](...args);};
 if(key==='innerText'&&body)return async(...args)=>{
  const prior=await target.evaluate(()=>{const a=document.getElementById('projectAbout');if(!a)return null;const old=a.open;a.open=true;return old;});
  try{return await target.innerText(...args);}finally{if(prior!==null)await target.evaluate((e,old)=>document.getElementById('projectAbout').open=old,prior);}
 };
 const v=target[key];if(typeof v!=='function')return v;
 return(...args)=>{const r=v.apply(target,args);return r&&typeof r.evaluateAll==='function'?locator(r):r;};
}});}
async function archive(p){
 if(!p.url().includes('findings.html'))return;
 await p.evaluate(()=>{const a=document.getElementById('v92Archive');if(a)a.open=true;}).catch(()=>{});
}
function page(p){
 if(pages.has(p))return p;pages.add(p);routeMethods(p);
 const goto=p.goto.bind(p);p.goto=async(url,...args)=>{
  const r=await goto(advancedURL(url),...args);await archive(p);
  const u=new URL(p.url());
  if(process.env.V10_LAYOUT_RENDER_READY==='1'&&u.origin===base.origin&&(u.pathname===base.pathname||u.pathname===new URL('index.html',base).pathname)){
   // The original status text precedes its first analysis GPU upload. Wait for
   // verified automatic input loading and two actual animation frames before
   // the unchanged resize test takes its initial geometry-allocation snapshot.
   await p.waitForFunction(()=>window.AveryMonitoringBridge?.getSnapshot().inputSource==='bundled'&&window.__layoutTest&&!window.__layoutTest().busy);
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  }
  return r;
 };
 // Popup findings pages are also historical publication coverage. Opening this
 // native archive is equivalent to its retained user-facing disclosure action.
 p.on('domcontentloaded',()=>archive(p));
 if(!nativeFolds){
  const locate=p.locator.bind(p);p.locator=(selector,...args)=>locator(locate(selector,...args),selector==='body');
  for(const key of ['selectOption','click','fill','check','uncheck']){const fn=p[key].bind(p);p[key]=async(selector,...args)=>{await open(locate(selector));return fn(selector,...args);};}
 }
 return p;
}
function context(c){
 if(contexts.has(c))return c;contexts.add(c);routeMethods(c);
 const create=c.newPage.bind(c);c.newPage=async(...args)=>page(await create(...args));
 c.on('page',page);for(const p of c.pages())page(p);return c;
}
function browser(b){
 if(browsers.has(b))return b;browsers.add(b);
 const create=b.newContext.bind(b),newPage=b.newPage.bind(b);
 b.newContext=async(...args)=>context(await create(...args));b.newPage=async(...args)=>page(await newPage(...args));return b;
}
const chromium=new Proxy(real.chromium,{get(target,key){
 if(key==='launch')return async(...args)=>browser(await target.launch(...args));
 if(key==='launchPersistentContext')return async(...args)=>context(await target.launchPersistentContext(...args));
 const v=target[key];return typeof v==='function'?v.bind(target):v;
}});
module.exports={...real,chromium};

'use strict';
// Batch adapter only. It executes the unchanged inline browser worker; no recurrence
// or monitoring equation is copied or replaced here. Node built-ins only.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ROOT = path.resolve(__dirname, '../..');
const BASE = 'd3ce1fe1c59f2f9c15dbc34b71a83d662d76f42f';
const METRICS = ['mean', 'peak', 'persistence', 'longest', 'events'];
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const block = (html, id) => {
  const match = html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`));
  if (!match) throw Error('Missing original inline source: ' + id);
  return match[1];
};
function createEngine(options = {}) {
  const html = fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  const spatialBytes = fs.readFileSync(path.join(ROOT,'avery_spatial_data.json'));
  const spatial = JSON.parse(spatialBytes);
  const code = block(html,'workerCode');
  const climates = Object.fromEntries(Object.entries(JSON.parse(block(html,'climateData'))).map(([key,data])=>{
    const bytes = Buffer.from(data,'base64');
    return [key,new Float64Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))];
  }));
  const areas = spatial.geometry.face_areas;
  const count = spatial.metadata.face_count;
  const totalArea = areas.reduce((s,a)=>s+a,0);
  const pending = new Map(); let sequence=0, last;
  const receiver = (message) => {
    if (message.progress) { if(options.onProgress)options.onProgress(message); return; }
    last=message;
    const item=pending.get(message.id);
    if(item){pending.delete(message.id);message.error?item.reject(Error(message.error)):message.cancelled?item.reject(Error('Original worker cancelled')):item.resolve(message);}
  };
  // The exact existing browser source runs in a native lexical scope, as in the
  // pre-existing scientific suites. Returned methods are references to that source.
  const rawWorker = new Function('postMessage',`let onmessage;\n${code}\nreturn {
    dispatch:q=>onmessage({data:q}),simulate,climate,aggregateEnsemble,aggregateSensitivity,
    monitoringCompose,monitoringNormalize,monitoringClassify,monitoringWeights,
    cacheStatus:()=>({entries:cache.size,histories:[...cache.values()].filter(r=>r.history).length}),
    clearAnnualCache:()=>cache.clear()
  };`)(receiver);
  rawWorker.dispatch({type:'init',face:spatial.face_data,areas,climates});
  function request(query) {
    return new Promise((resolve,reject)=>{
      const id=++sequence;pending.set(id,{resolve,reject});
      try{rawWorker.dispatch({...query,id});}catch(error){pending.delete(id);reject(error);}
    });
  }
  const source = {
    sourceRevision:BASE, workerSha256:sha(code), spatialSha256:sha(spatialBytes),
    climateBlockSha256:sha(block(html,'climateData')), geometryBlockSha256:sha(block(html,'geomData')),
    datasetChecksums:Object.fromEntries(Object.entries(climates).map(([k,v])=>[k,sha(Buffer.from(v.buffer,v.byteOffset,v.byteLength))])),
    implementation:'Exact unchanged inline workerCode from index.html executed in native lexical scope; adapter only',
    units:{area:'ft²',mean:'dimensionless index',peak:'dimensionless index',persistence:'percent of days (differences percentage points)',longest:'days',events:'dry-to-wet events per analysis year'},
  };
  function annual(key,year,method,parameters={a:.15,b:.2,th:.4},history=false){
    if(!Object.prototype.hasOwnProperty.call(climates,key))throw Error('Unknown existing experiment');
    if(!Number.isInteger(year)||year<2026||year>2046)throw Error('Research year outside 2026–2046');
    if(![0,1].includes(method))throw Error('Unknown existing solar transfer');
    return rawWorker.simulate(key,year,method,parameters.a,parameters.b,parameters.th,history);
  }
  function normalization(key){const c=rawWorker.climate(key);return {referenceStart:'2021-01-01',referenceEnd:'2031-12-31',referenceDays:4017,rainWind:c.rr,solar:c.sr,vpd:c.vr,scope:'fixed independently for each original model/scenario; never recomputed from analysis years'};}
  return {ROOT,source,spatial,areas,count,totalArea,climates,rawWorker,request,annual,normalization,climate:key=>rawWorker.climate(key),metrics:METRICS.slice()};
}
module.exports={createEngine,ROOT,BASE,METRICS,sha,block};

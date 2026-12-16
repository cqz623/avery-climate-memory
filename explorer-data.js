/* V10.0 static reference lookup. No simulation is executed by this module. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V10ReferenceData=api;})(globalThis,function(){
 'use strict';
 const LITTLE=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
 const types={Float64:[Float64Array,8,'getFloat64'],Uint32:[Uint32Array,4,'getUint32'],Uint8:[Uint8Array,1,'getUint8'],Int8:[Int8Array,1,'getInt8']};
 let opening=null;
 function decodeBinary(buffer,fields){
  const out={};
  for(const[name,d]of Object.entries(fields)){
   const t=types[d.type];if(!t||!Number.isInteger(d.offset)||!Number.isInteger(d.length)||d.offset<0||d.length<0||d.offset+d.length*t[1]>buffer.byteLength||d.offset%t[1])throw Error('Invalid reference binary field: '+name);
   let a;
   if(LITTLE||t[1]===1)a=new t[0](buffer,d.offset,d.length);
   else{a=new t[0](d.length);const v=new DataView(buffer);for(let i=0;i<d.length;i++)a[i]=v[t[2]](d.offset+i*t[1],true);}
   for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i])&&!(d.nullable&&Number.isNaN(a[i])))throw Error('Nonfinite required reference evidence: '+name);
   out[name]=a;
  }
  return out;
 }
 function freeze(value){if(value&&typeof value==='object'&&!ArrayBuffer.isView(value)&&!Object.isFrozen(value)){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;}
 async function digest(buffer){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(b=>b.toString(16).padStart(2,'0')).join('');}
 function open(options={}){
  if(opening&&!options.retry)return opening;
  opening=(async()=>{
   const manifestURL=new URL(options.manifestURL||'outputs/V10.0/explorer-manifest.json',typeof document==='undefined'?options.baseURL:document.baseURI);
   const resolve=p=>new URL(p,manifestURL).href;
   const diagnostics={requests:[],bytes:0,chunkDownloads:0,chunkCacheEntries:0};
   async function fetchBytes(descriptor,phase){
    const start=performance.now(),r=await fetch(resolve(descriptor.path));if(!r.ok)throw Error('Reference resource unavailable: '+descriptor.path+' (HTTP '+r.status+')');
    const bytes=await r.arrayBuffer();if(descriptor.bytes!==undefined&&bytes.byteLength!==descriptor.bytes)throw Error('Reference resource size mismatch: '+descriptor.path);
    if(descriptor.sha256&&await digest(bytes)!==descriptor.sha256)throw Error('Reference resource checksum mismatch: '+descriptor.path);
    diagnostics.bytes+=bytes.byteLength;diagnostics.requests.push({path:descriptor.path,phase,bytes:bytes.byteLength,durationMs:performance.now()-start});return bytes;
   }
   const response=await fetch(manifestURL);if(!response.ok)throw Error('Reference experiment manifest is unavailable');
   const manifest=await response.json();if(manifest.schemaVersion!=='avery-v10-explorer/1.0'||manifest.faceCount!==29468)throw Error('Unsupported reference experiment or face indexing');
   const [mapBuffer,regionBuffer,planBuffer]=await Promise.all([fetchBytes(manifest.mapData,'maps'),fetchBytes(manifest.regions,'regions'),fetchBytes(manifest.plan,'plan')]);
   const maps=decodeBinary(mapBuffer,manifest.mapData.fields),regionDocument=JSON.parse(new TextDecoder().decode(regionBuffer)),regions=regionDocument.regions,plan=JSON.parse(new TextDecoder().decode(planBuffer));
   for(const [name,v]of Object.entries(maps))if(v.length!==manifest.faceCount)throw Error('Misaligned reference map: '+name);
   if(!Array.isArray(regions)||plan.protocolId!==manifest.protocolId||regionDocument.protocolId!==manifest.protocolId)throw Error('Reference plan/region provenance does not match');
   const cache=new Map(),pending=new Map();
   async function chunk(index){
    if(cache.has(index)){const entry=cache.get(index);cache.delete(index);cache.set(index,entry);return entry;}
    if(pending.has(index))return pending.get(index);
    const descriptor=manifest.faceData.chunks[index];if(!descriptor)throw Error('Reference face chunk is missing');
    const request=fetchBytes(descriptor,'face evidence').then(buffer=>{
     const fields=decodeBinary(buffer,descriptor.fields);for(const a of Object.values(fields))if(a.length!==descriptor.count)throw Error('Misaligned face evidence chunk');
     diagnostics.chunkDownloads++;cache.set(index,fields);while(cache.size>8)cache.delete(cache.keys().next().value);diagnostics.chunkCacheEntries=cache.size;return fields;
    }).finally(()=>pending.delete(index));pending.set(index,request);return request;
   }
   async function face(id){
    if(!Number.isInteger(id)||id<0||id>=manifest.faceCount)throw Error('Invalid original face ID');
    const index=Math.floor(id/manifest.faceData.chunkSize),descriptor=manifest.faceData.chunks[index];
    if(!descriptor||id<descriptor.startFace||id>=descriptor.startFace+descriptor.count)throw Error('Face index is not aligned with reference evidence');
    const values=await chunk(index),offset=id-descriptor.startFace,out={faceId:id};
    for(const[name,v]of Object.entries(maps))out[name]=v[id];
    for(const[name,v]of Object.entries(values))out[name]=Number.isNaN(v[offset])?null:v[offset];
    out.cases=manifest.faceData.cases.map(c=>({...c,referencePersistencePercent:out['case'+c.index+'_referenceP'],futurePersistencePercent:out['case'+c.index+'_futureP'],differencePP:out['case'+c.index+'_differencePP']}));
    const region=regions[out.regionIndex];if(!region||!region.faces.includes(id)||region.category!==out.monitoringCategory)throw Error('Selected face does not match its reference region');
    return freeze(out);
   }
   freeze(manifest);freeze(regions);freeze(plan);
   return Object.freeze({manifest,maps,regions,plan,face,resolve,diagnostics:()=>({...diagnostics,requests:diagnostics.requests.map(r=>({...r}))})});
  })();return opening;
 }
 return Object.freeze({open,decodeBinary});
});

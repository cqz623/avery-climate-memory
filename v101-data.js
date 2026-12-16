/* V10.1 immutable interaction evidence. No scientific simulation executes here. */
(function(root,factory){const reference=typeof module==='object'&&module.exports?require('./explorer-data.js'):root.V10ReferenceData;const api=factory(reference);if(typeof module==='object'&&module.exports)module.exports=api;else root.V101Data=api;})(globalThis,function(referenceProvider){
 'use strict';
 const LITTLE=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
 const TYPES={Float64:[Float64Array,8,'getFloat64'],Uint32:[Uint32Array,4,'getUint32'],Uint16:[Uint16Array,2,'getUint16'],Uint8:[Uint8Array,1,'getUint8'],Int8:[Int8Array,1,'getInt8']};
 let opening=null;
 function decodeBinary(buffer,fields){
  if(!(buffer instanceof ArrayBuffer)||!fields||typeof fields!=='object')throw Error('Invalid interaction binary');const out={};
  for(const[name,d]of Object.entries(fields)){const t=TYPES[d.type];if(!t||!Number.isInteger(d.offset)||!Number.isInteger(d.length)||d.offset<0||d.length<0||d.offset%t[1]||d.offset+d.length*t[1]>buffer.byteLength)throw Error('Invalid interaction field '+name);let values;
   if(LITTLE||t[1]===1)values=new t[0](buffer,d.offset,d.length);else{values=new t[0](d.length);const v=new DataView(buffer);for(let i=0;i<d.length;i++)values[i]=v[t[2]](d.offset+i*t[1],true);}
   if(!values.every(Number.isFinite))throw Error('Nonfinite interaction field '+name);out[name]=values;
  }return out;
 }
 function freeze(value){if(value&&typeof value==='object'&&!ArrayBuffer.isView(value)&&!Object.isFrozen(value)){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;}
 async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');}
 function validManifest(m){
  if(m.schemaVersion!=='avery-v101-interaction/1.0'||m.faceCount!==29468||m.configuration?.key!=='ACCESS-CM2|ssp585'||m.configuration.method!==1||m.configuration.a!==.15||m.configuration.b!==.2||m.configuration.th!==.4)throw Error('Unsupported interaction configuration or original faces');
  if(JSON.stringify(m.classification?.cutoffs)!=='[10,20,30]'||m.classification.referenceCutoff!==20||m.years?.length!==21||m.annual?.chunkSize!==512)throw Error('Unsupported sensitivity or annual coverage');
  for(let i=0;i<21;i++){const y=m.years[i],year=2026+i,days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000,scope=year<=2035?'reference':year>=2037?'future':'bridge';if(y.year!==year||y.days!==days||y.scope!==scope||y.includedInPooledWindow!==(year!==2036))throw Error('Incomplete Gregorian year coverage');}
  const chunks=m.annual.chunks;if(chunks?.length!==58)throw Error('Incomplete annual face chunks');for(let i=0;i<chunks.length;i++){const d=chunks[i];if(d.startFace!==512*i||d.count!==Math.min(512,29468-512*i))throw Error('Misaligned original face chunk');}
  return true;
 }
 function open(options={}){
  if(opening&&!options.retry)return opening;
  opening=(async()=>{
   const manifestURL=new URL(options.manifestURL||'outputs/V10.1/interaction-manifest.json',typeof document==='undefined'?options.baseURL:document.baseURI),resolve=p=>new URL(p,manifestURL).href;
   const diagnostics={requests:[],bytes:0,chunkDownloads:0,chunkCacheEntries:0};
   async function fetchBytes(d,phase){if(!d||typeof d.path!=='string'||!Number.isInteger(d.bytes)||d.bytes<0||!/^\w{64}$/.test(d.sha256))throw Error('Invalid interaction resource descriptor');const start=performance.now(),response=await fetch(resolve(d.path));if(!response.ok)throw Error('Interaction evidence unavailable: '+d.path+' (HTTP'+response.status+')');const bytes=await response.arrayBuffer();if(bytes.byteLength!==d.bytes)throw Error('Interaction evidence size mismatch: '+d.path);if(await digest(bytes)!==d.sha256)throw Error('Interaction evidence checksum mismatch: '+d.path);diagnostics.requests.push({path:d.path,phase,bytes:bytes.byteLength,durationMs:performance.now()-start});diagnostics.bytes+=bytes.byteLength;return bytes;}
   const response=await fetch(manifestURL);if(!response.ok)throw Error('Interaction manifest unavailable');const manifest=await response.json();validManifest(manifest);
   const provider=options.referenceProvider||referenceProvider;if(!provider?.open)throw Error('The original V10 reference lookup is required');
   const [reference,classBuffer,uncertaintyBuffer]=await Promise.all([options.reference||provider.open({manifestURL:resolve(manifest.referenceManifestPath),baseURL:options.baseURL}),fetchBytes(manifest.classification.data,'classification'),fetchBytes(manifest.uncertainty.data,'uncertainty')]);
   if(reference.manifest.faceCount!==29468||reference.manifest.protocolId!==manifest.source.v10ProtocolId||reference.manifest.source.rawArtifact.sha256!==manifest.source.rawArtifact.sha256)throw Error('Interaction/reference provenance mismatch');
   const classificationMaps=decodeBinary(classBuffer,manifest.classification.data.fields),additional=decodeBinary(uncertaintyBuffer,manifest.uncertainty.data.fields),uncertaintyMaps={...reference.maps,...additional};
   for(const[name,v]of Object.entries({...classificationMaps,...additional}))if(v.length!==29468)throw Error('Misaligned original map '+name);
   for(const cutoff of[10,20,30])for(let i=0;i<29468;i++){const p='cut'+cutoff,c=classificationMaps[p+'Category']?.[i],f=classificationMaps[p+'Flags']?.[i],r=classificationMaps[p+'ReferenceHighCount']?.[i],u=classificationMaps[p+'FutureHighCount']?.[i];if(!Number.isInteger(c)||c<0||c>6||!Number.isInteger(f)||f<0||f>31||!Number.isInteger(r)||r<0||r>6||!Number.isInteger(u)||u<0||u>6)throw Error('Invalid classification evidence');if(cutoff===20&&(c!==reference.maps.monitoringCategory[i]||f!==reference.maps.classificationFlags[i]))throw Error('V10 reference classification differs');}
   const cache=new Map(),pending=new Map();
   async function chunk(index){
    if(cache.has(index)){const value=cache.get(index);cache.delete(index);cache.set(index,value);return value;}if(pending.has(index))return pending.get(index);
    const descriptor=manifest.annual.chunks[index];if(!descriptor)throw Error('Annual face data unavailable');const request=fetchBytes(descriptor,'annual face evidence').then(buffer=>{const fields=decodeBinary(buffer,descriptor.fields);for(const v of Object.values(fields))if(v.length!==descriptor.count)throw Error('Misaligned annual face data');cache.set(index,fields);while(cache.size>8)cache.delete(cache.keys().next().value);diagnostics.chunkDownloads++;diagnostics.chunkCacheEntries=cache.size;return fields;}).finally(()=>pending.delete(index));pending.set(index,request);return request;
   }
   async function face(id){
    if(!Number.isInteger(id)||id<0||id>=29468)throw Error('Invalid original face ID');const index=Math.floor(id/512),d=manifest.annual.chunks[index],fields=await chunk(index),offset=id-d.startFace;
    const annualRecords=manifest.years.map(year=>{const row={...year};for(const field of['persistencePercent','meanIndex','peakIndex','wetDays','longestDays','events']){const value=fields['y'+year.year+'_'+field]?.[offset];if(!Number.isFinite(value))throw Error('Missing actual annual field '+field);row[field]=value;}
     if(row.meanIndex<0||row.meanIndex>1||row.peakIndex<0||row.peakIndex>1||row.wetDays<0||row.wetDays>row.days||row.longestDays<0||row.longestDays>row.days||row.events<0||row.events>row.days||!Number.isInteger(row.wetDays)||!Number.isInteger(row.events)||!Number.isInteger(row.longestDays)||Math.abs(row.persistencePercent-row.wetDays/row.days*100)>1e-9)throw Error('Invalid annual face statistics');return row;});
    const classifications=Object.fromEntries([10,20,30].map(cutoff=>{const p='cut'+cutoff,row={cutoff};for(const[name,field]of Object.entries({category:'Category',flags:'Flags',referenceHighCount:'ReferenceHighCount',futureHighCount:'FutureHighCount',bothHighCount:'BothHighCount',referenceMembershipMask:'ReferenceMembershipMask',futureMembershipMask:'FutureMembershipMask',changedFromReference:'ChangedFromReference',regionEligible:'RegionEligible'}))row[name]=classificationMaps[p+field][id];row.regionEligible=!!row.regionEligible;row.changedFromReference=!!row.changedFromReference;row.available=row.category!==6;return[cutoff,row];}));
    const representativeThresholdPersistence=Object.fromEntries([2026,2046].map(year=>[year,{'0.3':fields['threshold'+year+'LowPersistencePercent'][offset],'0.4':annualRecords.find(r=>r.year===year).persistencePercent,'0.5':fields['threshold'+year+'HighPersistencePercent'][offset]}]));
    return freeze({faceId:id,annualRecords,classifications,representativeThresholdPersistence});
   }
   freeze(manifest);Object.freeze(classificationMaps);Object.freeze(uncertaintyMaps);
   return Object.freeze({manifest,reference,classificationMaps,uncertaintyMaps,face,resolve,diagnostics:()=>({...diagnostics,requests:diagnostics.requests.map(r=>({...r}))})});
  })();return opening;
 }
 return Object.freeze({open,decodeBinary,validManifest});
});

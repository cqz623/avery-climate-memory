'use strict';
// Lossless result serialization only; no scientific model calculation.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function pack(values){const v=Float64Array.from(values);return {dtype:'float64-le',encoding:'base64',length:v.length,data:Buffer.from(v.buffer).toString('base64')};}
function unpack(v){if(v.dtype!=='float64-le'||v.encoding!=='base64')throw Error('Unsupported vector encoding');const b=Buffer.from(v.data,'base64');if(b.length!==v.length*8)throw Error('Invalid vector length');return new Float64Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
function writeBundle(file,metadata,vectors){const data={schemaVersion:'avery-research-face-vectors/1.0',faceCount:29468,faceIdConvention:'array index equals unchanged original face ID',metadata,vectors:Object.fromEntries(Object.entries(vectors).map(([k,v])=>[k,pack(v)]))};const bytes=zlib.gzipSync(Buffer.from(JSON.stringify(data)+'\n'),{level:9,mtime:0});fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);return {bytes:bytes.length,sha256:sha(bytes),vectors:Object.keys(vectors)};}
function readBundle(file){const data=JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));return {...data,vectors:Object.fromEntries(Object.entries(data.vectors).map(([k,v])=>[k,unpack(v)]))};}
function writeJSON(file,data){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');}
function writeCSV(file,rows,columns){fs.mkdirSync(path.dirname(file),{recursive:true});const quote=v=>{if(v===null||v===undefined)return '';const s=typeof v==='object'?JSON.stringify(v):String(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};fs.writeFileSync(file,[columns.map(quote).join(','),...rows.map(r=>columns.map(c=>quote(r[c])).join(','))].join('\n')+'\n');}
module.exports={sha,pack,unpack,writeBundle,readBundle,writeJSON,writeCSV};

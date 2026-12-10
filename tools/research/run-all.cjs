#!/usr/bin/env node
'use strict';
// Scientific research orchestration; the static website never needs this command.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const bytes=fs.readFileSync(path.join(root,'research/experiment-matrix.json'));
if(sha(bytes)!=='19717eddf3137d5381a6f2767afcdd873cf467ea63528d25fc579313dc681e86')throw Error('Sealed experiment matrix changed');
for(const entry of JSON.parse(bytes).protocolFiles)if(sha(fs.readFileSync(path.join(root,entry.path)))!==entry.sha256)throw Error('Configuration changed: '+entry.path);
for(const args of [['tools/research/run-legacy.cjs'],['tools/research/events-monitoring.cjs','--group=all']]){
 const run=cp.spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});
 if(run.status!==0)process.exit(run.status||1);
}
console.log('Scientific outputs complete. Generate publication figures with the documented Python environment, then build findings/package artifacts.');

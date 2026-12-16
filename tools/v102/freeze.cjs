#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const ROOT=path.resolve(__dirname,'../..'),OUT=path.join(ROOT,'validation/v10.2/before'),sha=(b,a='sha256')=>crypto.createHash(a).update(b).digest('hex');fs.mkdirSync(OUT,{recursive:true});
const startingMain=cp.execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
const entries=cp.execFileSync('git',['ls-tree','-r','-z',startingMain],{cwd:ROOT,maxBuffer:20*1048576}).toString().split('\0').filter(Boolean).map(s=>{const m=s.match(/^(\d+) blob ([a-f0-9]{40})\t([\s\S]+)$/);if(!m)throw Error('Unexpected baseline tree');return{mode:m[1],gitBlob:m[2],path:m[3]};});
const files=entries.map(e=>{const b=fs.readFileSync(path.join(ROOT,e.path)),blob=sha(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');if(blob!==e.gitBlob)throw Error('Starting worktree differs from merged baseline: '+e.path);return{...e,bytes:b.length,sha256:sha(b)};});
const nodeTestFiles=files.filter(f=>/^tests\/[^/]+\.test\.cjs$/.test(f.path)).map(f=>f.path).sort();
const report={schemaVersion:'avery-v10.2-before-freeze/1.0',startingMain,capturedUtc:new Date().toISOString(),trackedFiles:files.length,totalBytes:files.reduce((s,f)=>s+f.bytes,0),allWorkingFilesMatchStartingGitBlobs:true,nodeTestFiles,files};
fs.writeFileSync(path.join(OUT,'source-freeze.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({startingMain,trackedFiles:files.length,totalBytes:report.totalBytes,nodeTestFiles:nodeTestFiles.length,capturedUtc:report.capturedUtc}));

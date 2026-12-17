'use strict';
// Read-only source/media guard; writes its own new acceptance report only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),OUT=path.join(ROOT,'validation/v10.2.4'),read=p=>JSON.parse(fs.readFileSync(path.join(OUT,p))),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,p))).digest('hex');
const main=read('after/results.json'),before=read('before/results.json'),review=read('review.json'),details=read('details/results.json'),integration=read('integration.json');
assert.equal(main.passed,true);assert.equal(details.passed,true);assert.equal(integration.passed,true);assert.equal(review.passed,true);assert.equal(review.finalized,true);
const testedRuntime=Object.entries(main.sourceHashes).map(([file,testedSha256])=>({file,testedSha256,currentSha256:sha(file),passed:sha(file)===testedSha256}));
assert.equal(testedRuntime.length,13);assert.ok(testedRuntime.every(x=>x.passed));
for(const report of [details,integration])for(const[file,digest]of Object.entries(report.sourceHashes))assert.equal(digest,main.sourceHashes[file],'Supplemental evidence must use final tested runtime: '+file);
const reviewPins=review.reviewedSources.map(r=>({file:r.path,reviewedSha256:r.reviewedSha256,currentSha256:sha(r.path),passed:sha(r.path)===r.reviewedSha256}));assert.equal(reviewPins.length,12);assert.ok(reviewPins.every(x=>x.passed));
const screenshots=[...main.screenshots,...details.screenshots],videos=main.videos;
for(const row of [...screenshots,...videos]){assert.equal(sha(row.file),row.sha256,row.file);assert.equal(fs.statSync(path.join(ROOT,row.file)).size,row.bytes,row.file);}
assert.deepEqual(main.geometry,before.geometry);assert.deepEqual(main.markers.markers.map(({faceId,position})=>({faceId,position})),before.markers.markers.map(({faceId,position})=>({faceId,position})));
const report={checkedUtc:new Date().toISOString(),passed:true,baselineCommit:before.beforeCommit,testedRuntime,reviewPins,finalMainScreenshotHashesVerified:main.screenshots.length,supplementalScreenshotHashesVerified:details.screenshots.length,finalVideoHashesVerified:videos.length,advancedIntegrationPassed:integration.passed,detailsPassed:details.passed,geometryAndSixCandidateAnchorsEqualBaseline:true};
fs.writeFileSync(path.join(OUT,'source-guard.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,testedRuntime:testedRuntime.length,reviewPins:reviewPins.length,mainScreenshots:main.screenshots.length,supplementalScreenshots:details.screenshots.length,videos:videos.length}));

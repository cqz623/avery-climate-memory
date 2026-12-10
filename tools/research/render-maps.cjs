#!/usr/bin/env node
/* Optional publication-figure capture from executed face vectors. Uses the existing
 * viewer in a temporary response only; no geometry, renderer or runtime file changes. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {PNG} = require(process.env.PNG_MODULE || 'pngjs');
const root = path.resolve(__dirname, '../..');
const base = process.env.BASE_URL || 'http://127.0.0.1:8765/avery-climate-memory/';
const manifestPath = path.resolve(process.argv[2] || path.join(root, 'research/map-manifest.json'));
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const out = path.resolve(root, manifest.outputDirectory || 'research/figures/maps');
fs.mkdirSync(out, {recursive:true});
const source = fs.readFileSync(path.join(root,'index.html'),'utf8');
const ending = '\n})();\n</script>';
assert.equal(source.split(ending).length,2,'Unique original viewer closure required');
const hook = `
window.__researchFigure = {
  render(input, spec) {
    if (!data || !mesh || input.length !== data.metadata.face_count) throw Error('Unaligned face vector');
    if (input.some(value => !Number.isFinite(value))) throw Error('Non-finite published value');
    pausePlayback(); leaveTemporal(true);
    const before = {camera:camera.position.toArray(),target:controls.target.toArray()};
    configs.__researchFigure = [spec.title,spec.minimum,spec.maximum,spec.units,spec.palette];
    paint(new Float64Array(input),{key:spec.key || 'ACCESS-CM2|ssp585',year:spec.year || 2046,day:276,method:spec.method ?? 1,mode:'__researchFigure'});
    if (window.__researchMarkers) {
      scene.remove(window.__researchMarkers);
      window.__researchMarkers.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    }
    if (siteGroup) siteGroup.visible = false;
    if (selectedMark) selectedMark.visible = false;
    const group = new THREE.Group();
    for (const faceId of spec.selectedFaceIds || []) {
      if (!Number.isInteger(faceId) || faceId<0 || faceId>=input.length) throw Error('Invalid selected Face ID');
      const c = data.geometry.face_centers.slice(faceId*3,faceId*3+3);
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.9,12,8),new THREE.MeshBasicMaterial({color:'#20252A',depthTest:false}));
      marker.position.set(...displayPoint(...c)); marker.renderOrder=1000; group.add(marker);
    }
    scene.add(group);window.__researchMarkers=group;
    // Original animation loop renders the updated color attribute on the next frame.
    const samples=[];
    const owners=data.geometry.triangle_face_ids,attr=mesh.geometry.attributes.color;
    for(let j=0;j<32;j++) {
      const triangle=Math.floor(j*(owners.length-1)/31),faceId=owners[triangle];
      const expected=ramp(spec.palette,(input[faceId]-spec.minimum)/(spec.maximum-spec.minimum));
      const actual=Array.from(attr.array.slice(triangle*9,triangle*9+3));
      const target=[expected.r,expected.g,expected.b].map(Math.fround);
      if(actual.some((x,k)=>Math.abs(x-target[k])>1e-7)) throw Error('Painted face color does not match executed vector');
      samples.push({triangle,faceId,value:input[faceId],actualRGB:actual,expectedRGB:target});
    }
    const gl=renderer.getContext();
    return {faceCount:input.length,camera:camera.position.toArray(),target:controls.target.toArray(),
      cameraUnchanged:JSON.stringify(before)===JSON.stringify({camera:camera.position.toArray(),target:controls.target.toArray()}),paintedFaceSamples:samples,
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],viewport:Array.from(gl.getParameter(gl.VIEWPORT)),
      scissor:gl.isEnabled(gl.SCISSOR_TEST),selectedFaceIds:spec.selectedFaceIds || []};
  }
};
`;
function loadVector(spec) {
  if (Array.isArray(spec.values)) return spec.values;
  const file=path.resolve(root,spec.vectorFile), bytes=fs.readFileSync(file);
  if (/\.f64(?:\.gz)?$/.test(file)) {
    const data=file.endsWith('.gz')?zlib.gunzipSync(bytes):bytes;
    const decoded=new Float64Array(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
    return Array.from(decoded);
  }
  const data=JSON.parse((file.endsWith('.gz')?zlib.gunzipSync(bytes):bytes).toString('utf8'));
  let selected=data;
  if (data.vectors && Object.prototype.hasOwnProperty.call(data.vectors,spec.vectorField)) selected=data.vectors[spec.vectorField];
  else for (const key of (spec.vectorField || '').split('.').filter(Boolean)) selected=selected[key];
  if (selected?.encoding==='float64-le-base64' || (selected?.encoding==='base64' && selected?.dtype==='float64-le')) {
    const decoded=Buffer.from(selected.data,'base64');
    return Array.from(new Float64Array(decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength)));
  }
  if (!Array.isArray(selected)) throw Error('vectorField must select an array: '+spec.id);
  return selected;
}
(async()=>{
 const report={sourceCodeRevision:manifest.sourceCodeRevision,sourceIndexSha256:crypto.createHash('sha256').update(source).digest('hex'),
   generatedUtc:new Date().toISOString(),manifest:manifestPath,maps:[],errors:[]};
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:2});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.route(base, route=>route.fulfill({status:200,contentType:'text/html',body:source.replace(ending,hook+ending)}));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#faces')?.textContent==='29,468');
  await page.waitForTimeout(800);
  report.browser=await browser.version();let framing;
  for (const spec of manifest.maps) {
    assert.ok(spec.id && Number.isFinite(spec.minimum) && spec.maximum>spec.minimum && spec.palette?.length>=2);
    const values=loadVector(spec);assert.equal(values.length,29468,spec.id);
    const measurements=await page.evaluate(({values,spec})=>window.__researchFigure.render(values,spec),{values,spec});
    assert.ok(measurements.cameraUnchanged,spec.id+' changed camera');
    const current=JSON.stringify({camera:measurements.camera,target:measurements.target});
    if (!framing) framing=current; else assert.equal(current,framing,'Map camera differs from fixed publication framing');
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const file=path.join(out,spec.id+'.png');
    // At100%pagezoom Playwright's device-scale capture retains native2x pixels.
    const image=await page.screenshot({animations:'disabled',scale:'device'});
    const full=PNG.sync.read(image);
    assert.deepEqual([full.width,full.height],[2880,2000],'NativeDPR2publicationcapture dimensions');
    const crop=new PNG({width:2100,height:1700});PNG.bitblt(full,crop,0,0,2100,1700,0,0);
    const bytes=PNG.sync.write(crop);fs.writeFileSync(file,bytes);
    let ink=0;for(let i=0;i<crop.data.length;i+=4)if(Math.max(Math.abs(crop.data[i]-245),Math.abs(crop.data[i+1]-243),Math.abs(crop.data[i+2]-238))>35)ink++;
    assert.ok(ink>50000,spec.id+' actual map is blank');
    report.maps.push({id:spec.id,file:path.relative(root,file),pixels:[2100,1700],sha256:crypto.createHash('sha256').update(bytes).digest('hex'),
      vectorSha256:crypto.createHash('sha256').update(Buffer.from(new Float64Array(values).buffer)).digest('hex'),measurements,actualInkPixels:ink,
      scale:{minimum:spec.minimum,maximum:spec.maximum,units:spec.units,palette:spec.palette},experimentId:spec.experimentId,caption:spec.caption});
    console.log('Captured',spec.id);
  }
  assert.deepEqual(report.errors,[]);report.passed=true;
 } finally {await browser.close();fs.writeFileSync(path.join(out,'rendering-measurements.json'),JSON.stringify(report,null,2)+'\n');}
})().catch(error=>{console.error(error);process.exitCode=1;});

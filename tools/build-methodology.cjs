#!/usr/bin/env node
/* Optional documentation generator. The committed static site needs no build step. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'methodology', name + '.json'), 'utf8'));
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const array = value => value == null ? [] : Array.isArray(value) ? value : [value];
const text = value => typeof value === 'string' || typeof value === 'number' ? String(value) : Array.isArray(value) ? value.map(text).join('; ') : value ? Object.entries(value).map(([k,v]) => `${k}: ${text(v)}`).join('; ') : '';
const list = value => '<ul>' + array(value).map(item=>'<li>'+escape(text(item))+'</li>').join('') + '</ul>';
const anchors = (ids, prefix, names) => array(ids).map(id=>`<a href="#${prefix}${escape(id)}">${escape(names?.get(id) || id)}</a>`).join(' · ');
const formulas = read('formulas').formulas;
const implementation = read('implementation-map');
const implementations = new Map(implementation.implementations.map(i=>[i.id,i]));
const references = read('references').references;
const sources = read('data-sources').sources;
const refNames = new Map(references.map(r=>[r.id,r.id]));
function formulaDetails(f) {
  const provenance = f.provenance || {};
  const rows = array(f.variables).map(v=>`<tr><td><code>${escape(v.symbol)}</code></td><td>${escape(v.definition)}</td><td>${escape(v.unit || v.units)}</td></tr>`).join('');
  const refs = anchors(f.referenceIds,'ref-',refNames);
  const sourceLinks = array(f.implementationIds).map(id=>{
    const entry = implementations.get(id);
    if (!entry) throw Error('Missing implementation: ' + id);
    return `<a href="${escape(entry.url)}">${escape(entry.path)} · ${escape(entry.symbol)}</a>`;
  }).join('<br>');
  return `<details class="formula-details" id="formula-${escape(f.id)}"><summary><small>${escape(f.id)}</small>${escape(f.title)}</summary><pre class="formula-expression">${escape(f.expression)}</pre><div class="table-scroll"><table class="registry-table"><caption>Variables and units</caption><thead><tr><th>Symbol</th><th>Definition</th><th>Unit / status</th></tr></thead><tbody>${rows}</tbody></table></div><dl><dt>Inputs</dt><dd>${escape(text(f.inputs))}</dd><dt>Outputs and interpretation</dt><dd>${escape(text(f.outputs))}</dd><dt>Assumptions</dt><dd>${list(f.assumptions)}</dd></dl><dl class="formula-provenance"><dt>A · Literature-based method</dt><dd>${escape(text(provenance.literature))}${refs ? '<br>'+refs : ''}</dd><dt>B · Project-specific adaptation</dt><dd>${escape(text(provenance.projectAdaptation))}</dd><dt>C · Computational implementation</dt><dd>${escape(text(provenance.computationalImplementation))}<br>${sourceLinks}</dd>${array(f.unresolvedIds).length?'<dt>Source verification required</dt><dd>'+anchors(f.unresolvedIds,'unresolved-')+'</dd>':''}</dl></details>`;
}
let content = fs.readFileSync(path.join(root,'methodology/content.html'),'utf8');
const parameters = read('parameters').parameters;
content = content.replace('<div data-parameters></div>', '<details><summary>Parameter defaults, domains and units</summary><div class="table-scroll"><table><thead><tr><th>Parameter</th><th>Meaning</th><th>Default / domain</th><th>Unit / status</th></tr></thead><tbody>'+parameters.map(p=>`<tr id="parameter-${escape(p.id)}"><td><code>${escape(p.symbol || p.id)}</code></td><td>${escape(p.definition)}</td><td>${escape(text(p.default))}<br>${escape(text(p.domain))}</td><td>${escape(p.unit)}<br>${escape(p.status)}</td></tr>`).join('')+'</tbody></table></div><p>Exact source functions are linked in the <a href="methodology/parameters.json">parameter registry</a>.</p></details>');

content = content.replace(/<div data-formulas="([^"]+)"><\/div>/g, (_,sectionId)=>{
  const entries = formulas.filter(f=>f.sectionId===sectionId);
  return entries.length ? '<div class="formula-list"><h3>Exact implemented expressions · expandable details</h3>'+entries.map(formulaDetails).join('')+'</div>' : '';
});
content = content.replace('<div id="reference-list" data-registry="references"></div>', '<div id="reference-list">'+references.map(ref=>`<article class="reference-record" id="ref-${escape(ref.id)}"><span class="record-id">${escape(ref.id)}</span><h3><a href="${escape(ref.url)}">${escape(ref.title)}</a></h3><p>${escape(text(ref.authors))}${ref.year?' · '+escape(ref.year):''}${ref.publisher?' · '+escape(ref.publisher):''}</p><p class="support"><strong>Verified support:</strong> ${escape(text(ref.supports))}</p><p class="support"><strong>Does not establish:</strong> ${escape(text(ref.doesNotEstablish))}</p><p class="support">${escape(text(ref.verificationExtent))} · Checked ${escape(ref.verifiedDate || '2026-12-09')}.</p></article>`).join('')+'</div>');
content = content.replace('<div id="data-source-table" data-registry="data-sources"></div>','<div id="data-source-table">'+sources.map(source=>`<details class="source-record" id="source-${escape(source.id)}"><summary>${escape(source.title)}</summary><span class="record-id">${escape(source.id)}</span><dl>${['sourceType','provenanceStatus','coverage','variables','spatialResolution','processing','normalization','warmup'].filter(k=>source[k]!=null).map(key=>'<dt>'+escape(key.replace(/([A-Z])/g,' $1'))+'</dt><dd>'+escape(text(source[key]))+'</dd>').join('')}<dt>Repository source files</dt><dd>${array(source.localPaths).map(p=>`<a href="https://github.com/cqz623/avery-climate-memory/blob/fe5a1a5c8668db312d4b1e10f6c203716954c61a/${escape(p)}">${escape(p)}</a>`).join('<br>')}</dd><dt>Verified context</dt><dd>${anchors(source.referenceIds,'ref-')}</dd>${array(source.unresolvedIds).length?'<dt>Unresolved provenance</dt><dd>'+anchors(source.unresolvedIds,'unresolved-')+'</dd>':''}</dl></details>`).join('')+'</div>');
const unresolved = read('unresolved-sources');
const issues = unresolved.unresolvedSources || unresolved.issues || unresolved.sources;
if (!Array.isArray(issues)) throw Error('Unresolved registry needs entries');
content = content.replace('<div id="unresolved-source-list" data-registry="unresolved-sources"></div>','<div id="unresolved-source-list">'+issues.map(issue=>`<details class="source-record" id="unresolved-${escape(issue.id)}"><summary>${escape(issue.title || issue.question)}</summary><span class="record-id">${escape(issue.id)}</span>${Object.entries(issue).filter(([key])=>!['id','title','question'].includes(key)).map(([key,value])=>'<p><strong>'+escape(key.replace(/([A-Z])/g,' $1'))+':</strong> '+escape(text(value))+'</p>').join('')}</details>`).join('')+'</div>');
if (fs.existsSync(path.join(root,'methodology/verification.json'))) {
 const verification = read('verification');
 const records = verification.records || verification.verification || [];
 content = content.replace('<div id="verification-records" data-registry="verification"></div>', '<details><summary>Inspect reproducibility records</summary>'+records.map(record=>`<p><strong>${escape(record.title || record.id)}</strong><br>${escape(text(record.establishes || record.proves || record.description || ''))}<br>${array(record.evidencePaths || record.paths || record.localPaths || record.path).map(p=>`<a href="${escape(p)}">${escape(p)}</a>`).join('<br>')}</p>`).join('')+'</details>');
}
const sections = [...content.matchAll(/<section id="([^"]+)"[^>]*>\s*<p class="section-number">\d+ \/ ([^<]+)<\/p>/g)];
if(sections.length!==13)throw Error('Expected 13 sections, got '+sections.length);
const nav = sections.map((m,i)=>`<li><a href="#${escape(m[1])}"><span class="num">${String(i+1).padStart(2,'0')}</span><span>${escape(m[2])}</span></a></li>`).join('');
const html = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Avery Hall Climate Memory: documented methods, exact implemented formulas, data provenance, computational verification and scientific limitations."><title>Research Methodology | Avery Hall Climate Memory</title><link rel="stylesheet" href="methodology.css"><script src="methodology.js" defer></script></head><body><a class="skip-link" href="#methodologyDocument">Skip to methodology</a><header class="masthead"><a class="brand" href="index.html">Avery Hall · Climate Memory</a><span class="edition">Research methodology / V9.1</span><a href="index.html">Return to simulation ↗</a></header><div class="document-layout"><nav class="contents" id="methodologyNav" aria-label="Methodology sections"><h2>Research methodology</h2><ol>${nav}</ol><p class="nav-footer">Existing model. Explicit assumptions.<br>Traceable implementation.<br><a href="methodology/avery-v9.1-traceability.zip" download>Traceability package · ZIP</a></p></nav><main class="document" id="methodologyDocument"><header class="document-header"><p class="eyebrow">Tropicalizing Avery Hall · GSAPP</p><h1>Research Methodology<br>&amp; Scientific Traceability</h1><p class="intro">The methods, data and assumptions behind the interactive climate-memory platform—from supplied environmental analysis to computational monitoring recommendations.</p><div class="document-meta"><span>Version 9.1</span><span>Documentation baseline: PR #11</span><span>Reviewed 9 December 2026 · America/New_York</span></div><div class="document-actions"><a href="index.html">Open research simulation</a><a href="methodology/avery-v9.1-traceability.zip" download>Download traceability package</a><button id="printMethodology" class="print-button" type="button">Print / save PDF</button></div></header>${content}<footer class="page-footer">Avery Hall Climate Memory · V9.1<br><a href="index.html">Return to the existing interactive simulation</a></footer></main></div></body></html>\n`;
fs.writeFileSync(path.join(root,'methodology.html'),html);
console.log('Generated static methodology.html with '+formulas.length+' traceable expressions and '+references.length+' verified references.');

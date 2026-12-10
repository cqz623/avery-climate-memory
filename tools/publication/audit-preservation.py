#!/usr/bin/env python3
"""Read-only scientific/source audit for V9.3. No simulations or result regeneration."""
from pathlib import Path
import subprocess,hashlib,json,re,datetime
ROOT=Path(__file__).resolve().parents[2]
BASE='b2e123fb7c304b10b96fc7951e32d4ca862b93a4'
ALLOWED={
 'index.html','methodology.html','findings.html',
 'tests/methodology-package.test.cjs','tests/research-publication.test.cjs',
}
sha=lambda b:hashlib.sha256(b).hexdigest()
raw=subprocess.check_output(['git','ls-tree','-r','-z',BASE],cwd=ROOT)
entries=[]
for value in raw.split(b'\0'):
 if not value:continue
 meta,name=value.split(b'\t',1);mode,kind,oid=meta.decode().split()
 if kind=='blob':entries.append((name.decode(),oid))
process=subprocess.Popen(['git','cat-file','--batch'],cwd=ROOT,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
files=[];baseline_index=None
for name,oid in entries:
 process.stdin.write((oid+'\n').encode());process.stdin.flush()
 header=process.stdout.readline().decode().split();assert header[1]=='blob'
 size=int(header[2]);before=process.stdout.read(size);assert len(before)==size;assert process.stdout.read(1)==b'\n'
 current=(ROOT/name).read_bytes()if(ROOT/name).is_file()else None
 status='identical'if current==before else 'documented-presentation-or-test-change'if name in ALLOWED and current is not None else 'unexpected-change'
 files.append({'path':name,'baselineBytes':size,'currentBytes':len(current)if current is not None else None,'baselineSha256':sha(before),'currentSha256':sha(current)if current is not None else None,'status':status,'protected':name not in ALLOWED})
 if name=='index.html':baseline_index=before.decode()
process.stdin.close();process.stdout.close();process.wait()
index=(ROOT/'index.html').read_text()
def inline(html):
 return [(re.search(r'\bid=[\"\']([^\"\']+)',attrs).group(1)if re.search(r'\bid=[\"\']([^\"\']+)',attrs)else None,body)for attrs,body in re.findall(r'<script\b([^>]*)>([\s\S]*?)</script>',html)if not re.search(r'\bsrc=',attrs)]
old=inline(baseline_index);now=inline(index);components=[]
for number,(id_,body)in enumerate(old):
 candidates=[value for id2,value in now if id2==id_]if id_ else [value for _,value in now]
 matched=body in candidates
 components.append({'id':id_ or 'original-inline-script-'+str(number),'bytes':len(body.encode()),'baselineSha256':sha(body.encode()),'identical':matched})
protected_roots=('research/results/','research/figures/','data/','methodology/')
known={name for name,_ in entries};new_science=[]
for directory in protected_roots:
 for p in (ROOT/directory).rglob('*'):
  if p.is_file()and str(p.relative_to(ROOT))not in known:new_science.append(str(p.relative_to(ROOT)))
changed=[r for r in files if r['status']!='identical'];unexpected=[r['path']for r in files if r['status']=='unexpected-change']
report={'schemaVersion':'avery-publication-preservation/1.0','version':'V9.3','baselineCommit':BASE,'checkedUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'All baseline blobs are compared. The explicit allowlist permits current presentation and two archived-contract test migrations only; all scientific data, outputs, figures, registries, engines and previous validation remain protected.','baselineFileCount':len(files),'identicalFileCount':sum(r['status']=='identical'for r in files),'changedFiles':changed,'unexpectedChanges':unexpected,'allowedPresentationOrTestPaths':sorted(ALLOWED),'originalInlineScripts':components,'newScientificAssets':new_science,'archivesPreserved':all(r['status']=='identical'for r in files if r['path'].endswith('.zip')),'passed':not unexpected and all(c['identical']for c in components)and not new_science,'files':files}
out=ROOT/'validation/v9.3/preservation.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items()if k not in ['files','changedFiles','scope','allowedPresentationOrTestPaths','originalInlineScripts']},indent=2))
if not report['passed']:raise SystemExit(1)

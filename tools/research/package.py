#!/usr/bin/env python3
"""Static research package; full legacy face bundles stay separately downloadable."""
from pathlib import Path
import hashlib,json,zipfile
ROOT=Path(__file__).resolve().parents[2]
RESEARCH=ROOT/'research'
EXCLUDE={'avery-v9.2-research.zip','artifact-manifest.json'}
paths=[p.relative_to(ROOT) for p in sorted(RESEARCH.rglob('*'))if p.is_file()and p.name not in EXCLUDE]
paths += [Path(p)for p in ['findings.html','findings.css','findings.js','findings-config.js','methodology.css']]
paths += [p.relative_to(ROOT)for p in sorted((ROOT/'tools/research').rglob('*'))if p.is_file() and '__pycache__' not in str(p)]
paths += [p.relative_to(ROOT)for p in sorted((ROOT/'tests').glob('research*.cjs'))]
for name in ['all-checks-summary.json','research-semantic-review.json','VALIDATION.txt','preservation.json','scientific-execution.json','foundation-scientific-execution.json','browser-validation-summary.json','research-determinism.json','research-events-monitoring-reproduction.json','research-engine-browser-results.json','research-ensemble-browser-results.json','research-weather-browser-results.json','research-monitoring-browser-results.json','research-config-browser-results.json','safari-availability.json','webkit-availability.json']:
    p=Path('validation/v9.2')/name
    if (ROOT/p).is_file():paths.append(p)
paths=sorted(set(paths))
entries=[]
for path in paths:
    b=(ROOT/path).read_bytes();separate=str(path).startswith('research/results/legacy/vectors/')
    entries.append({'path':str(path),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'inCorePackage':not separate,'role':'separate-lossless-face-vectors'if separate else'core-research-artifact'})
manifest={'schemaVersion':'avery-research-artifact-manifest/1.0','version':'V9.2','sourceRevision':'d3ce1fe1c59f2f9c15dbc34b71a83d662d76f42f','matrixSha256':'19717eddf3137d5381a6f2767afcdd873cf467ea63528d25fc579313dc681e86','corePackage':'research/avery-v9.2-research.zip','packagePolicy':'Core includes report/configurations/summaryCSVJSON/canonicalfaceCSV/allfigures/tools/tests. 46 lossless legacy face bundles remain separate files, avoiding about90MiB of duplicated compressed exports. Original climate/geometry assets are not duplicated; obtain pinned repository checkout.','reproduction':'See research/reproduction.txt. The package is intended to accompany the original checkout; the report/figures also read independently.','files':entries}
(RESEARCH/'artifact-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
with zipfile.ZipFile(RESEARCH/'avery-v9.2-research.zip','w',zipfile.ZIP_DEFLATED)as archive:
    for path in [Path(e['path'])for e in entries if e['inCorePackage']]+[Path('research/artifact-manifest.json')]:
        info=zipfile.ZipInfo(str(path),date_time=(2026,12,10,12,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o644<<16;archive.writestr(info,(ROOT/path).read_bytes())
print('Packaged',sum(e['inCorePackage']for e in entries)+1,'files;',sum(not e['inCorePackage']for e in entries),'separate full-face bundles; ZIP', (RESEARCH/'avery-v9.2-research.zip').stat().st_size,'bytes')

#!/usr/bin/env python3
"""Optional static documentation packaging utility; not the original scientific model.
Run after node tools/build-methodology.cjs. No backend/build step is needed for hosting.
"""
from pathlib import Path
from html.parser import HTMLParser
import hashlib
import json
import zipfile

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'methodology'

class ReadableText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = 0
        self.links = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ('script', 'style', 'math', 'svg'):
            self.skip += 1
        if self.skip:
            return
        if tag in ('h1', 'h2', 'h3', 'p', 'section', 'article', 'summary', 'dt', 'pre', 'caption', 'figure'):
            self.parts.append('\n\n')
        if tag == 'li':
            self.parts.append('\n• ')
        if tag in ('td', 'th'):
            self.parts.append(' | ')
        if tag == 'tr':
            self.parts.append('\n')
        if tag == 'br':
            self.parts.append('\n')
        if tag == 'a':
            self.links.append(attrs.get('href', ''))
    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'math', 'svg'):
            self.skip -= 1
            return
        if self.skip:
            return
        if tag == 'a' and self.links:
            href = self.links.pop()
            if href.startswith('https://'):
                self.parts.append(' [' + href + ']')
        if tag in ('p', 'h1', 'h2', 'h3', 'dd', 'summary', 'figcaption', 'pre'):
            self.parts.append('\n')
    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)

parser = ReadableText()
html = (ROOT / 'methodology.html').read_text()
# Omit repeated contents/navigation; preserve the independently readable main document.
main = html[html.index('<main class="document"'):html.index('</main>')]
parser.feed(main)
raw = ''.join(parser.parts)
import re
text = re.sub(r'\n[ \t]+', '\n', raw)
text = re.sub(r'\n{3,}', '\n\n', text)
(OUT / 'methodology.txt').write_text('AVERY HALL CLIMATE MEMORY — V9.1 RESEARCH METHODOLOGY\n\nAll expandable technical details are included below.\n'+text.strip()+'\n')

# Original climate/spatial datasets are referenced by immutable source links/hashes,
# not duplicated or modified by this documentation package.
paths = [Path('methodology.html'), Path('methodology.css'), Path('methodology.js'),
         Path('tools/build-methodology.cjs'), Path('tools/package-methodology.py')]
paths += [p.relative_to(ROOT) for p in sorted(OUT.iterdir()) if p.is_file() and p.name not in ('avery-v9.1-traceability.zip', 'package-manifest.json')]
for existing in [
    'validation/v8.1/actual-2024-event-building-history-dpr2.png',
    'validation/v7.3/site-selection-roles-dpr2.png',
    'validation/v8.1/VALIDATION.txt', 'validation/v8.1/ENGINE-SCIENTIFIC-NOTES.txt',
    'validation/v7.3/VALIDATION.txt', 'validation/v6.3/VALIDATION.txt',
    'validation/v7.1/VALIDATION.txt', 'validation/v7.2/VALIDATION.txt',
    'validation/v9.1/VALIDATION.txt',
    'data/observed-weather/WEATHER-SCHEMA.txt',
    'data/observed-weather/SOURCE-INVESTIGATION.txt']:
    if (ROOT / existing).is_file():
        paths.append(Path(existing))
verification = json.loads((OUT / 'verification.json').read_text())
for record in verification['records']:
    for evidence in record['evidencePaths']:
        if (ROOT / evidence).is_file():
            paths.append(Path(evidence))
for current in [
    'tests/methodology.test.cjs', 'tests/methodology-package.test.cjs',
    'tests/methodology-browser.cjs', 'tests/methodology-download.cjs',
    'validation/v9.1/preservation.json',
    'validation/v9.1/documentation-review.json',
    'validation/v9.1/reference-discrepancies.json',
    'validation/v9.1/before-after-scene-pixel-comparison.json',
    'validation/v9.1/scientific-execution.json',
    'validation/v9.1/foundation-scientific-execution.json',
    'validation/v9.1/browser-validation-summary.json',
    'validation/v9.1/deployed-prerequisite.json',
    'validation/v9.1/safari-availability.json',
    'validation/v9.1/webkit-availability.json']:
    if (ROOT / current).is_file():
        paths.append(Path(current))
paths = sorted(set(paths))
entries = []
for path in paths:
    content = (ROOT / path).read_bytes()
    entries.append({'path':str(path),'bytes':len(content),'sha256':hashlib.sha256(content).hexdigest()})
manifest = {'schemaVersion':'avery-methodology-package/1.0','version':'V9.1',
            'baselineCommit':'fe5a1a5c8668db312d4b1e10f6c203716954c61a',
            'reviewedDate':'2026-12-09','reviewedTimezone':'America/New_York',
            'reproduce':'Obtain pinned repository sources; run node tools/build-methodology.cjs then python3 tools/package-methodology.py. Static hosting uses committed artifacts directly.',
            'scope':'Documentation, exact registries and existing evidence. Original scientific data are identified by hashes and pinned source links, not reprocessed. All expandable text is included in methodology.txt.',
            'files':entries}
(OUT / 'package-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
with zipfile.ZipFile(OUT / 'avery-v9.1-traceability.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for path in paths + [Path('methodology/package-manifest.json')]:
        # Fixed metadata makes package bytes reproducible from its declared content.
        info = zipfile.ZipInfo(str(path),date_time=(2026,12,9,12,0,0))
        info.compress_type=zipfile.ZIP_DEFLATED
        info.external_attr=0o644 << 16
        archive.writestr(info,(ROOT/path).read_bytes())
print(f'Packaged {len(paths)+1} files; methodology.txt {len((OUT/"methodology.txt").read_bytes())} bytes.')

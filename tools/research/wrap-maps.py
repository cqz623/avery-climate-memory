#!/usr/bin/env python3
"""Add standalone publication legends/captions to actual existing-viewer captures."""
from pathlib import Path
import json,hashlib,textwrap
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap,Normalize
from matplotlib.colorbar import ColorbarBase
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'research/figures/maps'
sha=lambda p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest()
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'text.color':'#282d31','figure.facecolor':'#fbfaf7','savefig.facecolor':'#fbfaf7','svg.fonttype':'none','svg.hashsalt':'avery-v9.2-maps'})
m=json.load(open(ROOT/'research/map-manifest.json'));captures=json.load(open(OUT/'rendering-measurements.json'))
assert captures['passed'] and len(captures['maps'])==len(m['maps'])
records=[]
for spec in m['maps']:
    capture=next(r for r in captures['maps']if r['id']==spec['id']);source=capture['file'];assert sha(source)==capture['sha256']
    image=plt.imread(ROOT/source);fig=plt.figure(figsize=(8,7.4));ax=fig.add_axes([.025,.20,.83,.70]);ax.imshow(image);ax.set_axis_off()
    fig.text(.035,.96,spec['title'],fontsize=13,va='top')
    bar=fig.add_axes([.88,.34,.022,.43]);ColorbarBase(bar,cmap=LinearSegmentedColormap.from_list(spec['id'],spec['palette']),norm=Normalize(spec['minimum'],spec['maximum']),orientation='vertical')
    bar.set_ylabel(spec['units'],fontsize=8,labelpad=8);bar.tick_params(labelsize=8)
    caption=spec['caption']+'\n'+spec['context']+'\nData range '+format(spec['actualDataRange']['minimum'],'.6g')+' to '+format(spec['actualDataRange']['maximum'],'.6g')+'; saturated original area '+format(spec['clipping']['belowPercent']+spec['clipping']['abovePercent'],'.4g')+'%.'
    wrapped='\n'.join('\n'.join(textwrap.wrap(line,132))for line in caption.split('\n'))
    fig.text(.035,.045,wrapped,fontsize=7,va='bottom',color='#686760')
    svg=OUT/(spec['id']+'-figure.svg');png=OUT/(spec['id']+'-figure.png')
    fig.savefig(svg,metadata={'Date':None,'Creator':'Avery V9.2 / existing renderer + Matplotlib '+matplotlib.__version__});fig.savefig(png,dpi=240,metadata={'Software':'Avery V9.2 publication map'});plt.close(fig)
    records.append({'id':spec['id'],'svg':str(svg.relative_to(ROOT)),'png':str(png.relative_to(ROOT)),'title':spec['title'],'caption':spec['caption'],'context':spec['context'],'units':spec['units'],'sourceCapture':source,'sourceCaptureSha256':sha(source),'vectorFile':spec['vectorFile'],'vectorField':spec['vectorField'],'sourceFileSha256':spec['sourceFileSha256'],'scale':{'minimum':spec['minimum'],'maximum':spec['maximum'],'palette':spec['palette']},'actualDataRange':spec['actualDataRange'],'clipping':spec['clipping'],'experimentId':spec['experimentId'],'sha256':{'svg':sha(str(svg.relative_to(ROOT))),'png':sha(str(png.relative_to(ROOT)))}})
    print('PUBLICATION MAP',spec['id'],flush=True)
(OUT/'publication-manifest.json').write_text(json.dumps({'schemaVersion':'avery-research-publication-maps/1.0','generatorSha256':sha('tools/research/wrap-maps.py'),'mapManifestSha256':sha('research/map-manifest.json'),'maps':records},indent=2,ensure_ascii=False)+'\n')

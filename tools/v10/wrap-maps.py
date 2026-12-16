#!/usr/bin/env python3
"""Publication legends and captions around actual V10 single-viewer captures."""
from pathlib import Path
import hashlib, json, textwrap
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap, Normalize
from matplotlib.colorbar import ColorbarBase
from matplotlib.patches import Patch

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'outputs/V10.0/figures'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
records=json.loads((OUT/'spatial-map-captures.json').read_text())
manifest=json.loads((ROOT/'outputs/V10.0/explorer-manifest.json').read_text())
assert records['passed'] and len(records['maps'])==4
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'text.color':'#282d31',
 'figure.facecolor':'#fbfaf7','savefig.facecolor':'#fbfaf7','svg.fonttype':'none','svg.hashsalt':'avery-v10-reference-maps'})
publication=[]
for capture in records['maps']:
    source=ROOT/capture['file'];assert sha(source)==capture['sha256']
    spec=capture['spec'];selection=capture['markers']
    fig=plt.figure(figsize=(10,8.7 if selection else 8))
    ax=fig.add_axes([.02,.31 if selection else .19,.74,.59 if selection else .70])
    image=plt.imread(source);ax.imshow(image);ax.set_axis_off()
    # Trim only empty capture margins for the publication wrapper. The full
    # native image and rendering measurements remain in the raw provenance.
    ink=np.max(np.abs(image[:,:,:3]-np.array([245,243,238])/255),axis=2)>.14
    rows,cols=np.where(ink);margin=.06*max(cols.max()-cols.min(),rows.max()-rows.min())
    ax.set_xlim(max(0,cols.min()-margin),min(image.shape[1],cols.max()+margin))
    ax.set_ylim(min(image.shape[0],rows.max()+margin),max(0,rows.min()-margin))
    fig.text(.035,.963,capture['title'],fontsize=16,va='top')
    if spec.get('categorical'):
        key=fig.add_axes([.76,.47 if selection else .37,.22,.35]);key.set_axis_off()
        handles=[Patch(facecolor=c['color'],edgecolor='none',label='\n'.join(textwrap.wrap(c['label'],24))) for c in manifest['categories']]
        key.legend(handles=handles,frameon=False,loc='upper left',fontsize=8,labelspacing=1.0,handlelength=1.1,handleheight=1.1,borderaxespad=0)
    else:
        bar=fig.add_axes([.81,.36,.022,.40]);ColorbarBase(bar,cmap=LinearSegmentedColormap.from_list(capture['id'],spec['palette']),norm=Normalize(spec['min'],spec['max']),orientation='vertical')
        bar.set_ylabel(spec['units'],fontsize=8,labelpad=9);bar.tick_params(labelsize=8)
    if selection:
        fig.text(.055,.28,'Selected candidates (original face IDs)',fontsize=8.3,va='top')
        for j,c in enumerate(capture['candidates']):
            purpose=c['monitoringPurpose'].replace(' Monitoring','')
            fig.text(.055+.47*(j//3),.25-.024*(j%3),f"{c['candidateId']}  Face {c['faceId']} · {purpose}",fontsize=8.1,va='top')
        fig.text(.055,.175,'Six candidates · one per region · all field verification pending',fontsize=7.8,va='top',color='#686760')
    context=spec.get('context','')
    clipping=capture['clipping']['belowAreaPercent']+capture['clipping']['aboveAreaPercent']
    caption=capture['caption']+'\n'+context
    if not spec.get('categorical'):
        caption+=f"\nActual data range {capture['actualRange']['min']:.6g} to {capture['actualRange']['max']:.6g}; {clipping:.4g}% of original analyzed area outside the fixed display scale."
    caption+='\nModeled, physically uncalibrated index; no measured masonry moisture or deterioration probability. Source: original viewer and immutable V10 executed face vectors.'
    wrapped='\n'.join('\n'.join(textwrap.wrap(line,145))for line in caption.split('\n'))
    fig.text(.035,.028,wrapped,fontsize=7.2,color='#686760',va='bottom',linespacing=1.35)
    svg=OUT/(capture['id']+'.svg');png=OUT/(capture['id']+'.png')
    fig.savefig(svg,metadata={'Date':None,'Creator':'Avery V10 / original native viewer + Matplotlib '+matplotlib.__version__})
    fig.savefig(png,dpi=300,metadata={'Software':'Avery V10 actual-viewer publication wrapper'})
    plt.close(fig)
    publication.append({'id':capture['id'],'title':capture['title'],'caption':capture['caption'],'context':context,
      'png':str(png.relative_to(ROOT)),'svg':str(svg.relative_to(ROOT)),'rawCapture':capture['file'],
      'rawCaptureSha256':capture['sha256'],'vectorSha256':capture['vectorSha256'],'field':spec['field'],
      'scale':{k:spec[k] for k in ['min','max','units','palette']},'actualRange':capture['actualRange'],'clipping':capture['clipping'],
      'protocolId':manifest['protocolId'],'sha256':{'png':sha(png),'svg':sha(svg)}})
    print('WRAPPED',capture['id'],flush=True)
(OUT/'spatial-publication-manifest.json').write_text(json.dumps({'schemaVersion':'avery-v10-publication-maps/1.0','generatorSha256':sha(Path(__file__)),'captureGeneratorSha256':sha(ROOT/'tools/v10/capture-maps.cjs'),'maps':publication},indent=2)+'\n')

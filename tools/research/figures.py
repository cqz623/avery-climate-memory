#!/usr/bin/env python3
"""Publication plots from executed V9.2 exports; no moisture-response calculation."""
from pathlib import Path
import json,gzip,hashlib,textwrap,datetime,sys
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'research/figures';OUT.mkdir(parents=True,exist_ok=True)
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'axes.spines.top':False,'axes.spines.right':False,'axes.edgecolor':'#c6c2b8','axes.labelcolor':'#34383c','xtick.color':'#686760','ytick.color':'#686760','text.color':'#282d31','axes.facecolor':'#fbfaf7','figure.facecolor':'#fbfaf7','savefig.facecolor':'#fbfaf7','grid.color':'#e2ded5','grid.linewidth':.6,'svg.fonttype':'none','svg.hashsalt':'avery-v9.2'})
BLUE='#3A6E94';RED='#B45A42';GREEN='#6D7A5D';GRAY='#9a978f';COLORS=[BLUE,RED,GREEN]
UNITS={'mean':'dimensionless index','peak':'dimensionless index','persistence':'% of days','longest':'days','events':'events / year'}
LABEL={'mean':'Mean index','peak':'Mean face-level annual peak','persistence':'Wetness persistence','longest':'Mean face longest wet period','events':'Mean face wetting events'}
LEGACY='research/results/legacy/summary.json';HIST='research/results/legacy/histories.json';EVENTS='research/results/events/e5-summary.json';EVENTH='research/results/events/e5-face-histories.json.gz';MON='research/results/monitoring/e6-summary.json'
def read(p):
    return json.load(gzip.open(ROOT/p,'rt') if p.endswith('.gz') else open(ROOT/p))
def sha(p):return hashlib.sha256((ROOT/p).read_bytes()).hexdigest()
def f64(v):return np.frombuffer(__import__('base64').b64decode(v['data']),dtype='<f8')
def bundle(p):
    d=read(p);return {k:f64(v)for k,v in d['vectors'].items()}
def numbers(x):
    if isinstance(x,np.ndarray):return x.tolist()
    if isinstance(x,np.generic):return x.item()
    if isinstance(x,dict):return {k:numbers(v)for k,v in x.items()}
    if isinstance(x,(list,tuple)):return [numbers(v)for v in x]
    return x
figures=[]
COMMON='α 0.15 · β 0.20 · θ 0.40 | fixed own-experiment 2021–2031 normalization | independent preceding-year warm-up'
PRIMARY='ACCESS-CM2 · SSP5-8.5 · Seasonal V2.1'
def save(fig,id,title,context,source_paths,data,caption):
    fig.suptitle(title,x=.02,ha='left',fontsize=13,fontweight='medium',y=.985)
    foot='\n'.join(textwrap.wrap(context,133))
    fig.text(.02,.02,foot,ha='left',va='bottom',fontsize=7,color='#686760')
    fig.subplots_adjust(top=.82 if fig.get_figheight()<5 else .89,bottom=.31 if fig.get_figheight()<5 else .17,hspace=.55,wspace=.55)
    svg=OUT/(id+'.svg');png=OUT/(id+'.png')
    fig.savefig(svg,metadata={'Date':None,'Creator':'Avery V9.2 / Matplotlib '+matplotlib.__version__})
    fig.savefig(png,dpi=220,metadata={'Software':'Avery V9.2 / Matplotlib '+matplotlib.__version__})
    plt.close(fig)
    figures.append({'id':id,'title':title,'svg':str(svg.relative_to(ROOT)),'png':str(png.relative_to(ROOT)),'caption':caption,'context':context,'sources':[{'path':p,'sha256':sha(p)}for p in source_paths],'plottedData':numbers(data),'sha256':{'svg':sha(str(svg.relative_to(ROOT))),'png':sha(str(png.relative_to(ROOT)))}})
    print('FIGURE',id,flush=True)

def legacy_figures(s):
    key='ACCESS-CM2|ssp585';primary=next(c for c in s['E1']['cases']if c['key']==key and c['method']==1)
    fig,axs=plt.subplots(1,2,figsize=(9,4))
    data=[]
    for ax,scenario in zip(axs,['ssp245','ssp585']):
        for color,model in zip(COLORS,['ACCESS-CM2','MRI-ESM2-0','MIROC6']):
            rows=[r for r in s['E1']['yearly']if r['key']==model+'|'+scenario and r['method']==1]
            x=[r['year']for r in rows];y=[r['persistence']for r in rows]
            ax.plot(x,y,color=color,lw=1.4,label=model,marker='.',ms=3);data.append({'key':model+'|'+scenario,'years':x,'persistence':y})
        ax.axvspan(2026,2035,color=BLUE,alpha=.05);ax.axvspan(2037,2046,color=RED,alpha=.05)
        ax.set(title=scenario.upper(),xlabel='Target year',ylabel='Area-weighted persistence (% days)');ax.set_xticks([2026,2031,2036,2041,2046]);ax.grid(axis='y');ax.legend(fontsize=7)
    lo=min(min(d['persistence'])for d in data);hi=max(max(d['persistence'])for d in data)
    for ax in axs:ax.set_ylim(max(0,np.floor(lo/5)*5),np.ceil(hi/5)*5)
    save(fig,'E1-annual-trajectory','E1 | Annual realizations and matched ten-year windows','All three models / two scenarios · Seasonal V2.1 · 2026–2046 | '+COMMON,[LEGACY],data,'Each point is an executed independent annual run. Shaded periods are 2026–2035 and 2037–2046. Realization variability is not a calibrated trend estimate.')
    fig,axs=plt.subplots(1,5,figsize=(10,4));data={}
    for ax,metric in zip(axs,['mean','peak','persistence','longest','events']):
        r=primary['metrics'][metric]['period'];vals=[r['referenceMean'],r['comparisonMean']];data[metric]=vals
        ax.bar([0,1],vals,color=[BLUE,RED],width=.6);ax.set_xticks([0,1],['2026–35','2037–46'],rotation=35,ha='right');ax.set_ylabel('Index (0–1)' if metric in ['mean','peak'] else UNITS[metric],fontsize=8);ax.set_title({'mean':'Mean\nindex','peak':'Mean face\nannual peak','persistence':'Wetness\npersistence','longest':'Mean longest\nwet period','events':'Mean wetting\nevents'}[metric],fontsize=8);ax.grid(axis='y',alpha=.6)
        for x,v in enumerate(vals):ax.annotate(f'{v:.3f}'if metric in ['mean','peak']else f'{v:.2f}',(x,v),xytext=(0,4),textcoords='offset points',ha='center',fontsize=7)
        ax.margins(y=.22)
    save(fig,'E1-primary-metrics','E1 | Five original-area weighted period metrics',PRIMARY+' · 2026–2035 → 2037–2046 | '+COMMON,[LEGACY],data,'Period values equally average annual face metrics. “Peak” is the mean of face-level annual maxima; it is not the peak building daily mean.')
    fig,axs=plt.subplots(1,2,figsize=(9,4));data={}
    for ax,metric,label in zip(axs,['mean','persistence'],['Mean-index change (index)','Persistence change (percentage points)']):
        d=primary['distribution'][metric];edge=np.array(d['edges']);ax.bar((edge[:-1]+edge[1:])/2,d['areaPercent'],width=np.diff(edge)*.94,color=BLUE);ax.axvline(0,color=GRAY,lw=.8);ax.set(xlabel=label,ylabel='Original analyzed area (%)');ax.grid(axis='y');data[metric]=d
    save(fig,'E1-area-distribution','E1 | Distribution of face-level period changes',PRIMARY+' · 2037–2046 minus 2026–2035 | '+COMMON,[LEGACY],data,'Bars weight original face areas. Counts are exported separately. Fixed edge bins include explicitly reported under/overflow; they are not fitted distributions.')
    t=primary['dailyTransition'];a=np.array(t['areaPercent']);fig,ax=plt.subplots(figsize=(5.8,4.3));im=ax.imshow(a,cmap='Blues',vmin=0,vmax=100)
    for i in range(2):
        for j in range(2):ax.text(j,i,f"{a[i,j]:.2f}% area\n{t['count'][i][j]:,} faces",ha='center',va='center',color='white'if a[i,j]>55 else '#22252a',fontsize=10)
    ax.set_xticks([0,1],['Dry < 0.40','Wet ≥ 0.40']);ax.set_yticks([0,1],['Dry < 0.40','Wet ≥ 0.40']);ax.set(xlabel='2046-10-03',ylabel='2026-10-03');fig.colorbar(im,ax=ax,label='Total original area (%)')
    save(fig,'E1-daily-transition','E1 | Single-date wet / dry transition',PRIMARY+' · October 3, 2026 → 2046 | '+COMMON,[LEGACY],t,'This is a single-date binary transition, not an annual wetness-category matrix. Float32 values within ±1e−7 of threshold are excluded; ambiguous area is '+str(t['ambiguousPercent'])+'%.')
    fig,axs=plt.subplots(1,2,figsize=(9,4));data={}
    for ax,metric in zip(axs,['mean','persistence']):
        d=primary['orientationChanges'][metric];groups=list(d);values=[d[g]['mean']for g in groups];ax.bar(groups,values,color=[RED if v>0 else BLUE for v in values]);ax.axhline(0,color=GRAY,lw=.8);ax.set(xlabel='Supplied orientation group',ylabel='Index change'if metric=='mean'else'Persistence change (pp)');ax.grid(axis='y');data[metric]=d
    save(fig,'E1-orientation-change','E1 | Orientation-group differences in period response',PRIMARY+' · 2037–2046 minus 2026–2035 | '+COMMON,[LEGACY],data,'Each group uses its own original-area denominator. Original group IDs are retained; no unsupported cardinal direction or material interpretation is assigned.')
    fig,axs=plt.subplots(1,2,figsize=(9,4));data=[];models=['ACCESS-CM2','MRI-ESM2-0','MIROC6'];x=np.arange(3)
    for ax,metric in zip(axs,['mean','persistence']):
        for offset,sc,color in [(-.18,'ssp245',BLUE),(.18,'ssp585',RED)]:
            vals=[next(c for c in s['E1']['cases']if c['key']==m+'|'+sc and c['method']==1)['metrics'][metric]['period']['signedMean']for m in models];ax.bar(x+offset,vals,width=.34,label=sc.upper(),color=color);data.append({'metric':metric,'scenario':sc,'models':models,'values':vals})
        ax.set_xticks(x,models,rotation=20,ha='right');ax.set_ylabel('Mean-index change'if metric=='mean'else'Persistence change (pp)');ax.axhline(0,color=GRAY,lw=.8);ax.legend(fontsize=7);ax.grid(axis='y')
    save(fig,'E2-model-change','E2 | Model changes remain separated by scenario','Three models · Seasonal V2.1 · 2037–2046 minus 2026–2035 | '+COMMON,[LEGACY],data,'Scenario pairs are not six independent ensemble members. Cross-experiment differences compare indices with their own fixed reference climates.')
    fig,ax=plt.subplots(figsize=(7.8,4));data=[];bottom=np.zeros(2)
    cases=[next(c for c in s['E2']['cases']if c['scenario']==sc and c['method']==1)for sc in ['ssp245','ssp585']]
    for field,label,color in [('allDecreasePercent','All 3 decrease',BLUE),('allIncreasePercent','All 3 increase',RED),('allUnchangedPercent','All 3 unchanged',GRAY),('mixedPercent','Mixed direction','#d4c7ad')]:
        vals=[c['metrics']['persistence']['agreement'][field]for c in cases];ax.bar([0,1],vals,bottom=bottom,color=color,label=label,width=.5);bottom+=vals;data.append({'category':field,'values':vals})
    ax.set_xticks([0,1],['SSP2-4.5','SSP5-8.5']);ax.set(ylabel='Original analyzed area (%)',ylim=(0,100));ax.legend(loc='upper center',bbox_to_anchor=(.5,-.13),ncol=2,fontsize=8)
    save(fig,'E2-direction-agreement','E2 | Spatial directional agreement of three models','Persistence change · Seasonal V2.1 · 2037–2046 minus 2026–2035 | '+COMMON,[LEGACY],data,'Agreement areas form a disjoint partition. “All unchanged” includes structural zero-WDR response. Model agreement is not a calibrated probability.')
    histories=read(HIST)['records'];pair=[next(h for h in histories if h['key']==key and h['year']==2046 and h['method']==m)for m in [0,1]];dates=[datetime.date.fromisoformat(d['date'])for d in pair[0]['dailyAreaWeightedMean']]
    fig,ax=plt.subplots(figsize=(9,4));data=[]
    for h,color in zip(pair,[BLUE,RED]):
        y=[d['mean']for d in h['dailyAreaWeightedMean']];ax.plot(dates,y,color=color,lw=1.2,label='Annual V1'if h['method']==0 else'Seasonal V2.1');data.append({'method':h['method'],'dates':[str(d)for d in dates],'mean':y})
    ax.set(ylabel='Area-weighted daily index',ylim=(0,1));ax.xaxis.set_major_locator(mdates.MonthLocator(interval=2));ax.xaxis.set_major_formatter(mdates.DateFormatter('%b'));ax.legend();ax.grid(axis='y')
    save(fig,'E3-building-history','E3 | Identical forcing, different solar transfer','ACCESS-CM2 · SSP5-8.5 · 2046 · Annual V1 versus Seasonal V2.1 | '+COMMON,[HIST],data,'Daily building means are aggregated from the existing Float32 cache. A threshold on this mean would not represent the area of individually wet faces.')
    reps=s['representatives'];fig,axs=plt.subplots(4,2,figsize=(9,10),sharex=True,sharey=True);data=[]
    for ax,rep in zip(axs.flat,reps):
        face=str(rep['faceId'])
        for h,color in zip(pair,[BLUE,RED]):ax.plot(dates,h['selectedFaces'][face],color=color,lw=.85)
        if not any(pair[0]['selectedFaces'][face]) and not any(pair[1]['selectedFaces'][face]):ax.text(.04,.12,'Zero WDR · index = 0 in both transfers',transform=ax.transAxes,fontsize=7,color='#686760')
        ax.axhline(.4,color=GRAY,lw=.6,ls=':');ax.set(title='G'+str(rep.get('orientation',rep.get('orientationGroup','?')))+' · Face '+face,ylim=(0,1));ax.xaxis.set_major_locator(mdates.MonthLocator(interval=3));ax.xaxis.set_major_formatter(mdates.DateFormatter('%b'));ax.grid(axis='y');data.append({'faceId':rep['faceId'],'annual':pair[0]['selectedFaces'][face],'seasonal':pair[1]['selectedFaces'][face]})
    for ax in axs[:,0]:ax.set_ylabel('Modeled index')
    axs[0,0].plot([],[],color=BLUE,label='Annual');axs[0,0].plot([],[],color=RED,label='Seasonal');axs[0,0].legend(fontsize=7,loc='upper right')
    save(fig,'E3-representative-histories','E3 | Representatives selected before response interpretation','ACCESS-CM2 · SSP5-8.5 · 2046 · dashed horizontal = threshold 0.40 | '+COMMON,[HIST,LEGACY],data,'One face nearest the original-area median among positive-WDR faces per supplied orientation, with lowest-ID ties; all-zero orientations use their lowest original ID. These are computational representatives, not material measurements.')
    fig,ax=plt.subplots(figsize=(8,4));seasons=['winter','spring','summer','autumn'];x=np.arange(4);data=[]
    for h,off,col in zip(pair,[-.17,.17],[BLUE,RED]):
        vals=[h['seasonalStatistics'][q]['mean']for q in seasons];ax.bar(x+off,vals,width=.32,color=col,label='Annual'if h['method']==0 else'Seasonal');data.append({'method':h['method'],'seasons':seasons,'values':vals})
    ax.set_xticks(x,seasons);ax.set_ylabel('Mean daily building index');ax.legend();ax.grid(axis='y')
    save(fig,'E3-seasonal-statistics','E3 | Seasonal means from actual daily trajectories','ACCESS-CM2 · SSP5-8.5 · 2046 · northern-hemisphere calendar seasons | '+COMMON,[HIST],data,'Seasonal daily means are summaries of the original cached trajectory, distinct from independently computed annual wetness classifications.')
    p=next(c for c in s['E4']['cases']if c['key']==key and c['year']==2046 and c['method']==1);fig,axs=plt.subplots(1,2,figsize=(9,4));data={}
    for ax,metric in zip(axs,['mean','persistence']):
        z=np.array([[next(r[metric]for r in p['factorial'][:9]if r['a']==a and r['b']==b)for b in [.15,.20,.25]]for a in [.10,.15,.20]]);im=ax.imshow(z,cmap='Blues',aspect='auto');fig.colorbar(im,ax=ax,label=UNITS[metric]);ax.set_xticks([0,1,2],['0.15','0.20','0.25']);ax.set_yticks([0,1,2],['0.10','0.15','0.20']);ax.set(xlabel='Drying coefficient β',ylabel='Wetting coefficient α',title=LABEL[metric]);data[metric]=z
        for i in range(3):
            for j in range(3):ax.text(j,i,f'{z[i,j]:.3f}'if metric=='mean'else f'{z[i,j]:.2f}',ha='center',va='center',color='white'if z[i,j]>(z.min()+z.max())/2 else'#22252a',fontsize=8)
    save(fig,'E4-factorial-response','E4 | Existing nine-cell parameter response',PRIMARY+' · 2046 · threshold 0.40 | fixed 2021–2031 normalization / preceding-year warm-up',[LEGACY],data,'Ranges are computational experiment assumptions, not material-property bounds or calibrated parameter uncertainty.')
    fig,axs=plt.subplots(1,2,figsize=(9,4));data=[]
    for ax,metric in zip(axs,['mean','persistence']):
        for year,col in [(2026,BLUE),(2046,RED)]:
            c=next(c for c in s['E4']['cases']if c['key']==key and c['year']==year and c['method']==1);rows=c['ranking'][metric]['comparisons'];vals=[r['jaccard']for r in rows];ax.plot(range(9),vals,marker='o',ms=3,color=col,label=str(year));data.append({'metric':metric,'year':year,'jaccard':vals})
        ax.set(ylim=(0,1.05),ylabel='Original-area Jaccard',title=LABEL[metric]);ax.set_xticks(range(9),[f'{r["a"]:.2f}/{r["b"]:.2f}'for r in p['factorial'][:9]],rotation=60,ha='right',fontsize=7);ax.set_xlabel('α / β configuration');ax.legend();ax.grid(axis='y')
    save(fig,'E4-ranking-robustness','E4 | Stability of the nominal highest 10% area',PRIMARY+' · target years 2026 / 2046 · baseline α0.15 / β0.20 / θ0.40 | fixed own 2021–2031 reference / prior-year warm-up',[LEGACY],data,'Exact ties remain together in the existing original-area classifier. This is metric-ranking overlap, not parameter-dependent monitoring selection.')

def event_figures():
    s=read(EVENTS);h=read(EVENTH);dates=[datetime.date.fromisoformat(d)for d in h['dates']];weather=read('data/observed-weather/nasa-power-avery-2023-2024.json');rows=[r for r in weather['records']if r['date'].startswith('2024')];rain=[r['precipitation_mm']for r in rows]
    fig,axs=plt.subplots(2,2,figsize=(9,7));data=[]
    pair=[next(r for r in h['runs']if r['experimentId']==id)for id in ['E5-HIST-2024-ANNUAL-REF2023','E5-HIST-2024-SEASONAL-REF2023']]
    for ax,event in zip(axs.flat,s['events']):
        lo=max(0,event['startIndex']-7);hi=min(365,event['endIndex']+7);ds=dates[lo:hi+1];twin=ax.twinx();twin.bar(ds,rain[lo:hi+1],color='#d1dce3',width=.8,zorder=0);twin.set(ylim=(0,80),ylabel='Rain (mm/day)');twin.tick_params(labelsize=7);ax.set_zorder(twin.get_zorder()+1);ax.patch.set_visible(False)
        for run,col in zip(pair,[BLUE,RED]):ax.plot(ds,run['buildingDaily'][lo:hi+1],color=col,lw=1.3,label='Annual'if run['method']==0 else'Seasonal')
        ax.axvspan(dates[event['startIndex']],dates[event['endIndex']]+datetime.timedelta(days=.5),color='#d7cbb4',alpha=.25);ax.set(title=event['eventId'].replace('-',' '),ylim=(0,1),ylabel='Building mean index');ax.xaxis.set_major_locator(mdates.AutoDateLocator(minticks=3,maxticks=5));ax.xaxis.set_major_formatter(mdates.DateFormatter('%b %d'));ax.tick_params(axis='x',rotation=25,labelsize=7);ax.grid(axis='y');data.append({'event':event,'dates':[str(d)for d in ds],'rain':rain[lo:hi+1],'annual':pair[0]['buildingDaily'][lo:hi+1],'seasonal':pair[1]['buildingDaily'][lo:hi+1]})
    axs[0,0].legend(fontsize=7)
    save(fig,'E5-event-trajectories','E5 | Modeled response to forcing-selected historical events','NASA POWER gridded reanalysis + satellite/model solar · UTC 2024 · fixed 2023 profile · 2023 warm-up · α0.15 / β0.20 / θ0.40',[EVENTS,EVENTH,'data/observed-weather/nasa-power-avery-2023-2024.json'],data,'Rain bars are gridded weather estimates. Lines are modeled building means. Shading marks the selected event. Max-day and max-three-day events overlap; following weather is not controlled dry-down.')
    fig,ax=plt.subplots(figsize=(9,4));data=[]
    for run in h['runs']:
        col=BLUE if run['method']==0 else RED;decade='REF2014-2023'in run['experimentId'];label=('Annual'if run['method']==0 else'Seasonal')+' / '+('2014–23 reference'if decade else'2023 reference');ax.plot(dates,run['buildingDaily'],color=col,ls='--'if decade else'-',lw=1,label=label);data.append({'experimentId':run['experimentId'],'values':run['buildingDaily']})
    ax.set(ylabel='Area-weighted daily index',ylim=(0,1));ax.xaxis.set_major_locator(mdates.MonthLocator(interval=2));ax.xaxis.set_major_formatter(mdates.DateFormatter('%b'));ax.legend(fontsize=7,ncol=2);ax.grid(axis='y')
    save(fig,'E5-reference-sensitivity','E5 | Explicit reference-profile sensitivity','Identical NASA POWER 2024 forcing / 2023 warm-up · two existing frozen profiles · α0.15 / β0.20 / θ0.40',[EVENTS,EVENTH],data,'Changing the frozen reference changes scaling. Neither curve is claimed to be more physically accurate; within each transfer comparison the reference stays fixed.')

def monitoring_figures():
    s=read(MON);primary=next(x for x in s['sources']if x['sourceId']==s['recommendedPlanRule']['sourceId']);fig,axs=plt.subplots(1,2,figsize=(9,4));data=[]
    for method,color in zip(['A','B','C','D'],[BLUE,RED,GREEN,'#8a708e']):
        plans=[next(p for p in b['plans']if p['method']==method)for b in primary['budgets']];budgets=[p['budget']for p in plans];distance=[p['coverage']['areaWeightedMeanNearestSiteDistanceFt']for p in plans];coverage=[p['coverage']['areaWithinProximityPercent']for p in plans];axs[0].plot(budgets,distance,marker='o',color=color,label=method);axs[1].plot(budgets,coverage,marker='o',color=color,label=method);data.append({'method':method,'budgets':budgets,'distance':distance,'proximityAreaPercent':coverage})
    for ax in axs:ax.set_xlabel('Requested site budget');ax.set_xticks([4,6,8,12]);ax.grid(axis='y');ax.legend(title='Method',fontsize=7)
    axs[0].set_ylabel('Original-area mean nearest-site distance (ft)');axs[1].set_ylabel('Area within 3% diagonal of sites (%)')
    save(fig,'E6-budget-comparison','E6 | Same budgets and hard spatial constraints','SSP5-8.5 · Seasonal · representative ACCESS-CM2 / 2046 · periods 2026–35 / 2037–46 · Balanced | '+COMMON,[MON],data,'Three-dimensional supplied-center proximity is a computational coverage descriptor, not physical measurement coverage or installation feasibility.')
    b=next(b for b in primary['budgets']if b['budget']==6);z=np.array([[v['faceSetJaccard']for v in row['comparisons']]for row in b['overlap']]);fig,ax=plt.subplots(figsize=(5.8,4.4));im=ax.imshow(z,cmap='Blues',vmin=0,vmax=1);ax.set_xticks(range(4),['A','B','C','D']);ax.set_yticks(range(4),['A','B','C','D']);ax.set(xlabel='Selection method',ylabel='Selection method');fig.colorbar(im,ax=ax,label='Exact selected-face Jaccard')
    for i in range(4):
        for j in range(4):ax.text(j,i,f'{z[i,j]:.2f}',ha='center',va='center',color='white'if z[i,j]>.55 else'#22252a')
    save(fig,'E6-strategy-overlap','E6 | Overlap of selected analysis-face IDs','ACCESS-CM2 · SSP5-8.5 · Seasonal · representative2046 · periods2026–35 /2037–46 · budget6 · Balanced | '+COMMON,[MON],{'methods':['A','B','C','D'],'jaccard':z},'This is selected-face set intersection/union, distinct from whole-building priority-class area overlap. Coincidence does not imply measurement confidence.')
    controlled_path='research/results/monitoring/e6-controlled-stability.json';controlled=read(controlled_path)
    fig,axs=plt.subplots(1,3,figsize=(9.5,4.5));data=[]
    for ax,axis,label in zip(axs,['scenario','solarMethod','representativeYear'],['Scenario','Solar transfer','Representative year']):
        for method,color in zip(['A','B','C','D'],[BLUE,RED,GREEN,'#8a708e']):
            rows=sorted([r for r in controlled['summary']if r['selectionMethod']==method and r['comparisonAxis']==axis],key=lambda r:r['budget']);x=[r['budget']for r in rows];y=[r['meanFaceSetJaccard']for r in rows];ax.plot(x,y,marker='o',ms=3,color=color,label=method);data.append({'axis':axis,'method':method,'budget':x,'meanJaccard':y})
        ax.set(ylim=(0,1.04),xlabel='Site budget',title=label);ax.set_xticks([4,6,8,12]);ax.grid(axis='y')
    axs[0].set_ylabel('Mean exact selected-face Jaccard');axs[-1].legend(title='Method',fontsize=7)
    save(fig,'E6-configuration-stability','E6 | Change one source factor at a time','SSP2-4.5 ↔ SSP5-8.5 / Annual ↔ Seasonal / representative 2026 ↔ 2046 · 4 matched pairs per factor · periods2026–35 /2037–46 held equal · Balanced | '+COMMON,[controlled_path],data,'Each pair differs in exactly one of scenario, solar transfer or representative year. These are designed comparisons, not independent observations. Parameter-response robustness is exported separately without inventing nonbaseline reselection.')

s=read(LEGACY)
legacy_figures(s)
event_figures()
monitoring_figures()
manifest={'schemaVersion':'avery-research-publication-figures/1.0','version':'V9.2','matrixSha256':'19717eddf3137d5381a6f2767afcdd873cf467ea63528d25fc579313dc681e86','generatorSha256':sha('tools/research/figures.py'),'environment':{'python':sys.version.split()[0],'matplotlib':matplotlib.__version__,'numpy':np.__version__},'figures':figures,'policy':'Publication plots only from executed full-precision exports. Plotted arrays and source hashes are recorded; no recurrence or placeholder scientific data.'}
(OUT/'chart-manifest.json').write_text(json.dumps(numbers(manifest),indent=2,ensure_ascii=False)+'\n')
print('COMPLETE',len(figures),'publication charts')

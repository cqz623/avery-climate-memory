#!/usr/bin/env python3
"""V10 statistical publication figures from frozen outputs; no simulation calls.

Run with the existing research Python environment. The exact plotted numbers,
input hashes, labels, checks, and output hashes are retained in the manifest.
"""
from pathlib import Path
import datetime as dt
import gzip
import hashlib
import json
import os
import textwrap

os.environ.setdefault('MPLCONFIGDIR', '/tmp/avery-v10-matplotlib')
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'outputs/V10.0/figures'
SUMMARY = 'outputs/V10.0/experiment-summary.json'
CONFIG = 'outputs/V10.0/experiment-configurations.json'
RULES = 'outputs/V10.0/classification-rules.json'
RAW = 'outputs/V10.0/reference-inputs.json.gz'
HISTORY = 'research/results/legacy/histories.json'
BLUE, RED, GREEN, GRAY = '#3A6E94', '#B45A42', '#66765C', '#96938C'
PAPER, INK, MUTED = '#FBFAF7', '#282D31', '#686760'
MODELS = ['ACCESS-CM2', 'MRI-ESM2-0', 'MIROC6']
SCENARIOS = ['ssp245', 'ssp585']
SCENARIO_LABEL = {'ssp245': 'SSP2-4.5', 'ssp585': 'SSP5-8.5'}
COMMON = ('Seasonal V2.1 | α 0.15, β 0.20, θ 0.40 unless varied | '
          'fixed own-experiment 2021–2031 normalization | original areas: 46,502.7031 ft²')
PERIODS = 'Reference 2026–2035; future 2037–2046 (3,652 valid days each)'
plt.rcParams.update({
    'font.family': 'DejaVu Sans', 'font.size': 9,
    'axes.spines.top': False, 'axes.spines.right': False,
    'axes.edgecolor': '#C6C2B8', 'axes.labelcolor': INK,
    'xtick.color': MUTED, 'ytick.color': MUTED, 'text.color': INK,
    'axes.facecolor': PAPER, 'figure.facecolor': PAPER,
    'savefig.facecolor': PAPER, 'grid.color': '#E2DED5',
    'grid.linewidth': .6, 'svg.fonttype': 'none',
    'svg.hashsalt': 'avery-v10-monitoring-robustness-1',
})


def read(path):
    with (gzip.open(ROOT / path, 'rt') if path.endswith('.gz') else open(ROOT / path)) as f:
        return json.load(f)


def sha(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()


def normalized(value):
    if isinstance(value, np.ndarray):
        return value.tolist()
    if isinstance(value, np.generic):
        return value.item()
    if isinstance(value, dict):
        return {key: normalized(val) for key, val in value.items()}
    if isinstance(value, (tuple, list)):
        return [normalized(val) for val in value]
    return value


def data_hash(value):
    return hashlib.sha256(json.dumps(normalized(value), sort_keys=True, separators=(',', ':'),
                                     ensure_ascii=False, allow_nan=False).encode()).hexdigest()


def short_case(case):
    return case['model'] + ' · ' + SCENARIO_LABEL[case['scenario']]


FIGURES = []


def save(fig, figure_id, number, title, subtitle, context, sources, configurations, data, caption, limits):
    fig.text(.04, .975, f'{number:02d}  /  {title}', ha='left', va='top', fontsize=15)
    fig.text(.04, .929, subtitle, ha='left', va='top', fontsize=9, color=MUTED)
    foot = context + '\n' + '\n'.join(textwrap.wrap(limits, 170))
    fig.text(.04, .025, foot, ha='left', va='bottom', fontsize=7.1, color=MUTED, linespacing=1.55)
    svg, png = OUT / (figure_id + '.svg'), OUT / (figure_id + '.png')
    fig.savefig(svg, metadata={'Date': None, 'Creator': 'Avery V10 / Matplotlib ' + matplotlib.__version__})
    fig.savefig(png, dpi=300, metadata={'Software': 'Avery V10 / Matplotlib ' + matplotlib.__version__})
    width, height = [round(v * 300) for v in fig.get_size_inches()]
    plt.close(fig)
    entry = {
        'id': figure_id, 'number': number, 'title': title, 'subtitle': subtitle,
        'context': context, 'caption': caption, 'limitations': limits,
        'configurationIds': configurations,
        'sources': [{'path': path, 'sha256': sha(path)} for path in sources],
        'plottedDataSha256': data_hash(data), 'plottedData': normalized(data),
        'outputs': {
            'svg': {'path': str(svg.relative_to(ROOT)), 'sha256': sha(str(svg.relative_to(ROOT)))},
            'png': {'path': str(png.relative_to(ROOT)), 'sha256': sha(str(png.relative_to(ROOT))),
                    'width': width, 'height': height, 'dpi': 300},
        },
    }
    FIGURES.append(entry)
    print('FIGURE', figure_id, flush=True)


def overlap_figure(summary):
    cases = summary['cases']
    overlaps = [[c['periodHighOverlap']['jaccard'],
                 c['representativeOverlap']['reference']['jaccard'],
                 c['representativeOverlap']['future']['jaccard']] for c in cases]
    boundaries = summary['boundarySensitivity']
    total = summary['totalOriginalArea']
    boundary_data = []
    for b in boundaries:
        h = b['highSupportOverlap']
        boundary_data.append({
            'cutoffPercent': b['cutoffPercent'],
            'sharedPercent': 100 * h['intersectionArea'] / total,
            'primaryOnlyPercent': 100 * (h['referenceArea'] - h['intersectionArea']) / total,
            'alternativeOnlyPercent': 100 * (h['comparisonArea'] - h['intersectionArea']) / total,
            'jaccard': h['jaccard'],
            'unchangedPurposeAreaPercent': b['relativeToPrimary']['unchangedAreaPercent'],
            'areaTransitions': b['relativeToPrimary']['areaMatrix'],
        })
    fig, axes = plt.subplots(1, 2, figsize=(12, 7.1), gridspec_kw={'width_ratios': [1.48, 1]})
    fig.subplots_adjust(left=.175, right=.96, top=.80, bottom=.36, wspace=.32)
    ax = axes[0]
    ax.imshow(overlaps, cmap='Blues', vmin=.95, vmax=1, aspect='auto')
    ax.set_yticks(range(6), [short_case(c) for c in cases], fontsize=8)
    ax.set_xticks(range(3), ['Period vs\nperiod', '2026 vs\nreference period', '2046 vs\nfuture period'], fontsize=8)
    for row in range(6):
        for col in range(3):
            ax.text(col, row, f'{overlaps[row][col]:.4f}', ha='center', va='center',
                    color='white' if overlaps[row][col] > .978 else INK, fontsize=9)
    ax.set_title('A   Upper-20% area-weighted Jaccard', loc='left', pad=14, fontsize=10)
    ax.text(0, -.25, 'Intersection / union area; 1 = identical high-class footprints.\n'
            f'Period rank correlation: {min(c["rankCorrelation"] for c in cases):.4f}–'
            f'{max(c["rankCorrelation"] for c in cases):.4f}.', transform=ax.transAxes,
            va='top', fontsize=8, color=MUTED)
    ax = axes[1]
    y = np.arange(3)
    left = np.zeros(3)
    for key, label, color in [('sharedPercent', 'Shared with upper-20% rule', BLUE),
                              ('primaryOnlyPercent', 'Upper-20% rule only', '#B6C6D0'),
                              ('alternativeOnlyPercent', 'Alternative rule only', '#CFBCA0')]:
        vals = np.array([b[key] for b in boundary_data])
        ax.barh(y, vals, left=left, color=color, height=.53, label=label)
        left += vals
    for i, b in enumerate(boundary_data):
        ax.text(left[i] + .5, i, f'J = {b["jaccard"]:.3f}', va='center', fontsize=8)
    ax.set(yticks=y, yticklabels=['Upper 10%', 'Upper 20%', 'Upper 30%'],
           xlabel='Original analyzed area (%)', xlim=(0, 36), ylim=(2.65, -.65))
    ax.grid(axis='x'); ax.set_axisbelow(True)
    ax.set_title('B   High-support boundary sensitivity', loc='left', pad=14, fontsize=10)
    ax.legend(loc='upper left', bbox_to_anchor=(-.01, -.25), fontsize=7.5, frameon=False)
    data = {'units': {'jaccard': 'area ratio', 'rankCorrelation': 'declared area-rank correlation',
                      'boundaryArea': '% original analyzed area'},
            'cases': [{'id': c['id'], 'model': c['model'], 'scenario': c['scenario'],
                       'jaccardPeriodPair': c['periodHighOverlap']['jaccard'],
                       'jaccard2026VsReference': c['representativeOverlap']['reference']['jaccard'],
                       'jaccard2046VsFuture': c['representativeOverlap']['future']['jaccard'],
                       'periodRankCorrelation': c['rankCorrelation'],
                       'periodTransitions': c['periodHighOverlap']['transitions']} for c in cases],
            'boundaries': boundary_data}
    save(fig, '04-spatial-overlap-comparison', 4, 'Spatial overlap and decision boundaries',
         PERIODS + ' | 29,468 original faces', COMMON + '\nConfigs: V10-P-{model}-{ssp}; V10-MONITORING-ROBUSTNESS-1',
         [SUMMARY, CONFIG, RULES], [c['id'] for c in cases], data,
         'Panel A compares high-class footprints for each climate experiment and displays their area-weighted '
         'Jaccard ratios. Panel B compares the six-case, both-period high-support set under alternative area '
         'ranking boundaries against the primary upper-20% rule. Original area ties are never split.',
         'Stable ranks do not imply stable absolute moisture. Upper-area boundaries are research decisions, '
         'not physical risk thresholds. Six model/scenario cases are designed comparisons, not independent probabilistic members.')


def agreement_figure(summary):
    fig, axes = plt.subplots(1, 2, figsize=(12, 6.1), gridspec_kw={'width_ratios': [1.17, 1]})
    fig.subplots_adjust(left=.08, right=.97, top=.80, bottom=.29, wspace=.28)
    ax = axes[0]
    x = np.arange(3)
    for offset, scenario, color in [(-.18, 'ssp245', BLUE), (.18, 'ssp585', RED)]:
        vals = [next(c['persistenceDifferencePP'] for c in summary['cases']
                     if c['model'] == m and c['scenario'] == scenario) for m in MODELS]
        bars = ax.bar(x + offset, vals, width=.34, color=color, label=SCENARIO_LABEL[scenario])
        for bar, value in zip(bars, vals):
            ax.text(bar.get_x() + bar.get_width() / 2, value + (.09 if value >= 0 else -.09),
                    f'{value:+.3f}', ha='center', va='bottom' if value >= 0 else 'top', fontsize=8)
    ax.axhline(0, color=GRAY, lw=.8)
    ax.set(xticks=x, xticklabels=MODELS, ylabel='Area-weighted persistence change (pp)', ylim=(-4.9, 1))
    ax.tick_params(axis='x', labelsize=8)
    ax.grid(axis='y'); ax.set_axisbelow(True)
    ax.legend(loc='upper left', bbox_to_anchor=(0, -.16), ncol=2, frameon=False, fontsize=8)
    ax.set_title('A   Future minus reference, by model', loc='left', pad=14, fontsize=10)
    ax = axes[1]
    bottom = np.zeros(2)
    agreement = summary['classification']['agreement']
    category_defs = [(-1, 'All three decrease', BLUE), (1, 'All three increase', RED),
                     (0, 'All numerically unchanged', '#BDBAB2'), (2, 'Mixed directions', '#D3C4AA')]
    for code, label, color in category_defs:
        vals = np.array([next(c['areaPercent'] for c in agreement[sc] if c['code'] == code) for sc in SCENARIOS])
        ax.bar([0, 1], vals, bottom=bottom, width=.57, color=color, label=label)
        for i, value in enumerate(vals):
            if value >= 6:
                ax.text(i, bottom[i] + value / 2, f'{value:.2f}%', ha='center', va='center', fontsize=9,
                        color='white' if code == -1 else INK)
        bottom += vals
    ax.set(xticks=[0, 1], xticklabels=[SCENARIO_LABEL[s] for s in SCENARIOS],
           ylim=(0, 100), ylabel='Original analyzed area (%)')
    ax.set_title('B   Three-model direction agreement', loc='left', pad=14, fontsize=10)
    ax.legend(loc='upper center', bbox_to_anchor=(.5, -.16), ncol=2, fontsize=7.5, frameon=False)
    data = {'units': {'change': 'percentage points', 'agreement': '% original analyzed area'},
            'caseChanges': [{k: c[k] for k in ['id', 'model', 'scenario', 'persistenceDifferencePP']}
                            for c in summary['cases']],
            'threeModelAgreement': agreement, 'signTolerancePP': summary['precision']['changeSignTolerancePP']}
    save(fig, '05-climate-model-agreement', 5, 'Climate responses and model agreement',
         PERIODS + ' | pooled wet-day fractions', COMMON + '\nConfigs: V10-P-{model}-{ssp}; sign tolerance 10⁻⁹ pp (arithmetic noise only)',
         [SUMMARY, CONFIG, RULES], [c['id'] for c in summary['cases']], data,
         'Building-level area-weighted changes and spatial three-model agreement answer different questions. '
         'Five climate cases decrease and MRI-ESM2-0/SSP5-8.5 increases in pooled persistence. '
         'No area has all three models increasing under either SSP, although individual model increases occur.',
         'Agreement is descriptive, not a probability or validation. All-unchanged area is structural zero response. '
         'Independent experiment normalizations and interannual weather prevent interpreting this as isolated emissions forcing.')


def sensitivity_figure(summary):
    cases = summary['parameterSensitivity']
    row_labels = [c['key'].replace('|ssp245', ' · 245').replace('|ssp585', ' · 585') + ' · ' + str(c['year']) for c in cases]
    fields = ['alphaLowerDeltaPP', 'alphaUpperDeltaPP', 'betaLowerDeltaPP', 'betaUpperDeltaPP']
    values = np.array([[c[f] for f in fields] for c in cases])
    fig, axes = plt.subplots(1, 3, figsize=(13, 7.6), gridspec_kw={'width_ratios': [1.38, .8, 1.0]})
    fig.subplots_adjust(left=.19, right=.97, top=.81, bottom=.28, wspace=.22)
    ax = axes[0]
    ax.imshow(values, cmap='RdBu_r', vmin=-9, vmax=9, aspect='auto')
    ax.set_yticks(range(12), row_labels, fontsize=8)
    ax.set_xticks(range(4), ['α 0.10', 'α 0.20', 'β 0.15', 'β 0.25'], fontsize=8)
    for row in range(12):
        for col in range(4):
            v = values[row][col]
            ax.text(col, row, f'{v:+.2f}', ha='center', va='center', fontsize=8,
                    color='white' if abs(v) > 4.7 else INK)
    ax.set_title('A   One-factor response (pp)', loc='left', pad=14, fontsize=10)
    ax.text(0, -.12, 'Each factor varies alone; other factor at baseline.\nBlue: decreased P; red: increased P.',
            transform=ax.transAxes, va='top', fontsize=8, color=MUTED)
    ax = axes[1]
    ranges = [c['meanFaceRangePP'] for c in cases]
    ax.barh(range(12), ranges, color='#748575', height=.62)
    for i, v in enumerate(ranges):
        ax.text(v + .3, i, f'{v:.2f}', va='center', fontsize=7.5)
    ax.set(xlim=(0, 34), ylim=(11.5, -.5), yticks=[], xlabel='Mean face-level range (pp)')
    ax.grid(axis='x'); ax.set_axisbelow(True)
    ax.set_title('B   Nine-cell α × β grid', loc='left', pad=14, fontsize=10)
    ax.text(0, -.12, 'Area-weighted mean of each face’s max−min.\nα = .10/.15/.20; β = .15/.20/.25.',
            transform=ax.transAxes, va='top', fontsize=8, color=MUTED)
    ax = axes[2]
    for i, c in enumerate(cases):
        ax.plot([c['thresholdHighPPercent'], c['thresholdLowPPercent']], [i, i], color='#C6C2B8', lw=1)
    for field, label, color, marker in [('thresholdLowPPercent', 'θ 0.30', BLUE, 'o'),
                                        ('baselinePPercent', 'θ 0.40', INK, '|'),
                                        ('thresholdHighPPercent', 'θ 0.50', RED, 's')]:
        ax.scatter([c[field] for c in cases], range(12), s=25, color=color, marker=marker, label=label, zorder=3)
    ax.set(xlim=(0, 45), ylim=(11.5, -.5), yticks=[], xlabel='Area-weighted persistence (%)')
    ax.grid(axis='x'); ax.set_axisbelow(True)
    ax.set_title('C   Wetness-threshold response', loc='left', pad=14, fontsize=10)
    ax.legend(loc='upper left', bbox_to_anchor=(-.04, -.1), ncol=3, frameon=False, fontsize=7.3,
              handletextpad=.3, columnspacing=.8)
    data = {'units': {'factorResponse': 'percentage points', 'faceRange': 'percentage points',
                      'thresholdResponse': '% of analysis days'},
            'cases': [{k: c[k] for k in ['id', 'key', 'year', *fields, 'meanFaceRangePP',
                                         'thresholdLowPPercent', 'baselinePPercent', 'thresholdHighPPercent']}
                      for c in cases]}
    save(fig, '06-parameter-sensitivity-comparison', 6, 'Parameter and threshold sensitivity',
         'Three models × two SSPs × representative years 2026 / 2046 | actual original-engine runs',
         'Seasonal V2.1 | baseline α .15, β .20, θ .40 | own-experiment 2021–2031 normalization\n'
         'Configs: V10-S-{model}-{ssp}-{2026|2046}; all original areas retained',
         [SUMMARY, CONFIG], [c['id'] for c in cases], data,
         'Separate panels disclose controlled annual response changes, area-weighted mean face-level ranges '
         'over the nine-cell grid, and wetness-threshold responses. All twelve representative cases are shown; '
         'no unexecuted period-wide factorial is implied.',
         'The mean face-level max−min range is a different construct from a signed building-level climate change; '
         'bar lengths must not be compared as evidence of parameter dominance. These are assumed coefficients, not calibrated material properties.')


def history_figure(summary, raw, histories):
    face = 27916
    primary = next(c for c in raw['cases'] if c['key'] == 'ACCESS-CM2|ssp585')
    records = [next(h for h in histories['records']
                    if h['key'] == primary['key'] and h['method'] == 1 and h['year'] == year)
               for year in [2026, 2046]]
    checks, curves, annual = [], [], []
    for h in records:
        year = h['year']
        assert h['parameters'] == {'a': .15, 'b': .2, 'th': .4}
        assert h['initialState'] == 0 and h['warmupYear'] == year - 1
        assert h['normalization']['referenceStart'] == '2021-01-01'
        assert h['normalization']['referenceEnd'] == '2031-12-31'
        dates = [dt.date.fromisoformat(d['date']) for d in h['dailyAreaWeightedMean']]
        expected_dates = [dt.date(year, 1, 1) + dt.timedelta(days=i) for i in range(h['days'])]
        assert dates == expected_dates and dates[-1] == dt.date(year, 12, 31)
        values = np.array(h['selectedFaces'][str(face)], dtype=float)
        assert len(values) == h['days'] == 365 and np.isfinite(values).all()
        assert (values.astype(np.float32).astype(float) == values).all()
        actual = primary['singleYears'][str(year)]
        wet = values >= .4
        assert min(abs(values - .4)) > 1e-7
        runs, length = [], 0
        for state in wet:
            if state:
                length += 1
            elif length:
                runs.append(length); length = 0
        if length:
            runs.append(length)
        events = int(np.count_nonzero(wet[1:] & ~wet[:-1]))
        assert int(sum(wet)) == actual['wetDays'][face]
        assert max(runs, default=0) == actual['longestDays'][face]
        assert events == actual['events'][face]
        assert len(runs) == actual['wetSegments'][face]
        mean_residual = abs(float(values.mean()) - actual['meanIndex'][face])
        peak_residual = abs(float(values.max()) - actual['peakIndex'][face])
        assert mean_residual < 1e-8 and peak_residual < 1e-7
        checks.append({'year': year, 'days': h['days'], 'dateSequenceExact': True,
                       'Float32Exact': True, 'wetDaysExact': True, 'eventsExact': True,
                       'longestExact': True, 'segmentCountExact': True,
                       'meanDisplayVsAuthoritativeAbsoluteResidual': mean_residual,
                       'peakDisplayVsAuthoritativeAbsoluteResidual': peak_residual})
        curves.append({'year': year, 'dates': [str(d) for d in dates], 'moistureIndex': values.tolist(),
                       'warmupYear': h['warmupYear'], 'precision': h['precision']})
        annual.append({'year': year, **{k: actual[k][face] for k in [
            'meanIndex', 'peakIndex', 'persistencePercent', 'longestDays', 'events',
            'wetDays', 'wetSegments', 'meanWetSpellDurationDays']}})
    periods = [{key: primary[period][key][face] for key in [
        'persistencePercent', 'pooledMeanIndex', 'annualPersistenceSDPP',
        'maximumAnnualLongestDays', 'meanAnnualLongestDays', 'meanWetSpellDurationDays', 'eventsPerYear']}
        | {'period': period, 'start': primary[period]['start'], 'end': primary[period]['end'],
           'validDays': primary[period]['days']} for period in ['reference', 'future']]
    fig = plt.figure(figsize=(12, 6.9))
    ax = fig.add_axes([.07, .37, .64, .43])
    for curve, color in zip(curves, [BLUE, RED]):
        ax.plot(range(1, 366), curve['moistureIndex'], color=color, lw=1, alpha=.9,
                label=f'{curve["year"]} (365 days)')
    ax.axhline(.4, color=GRAY, ls='--', lw=1, label='Wetness threshold 0.40')
    month_starts = [(dt.date(2001, month, 1) - dt.date(2001, 1, 1)).days + 1 for month in range(1, 13)]
    ax.set(xlim=(1, 365), ylim=(0, 1), ylabel='Daily moisture index (dimensionless)',
           xticks=month_starts, xticklabels=[dt.date(2001, m, 1).strftime('%b') for m in range(1, 13)])
    ax.grid(axis='y'); ax.legend(loc='upper left', fontsize=8, frameon=False, ncol=3)
    ax.set_title('A   Original face 27916 · actual daily cached states', loc='left', pad=14, fontsize=10)
    bx = fig.add_axes([.78, .37, .19, .43])
    bx.set_axis_off()
    bx.text(0, 1, 'B   Annual / period context', fontsize=9, va='top')
    context_rows = [
        ('', '2026', '2046'),
        ('Wet days', str(annual[0]['wetDays']), str(annual[1]['wetDays'])),
        ('Persistence (%)', f'{annual[0]["persistencePercent"]:.3f}', f'{annual[1]["persistencePercent"]:.3f}'),
        ('Longest (days)', str(annual[0]['longestDays']), str(annual[1]['longestDays'])),
        ('Wetting events', str(annual[0]['events']), str(annual[1]['events'])),
    ]
    for row, (label, a, b) in enumerate(context_rows):
        yy = .82 - row * .105
        bx.text(0, yy, label, fontsize=8)
        bx.text(.66, yy, a, ha='right', fontsize=8, color=BLUE)
        bx.text(1, yy, b, ha='right', fontsize=8, color=RED)
    bx.text(0, .23, 'Pooled-period persistence', fontsize=8)
    bx.text(0, .11, f'2026–2035   {periods[0]["persistencePercent"]:.3f}%\n'
            f'2037–2046   {periods[1]["persistencePercent"]:.3f}%', fontsize=8, linespacing=1.65)
    fig.text(.07, .24, 'The exemplar annual curve has more wet days in 2046, while the pooled future period has lower persistence.\n'
             'Individual weather realizations and multi-year persistence answer different questions.', fontsize=9, color=MUTED, linespacing=1.6)
    data = {'originalFaceId': face, 'configurationId': primary['id'], 'threshold': .4,
            'units': {'moistureIndex': 'dimensionless', 'persistence': '% of analysis days',
                      'longest': 'days', 'events': 'wetting events / analysis year'},
            'curves': curves, 'authoritativeAnnualMetrics': annual, 'pooledPeriods': periods,
            'historyChecks': checks}
    save(fig, '07-representative-local-temporal-response', 7, 'A local temporal response is not a trend',
         'ACCESS-CM2 · SSP5-8.5 · Seasonal V2.1 · face 27916 (existing monitoring-site example)',
         'α .15, β .20, θ .40 | original Float32 displayed histories; authoritative annual metrics remain Float64\n'
         'Config: V10-P-ACCESS-CM2-ssp585; illustrative 2026/2046, pooled periods 2026–2035/2037–2046',
         [SUMMARY, CONFIG, RAW, HISTORY], [primary['id']], data,
         'Actual original cached daily values for face 27916 are aligned by calendar day for two non-leap years. '
         'Counts and longest periods agree with authoritative annual outputs. Multi-year persistence is separately '
         'reported, and no daily decade-long history is fabricated. The existing monitoring-site example is not a new V10 candidate.',
         'Both years have independent preceding-year warm-up; curves are not joined across years. '
         'The dimensionless index is not measured material moisture or deterioration probability. '
         'All proposed future observations require field verification.')
    return checks


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    summary = read(SUMMARY)
    assert summary['faceCount'] == 29468
    assert summary['validation']['independentRepeatPassed']
    overlap_figure(summary)
    agreement_figure(summary)
    sensitivity_figure(summary)
    history_checks = history_figure(summary, read(RAW), read(HISTORY))
    data_path = OUT / 'statistical-data.json'
    payload = {'schemaVersion': 'avery-v10-statistical-figure-data/1.0',
               'protocolId': summary['protocolId'],
               'figures': [{'id': f['id'], 'plottedDataSha256': f['plottedDataSha256'],
                            'plottedData': f['plottedData']} for f in FIGURES]}
    data_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False) + '\n')
    manifest = {'schemaVersion': 'avery-v10-statistical-figure-manifest/1.0',
                'protocolId': summary['protocolId'], 'noSimulationRerun': True,
                'generator': {'path': 'tools/v10/figures.py', 'sha256': sha('tools/v10/figures.py'),
                              'matplotlib': matplotlib.__version__, 'numpy': np.__version__},
                'data': {'path': str(data_path.relative_to(ROOT)), 'sha256': sha(str(data_path.relative_to(ROOT)))},
                'historyChecks': history_checks, 'figures': FIGURES}
    (OUT / 'statistical-manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False, allow_nan=False) + '\n')
    print('MANIFEST outputs/V10.0/figures/statistical-manifest.json', flush=True)


if __name__ == '__main__':
    main()

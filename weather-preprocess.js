/* V8.1 optional subdaily preprocessing. Daily recurrence is unchanged. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WeatherPreprocess = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DAY = 86400000,
    fields = [
      'precipitation_mm',
      'wind_speed_m_s',
      'ghi_w_m2',
      'air_temperature_c',
      'relative_humidity_pct',
    ];
  const fail = (m) => {
    throw Error(m);
  };
  function dateValue(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date))
      fail('Expected ISO calendar date');
    const t = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== date)
      fail('Invalid ISO calendar date');
    return t;
  }
  function nextDate(date) {
    return new Date(dateValue(date) + DAY).toISOString().slice(0, 10);
  }
  function formatter(zone) {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
    } catch {
      fail('Explicit valid IANA daily boundary required');
    }
  }
  function parts(format, t) {
    return Object.fromEntries(
      format
        .formatToParts(new Date(t))
        .filter((x) => x.type !== 'literal')
        .map((x) => [x.type, x.value]),
    );
  }
  function localDate(t, zone) {
    const p = parts(formatter(zone), t);
    return p.year + '-' + p.month + '-' + p.day;
  }
  function midnight(date, zone) {
    const target = dateValue(date),
      f = formatter(zone);
    let t = target;
    for (let i = 0; i < 8; i++) {
      const p = parts(f, t),
        represented = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second),
        change = target - represented;
      if (!change) break;
      t += change;
    }
    const p = parts(f, t);
    if (
      p.year + '-' + p.month + '-' + p.day !== date ||
      +p.hour !== 0 ||
      +p.minute !== 0 ||
      +p.second !== 0
    )
      fail('Daily midnight unavailable or ambiguous in supplied timezone');
    return t;
  }
  function dailyBounds(date, zone) {
    if (typeof zone !== 'string' || !zone.trim()) fail('Explicit daily boundary required');
    const start = midnight(date, zone),
      end = midnight(nextDate(date), zone);
    return {
      date,
      interval_start: new Date(start).toISOString(),
      interval_end: new Date(end).toISOString(),
      duration_hours: (end - start) / 3600000,
      timezone: zone,
    };
  }
  function instant(value, label) {
    if (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/.test(value))
      fail(label + ' must include explicit UTC or numeric offset');
    dateValue(value.slice(0, 10));
    const time = value.match(/T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/);
    if (!time || +time[1] > 23 || +time[2] > 59 || +time[3] > 59) fail('Invalid ' + label);
    const t = Date.parse(value);
    if (!Number.isFinite(t)) fail('Invalid ' + label);
    return t;
  }
  function valid(k, x) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return false;
    if (k === 'air_temperature_c') return x > -237.3 && x < 100;
    if (k === 'relative_humidity_pct') return x >= 0 && x <= 100;
    return x >= 0;
  }
  function aggregateIntervals(input, options) {
    if (!Array.isArray(input) || !input.length) fail('Nonempty source interval records required');
    if (
      !options ||
      typeof options.timezone !== 'string' ||
      typeof options.source_timezone !== 'string' ||
      !options.source_timezone
    )
      fail('Original source timezone and output IANA daily boundary must be declared');
    formatter(options.timezone);
    if (options.irradiance_statistic !== 'interval_mean')
      fail(
        'GHI integration requires documented interval-mean W/m² values; instantaneous samples are not interval means',
      );
    if (options.precipitation_statistic !== 'interval_accumulation')
      fail('Precipitation requires non-overlapping interval accumulations in mm');
    const accepted = options.quality_control_policy?.accepted_flags;
    if (!Array.isArray(accepted) || !accepted.length || accepted.some((x) => typeof x !== 'string'))
      fail('Explicit accepted quality flags required');
    const rows = [],
      byDay = new Map(),
      rejected = [];
    let previousEnd = -Infinity;
    input.forEach((raw, index) => {
      if (!raw || typeof raw !== 'object') fail('Invalid source interval ' + index);
      const start = instant(raw.interval_start, 'interval_start'),
        end = instant(raw.interval_end, 'interval_end');
      if (!(end > start)) fail('Source interval duration must be positive');
      if (start < previousEnd)
        fail(
          'Overlapping or out-of-order source intervals; precipitation accumulations must never be double counted',
        );
      previousEnd = end;
      const day = localDate(start, options.timezone),
        bounds = dailyBounds(day, options.timezone),
        dayEnd = Date.parse(bounds.interval_end);
      if (end > dayEnd)
        fail(
          'A precipitation accumulation crosses the declared daily boundary; unknown within-interval rain timing cannot be silently partitioned',
        );
      const flag = raw.quality_flag ?? '',
        flagOK =
          accepted.includes(flag) &&
          !(options.quality_control_policy.rejected_flags || []).includes(flag),
        values = {};
      for (const k of fields) values[k] = flagOK && valid(k, raw[k]);
      const reasons = fields
        .filter((k) => !values[k])
        .map((k) => k + ' unavailable/invalid' + (!flagOK ? ' (quality flag ' + flag + ')' : ''));
      if (reasons.length)
        rejected.push({
          source_index: index,
          source_record_id: raw.source_record_id ?? null,
          quality_flag: flag,
          reasons,
        });
      const row = { raw, index, start, end, duration: end - start, day, values, flagOK };
      rows.push(row);
      if (!byDay.has(day)) byDay.set(day, { bounds, rows: [] });
      byDay.get(day).rows.push(row);
    });
    const startDate = options.coverage_start || rows[0].day,
      endDate = options.coverage_end || rows.at(-1).day;
    if (dateValue(endDate) < dateValue(startDate)) fail('Coverage end precedes start');
    if (dateValue(endDate) - dateValue(startDate) > 36600 * DAY)
      fail('Preprocessing span exceeds 100 years');
    const records = [],
      dailyDiagnostics = [];
    for (let day = startDate; day <= endDate; day = nextDate(day)) {
      const group = byDay.get(day) || { bounds: dailyBounds(day, options.timezone), rows: [] },
        duration = Date.parse(group.bounds.interval_end) - Date.parse(group.bounds.interval_start),
        coverage = {},
        sums = {};
      for (const k of fields) {
        coverage[k] = 0;
        sums[k] = 0;
      }
      let sine = 0,
        cosine = 0,
        directionDuration = 0;
      for (const row of group.rows) {
        for (const k of fields)
          if (row.values[k]) {
            coverage[k] += row.duration;
            sums[k] += k === 'precipitation_mm' ? row.raw[k] : row.raw[k] * row.duration;
          }
        const wd = row.raw.wind_direction_deg;
        if (row.flagOK && typeof wd === 'number' && Number.isFinite(wd) && wd >= 0 && wd <= 360) {
          const rad = (wd * Math.PI) / 180;
          sine += Math.sin(rad) * row.duration;
          cosine += Math.cos(rad) * row.duration;
          directionDuration += row.duration;
        }
      }
      const missing = fields.filter((k) => coverage[k] !== duration),
        complete = !missing.length;
      dailyDiagnostics.push({
        date: day,
        ...group.bounds,
        source_intervals: group.rows.length,
        complete,
        coverage_hours: Object.fromEntries(fields.map((k) => [k, coverage[k] / 3600000])),
        coverage_fraction: Object.fromEntries(fields.map((k) => [k, coverage[k] / duration])),
        unavailable_variables: missing,
        direction_coverage_hours: directionDuration / 3600000,
      });
      if (!complete) continue;
      const record = {
        date: day,
        precipitation_mm: sums.precipitation_mm,
        wind_speed_m_s: sums.wind_speed_m_s / duration,
        ghi_kwh_m2_day: sums.ghi_w_m2 / 3600000000,
        air_temperature_c: sums.air_temperature_c / duration,
        relative_humidity_pct: sums.relative_humidity_pct / duration,
        quality_flag: 'complete_interval_aggregation',
        source_record_id: group.rows
          .map((r) => r.raw.source_record_id ?? String(r.index))
          .join('|'),
        interval_start: group.bounds.interval_start,
        interval_end: group.bounds.interval_end,
      };
      if (directionDuration === duration && Math.hypot(sine, cosine) / duration > 1e-12)
        record.wind_direction_deg = ((Math.atan2(sine, cosine) * 180) / Math.PI + 360) % 360;
      record.notes =
        'End-of-day forcing aggregate. Wind direction is time-weighted circular context only; original fixed GH WDR coefficients remain unchanged.';
      records.push(record);
    }
    return {
      records,
      report: {
        source_records: input.length,
        fully_valid_source_records: input.length - rejected.length,
        rejected_source_records: rejected.length,
        rejections: rejected,
        complete_daily_records: records.length,
        incomplete_dates: dailyDiagnostics.filter((d) => !d.complete).map((d) => d.date),
        daily_diagnostics: dailyDiagnostics,
        provenance: {
          original_source_timezone: options.source_timezone,
          output_daily_boundary: options.timezone,
          conversion:
            'Explicit-offset source instants assigned to IANA-zone calendar days using Intl; source interval endpoints remain unchanged. No relabeling UTC daily totals as local days.',
          precipitation:
            'Sum of non-overlapping interval accumulations; crossing daily-boundary accumulations rejected, never proportioned.',
          wind_temperature_humidity:
            'Actual-duration weighted arithmetic means over fully covered local days (23,24,25 hours as applicable).',
          solar:
            'Integral of explicitly interval-mean GHI W/m² × actual interval milliseconds /3,600,000,000 =kWh/m²; instantaneous samples rejected.',
          wind_direction:
            'Time-weighted circular mean of direction, only when complete coverage and nonzero resultant; optional/context only.',
          legacy_wetting:
            'Daily precipitation × daily mean scalar wind speed; not sum of subdaily rain×wind products.',
          missing:
            'No interpolation, no zero filling, no imputation; incomplete days withheld from canonical output.',
          quality_control_policy: options.quality_control_policy,
        },
        limitations: [
          'Interval means and precipitation accumulations must be provided honestly by the source or explicitly derived upstream; instantaneous samples are not silently relabeled.',
          'Output is daily forcing for an end-of-day simplified index, not an hourly physical moisture model or direct sensor reading.',
        ],
      },
    };
  }
  return { dailyBounds, localDate, aggregateIntervals };
});

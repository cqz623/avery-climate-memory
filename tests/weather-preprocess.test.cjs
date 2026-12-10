// All test records in this file are SYNTHETIC MATHEMATICAL FIXTURES, not observations.
'use strict';
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  P = require('../weather-preprocess.js');
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
const options = (extra = {}) => ({
  timezone: 'UTC',
  source_timezone: 'UTC',
  irradiance_statistic: 'interval_mean',
  precipitation_statistic: 'interval_accumulation',
  quality_control_policy: { accepted_flags: ['valid'] },
  ...extra,
});
const interval = (a, b, extra = {}) => ({
  interval_start: a,
  interval_end: b,
  precipitation_mm: 1,
  wind_speed_m_s: 2,
  ghi_w_m2: 100,
  air_temperature_c: 10,
  relative_humidity_pct: 50,
  wind_direction_deg: 350,
  quality_flag: 'valid',
  ...extra,
});
const hourly = (date, zone = 'UTC') => {
  const b = P.dailyBounds(date, zone),
    a = Date.parse(b.interval_start),
    z = Date.parse(b.interval_end),
    rows = [];
  for (let t = a; t < z; t += 3600000)
    rows.push(interval(new Date(t).toISOString(), new Date(t + 3600000).toISOString()));
  return rows;
};
test('Synthetic: explicit UTC and New York day bounds distinguish actual local dates', () => {
  const x = P.dailyBounds('2024-06-01', 'America/New_York');
  assert.equal(x.interval_start, '2024-06-01T04:00:00.000Z');
  assert.equal(x.interval_end, '2024-06-02T04:00:00.000Z');
  assert.equal(P.localDate(Date.parse('2024-06-01T03:30:00Z'), 'America/New_York'), '2024-05-31');
});
test('Synthetic: leap day is valid and invalid calendar dates reject', () => {
  assert.equal(P.dailyBounds('2024-02-29', 'UTC').duration_hours, 24);
  assert.throws(() => P.dailyBounds('2023-02-29', 'UTC'), /Invalid/);
  assert.throws(() => P.dailyBounds('2024-02-30', 'UTC'), /Invalid/);
  assert.throws(() => P.dailyBounds('2024-01-01', 'Invalid/Zone'), /IANA/);
});
test('Synthetic: spring and autumn local days integrate exactly 23 and 25 hours', () => {
  for (const [date, hours] of [
    ['2024-03-10', 23],
    ['2024-11-03', 25],
  ]) {
    const data = P.aggregateIntervals(
      hourly(date, 'America/New_York'),
      options({ timezone: 'America/New_York' }),
    );
    assert.equal(data.records.length, 1);
    near(data.records[0].precipitation_mm, hours);
    near(data.records[0].ghi_kwh_m2_day, hours * 0.1);
    assert.equal(data.report.daily_diagnostics[0].duration_hours, hours);
    assert.equal(data.report.daily_diagnostics[0].complete, true);
  }
});
test('Synthetic: irregular interval durations weight scalar wind, temperature and humidity', () => {
  const data = P.aggregateIntervals(
    [
      interval('2024-01-01T00:00:00Z', '2024-01-01T06:00:00Z', {
        wind_speed_m_s: 1,
        air_temperature_c: 0,
        relative_humidity_pct: 20,
        precipitation_mm: 2,
        ghi_w_m2: 200,
      }),
      interval('2024-01-01T06:00:00Z', '2024-01-02T00:00:00Z', {
        wind_speed_m_s: 3,
        air_temperature_c: 20,
        relative_humidity_pct: 80,
        precipitation_mm: 8,
        ghi_w_m2: 0,
      }),
    ],
    options(),
  ).records[0];
  near(data.wind_speed_m_s, 2.5);
  near(data.air_temperature_c, 15);
  near(data.relative_humidity_pct, 65);
  near(data.precipitation_mm, 10);
  near(data.ghi_kwh_m2_day, 1.2);
  near(data.precipitation_mm * data.wind_speed_m_s, 25);
  assert.notEqual(data.precipitation_mm * data.wind_speed_m_s, 2 * 1 + 8 * 3);
});
test('Synthetic: GHI converts interval means W/m2 to kWh/m2 without treating them as instantaneous', () => {
  const d = P.aggregateIntervals(hourly('2024-01-01'), options());
  near(d.records[0].ghi_kwh_m2_day, 2.4);
  assert.throws(
    () =>
      P.aggregateIntervals(
        hourly('2024-01-01'),
        options({ irradiance_statistic: 'instantaneous' }),
      ),
    /instantaneous/,
  );
});
test('Synthetic: overlapping or duplicate precipitation accumulations are rejected', () => {
  const a = interval('2024-01-01T00:00:00Z', '2024-01-01T02:00:00Z'),
    b = interval('2024-01-01T01:00:00Z', '2024-01-01T03:00:00Z');
  assert.throws(() => P.aggregateIntervals([a, b], options()), /Overlapping/);
  assert.throws(() => P.aggregateIntervals([a, { ...a }], options()), /Overlapping/);
});
test('Synthetic: unknown rain timing across a day boundary is never silently distributed', () => {
  assert.throws(
    () =>
      P.aggregateIntervals([interval('2024-01-01T23:00:00Z', '2024-01-02T01:00:00Z')], options()),
    /crosses.*boundary/,
  );
});
test('Synthetic: circular wind direction near 0/360 does not become arithmetic 180 degrees', () => {
  const rows = hourly('2024-01-01');
  rows.forEach((r, i) => (r.wind_direction_deg = i < 12 ? 350 : 10));
  const d = P.aggregateIntervals(rows, options()).records[0];
  assert.ok(d.wind_direction_deg < 1e-8 || d.wind_direction_deg > 360 - 1e-8);
  rows.forEach((r, i) => (r.wind_direction_deg = i < 12 ? 0 : 180));
  assert.equal(P.aggregateIntervals(rows, options()).records[0].wind_direction_deg, undefined);
});
test('Synthetic: missing forcing and invalid source flags withhold days rather than zero fill', () => {
  for (const missing of [
    'precipitation_mm',
    'wind_speed_m_s',
    'ghi_w_m2',
    'air_temperature_c',
    'relative_humidity_pct',
  ]) {
    const rows = hourly('2024-01-01');
    delete rows[7][missing];
    const d = P.aggregateIntervals(rows, options());
    assert.equal(d.records.length, 0);
    assert.equal(d.report.rejected_source_records, 1);
    assert.deepEqual(d.report.daily_diagnostics[0].unavailable_variables, [missing]);
    assert.equal(d.report.daily_diagnostics[0].coverage_hours[missing], 23);
  }
  const rows = hourly('2024-01-01');
  rows[3].quality_flag = 'suspect';
  assert.equal(P.aggregateIntervals(rows, options()).records.length, 0);
  assert.equal(rows[3].quality_flag, 'suspect');
  const conflict = options();
  conflict.quality_control_policy.rejected_flags = ['valid'];
  assert.equal(P.aggregateIntervals(hourly('2024-01-01'), conflict).records.length, 0);
});
test('Synthetic: true zero precipitation remains a valid measured zero', () => {
  const rows = hourly('2024-01-01');
  rows.forEach((r) => (r.precipitation_mm = 0));
  assert.equal(P.aggregateIntervals(rows, options()).records[0].precipitation_mm, 0);
});
test('Synthetic: missing intervals and entire missing days are explicitly reported', () => {
  const rows = hourly('2024-01-01');
  rows.splice(5, 1);
  const d = P.aggregateIntervals(rows, options({ coverage_end: '2024-01-02' }));
  assert.equal(d.records.length, 0);
  assert.deepEqual(d.report.incomplete_dates, ['2024-01-01', '2024-01-02']);
  assert.equal(d.report.daily_diagnostics[0].coverage_hours.precipitation_mm, 23);
  assert.equal(d.report.daily_diagnostics[1].coverage_hours.precipitation_mm, 0);
});
test('Synthetic: explicit offsets are required and input order is never silently repaired', () => {
  const rows = hourly('2024-01-01');
  rows[0].interval_start = '2024-01-01T00:00:00';
  assert.throws(() => P.aggregateIntervals(rows, options()), /explicit UTC/);
  const good = hourly('2024-01-01');
  [good[0], good[1]] = [good[1], good[0]];
  assert.throws(() => P.aggregateIntervals(good, options()), /out-of-order/);
});
test('Synthetic: nonfinite, negative and invalid humidity values cannot produce canonical days', () => {
  for (const [key, val] of [
    ['precipitation_mm', -1],
    ['wind_speed_m_s', NaN],
    ['ghi_w_m2', Infinity],
    ['relative_humidity_pct', 101],
    ['air_temperature_c', -237.3],
  ]) {
    const rows = hourly('2024-01-01');
    rows[0][key] = val;
    assert.equal(P.aggregateIntervals(rows, options()).records.length, 0);
  }
});
test('Synthetic: source timezone/boundary/statistics and accepted flags must be declared', () => {
  for (const key of ['source_timezone', 'timezone', 'quality_control_policy']) {
    const o = options();
    delete o[key];
    assert.throws(() => P.aggregateIntervals(hourly('2024-01-01'), o));
  }
  assert.throws(
    () =>
      P.aggregateIntervals(
        hourly('2024-01-01'),
        options({ precipitation_statistic: 'cumulative_counter' }),
      ),
    /accumulations/,
  );
});
test('Synthetic: historical periods are not restricted to CMIP6 2021–2051 dates', () => {
  const d = P.aggregateIntervals(hourly('1999-12-31'), options());
  assert.equal(d.records[0].date, '1999-12-31');
  assert.equal(d.records[0].interval_end, '2000-01-01T00:00:00.000Z');
});
test('Synthetic: aggregation preserves source objects and quality flags without mutation', () => {
  const rows = hourly('2024-01-01'),
    before = JSON.stringify(rows);
  P.aggregateIntervals(rows, options());
  assert.equal(JSON.stringify(rows), before);
});

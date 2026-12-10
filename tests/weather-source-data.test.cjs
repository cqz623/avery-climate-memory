// ACTUAL HISTORICAL SOURCE DATA integrity tests. No sensor observations or calibration are tested.
'use strict';
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto');
const root = path.join(__dirname, '..'),
  base = path.join(root, 'data/observed-weather');
const load = (file) => JSON.parse(fs.readFileSync(path.join(base, file), 'utf8'));
const near = (a, b, t = 1e-12) => assert.ok(Math.abs(a - b) <= t, `${a} vs ${b}`);
test('Actual-source: canonical 731 UTC historical days exactly preserve NASA raw values, units, fill flags and leap date', () => {
  const bytes = fs.readFileSync(
      path.join(base, 'source-records/nasa-power-2023-2024-utc-raw.json'),
    ),
    raw = JSON.parse(bytes),
    daily = load('nasa-power-avery-2023-2024.json');
  assert.equal(
    crypto.createHash('sha256').update(bytes).digest('hex'),
    daily.metadata.source_checksum_sha256,
  );
  assert.equal(raw.header.time_standard, 'UTC');
  assert.equal(daily.metadata.source_type, 'reanalysis');
  assert.match(daily.metadata.forcing_label, /^Observation-based hybrid weather forcing/);
  assert.match(daily.metadata.forcing_label, /no station or on-site observations/);
  assert.match(daily.metadata.source_name, /NOT Avery Hall station observations/);
  assert.equal(daily.records.length, 731);
  const keys = {
    precipitation_mm: 'PRECTOTCORR',
    wind_speed_m_s: 'WS10M',
    ghi_kwh_m2_day: 'ALLSKY_SFC_SW_DWN',
    air_temperature_c: 'T2M',
    relative_humidity_pct: 'RH2M',
  };
  let expected = Date.UTC(2023, 0, 1);
  for (const row of daily.records) {
    assert.equal(row.date, new Date(expected).toISOString().slice(0, 10));
    expected += 86400000;
    const date = row.date.replaceAll('-', '');
    for (const [field, key] of Object.entries(keys)) {
      assert.equal(row[field], raw.properties.parameter[key][date]);
      assert.ok(Number.isFinite(row[field]));
      assert.notEqual(row[field], raw.header.fill_value);
    }
    assert.equal(row.quality_flag, 'source_value_available');
  }
  assert.equal(daily.records.filter((r) => r.date === '2024-02-29').length, 1);
  assert.equal(
    daily.metadata.variable_provenance.ghi_kwh_m2_day.source_type,
    'satellite_or_modeled_solar',
  );
  assert.equal(daily.metadata.variable_provenance.wind_speed_m_s.source_variable, 'WS10M');
  assert.equal(daily.metadata.timezone_or_day_boundary, 'UTC');
});
test('Actual-source: independent 2023 raw weather means and March2024 rain/drying sequence remain actual data', () => {
  const raw = load('source-records/nasa-power-2023-2024-utc-raw.json').properties.parameter,
    dates = Object.keys(raw.T2M)
      .filter((d) => d.startsWith('2023'))
      .sort();
  let R = 0,
    S = 0,
    V = 0;
  for (const date of dates) {
    R += raw.PRECTOTCORR[date] * raw.WS10M[date];
    S += raw.ALLSKY_SFC_SW_DWN[date];
    const t = raw.T2M[date];
    V += 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - raw.RH2M[date] / 100);
  }
  assert.equal(dates.length, 365);
  near(R / 365, 15.39031397260274);
  near(S / 365, 3.98387698630137);
  near(V / 365, 0.3170312225826907);
  assert.equal(raw.PRECTOTCORR['20240323'], 72.86);
  assert.equal(raw.PRECTOTCORR['20240324'], 0);
  assert.equal(raw.PRECTOTCORR['20240325'], 0);
  assert.equal(raw.ALLSKY_SFC_SW_DWN['20240323'], 0.816);
  assert.equal(raw.ALLSKY_SFC_SW_DWN['20240324'], 6.3074);
});
test('Actual-source: archived NOAA daily summaries retain missing/suspect/trace fields and are not substituted into NASA forcing', () => {
  const text = fs.readFileSync(
      path.join(base, 'source-records/noaa-lga-daily-summary-2023-2024.csv'),
      'utf8',
    ),
    audit = JSON.parse(
      fs.readFileSync(path.join(root, 'validation/v8.1/weather-source-audit.json'), 'utf8'),
    );
  assert.equal(audit.used_for_simulation, false);
  assert.match(audit.reason, /No GHI/);
  assert.equal(audit.years['2023'].daily_summary_records, 364);
  assert.equal(audit.years['2024'].daily_summary_records, 365);
  assert.equal(
    audit.years['2023'].invalid_or_missing_by_variable.DailyAverageRelativeHumidity.length,
    30,
  );
  assert.equal(
    audit.years['2024'].invalid_or_missing_by_variable.DailyAverageRelativeHumidity.length,
    91,
  );
  assert.equal(
    audit.years['2024'].invalid_or_missing_by_variable.DailyAverageDryBulbTemperature.length,
    3,
  );
  assert.ok(
    audit.years['2024'].invalid_or_missing_by_variable.DailyPrecipitation.some(
      (x) => x.original_value === 'T',
    ),
  );
  assert.match(text, /,T,/);
  assert.match(text, /45s/);
  assert.ok(audit.distance_from_avery_km > 7 && audit.distance_from_avery_km < 8);
  assert.ok(
    audit.central_park_investigation.distance_from_avery_km > 3 &&
      audit.central_park_investigation.distance_from_avery_km < 4,
  );
});

test('Actual-source: optional ten-year reference preserves every original value and frozen positive means independently', () => {
  const rawBytes = fs.readFileSync(
      path.join(base, 'source-records/nasa-power-reference-2014-2023-utc-raw.json'),
    ),
    raw = JSON.parse(rawBytes),
    daily = load('nasa-power-avery-reference-2014-2023.json'),
    profile = load('reference-profiles/nasa-power-2014-2023-profile.json');
  assert.equal(daily.records.length, 3652);
  assert.equal(
    crypto.createHash('sha256').update(rawBytes).digest('hex'),
    daily.metadata.source_checksum_sha256,
  );
  assert.equal(daily.metadata.source_type, 'reanalysis');
  assert.match(daily.metadata.forcing_label, /^Observation-based hybrid weather forcing/);
  assert.match(daily.metadata.forcing_label, /no station or on-site observations/);
  let day = Date.UTC(2014, 0, 1),
    R = 0,
    S = 0,
    V = 0;
  const fields = {
    precipitation_mm: 'PRECTOTCORR',
    wind_speed_m_s: 'WS10M',
    ghi_kwh_m2_day: 'ALLSKY_SFC_SW_DWN',
    air_temperature_c: 'T2M',
    relative_humidity_pct: 'RH2M',
  };
  for (const row of daily.records) {
    assert.equal(row.date, new Date(day).toISOString().slice(0, 10));
    day += 86400000;
    for (const [field, key] of Object.entries(fields)) {
      assert.equal(row[field], raw.properties.parameter[key][row.date.replaceAll('-', '')]);
      assert.notEqual(row[field], raw.header.fill_value);
    }
    R += row.precipitation_mm * row.wind_speed_m_s;
    S += row.ghi_kwh_m2_day;
    V +=
      0.6108 *
      Math.exp((17.27 * row.air_temperature_c) / (row.air_temperature_c + 237.3)) *
      (1 - row.relative_humidity_pct / 100);
  }
  assert.equal(profile.valid_reference_day_count, 3652);
  assert.equal(profile.reference_start, '2014-01-01');
  assert.equal(profile.reference_end, '2023-12-31');
  assert.equal(profile.source_type, 'reanalysis');
  near(profile.denominators.rain_wind, R / 3652);
  near(profile.denominators.solar, S / 3652);
  near(profile.denominators.vpd, V / 3652);
  assert.ok(Object.values(profile.denominators).every((x) => x > 0));
  const W = require('../observed-weather.js');
  assert.equal(W.validateProfile(profile).checksum, profile.checksum);
  const checked = W.importJSON(daily);
  assert.equal(checked.quality.valid, 3652);
  assert.equal(checked.quality.missingDates.length, 0);
  assert.equal(profile.source_dataset_checksum, checked.checksum);
});

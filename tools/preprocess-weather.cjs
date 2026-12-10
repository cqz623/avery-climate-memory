// Optional offline preprocessing; not a site build step or backend.
// node tools/preprocess-weather.cjs input-intervals.json canonical-daily-weather.json
'use strict';
const fs = require('node:fs'),
  crypto = require('node:crypto'),
  path = require('node:path');
const P = require('../weather-preprocess.js');
const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error(
    'Usage: node tools/preprocess-weather.cjs input-intervals.json canonical-daily-weather.json',
  );
  process.exit(2);
}
try {
  const text = fs.readFileSync(input, 'utf8'),
    source = JSON.parse(text);
  if (!source.metadata || !source.preprocessing || !Array.isArray(source.intervals))
    throw Error('Input requires metadata, preprocessing options and intervals');
  const aggregate = P.aggregateIntervals(source.intervals, source.preprocessing),
    metadata = {
      ...source.metadata,
      schema_version: 'avery-daily-weather/1.0',
      timezone_or_day_boundary: source.preprocessing.timezone,
      source_timezone: source.preprocessing.source_timezone,
      coverage_start:
        source.preprocessing.coverage_start || aggregate.report.daily_diagnostics[0].date,
      coverage_end:
        source.preprocessing.coverage_end || aggregate.report.daily_diagnostics.at(-1).date,
      units: {
        precipitation_mm: 'mm',
        wind_speed_m_s: 'm/s',
        ghi_kwh_m2_day: 'kWh/m²/day',
        air_temperature_c: '°C',
        relative_humidity_pct: '%',
      },
      aggregation_method: aggregate.report.provenance,
      quality_control_policy: {
        accepted_flags: ['complete_interval_aggregation'],
        rejected_flags: ['invalid', 'rejected', 'missing'],
      },
      source_file_checksum: 'sha256:' + crypto.createHash('sha256').update(text).digest('hex'),
      source_file: path.basename(input),
      preprocessing_software: 'weather-preprocess.js V8.1',
    };
  fs.writeFileSync(
    output,
    JSON.stringify(
      { metadata, records: aggregate.records, preprocessing_report: aggregate.report },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      sourceRecords: source.intervals.length,
      completeDailyRecords: aggregate.records.length,
      incompleteDates: aggregate.report.incomplete_dates,
      output,
    }),
  );
} catch (e) {
  console.error('Preprocessing rejected: ' + e.message);
  process.exit(1);
}

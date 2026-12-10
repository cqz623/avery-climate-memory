/* V8.1 isolated actual-date forcing. The original CMIP6 worker remains unchanged. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ObservedWeather = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DAY = 86400000,
    SCHEMA = "avery-daily-weather/1.0",
    PROFILE_SCHEMA = "avery-normalization-profile/1.0";
  const VARIABLES = [
    "precipitation_mm",
    "wind_speed_m_s",
    "ghi_kwh_m2_day",
    "air_temperature_c",
    "relative_humidity_pct",
  ];
  const UNITS = {
    precipitation_mm: "mm",
    wind_speed_m_s: "m/s",
    ghi_kwh_m2_day: "kWh/m²/day",
    air_temperature_c: "°C",
    relative_humidity_pct: "%",
  };
  const SOURCES = [
    "station_observed",
    "on_site_measured",
    "reanalysis",
    "satellite_or_modeled_solar",
    "observation_based_hybrid",
    "climate_model_realization",
    "synthetic_test_fixture",
  ];
  const LEGACY_KEYS = ["ACCESS-CM2", "MRI-ESM2-0", "MIROC6"].flatMap((model) =>
    ["ssp245", "ssp585"].map((scenario) => model + "|" + scenario),
  );
  const LIMITATIONS = [
    "Modeled daily end-of-day dimensionless moisture-response index, not a material moisture measurement or deterioration probability.",
    "Fixed original GH WDR and EPW-derived solar transfer coefficients are geometric approximations; wind direction is contextual only.",
    "Each daily recurrence uses daily precipitation times daily mean scalar wind speed, not the sum of hourly rain-wind products.",
    "Initial-condition convergence does not establish physical moisture equilibrium. No moisture sensing, material calibration, observation matching or parameter optimization is performed.",
  ];
  function fail(s) {
    throw Error(s);
  }
  function canonical(value) {
    if (value === null || typeof value !== "object")
      return JSON.stringify(value);
    if (Array.isArray(value) || ArrayBuffer.isView(value))
      return "[" + Array.from(value, (x) => canonical(x)).join(",") + "]";
    return (
      "{" +
      Object.keys(value)
        .filter((k) => value[k] !== undefined)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(value[k]))
        .join(",") +
      "}"
    );
  }
  // SHA-256 over UTF-8 or exact bytes, also usable without a network/backend/WebCrypto key.
  function sha256(input) {
    const bytes =
      typeof input === "string"
        ? new TextEncoder().encode(input)
        : new Uint8Array(
            input.buffer || input,
            input.byteOffset || 0,
            input.byteLength || input.length,
          );
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
      0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
      0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
      0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
      0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
      0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
      0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
      0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const h = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
      0x1f83d9ab, 0x5be0cd19,
    ]);
    const data = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
    data.set(bytes);
    data[bytes.length] = 128;
    const dv = new DataView(data.buffer),
      bits = bytes.length * 8;
    dv.setUint32(data.length - 8, Math.floor(bits / 0x100000000));
    dv.setUint32(data.length - 4, bits >>> 0);
    const w = new Uint32Array(64),
      rot = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < data.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + 4 * i);
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15],
          y = w[i - 2];
        w[i] =
          (w[i - 16] +
            (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) +
            w[i - 7] +
            (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10))) >>>
          0;
      }
      let [a, b, c, d, e, f, g, z] = h;
      for (let i = 0; i < 64; i++) {
        const t1 =
            (z +
              (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) +
              ((e & f) ^ (~e & g)) +
              K[i] +
              w[i]) >>>
            0,
          t2 =
            ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) +
              ((a & b) ^ (a & c) ^ (b & c))) >>>
            0;
        z = g;
        g = f;
        f = e;
        e = (d + t1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) >>> 0;
      }
      [a, b, c, d, e, f, g, z].forEach((x, i) => (h[i] = (h[i] + x) >>> 0));
    }
    return Array.from(h, (x) => x.toString(16).padStart(8, "0")).join("");
  }
  function checksum(x) {
    return sha256(canonical(x));
  }
  function dateNumber(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s))
      fail("Expected ISO calendar date YYYY-MM-DD: " + s);
    const y = +s.slice(0, 4),
      m = +s.slice(5, 7),
      d = +s.slice(8, 10),
      t = new Date(0);
    t.setUTCFullYear(y, m - 1, d);
    t.setUTCHours(0, 0, 0, 0);
    if (y < 1 || t.toISOString().slice(0, 10) !== s)
      fail("Invalid calendar date: " + s);
    return t.getTime() / DAY;
  }
  function dateString(n) {
    return new Date(n * DAY).toISOString().slice(0, 10);
  }
  function dateRange(a, b) {
    const first = dateNumber(a),
      last = dateNumber(b);
    if (last < first) fail("Start date exceeds end date");
    return Array.from({ length: last - first + 1 }, (_, i) =>
      dateString(first + i),
    );
  }
  function vpd(t, rh) {
    if (
      !Number.isFinite(t) ||
      t <= -237.3 ||
      t > 100 ||
      !Number.isFinite(rh) ||
      rh < 0 ||
      rh > 100
    )
      fail("Temperature/RH incompatible with original VPD formula");
    const value = 0.6108 * Math.exp((17.27 * t) / (t + 237.3)) * (1 - rh / 100);
    if (!Number.isFinite(value) || value < 0) fail("Invalid computed VPD");
    return value;
  }
  function deepFreeze(x) {
    if (x && typeof x === "object" && !Object.isFrozen(x)) {
      Object.freeze(x);
      for (const y of Object.values(x)) deepFreeze(y);
    }
    return x;
  }
  function parseCSV(text) {
    if (typeof text !== "string") fail("CSV text required");
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let row = [],
      cell = "",
      quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') {
        if (cell) fail("Malformed CSV quote");
        quoted = true;
      } else if (c === ",") {
        row.push(cell);
        cell = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell);
        if (row.some((x) => x !== "")) rows.push(row);
        row = [];
        cell = "";
      } else cell += c;
    }
    if (quoted) fail("Unterminated CSV quote");
    if (cell || row.length) {
      row.push(cell);
      rows.push(row);
    }
    if (!rows.length) fail("Empty CSV");
    const header = rows.shift();
    if (new Set(header).size !== header.length) fail("Duplicate CSV columns");
    for (const key of ["date", ...VARIABLES])
      if (!header.includes(key)) fail("Missing CSV column " + key);
    return rows.map((cells, i) => {
      if (cells.length !== header.length)
        fail("CSV row " + (i + 2) + " has incorrect field count");
      const r = {};
      header.forEach(
        (key, k) =>
          (r[key] =
            VARIABLES.includes(key) || key === "wind_direction_deg"
              ? cells[k].trim() === ""
                ? null
                : Number(cells[k])
              : cells[k]),
      );
      return r;
    });
  }
  function validateMetadata(m) {
    if (!m || typeof m !== "object" || Array.isArray(m))
      fail("Explicit weather dataset metadata required");
    for (const key of [
      "dataset_id",
      "schema_version",
      "source_type",
      "source_name",
      "station_or_grid_id",
      "timezone_or_day_boundary",
      "coverage_start",
      "coverage_end",
      "aggregation_method",
      "quality_control_policy",
    ])
      if (m[key] === undefined || m[key] === null || m[key] === "")
        fail("Missing weather metadata " + key);
    for (const key of ["dataset_id", "source_name", "station_or_grid_id"])
      if (typeof m[key] !== "string" || !m[key].trim())
        fail("Weather metadata " + key + " must be a nonempty string");
    if (
      typeof m.aggregation_method === "string"
        ? !m.aggregation_method.trim()
        : !m.aggregation_method ||
          typeof m.aggregation_method !== "object" ||
          Array.isArray(m.aggregation_method) ||
          !Object.keys(m.aggregation_method).length
    )
      fail(
        "Weather metadata aggregation_method must be a nonempty string or method object",
      );
    if (m.schema_version !== SCHEMA) fail("Unsupported daily weather schema");
    if (!SOURCES.includes(m.source_type))
      fail(
        "Unknown explicit source_type; filenames never determine observation status",
      );
    if (
      !Number.isFinite(m.latitude) ||
      m.latitude < -90 ||
      m.latitude > 90 ||
      !Number.isFinite(m.longitude) ||
      m.longitude < -180 ||
      m.longitude > 180
    )
      fail("Invalid dataset latitude/longitude");
    if (typeof m.timezone_or_day_boundary !== "string")
      fail("Explicit IANA timezone/day-boundary string required");
    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: m.timezone_or_day_boundary,
      }).format();
    } catch {
      fail("Invalid IANA timezone/day boundary");
    }
    dateRange(m.coverage_start, m.coverage_end);
    for (const key of VARIABLES) {
      if (m.units?.[key] !== UNITS[key])
        fail(
          "Incompatible or missing unit for " +
            key +
            "; expected " +
            UNITS[key],
        );
      if (
        !m.variable_provenance?.[key] ||
        !["string", "object"].includes(typeof m.variable_provenance[key])
      )
        fail("Missing variable-level provenance for " + key);
    }
    for (const key of VARIABLES) {
      const p = m.variable_provenance[key];
      if (
        (typeof p === "string" && !p.trim()) ||
        (typeof p === "object" &&
          (!p ||
            !Object.keys(p).length ||
            !Object.values(p).some((v) => typeof v === "string" && v.trim())))
      )
        fail("Empty variable-level provenance for " + key);
    }
    const qc = m.quality_control_policy;
    if (
      typeof qc !== "object" ||
      !Array.isArray(qc.accepted_flags) ||
      !qc.accepted_flags.length ||
      qc.accepted_flags.some((x) => typeof x !== "string")
    )
      fail("quality_control_policy requires explicit accepted_flags strings");
    return m;
  }
  function intervals(dates) {
    if (!dates.length) return [];
    const out = [];
    let start = dates[0],
      last = start;
    for (let i = 1; i < dates.length; i++) {
      if (dateNumber(dates[i]) !== dateNumber(last) + 1) {
        out.push({
          start,
          end: last,
          days: dateNumber(last) - dateNumber(start) + 1,
        });
        start = dates[i];
      }
      last = dates[i];
    }
    out.push({
      start,
      end: last,
      days: dateNumber(last) - dateNumber(start) + 1,
    });
    return out;
  }
  function validateDataset(input) {
    const metadata = structuredClone(validateMetadata(input?.metadata));
    if (!Array.isArray(input.records) || !input.records.length)
      fail("Weather records required");
    const records = structuredClone(input.records),
      validRecords = [],
      rejected = [],
      errors = [],
      fatalErrors = [],
      seen = new Set(),
      coverageByVariable = Object.fromEntries(VARIABLES.map((k) => [k, 0]));
    let previous = -Infinity;
    for (let i = 0; i < records.length; i++) {
      const r = records[i],
        rowErrors = [];
      let day;
      try {
        day = dateNumber(r.date);
      } catch (e) {
        rowErrors.push(e.message);
      }
      if (Number.isFinite(day)) {
        if (seen.has(r.date))
          fatalErrors.push("Duplicate daily record " + r.date);
        seen.add(r.date);
        if (day <= previous)
          fatalErrors.push(
            "Records are not strictly chronological at " + r.date,
          );
        previous = day;
        if (
          day < dateNumber(metadata.coverage_start) ||
          day > dateNumber(metadata.coverage_end)
        )
          fatalErrors.push("Record outside declared coverage " + r.date);
      }
      for (const key of VARIABLES) {
        const v = r[key];
        if (typeof v !== "number" || !Number.isFinite(v))
          rowErrors.push("Missing/nonfinite " + key);
        else {
          let ok = true;
          if (key === "relative_humidity_pct" && (v < 0 || v > 100)) ok = false;
          if (
            key !== "air_temperature_c" &&
            key !== "relative_humidity_pct" &&
            v < 0
          )
            ok = false;
          if (key === "air_temperature_c" && (v <= -237.3 || v > 100))
            ok = false;
          if (ok) coverageByVariable[key]++;
          else rowErrors.push("Invalid " + key);
        }
      }
      if (
        Number.isFinite(r.air_temperature_c) &&
        Number.isFinite(r.relative_humidity_pct)
      )
        try {
          vpd(r.air_temperature_c, r.relative_humidity_pct);
        } catch (e) {
          rowErrors.push(e.message);
        }
      if (
        Number.isFinite(r.precipitation_mm) &&
        Number.isFinite(r.wind_speed_m_s) &&
        !Number.isFinite(r.precipitation_mm * r.wind_speed_m_s)
      )
        rowErrors.push("Nonfinite derived precipitation-wind product");
      const flag = r.quality_flag === undefined ? "" : String(r.quality_flag);
      if (
        !metadata.quality_control_policy.accepted_flags.includes(flag) ||
        (metadata.quality_control_policy.rejected_flags || []).includes(flag)
      )
        rowErrors.push("Rejected/unrecognized quality flag " + flag);
      if (
        r.wind_direction_deg !== undefined &&
        r.wind_direction_deg !== null &&
        (!Number.isFinite(r.wind_direction_deg) ||
          r.wind_direction_deg < 0 ||
          r.wind_direction_deg > 360)
      )
        rowErrors.push("Invalid optional wind direction");
      if (rowErrors.length) {
        rejected.push({
          index: i,
          date: r.date,
          reasons: rowErrors,
          record: r,
        });
        errors.push(...rowErrors.map((s) => "Row " + (i + 1) + ": " + s));
      } else validRecords.push(r);
    }
    const validSet = new Set(validRecords.map((r) => r.date)),
      missingDates = dateRange(
        metadata.coverage_start,
        metadata.coverage_end,
      ).filter((d) => !validSet.has(d));
    return {
      metadata,
      records,
      validRecords,
      checksum: checksum({ metadata, records }),
      quality: {
        imported: records.length,
        valid: validRecords.length,
        rejected: rejected.length,
        rejectedRecords: rejected,
        missingDates,
        missingIntervals: intervals(missingDates),
        contiguousPeriods: intervals(validRecords.map((r) => r.date)),
        coverageByVariable,
        errors,
        fatalErrors: [...new Set(fatalErrors)],
        noGapFilling: true,
      },
      originalSource: input.originalSource || null,
    };
  }
  function importJSON(text) {
    let parsed;
    try {
      parsed = typeof text === "string" ? JSON.parse(text) : text;
    } catch {
      fail("Invalid weather JSON");
    }
    return validateDataset({
      ...parsed,
      originalSource:
        typeof text === "string"
          ? { format: "json", checksum: sha256(text), text }
          : parsed.originalSource,
    });
  }
  function importCSV(text, metadata) {
    if (typeof metadata === "string")
      try {
        metadata = JSON.parse(metadata);
      } catch {
        fail("Invalid weather metadata JSON");
      }
    return validateDataset({
      metadata,
      records: parseCSV(text),
      originalSource: { format: "csv", checksum: sha256(text), text },
    });
  }
  function requireDataset(dataset) {
    if (!dataset?.checksum) fail("Validated weather dataset required");
    const checked = validateDataset(dataset);
    if (checked.checksum !== dataset.checksum)
      fail("Weather dataset checksum mismatch; source data changed");
    if (checked.quality.fatalErrors.length)
      fail(checked.quality.fatalErrors.join("; "));
    return checked;
  }
  function completeRecords(dataset, start, end) {
    const checked = requireDataset(dataset),
      lookup = new Map(checked.validRecords.map((r) => [r.date, r])),
      dates = dateRange(start, end),
      missing = dates.filter((d) => !lookup.has(d));
    if (missing.length)
      fail(
        "Unresolved weather gap: " +
          missing[0] +
          (missing.length > 1
            ? " through " + missing[missing.length - 1]
            : "") +
          "; select a complete contiguous interval",
      );
    return dates.map((d) => lookup.get(d));
  }
  function freezeProfile(payload) {
    const p = JSON.parse(JSON.stringify(payload));
    delete p.checksum;
    p.checksum = checksum(p);
    return validateProfile(p);
  }
  function validateProfile(input) {
    const p =
      typeof input === "string"
        ? JSON.parse(input)
        : JSON.parse(JSON.stringify(input));
    if (p?.schema_version !== PROFILE_SCHEMA)
      fail("Unsupported normalization profile schema");
    for (const key of [
      "profile_id",
      "reference_dataset_id",
      "source_dataset_checksum",
      "reference_start",
      "reference_end",
      "valid_reference_day_count",
      "profile_type",
      "source_type",
      "mean_convention",
      "quality_control_policy",
      "provenance",
      "limitations",
    ])
      if (p[key] === undefined || p[key] === null || p[key] === "")
        fail("Missing normalization profile " + key);
    for (const key of ["profile_id", "reference_dataset_id"])
      if (typeof p[key] !== "string" || !p[key].trim())
        fail("Normalization profile " + key + " must be a nonempty string");
    if (!/^[a-f0-9]{64}$/.test(p.source_dataset_checksum))
      fail("Invalid reference dataset checksum");
    const count = dateRange(p.reference_start, p.reference_end).length;
    if (p.valid_reference_day_count !== count)
      fail("Reference-day count must match complete explicit reference dates");
    for (const k of ["rain_wind", "solar", "vpd"])
      if (!Number.isFinite(p.denominators?.[k]) || p.denominators[k] <= 0)
        fail(
          "Normalization denominator " +
            k +
            " must be finite and strictly positive",
        );
    if (
      !SOURCES.includes(p.source_type) ||
      !["explicit_reference_weather", "frozen_legacy_reference"].includes(
        p.profile_type,
      )
    )
      fail("Invalid normalization profile source/type");
    if (
      p.units?.rain_wind !== "mm·m/s" ||
      p.units?.solar !== "kWh/m²/day" ||
      p.units?.vpd !== "kPa"
    )
      fail("Incompatible normalization profile units");
    if (
      !p.provenance ||
      typeof p.provenance !== "object" ||
      Array.isArray(p.provenance) ||
      !Object.keys(p.provenance).length ||
      !p.quality_control_policy ||
      typeof p.quality_control_policy !== "object" ||
      Array.isArray(p.quality_control_policy) ||
      !Object.keys(p.quality_control_policy).length ||
      !Array.isArray(p.limitations)
    )
      fail("Normalization profile provenance/QC/limitations required");
    if (
      p.profile_type === "frozen_legacy_reference" &&
      (p.source_type !== "climate_model_realization" ||
        !LEGACY_KEYS.includes(p.provenance.experiment) ||
        p.reference_start !== "2021-01-01" ||
        p.reference_end !== "2031-12-31")
    )
      fail(
        "Frozen legacy reference must identify one exact original experiment and2021–2031period",
      );
    const expected = p.checksum;
    delete p.checksum;
    if (expected !== checksum(p))
      fail("Normalization profile checksum mismatch");
    p.checksum = expected;
    return deepFreeze(p);
  }
  function createProfile(dataset, options) {
    const rows = completeRecords(dataset, options?.start, options?.end);
    let r = 0,
      s = 0,
      v = 0;
    for (const x of rows) {
      r += x.precipitation_mm * x.wind_speed_m_s;
      s += x.ghi_kwh_m2_day;
      v += vpd(x.air_temperature_c, x.relative_humidity_pct);
    }
    return freezeProfile({
      schema_version: PROFILE_SCHEMA,
      profile_id:
        options.profile_id ||
        "reference-" +
          dataset.metadata.dataset_id +
          "-" +
          options.start +
          "-" +
          options.end,
      profile_type: "explicit_reference_weather",
      reference_dataset_id: dataset.metadata.dataset_id,
      source_dataset_checksum: dataset.checksum,
      reference_start: options.start,
      reference_end: options.end,
      valid_reference_day_count: rows.length,
      denominators: {
        rain_wind: r / rows.length,
        solar: s / rows.length,
        vpd: v / rows.length,
      },
      source_type: dataset.metadata.source_type,
      units: { rain_wind: "mm·m/s", solar: "kWh/m²/day", vpd: "kPa" },
      mean_convention:
        "Equal daily arithmetic mean of P×daily mean wind, daily horizontal irradiation and original-formula daily VPD; no clipping.",
      quality_control_policy: dataset.metadata.quality_control_policy,
      provenance: {
        source_name: dataset.metadata.source_name,
        station_or_grid_id: dataset.metadata.station_or_grid_id,
        variable_provenance: dataset.metadata.variable_provenance,
        timezone_or_day_boundary: dataset.metadata.timezone_or_day_boundary,
      },
      limitations: [
        "Explicit selected reference period; not automatically representative observed climatology.",
        ...(rows.length < 365
          ? [
              "Short reference period below365days; event-based normalization is not a climatological baseline.",
            ]
          : []),
        "Frozen profile applies unchanged across every analysis window.",
      ],
      created_at: options.created_at || new Date().toISOString(),
    });
  }
  function legacyProfile(raw, key) {
    if (
      !raw ||
      raw.length < 4017 * 5 ||
      typeof key !== "string" ||
      !LEGACY_KEYS.includes(key)
    )
      fail(
        "Explicit legacy experiment and complete2021–2031 raw records required",
      );
    let r = 0,
      s = 0,
      v = 0;
    for (let i = 0; i < 4017; i++) {
      const p = i * 5;
      r += raw[p] * raw[p + 1];
      s += raw[p + 2];
      v += vpd(raw[p + 3], raw[p + 4]);
    }
    return freezeProfile({
      schema_version: PROFILE_SCHEMA,
      profile_id: "frozen-legacy-" + key,
      profile_type: "frozen_legacy_reference",
      reference_dataset_id: "legacy:" + key,
      source_dataset_checksum: sha256(
        new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength),
      ),
      reference_start: "2021-01-01",
      reference_end: "2031-12-31",
      valid_reference_day_count: 4017,
      denominators: { rain_wind: r / 4017, solar: s / 4017, vpd: v / 4017 },
      source_type: "climate_model_realization",
      units: { rain_wind: "mm·m/s", solar: "kWh/m²/day", vpd: "kPa" },
      mean_convention:
        "Exact legacy climate() arithmetic means across first4017days,2021–2031 inclusive; no change to legacy outputs.",
      quality_control_policy: {
        policy:
          "Unchanged embedded legacy records; implementation-parity reference only",
      },
      provenance: {
        experiment: key,
        source_name: "Original embedded CMIP6 experiment",
        timezone_or_day_boundary: "UTC",
      },
      limitations: [
        "Climate-model-derived normalization, not observed climatology.",
        "Explicit implementation parity/control comparison; never silently selected.",
      ],
    });
  }
  function prepareSpatial(spatial) {
    const f = spatial?.face_data,
      g = spatial?.geometry,
      n = spatial?.metadata?.face_count;
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      !f ||
      !g?.face_areas ||
      g.face_areas.length !== n
    )
      fail("Original spatial geometry/areas required");
    const max = (a) => a.reduce((m, x) => Math.max(m, x), 0);
    for (const key of [
      "wdr_base",
      "sr_base",
      "k_annual",
      "k_spring",
      "k_summer",
      "k_autumn",
      "k_winter",
    ])
      if (
        f[key]?.length !== n ||
        f[key].some((x) => !Number.isFinite(x) || x < 0)
      )
        fail("Invalid original spatial coefficient " + key);
    const wmax = max(f.wdr_base),
      smax = max(f.sr_base),
      kmax = max(f.k_annual);
    if (Math.min(wmax, smax, kmax) <= 0)
      fail("Positive original spatial normalizers required");
    const areas = Float64Array.from(g.face_areas);
    if (areas.some((x) => !Number.isFinite(x) || x <= 0))
      fail("Invalid original face areas");
    return {
      n,
      W: Float64Array.from(f.wdr_base, (x) => x / wmax),
      S: Float64Array.from(f.sr_base, (x) => x / smax),
      K: ["k_annual", "k_spring", "k_summer", "k_autumn", "k_winter"].map((k) =>
        Float64Array.from(f[k], (x) => x / kmax),
      ),
      areas,
      totalArea: areas.reduce((s, a) => s + a, 0),
      geometryIdentity: spatial.metadata.mesh_id,
      sites: (spatial.monitoring_sites || []).map((x) => ({ ...x })),
      centers: g.face_centers,
      orientations: f.orientation_ids,
      units: spatial.metadata.model_units,
      coordinateSystem: spatial.metadata.coordinate_system,
      rawWDR: f.wdr_base,
    };
  }
  function season(date) {
    const m = +date.slice(5, 7);
    return m >= 3 && m <= 5
      ? 1
      : m >= 6 && m <= 8
        ? 2
        : m >= 9 && m <= 11
          ? 3
          : 4;
  }
  function validateConfig(dataset, profile, input) {
    validateProfile(profile);
    const c = { ...input };
    for (const key of ["analysisStart", "analysisEnd"]) dateNumber(c[key]);
    if (![0, 1].includes(c.method))
      fail("Solar method must be Annual0 or Seasonal1");
    for (const k of ["a", "b", "th"])
      if (!Number.isFinite(c[k]) || c[k] < 0 || c[k] > 1)
        fail("Simulation " + k + " must be finite within0–1");
    if (
      !Number.isFinite(c.initialState) ||
      c.initialState < 0 ||
      c.initialState > 1
    )
      fail("Explicit initial index in0–1 required");
    if (!["preceding_year", "custom", "none"].includes(c.warmupPolicy))
      fail("Explicit initialization/warm-up policy required");
    if (c.warmupPolicy === "preceding_year") {
      if (c.analysisStart.slice(5) !== "01-01")
        fail(
          "Legacy-compatible preceding-year initialization requires analysis start January1; choose custom for events",
        );
      c.warmupStart =
        String(+c.analysisStart.slice(0, 4) - 1).padStart(4, "0") + "-01-01";
    } else if (c.warmupPolicy === "none") c.warmupStart = c.analysisStart;
    else if (dateNumber(c.warmupStart) > dateNumber(c.analysisStart))
      fail("Warm-up start exceeds analysis start");
    c.warmupDays = dateNumber(c.analysisStart) - dateNumber(c.warmupStart);
    if (c.warmupDays < 0) fail("Invalid warm-up duration");
    c.days = dateRange(c.analysisStart, c.analysisEnd).length;
    for (const row of completeRecords(dataset, c.warmupStart, c.analysisEnd))
      forcing(row, profile);
    return c;
  }
  function signature(spatial, dataset, profile, config) {
    const c = validateConfig(dataset, profile, config);
    return checksum({
      namespace: "observed-weather-v8.1",
      geometry: spatial.geometryIdentity,
      weather: dataset.checksum,
      profile: profile.checksum,
      config: c,
    });
  }
  function forcing(row, profile) {
    const R = row.precipitation_mm * row.wind_speed_m_s,
      S = row.ghi_kwh_m2_day,
      V = vpd(row.air_temperature_c, row.relative_humidity_pct);
    const output = {
      ...row,
      vpd_kpa: V,
      normalized_rain_wind: R / profile.denominators.rain_wind,
      normalized_solar: S / profile.denominators.solar,
      normalized_vpd: V / profile.denominators.vpd,
    };
    if (
      ["normalized_rain_wind", "normalized_solar", "normalized_vpd"].some(
        (k) => !Number.isFinite(output[k]),
      )
    )
      fail(
        "Normalized forcing exceeds finite numeric range; reference profile cannot support this forcing",
      );
    return output;
  }
  function dayCoefficients(row, profile, c) {
    return {
      r:
        (c.a * (row.precipitation_mm * row.wind_speed_m_s)) /
        profile.denominators.rain_wind,
      s: (0.5 * c.b * row.ghi_kwh_m2_day) / profile.denominators.solar,
      d:
        0.03 +
        (0.5 * c.b * vpd(row.air_temperature_c, row.relative_humidity_pct)) /
          profile.denominators.vpd,
    };
  }
  function step(M, spatial, row, profile, c) {
    const z = dayCoefficients(row, profile, c),
      k = c.method ? spatial.K[season(row.date)] : spatial.S;
    for (let i = 0; i < spatial.n; i++)
      M[i] =
        (1 - (1 - M[i]) * Math.exp(-z.r * spatial.W[i])) *
        Math.exp(-(z.d + z.s * k[i]));
    return M;
  }
  const tick = () => new Promise((r) => setTimeout(r, 0));
  async function simulate(spatial, dataset, profile, input, options = {}) {
    const began =
        typeof performance !== "undefined" ? performance.now() : Date.now(),
      c = validateConfig(dataset, profile, input),
      rows = completeRecords(dataset, c.warmupStart, c.analysisEnd),
      sig = signature(spatial, dataset, profile, c),
      n = spatial.n,
      M = new Float64Array(n).fill(c.initialState),
      mean = new Float64Array(n),
      peak = new Float64Array(n),
      wetDays = new Uint32Array(n),
      longest = new Uint32Array(n),
      events = new Uint32Array(n),
      run = new Uint32Array(n),
      prev = new Uint8Array(n),
      low = new Float64Array(n),
      half = new Float64Array(n).fill(0.5),
      high = new Float64Array(n).fill(1),
      areaWeightedSpread = new Float64Array(rows.length),
      initialBuilding = [
        new Float64Array(rows.length),
        new Float64Array(rows.length),
        new Float64Array(rows.length),
      ],
      buildingDaily = new Float64Array(c.days),
      warmupBuilding = new Float64Array(c.warmupDays),
      checkpoints = [],
      stride = Math.max(14, Math.ceil(c.days / 24));
    let endWarmupSpread = c.warmupDays === 0 ? 1 : null;
    for (let j = 0; j < rows.length; j++) {
      if (options.isCancelled?.()) fail("Observed simulation cancelled");
      const record = j >= c.warmupDays,
        dindex = j - c.warmupDays;
      if (record && dindex % stride === 0)
        checkpoints.push({ index: dindex, state: new Float64Array(M) });
      const row = rows[j],
        z = dayCoefficients(row, profile, c),
        k = c.method ? spatial.K[season(row.date)] : spatial.S;
      let sum = 0,
        spread = 0,
        loSum = 0,
        halfSum = 0,
        hiSum = 0;
      for (let i = 0; i < n; i++) {
        const er = Math.exp(-z.r * spatial.W[i]),
          ed = Math.exp(-(z.d + z.s * k[i]));
        const m = (1 - (1 - M[i]) * er) * ed;
        M[i] = m;
        low[i] = (1 - (1 - low[i]) * er) * ed;
        half[i] = (1 - (1 - half[i]) * er) * ed;
        high[i] = (1 - (1 - high[i]) * er) * ed;
        sum += m * spatial.areas[i];
        spread += (high[i] - low[i]) * spatial.areas[i];
        loSum += low[i] * spatial.areas[i];
        halfSum += half[i] * spatial.areas[i];
        hiSum += high[i] * spatial.areas[i];
        if (record) {
          mean[i] += m;
          if (m > peak[i]) peak[i] = m;
          const w = m >= c.th;
          if (w) {
            wetDays[i]++;
            run[i]++;
            if (run[i] > longest[i]) longest[i] = run[i];
            if (dindex > 0 && !prev[i]) events[i]++;
          } else run[i] = 0;
          prev[i] = w ? 1 : 0;
        }
      }
      areaWeightedSpread[j] = spread / spatial.totalArea;
      initialBuilding[0][j] = loSum / spatial.totalArea;
      initialBuilding[1][j] = halfSum / spatial.totalArea;
      initialBuilding[2][j] = hiSum / spatial.totalArea;
      if (record) buildingDaily[dindex] = sum / spatial.totalArea;
      else warmupBuilding[j] = sum / spatial.totalArea;
      if (j === c.warmupDays - 1) endWarmupSpread = areaWeightedSpread[j];
      if (j % 8 === 0 || j === rows.length - 1) {
        options.onProgress?.({
          completed: j + 1,
          total: rows.length,
          message: "Simulating actual-date forcing " + row.date,
        });
        await tick();
      }
    }
    const persistence = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      mean[i] /= c.days;
      persistence[i] = (wetDays[i] / c.days) * 100;
    }
    const endAnalysisSpread = areaWeightedSpread[rows.length - 1],
      maxAnalysisSpread = areaWeightedSpread
        .subarray(c.warmupDays)
        .reduce((m, x) => Math.max(m, x), 0),
      result = {
        signature: sig,
        config: c,
        dates: rows.slice(c.warmupDays).map((r) => r.date),
        warmupDates: rows.slice(0, c.warmupDays).map((r) => r.date),
        metrics: { mean, peak, persistence, longest, events, wetDays },
        buildingDaily,
        warmupBuilding,
        initialization: {
          initialStates: [0, 0.5, 1],
          dates: rows.map((r) => r.date),
          areaWeightedSpread,
          areaWeightedStates: initialBuilding,
          endWarmupSpread,
          endAnalysisSpread,
          maxAnalysisSpread,
          warning: Math.max(endWarmupSpread, maxAnalysisSpread) > 0.01,
          warningBasis:
            "Maximum end-of-warm-up or analysis-day original-area mean spread exceeds0.01 index; exploratory descriptive threshold, not sensor error.",
          warningThreshold: 0.01,
          convention:
            "Three alternative initial index states at warm-up start; same forcing/parameters; convergence does not prove physical equilibrium.",
        },
        weather: rows.slice(c.warmupDays).map((r) => forcing(r, profile)),
        warmupWeather: rows
          .slice(0, c.warmupDays)
          .map((r) => forcing(r, profile)),
        provenance: {
          weatherDatasetId: dataset.metadata.dataset_id,
          weatherChecksum: dataset.checksum,
          sourceType: dataset.metadata.source_type,
          metadata: dataset.metadata,
          profileId: profile.profile_id,
          profileChecksum: profile.checksum,
          profile,
          geometryIdentity: spatial.geometryIdentity,
          dailyStateConvention:
            "End of declared daily calendar interval; [interval_start,interval_end), not instantaneous sensor moisture",
          longestConvention:
            "Wet runs are truncated at analysis-window boundaries; warm-up excluded",
          eventConvention:
            "Dry-to-wet transitions after first analysis day only; initially wet first day is not an event",
          limitations: [...LIMITATIONS, ...profile.limitations],
        },
        siteHistories: {},
        performance: {
          elapsedMs:
            (typeof performance !== "undefined"
              ? performance.now()
              : Date.now()) - began,
          daysProcessed: rows.length,
          analysisDays: c.days,
          warmupDays: c.warmupDays,
          faceCount: n,
          fullBuildingDailyHistoryStored: false,
          checkpointCount: checkpoints.length,
          checkpointStride: stride,
        },
        _spatial: spatial,
        _dataset: dataset,
        _profile: profile,
        _rows: rows,
        _checkpoints: checkpoints,
        _mapCache: new Map(),
        _historyCache: new Map(),
      };
    for (const face of [
      ...new Set(options.siteIds || spatial.sites.map((s) => s.face_id)),
    ].slice(0, 32))
      result.siteHistories[face] = historyForFace(result, face);
    result.performance.elapsedMs =
      (typeof performance !== "undefined" ? performance.now() : Date.now()) -
      began;
    result.performance.initialSiteHistoryLimit = 32;
    return result;
  }
  function mapAt(result, date) {
    const index = result.dates.indexOf(date);
    if (index < 0) fail("Requested day is outside analyzed forcing coverage");
    if (result._mapCache.has(index)) {
      const v = result._mapCache.get(index);
      result._mapCache.delete(index);
      result._mapCache.set(index, v);
      return v;
    }
    let checkpoint = result._checkpoints[0];
    for (const cp of result._checkpoints)
      if (cp.index <= index) checkpoint = cp;
      else break;
    const M = new Float64Array(checkpoint.state);
    for (let d = checkpoint.index; d <= index; d++)
      step(
        M,
        result._spatial,
        result._rows[result.config.warmupDays + d],
        result._profile,
        result.config,
      );
    result._mapCache.set(index, M);
    while (result._mapCache.size > 4)
      result._mapCache.delete(result._mapCache.keys().next().value);
    return M;
  }
  function historyForFace(result, face) {
    if (!Number.isInteger(face) || face < 0 || face >= result._spatial.n)
      fail("Invalid original Face ID");
    if (result._historyCache.has(face)) {
      const h = result._historyCache.get(face);
      result._historyCache.delete(face);
      result._historyCache.set(face, h);
      return h;
    }
    const s = result._spatial,
      c = result.config,
      all = new Float64Array(result._rows.length),
      diagnostics = [
        new Float64Array(all.length),
        new Float64Array(all.length),
        new Float64Array(all.length),
      ];
    let M = c.initialState,
      states = [0, 0.5, 1];
    for (let j = 0; j < all.length; j++) {
      const r = result._rows[j],
        z = dayCoefficients(r, result._profile, c),
        k = c.method ? s.K[season(r.date)] : s.S,
        er = Math.exp(-z.r * s.W[face]),
        ed = Math.exp(-(z.d + z.s * k[face]));
      M = (1 - (1 - M) * er) * ed;
      all[j] = M;
      for (let k = 0; k < 3; k++) {
        states[k] = (1 - (1 - states[k]) * er) * ed;
        diagnostics[k][j] = states[k];
      }
    }
    const h = {
      face,
      dates: result.dates,
      series: all.slice(c.warmupDays),
      warmupDates: result.warmupDates,
      warmupSeries: all.slice(0, c.warmupDays),
      initializationSeries: diagnostics,
      initializationSummary: (() => {
        const spread = Float64Array.from(
            diagnostics[2],
            (v, i) => v - diagnostics[0][i],
          ),
          endWarmupSpread = c.warmupDays ? spread[c.warmupDays - 1] : 1,
          maxAnalysisSpread = spread
            .subarray(c.warmupDays)
            .reduce((m, x) => Math.max(m, x), 0);
        return {
          endWarmupSpread,
          endAnalysisSpread: spread.at(-1),
          maxAnalysisSpread,
          warning: Math.max(endWarmupSpread, maxAnalysisSpread) > 0.01,
          warningThreshold: 0.01,
        };
      })(),
      allDates: result._rows.map((r) => r.date),
      statistics: Object.fromEntries(
        Object.entries(result.metrics).map(([k, v]) => [k, v[face]]),
      ),
    };
    result._historyCache.set(face, h);
    while (result._historyCache.size > 32)
      result._historyCache.delete(result._historyCache.keys().next().value);
    return h;
  }
  function publicResult(result) {
    const out = {};
    for (const [k, v] of Object.entries(result))
      if (!k.startsWith("_")) out[k] = v;
    return out;
  }
  function timezoneInterval(date, timezone) {
    const start = dateNumber(date),
      next = start + 1;
    const localInstant = (number) => {
      const target = dateString(number),
        y = +target.slice(0, 4),
        m = +target.slice(5, 7),
        d = +target.slice(8, 10);
      if (timezone === "UTC") return new Date(number * DAY).toISOString();
      let t = number * DAY;
      const format = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      });
      for (let i = 0; i < 5; i++) {
        const p = Object.fromEntries(
          format.formatToParts(new Date(t)).map((x) => [x.type, x.value]),
        );
        const represented = Date.UTC(
            +p.year,
            +p.month - 1,
            +p.day,
            +p.hour,
            +p.minute,
            +p.second,
          ),
          delta = Date.UTC(y, m - 1, d) - represented;
        t += delta;
        if (!delta) break;
      }
      const p = Object.fromEntries(
        format.formatToParts(new Date(t)).map((x) => [x.type, x.value]),
      );
      if (+p.year !== y || +p.month !== m || +p.day !== d || +p.hour !== 0)
        fail("Declared daily boundary cannot be represented for " + date);
      return new Date(t).toISOString();
    };
    return {
      interval_start: localInstant(start),
      interval_end: localInstant(next),
      boundary_timezone: timezone,
    };
  }
  function validatePlan(input, spatial) {
    const p =
      typeof input === "string"
        ? JSON.parse(input)
        : JSON.parse(JSON.stringify(input));
    if (p?.schemaVersion !== "avery-monitoring-plan/1.0")
      fail("Unsupported V7.3 monitoring-plan schema");
    if (p.sourceGeometryIdentity !== spatial.geometryIdentity)
      fail("Monitoring plan geometry identity mismatch");
    if (
      typeof p.planId !== "string" ||
      !p.planId ||
      !p.climateConfiguration ||
      typeof p.climateConfiguration !== "object" ||
      Array.isArray(p.climateConfiguration) ||
      !Object.keys(p.climateConfiguration).length ||
      typeof p.sourceAnalysisSignature !== "string" ||
      !p.sourceAnalysisSignature
    )
      fail("Monitoring plan source configuration/provenance required");
    const selectionConfig = p.climateConfiguration;
    if (
      typeof selectionConfig.model !== "string" ||
      !selectionConfig.model.trim() ||
      !["ssp245", "ssp585"].includes(selectionConfig.scenario) ||
      !Number.isInteger(selectionConfig.year) ||
      selectionConfig.year < 2026 ||
      selectionConfig.year > 2046 ||
      ![0, 1].includes(selectionConfig.method) ||
      !["referenceStart", "futureStart"].every(
        (k) =>
          Number.isInteger(selectionConfig[k]) &&
          selectionConfig[k] >= 2022 &&
          selectionConfig[k] <= 2042,
      )
    )
      fail(
        "Monitoring plan source climate configuration is incomplete or outside V7.3 schema ranges",
      );
    if (
      p.coordinateUnits !== spatial.units ||
      p.coordinateSystem !== spatial.coordinateSystem
    )
      fail("Monitoring plan coordinate units/system mismatch");
    if (!Array.isArray(p.sites) || !p.sites.length)
      fail("Monitoring plan sites required");
    const ids = new Set(),
      faces = new Set();
    for (const s of p.sites) {
      if (!Number.isInteger(s.faceId) || s.faceId < 0 || s.faceId >= spatial.n)
        fail("Invalid monitoring plan original Face ID");
      if (s.originalFaceId !== undefined && s.originalFaceId !== s.faceId)
        fail("Misaligned monitoring plan Face IDs");
      if (
        typeof s.siteId !== "string" ||
        !s.siteId ||
        ids.has(s.siteId) ||
        faces.has(s.faceId)
      )
        fail("Duplicate/invalid plan Site ID or Face ID");
      for (const flag of [
        "fieldVerified",
        "userApproved",
        "existing",
        "proposed",
        "locked",
      ])
        if (s[flag] !== undefined && typeof s[flag] !== "boolean")
          fail("Monitoring plan " + flag + " must be an explicit boolean");
      const originalSite = spatial.sites.find((x) => x.face_id === s.faceId),
        originalIdentity = !!originalSite;
      if (
        (s.existing !== undefined && s.existing !== originalIdentity) ||
        (s.proposed !== undefined && s.proposed === originalIdentity)
      )
        fail("Monitoring plan original supplied-site identity mismatch");
      if (
        s.existingSite &&
        (!originalSite ||
          s.existingSite.face_id !== s.faceId ||
          s.existingSite.label !== originalSite.label)
      )
        fail("Monitoring plan supplied-site identity/name mismatch");
      s.existing = originalIdentity;
      s.proposed = !originalIdentity;
      if (
        s.coordinateUnits !== undefined &&
        s.coordinateUnits !== spatial.units
      )
        fail("Monitoring plan site coordinate unit mismatch");
      if (
        s.orientation !== undefined &&
        spatial.orientations &&
        String(s.orientation) !== String(spatial.orientations[s.faceId])
      )
        fail("Monitoring plan original orientation mismatch");
      if (
        s.originalFaceArea !== undefined &&
        (!Number.isFinite(s.originalFaceArea) ||
          Math.abs(s.originalFaceArea - spatial.areas[s.faceId]) > 1e-8)
      )
        fail("Monitoring plan original face area mismatch");
      ids.add(s.siteId);
      faces.add(s.faceId);
      if (
        !Array.isArray(s.originalCoordinates) ||
        s.originalCoordinates.length !== 3 ||
        s.originalCoordinates.some((x) => !Number.isFinite(x))
      )
        fail("Monitoring plan original coordinates required");
      for (let k = 0; k < 3; k++)
        if (
          Math.abs(
            s.originalCoordinates[k] - spatial.centers[3 * s.faceId + k],
          ) > 1e-6
        )
          fail(
            "Monitoring plan original coordinate mismatch at Face " + s.faceId,
          );
    }
    return p;
  }
  function exportPredictions(
    result,
    dataset,
    profile,
    sites,
    plan = null,
    options = {},
  ) {
    if (
      result.provenance.weatherChecksum !== dataset.checksum ||
      result.provenance.profileChecksum !== profile.checksum
    )
      fail("Prediction source/profile checksum mismatch");
    if (plan) validatePlan(plan, result._spatial);
    const ids = new Set(),
      records = [],
      siteMetadata = [];
    for (const site of sites) {
      const face = site.faceId ?? site.originalFaceId ?? site.face_id,
        id = site.siteId || site.site_id || "original-F" + face;
      if (ids.has(id)) fail("Duplicate prediction site ID");
      ids.add(id);
      const h = historyForFace(result, face);
      siteMetadata.push({
        ...site,
        siteId: id,
        faceId: face,
        periodMetrics: h.statistics,
        periodMetricParameters: {
          a: result.config.a,
          b: result.config.b,
          th: result.config.th,
          method: result.config.method,
        },
        baselineMetrics:
          result.config.a === 0.15 &&
          result.config.b === 0.2 &&
          result.config.th === 0.4
            ? h.statistics
            : null,
        baselineMetricDefinition:
          result.config.a === 0.15 &&
          result.config.b === 0.2 &&
          result.config.th === 0.4
            ? "Same actual weather, initialization and selected period at original exploratory baseline0.15/0.20/0.40; not calibrated."
            : "Not computed separately because current parameters differ from original exploratory baseline; periodMetrics describe current run.",
      });
      for (let d = 0; d < result.dates.length; d++) {
        const w = result.weather[d];
        records.push({
          site_id: id,
          original_face_id: face,
          date: w.date,
          ...timezoneInterval(
            w.date,
            dataset.metadata.timezone_or_day_boundary,
          ),
          predicted_moisture_index: h.series[d],
          precipitation_mm: w.precipitation_mm,
          wind_speed_m_s: w.wind_speed_m_s,
          ghi_kwh_m2_day: w.ghi_kwh_m2_day,
          air_temperature_c: w.air_temperature_c,
          relative_humidity_pct: w.relative_humidity_pct,
          vpd_kpa: w.vpd_kpa,
          normalized_rain_wind: w.normalized_rain_wind,
          normalized_solar: w.normalized_solar,
          normalized_vpd: w.normalized_vpd,
          quality_flag: w.quality_flag ?? "",
          weather_dataset_id: dataset.metadata.dataset_id,
          normalization_profile_id: profile.profile_id,
          run_id: options.runId || result.signature,
        });
      }
    }
    return {
      schema_version: "avery-observed-weather-prediction/1.0",
      run_id: options.runId || result.signature,
      created_at: new Date().toISOString(),
      signature: result.signature,
      weather_dataset_id: dataset.metadata.dataset_id,
      weather_checksum: dataset.checksum,
      weather_metadata: dataset.metadata,
      normalization_profile_id: profile.profile_id,
      normalization_profile_checksum: profile.checksum,
      normalization_profile: profile,
      geometry_identity: result._spatial.geometryIdentity,
      monitoring_plan_id: plan?.planId ?? null,
      selection_plan_provenance: plan
        ? {
            sourceAnalysisSignature: plan.sourceAnalysisSignature,
            climateConfiguration: plan.climateConfiguration,
            notWeatherForcing: true,
          }
        : null,
      analysis_start: result.config.analysisStart,
      analysis_end: result.config.analysisEnd,
      warmup_start: result.config.warmupStart,
      warmup_end: result.warmupDates.at(-1) || null,
      warmup_days: result.config.warmupDays,
      initial_state: result.config.initialState,
      initialization_policy: result.config.warmupPolicy,
      solar_method: result.config.method,
      alpha: result.config.a,
      beta: result.config.b,
      threshold: result.config.th,
      model_formula_version:
        "Original GH-derived V2.1 recurrence, arbitrary-date forcing V8.1",
      output_precision:
        "Float64 recurrence, summaries and exported selected-site histories; no threshold reclassification from rounded display histories",
      daily_boundary: dataset.metadata.timezone_or_day_boundary,
      end_of_day_convention: result.provenance.dailyStateConvention,
      data_quality: dataset.quality,
      limitations: result.provenance.limitations,
      sites: siteMetadata,
      records,
    };
  }
  function csvCell(v) {
    const s =
      v === undefined || v === null
        ? ""
        : typeof v === "object"
          ? JSON.stringify(v)
          : String(v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function predictionCSV(exported) {
    const columns = [
      "site_id",
      "original_face_id",
      "date",
      "interval_start",
      "interval_end",
      "predicted_moisture_index",
      ...VARIABLES,
      "vpd_kpa",
      "normalized_rain_wind",
      "normalized_solar",
      "normalized_vpd",
      "quality_flag",
      "weather_dataset_id",
      "normalization_profile_id",
      "run_id",
      "schema_version",
      "weather_checksum",
      "normalization_profile_checksum",
      "geometry_identity",
      "monitoring_plan_id",
      "analysis_start",
      "analysis_end",
      "daily_boundary",
      "warmup_start",
      "warmup_end",
      "warmup_days",
      "initial_state",
      "initialization_policy",
      "solar_method",
      "alpha",
      "beta",
      "threshold",
      "model_formula_version",
      "output_precision",
      "end_of_day_convention",
      "source_type",
      "source_name",
      "profile_rain_wind_denominator",
      "profile_solar_denominator",
      "profile_vpd_denominator",
      "period_metrics",
      "baseline_metrics",
      "quality_limitations",
    ];
    const shared = {
        ...exported,
        source_type: exported.weather_metadata.source_type,
        source_name: exported.weather_metadata.source_name,
        profile_rain_wind_denominator:
          exported.normalization_profile.denominators.rain_wind,
        profile_solar_denominator:
          exported.normalization_profile.denominators.solar,
        profile_vpd_denominator:
          exported.normalization_profile.denominators.vpd,
        quality_limitations: {
          quality_control_policy:
            exported.weather_metadata.quality_control_policy,
          valid_days: exported.data_quality.valid,
          rejected_rows: exported.data_quality.rejected,
          missing_dates: exported.data_quality.missingDates.length,
          model_limitations: exported.limitations,
          source_limitations: exported.weather_metadata.limitations || [],
          profile_limitations: exported.normalization_profile.limitations,
        },
      },
      sites = new Map(exported.sites.map((s) => [s.siteId, s]));
    return (
      [
        columns.join(","),
        ...exported.records.map((r) => {
          const site = sites.get(r.site_id),
            row = {
              ...shared,
              ...r,
              period_metrics: site.periodMetrics,
              baseline_metrics: site.baselineMetrics,
            };
          return columns.map((k) => csvCell(row[k])).join(",");
        }),
      ].join("\r\n") + "\r\n"
    );
  }
  function weatherTemplate() {
    return (
      [
        "date",
        ...VARIABLES,
        "wind_direction_deg",
        "quality_flag",
        "source_record_id",
        "notes",
      ].join(",") + "\r\n"
    );
  }
  function metadataTemplate() {
    return {
      dataset_id: "",
      schema_version: SCHEMA,
      source_type: "",
      source_name: "",
      station_or_grid_id: "",
      latitude: null,
      longitude: null,
      timezone_or_day_boundary: "",
      coverage_start: "",
      coverage_end: "",
      variable_provenance: Object.fromEntries(
        VARIABLES.map((k) => [
          k,
          { provider: "", product: "", method: "", url: "" },
        ]),
      ),
      units: { ...UNITS },
      aggregation_method: "",
      quality_control_policy: {
        accepted_flags: ["", "valid"],
        rejected_flags: ["invalid", "rejected", "missing"],
      },
      limitations: [
        "Empty metadata template only; replace source category and all provenance explicitly. No observations supplied.",
      ],
    };
  }
  return {
    VERSION: "8.1",
    SCHEMA,
    PROFILE_SCHEMA,
    VARIABLES,
    UNITS,
    SOURCES,
    LIMITATIONS,
    canonical,
    sha256,
    checksum,
    dateNumber,
    dateString,
    dateRange,
    timezoneInterval,
    vpd,
    parseCSV,
    validateDataset,
    importJSON,
    importCSV,
    requireDataset,
    completeRecords,
    createProfile,
    legacyProfile,
    validateProfile,
    prepareSpatial,
    season,
    validateConfig,
    signature,
    forcing,
    simulate,
    mapAt,
    historyForFace,
    publicResult,
    validatePlan,
    exportPredictions,
    predictionCSV,
    weatherTemplate,
    metadataTemplate,
  };
});

/**
 * FieldBoard core analysis engine.
 *
 * Pure JavaScript, zero dependencies. The same file is loaded by:
 *  - the Forge resolver (src/index.js) inside Atlassian's runtime,
 *  - the Node test-suite (test/core.test.js),
 *  - the standalone browser demo (demo/index.html).
 *
 * It analyses small field-survey datasets (census-style, tens of
 * respondents) the way an agricultural-extension researcher actually
 * works: data-quality audit first, descriptive statistics second,
 * Spearman rank correlations between candidate factors and an outcome
 * variable third, then a written findings report and follow-up tasks.
 */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------- CSV

  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    var s = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (inQuotes) {
        if (c === '"') {
          if (s[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
        } else { field += c; }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ',') {
        row.push(field); field = '';
      } else if (c === '\n') {
        row.push(field); field = '';
        rows.push(row); row = [];
      } else { field += c; }
    }
    if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); });
    if (rows.length < 2) return { headers: [], records: [] };
    var headers = rows[0].map(function (h) { return String(h).trim(); });
    var records = rows.slice(1).map(function (r) {
      var rec = {};
      headers.forEach(function (h, idx) { rec[h] = r[idx] === undefined ? '' : String(r[idx]).trim(); });
      return rec;
    });
    return { headers: headers, records: records };
  }

  function toNumber(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(String(v).replace(',', '.'));
    return isFinite(n) ? n : null;
  }

  // ------------------------------------------------------- statistics

  function mean(xs) {
    if (!xs.length) return null;
    return xs.reduce(function (a, b) { return a + b; }, 0) / xs.length;
  }

  function sd(xs) {
    if (xs.length < 2) return null;
    var m = mean(xs);
    var v = xs.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (xs.length - 1);
    return Math.sqrt(v);
  }

  /** Average ranks (ties share the mean rank), 1-based. */
  function ranks(xs) {
    var sorted = xs.map(function (v, i) { return { v: v, i: i }; })
      .sort(function (a, b) { return a.v - b.v; });
    var out = new Array(xs.length);
    var k = 0;
    while (k < sorted.length) {
      var j = k;
      while (j + 1 < sorted.length && sorted[j + 1].v === sorted[k].v) j++;
      var avg = (k + j) / 2 + 1;
      for (var t = k; t <= j; t++) out[sorted[t].i] = avg;
      k = j + 1;
    }
    return out;
  }

  function pearson(xs, ys) {
    var n = xs.length;
    if (n < 3) return null;
    var mx = mean(xs), my = mean(ys);
    var num = 0, dx = 0, dy = 0;
    for (var i = 0; i < n; i++) {
      num += (xs[i] - mx) * (ys[i] - my);
      dx += (xs[i] - mx) * (xs[i] - mx);
      dy += (ys[i] - my) * (ys[i] - my);
    }
    if (dx === 0 || dy === 0) return null;
    return num / Math.sqrt(dx * dy);
  }

  /** Standard normal CDF (Abramowitz–Stegun approximation). */
  function normCdf(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

  /**
   * Spearman rank correlation with a normal-approximation p-value
   * (z = rho * sqrt(n - 1)). The p-value is labelled approximate
   * everywhere it is shown; with census-sized samples the rho and its
   * strength band are the primary output.
   */
  function spearman(pairs) {
    var clean = pairs.filter(function (p) { return p[0] !== null && p[1] !== null; });
    var n = clean.length;
    if (n < 4) return { n: n, rho: null, pApprox: null, band: 'insufficient data' };
    var rx = ranks(clean.map(function (p) { return p[0]; }));
    var ry = ranks(clean.map(function (p) { return p[1]; }));
    var rho = pearson(rx, ry);
    if (rho === null) return { n: n, rho: null, pApprox: null, band: 'no variance' };
    var z = rho * Math.sqrt(n - 1);
    var p = 2 * (1 - normCdf(Math.abs(z)));
    return { n: n, rho: rho, pApprox: p, band: strengthBand(rho) };
  }

  function strengthBand(rho) {
    var a = Math.abs(rho);
    if (a >= 0.8) return 'very strong';
    if (a >= 0.6) return 'strong';
    if (a >= 0.4) return 'moderate';
    if (a >= 0.2) return 'weak';
    return 'very weak / none';
  }

  // --------------------------------------------------------- analysis

  /**
   * config = {
   *   idColumn: 'respondent_id',
   *   measureColumns: [all numeric questionnaire columns],
   *   factorColumns: [candidate explanatory variables],
   *   outcomeColumn: 'interest_score'
   * }
   */
  function analyzeSurvey(records, config) {
    var idCol = config.idColumn;
    var measures = config.measureColumns;
    var quality = [];
    var seenVectors = {};

    records.forEach(function (rec, idx) {
      var id = rec[idCol] || ('row ' + (idx + 2));
      var values = measures.map(function (c) { return toNumber(rec[c]); });
      var answered = values.filter(function (v) { return v !== null; }).length;
      var completeness = measures.length ? answered / measures.length : 0;
      var flags = [];
      if (completeness < 1) flags.push('incomplete: ' + answered + '/' + measures.length + ' answers');
      var distinct = {};
      values.forEach(function (v) { if (v !== null) distinct[v] = true; });
      if (answered >= 4 && Object.keys(distinct).length === 1) {
        flags.push('possible straight-lining: every answer is ' + values.find(function (v) { return v !== null; }));
      }
      var vectorKey = values.join('|');
      if (seenVectors[vectorKey] && answered === measures.length) {
        flags.push('identical answer pattern to ' + seenVectors[vectorKey]);
      } else if (answered === measures.length) {
        seenVectors[vectorKey] = id;
      }
      quality.push({ id: id, completeness: completeness, flags: flags });
    });

    var itemStats = measures.map(function (c) {
      var xs = records.map(function (r) { return toNumber(r[c]); })
        .filter(function (v) { return v !== null; });
      return { column: c, n: xs.length, mean: mean(xs), sd: sd(xs), min: xs.length ? Math.min.apply(null, xs) : null, max: xs.length ? Math.max.apply(null, xs) : null };
    });

    var correlations = (config.factorColumns || []).map(function (f) {
      var pairs = records.map(function (r) {
        return [toNumber(r[f]), toNumber(r[config.outcomeColumn])];
      });
      var res = spearman(pairs);
      res.factor = f;
      res.outcome = config.outcomeColumn;
      return res;
    }).sort(function (a, b) {
      return Math.abs(b.rho || 0) - Math.abs(a.rho || 0);
    });

    var flagged = quality.filter(function (q) { return q.flags.length > 0; });
    return {
      respondentCount: records.length,
      quality: quality,
      flaggedCount: flagged.length,
      itemStats: itemStats,
      correlations: correlations
    };
  }

  // ----------------------------------------------------------- report

  function fmt(x, digits) {
    if (x === null || x === undefined) return '–';
    return Number(x).toFixed(digits === undefined ? 2 : digits);
  }

  function buildReport(analysis, meta) {
    var lines = [];
    lines.push('# ' + meta.title);
    lines.push('');
    lines.push('_Generated by FieldBoard from ' + analysis.respondentCount +
      ' survey responses. Outcome variable: **' + meta.outcomeLabel + '**._');
    lines.push('');
    lines.push('## Data quality audit');
    lines.push('');
    if (analysis.flaggedCount === 0) {
      lines.push('No quality flags: every response is complete, with no straight-lining or duplicate answer patterns detected.');
    } else {
      lines.push(analysis.flaggedCount + ' of ' + analysis.respondentCount + ' responses need a second look:');
      lines.push('');
      analysis.quality.forEach(function (q) {
        if (q.flags.length) lines.push('- **' + q.id + '** — ' + q.flags.join('; '));
      });
    }
    lines.push('');
    lines.push('## Item statistics');
    lines.push('');
    lines.push('| Measure | n | Mean | SD | Min | Max |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    analysis.itemStats.forEach(function (s) {
      lines.push('| ' + s.column + ' | ' + s.n + ' | ' + fmt(s.mean) + ' | ' + fmt(s.sd) + ' | ' + fmt(s.min, 0) + ' | ' + fmt(s.max, 0) + ' |');
    });
    lines.push('');
    lines.push('## What relates to ' + meta.outcomeLabel + '? (Spearman rank correlation)');
    lines.push('');
    lines.push('| Factor | rho | Strength | n | p (approx.) |');
    lines.push('| --- | --- | --- | --- | --- |');
    analysis.correlations.forEach(function (c) {
      lines.push('| ' + c.factor + ' | ' + fmt(c.rho, 3) + ' | ' + c.band + ' | ' + c.n + ' | ' + (c.pApprox === null ? '–' : fmt(c.pApprox, 3)) + ' |');
    });
    lines.push('');
    lines.push('## Key findings');
    lines.push('');
    var top = analysis.correlations.filter(function (c) { return c.rho !== null; }).slice(0, 3);
    if (top.length) {
      top.forEach(function (c) {
        lines.push('- **' + c.factor + '** shows a ' + c.band + ' ' +
          (c.rho >= 0 ? 'positive' : 'negative') + ' rank relationship with ' +
          meta.outcomeLabel + ' (rho = ' + fmt(c.rho, 3) + ', n = ' + c.n + ').');
      });
    } else {
      lines.push('- Not enough complete responses to rank any factor yet.');
    }
    lines.push('');
    lines.push('## Limitations');
    lines.push('');
    lines.push('- Correlation is not causation; Spearman rho only shows that two ranked variables move together.');
    lines.push('- p-values use a normal approximation and are indicative only at census scale (small n).');
    lines.push('- Flagged responses are prompts to verify with the respondent, never a reason to delete data automatically.');
    lines.push('');
    return lines.join('\n');
  }

  // -------------------------------------------------------- follow-ups

  function planFollowUps(analysis) {
    var tasks = [];
    analysis.quality.forEach(function (q) {
      if (q.flags.length) {
        tasks.push({
          summary: 'Verify survey response ' + q.id,
          description: 'FieldBoard data-quality audit flagged this response: ' +
            q.flags.join('; ') + '. Re-contact the respondent, confirm the answers, and update the dataset before analysis is finalised.'
        });
      }
    });
    var top = analysis.correlations.filter(function (c) { return c.rho !== null; })[0];
    tasks.push({
      summary: 'Team review: FieldBoard findings',
      description: top
        ? 'Review the latest FieldBoard report. Strongest ranked factor so far: ' + top.factor +
          ' (rho = ' + fmt(top.rho, 3) + ', ' + top.band + '). Decide the follow-up action and assign an owner.'
        : 'Review the latest FieldBoard report and decide the follow-up action.'
    });
    return tasks;
  }

  var api = {
    parseCSV: parseCSV,
    toNumber: toNumber,
    mean: mean,
    sd: sd,
    ranks: ranks,
    spearman: spearman,
    strengthBand: strengthBand,
    analyzeSurvey: analyzeSurvey,
    buildReport: buildReport,
    planFollowUps: planFollowUps
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.FieldBoardCore = api;
})(typeof window !== 'undefined' ? window : globalThis);

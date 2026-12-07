// FieldBoard panel logic.
// Inside Jira/Confluence this calls the Forge resolver through @forge/bridge.
// Opened as a plain file (or in the public demo) it falls back to running the
// same core engine locally on the bundled synthetic sample.
(function () {
  var SAMPLE = 'respondent_id,access_score,experience_years,cost_score,outreach_contact,resource_access,support_availability,knowledge_score,satisfaction_score\n' +
    'R01,2,22,2,2,1,3,4,2\nR02,1,17,2,1,5,2,5,3\nR03,2,9,2,5,5,5,3,3\nR04,2,25,2,3,2,4,5,2\nR05,3,20,4,4,1,2,2,3\n' +
    'R06,4,10,4,5,1,2,5,3\nR07,2,3,4,1,5,2,3,\nR08,3,12,3,3,1,5,5,2\nR09,5,6,3,5,3,3,2,3\nR10,3,25,5,5,4,3,4,5\n' +
    'R11,3,3,3,3,3,3,3,3\nR12,2,8,4,4,2,5,5,3\nR13,3,5,4,5,5,5,5,4\nR14,2,14,5,1,1,3,2,3\nR15,5,18,2,5,4,5,5,3\n' +
    'R16,3,15,2,3,1,2,4,2\nR17,3,17,2,5,3,2,3,3\nR18,5,1,3,2,2,2,4,3\nR19,2,3,2,2,3,2,4,3\nR20,2,18,2,5,4,3,2,3\n';
  var MEASURES = ['access_score', 'experience_years', 'cost_score', 'outreach_contact',
    'resource_access', 'support_availability', 'knowledge_score', 'satisfaction_score'];
  var csvEl = document.getElementById('csv');
  var out = document.getElementById('out');
  csvEl.value = SAMPLE;

  function render(a) {
    var html = '<p><strong>' + a.respondentCount + ' responses</strong> — ' +
      (a.flaggedCount ? '<span class="flag">' + a.flaggedCount + ' flagged</span>' : '<span class="ok">no quality flags</span>') + '</p>';
    html += '<table><tr><th>Factor vs satisfaction_score</th><th>rho</th><th>Strength</th></tr>';
    a.correlations.forEach(function (c) {
      html += '<tr><td>' + c.factor + '</td><td>' + (c.rho === null ? '–' : c.rho.toFixed(3)) + '</td><td>' + c.band + '</td></tr>';
    });
    html += '</table>';
    var flagged = a.quality.filter(function (q) { return q.flags.length; });
    if (flagged.length) {
      html += '<p class="flag">' + flagged.map(function (q) { return q.id + ': ' + q.flags.join('; '); }).join('<br>') + '</p>';
    }
    out.innerHTML = html;
  }

  function analyseLocally() {
    var parsed = window.FieldBoardCore.parseCSV(csvEl.value);
    var a = window.FieldBoardCore.analyzeSurvey(parsed.records, {
      idColumn: 'respondent_id', measureColumns: MEASURES,
      factorColumns: MEASURES.slice(0, -1), outcomeColumn: 'satisfaction_score'
    });
    render(a);
  }

  document.getElementById('run').addEventListener('click', function () {
    if (window.__bridgeInvoke) {
      window.__bridgeInvoke('analyzeSurvey', {
        csv: csvEl.value, idColumn: 'respondent_id', measureColumns: MEASURES,
        factorColumns: MEASURES.slice(0, -1), outcomeColumn: 'satisfaction_score'
      }).then(render).catch(analyseLocally);
    } else {
      analyseLocally();
    }
  });
})();

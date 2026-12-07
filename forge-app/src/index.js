import Resolver from '@forge/resolver';
import { requestJira } from '@forge/api';
import core from './core';

/**
 * FieldBoard resolver.
 *
 * The analysis itself lives in ./core (pure functions, unit-tested with
 * `node --test`). This file only adapts Forge invocations to the core
 * and, for the follow-up planner, turns the plan into real Jira issues
 * through the Forge API bridge when the app runs inside Jira.
 */
const resolver = new Resolver();

function configFrom(payload) {
  return {
    idColumn: payload.idColumn || 'respondent_id',
    measureColumns: payload.measureColumns,
    factorColumns: payload.factorColumns,
    outcomeColumn: payload.outcomeColumn,
  };
}

resolver.define('analyzeSurvey', async ({ payload }) => {
  const { records } = core.parseCSV(payload.csv);
  const analysis = core.analyzeSurvey(records, configFrom(payload));
  return analysis;
});

resolver.define('buildReport', async ({ payload }) => {
  const { records } = core.parseCSV(payload.csv);
  const analysis = core.analyzeSurvey(records, configFrom(payload));
  const markdown = core.buildReport(analysis, {
    title: payload.title || 'FieldBoard findings',
    outcomeLabel: payload.outcomeColumn,
  });
  return { markdown, flaggedCount: analysis.flaggedCount };
});

resolver.define('planFollowUps', async ({ payload }) => {
  const { records } = core.parseCSV(payload.csv);
  const analysis = core.analyzeSurvey(records, configFrom(payload));
  return { tasks: core.planFollowUps(analysis) };
});

resolver.define('createFollowUpIssues', async ({ payload, context }) => {
  const { records } = core.parseCSV(payload.csv);
  const analysis = core.analyzeSurvey(records, configFrom(payload));
  const tasks = core.planFollowUps(analysis);
  const projectKey = payload.projectKey;
  const created = [];
  for (const task of tasks) {
    const res = await requestJira(`/rest/api/3/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          project: { key: projectKey },
          summary: task.summary,
          issuetype: { name: 'Task' },
          description: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: task.description }],
              },
            ],
          },
        },
      }),
    });
    const body = await res.json();
    created.push({ status: res.status, key: body.key || null });
  }
  return { created };
});

export const handler = resolver.getDefinitions();

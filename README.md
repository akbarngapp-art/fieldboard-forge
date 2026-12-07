# FieldBoard — Survey Intelligence for Field-Research Teams

A Forge app for **Jira** and **Confluence** that gives field-survey and
data-collection teams the context to act on survey data with
confidence: a data-quality audit, descriptive statistics, and Spearman
rank correlations, computed where the team already works — plus a
findings report for Confluence and follow-up tasks in Jira.

Built for **Atlassian Codegeist 2026 — Apps for Specialized Industries**.

## Why

Small field teams (NGOs, research institutes, enumerator and census
teams, university researchers) collect survey data on paper or in
spreadsheets, then spend
days cleaning it and computing statistics by hand before anyone can act.
FieldBoard moves that whole first pass into Jira and Confluence:

1. **Audit first.** Incomplete responses, straight-lining and duplicate
   answer patterns are flagged per respondent — before they poison the
   analysis.
2. **Rank what matters.** Spearman rank correlation (the standard tool
   for Likert-scale survey data) ranks which factors actually move
   together with the outcome the team cares about, e.g. household
   satisfaction with a community programme.
3. **End in action.** The findings become a Confluence report and a set
   of Jira follow-up tasks (verify flagged respondents, review findings)
   — not another forgotten spreadsheet.

## Layout

- `forge-app/manifest.yml` — Forge manifest: a Jira issue panel, a
  Confluence macro, one resolver function, scopes for Jira/Confluence.
- `forge-app/src/core.js` — the analysis engine. Pure JavaScript, zero
  dependencies; shared by the Forge resolver, the tests and the demo.
- `forge-app/src/index.js` — Forge resolver: adapts invocations to the
  core, and creates real Jira issues via `@forge/api` for follow-ups.
- `forge-app/static/panel/` — the Jira issue-panel UI (Custom UI).
- `forge-app/test/core.test.js` — `node --test` suite (5 tests).
- `demo/index.html` — standalone live demo running the exact core engine
  in the browser on synthetic sample data. Open via any static host.
- `sample-data/` — a synthetic 20-respondent community survey
  (structure modelled on a typical field questionnaire; **no real
  respondent data**).

## Run the tests

```bash
cd forge-app
node --test test/
```

## Deploy on Forge (requires an Atlassian developer account)

```bash
npm install -g @forge/cli
forge login
cd forge-app
npm install
forge create   # assigns the real app ID into manifest.yml
forge deploy
forge install --product jira --site <your-site>.atlassian.net
forge install --product confluence --site <your-site>.atlassian.net
```

Then use the distribution/installation link from the Developer Console
to share the app with judges.

## Honest limitations

- Spearman p-values use a normal approximation and are labelled
  approximate; at census scale the rho value and strength band are the
  primary output.
- Correlation is not causation — the report says so, in the report.
- The app ID in `manifest.yml` is a placeholder until `forge create`
  assigns a real one (standard Forge flow).

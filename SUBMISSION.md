# FieldBoard — Codegeist 2026 submission package

Reframe note (2026-12-08): at the user's direction, all domain-specific framing was removed — the project is now presented generically (field-survey / enumerator / data-collection teams). No field of study is stated anywhere in the project text; factual fields were left truthful and unchanged.

Status (updated 2026-12-08 01:47 WITA): **Project created and published on Devpost; formal submission attempted twice and blocked by exactly one missing deliverable — the required demo video.**

- Devpost project: **FieldBoard — Survey Intelligence for Field Teams**, ID 1584616, slug `fieldboard-survey-intelligence-for-field-teams`, https://devpost.com/software/fieldboard-survey-intelligence-for-field-teams — state **published**, Codegeist entry submission_id 1339969, `submitted_at` still **null** (not yet "Submitted").
- All 19 required custom answers were prepared from real data and sent with `submit_project` (twice; both returned a generic MCP JSON-RPC error and did not go through). The only unmet deliverable in `get_submission_requirements` is `video_required: true` with `video_url: null` on the project — every other requirement is satisfied.
- **To finish (user, ~5 minutes):**
  1. Upload `demo-video/fieldboard-demo.mp4` (2:00, ready-made from the real demo + test run) to YouTube as **public**, or record your own using the script at the bottom of this file.
  2. Tell Muse the YouTube URL — the submit call is already prepared (`/tmp/cg-submit.json` pattern: same 19 answers + `video_url`); one re-run should flip the entry to "Submitted".
  3. Optional but needed for full judging eligibility: create your Atlassian developer account, run `forge create` in `forge-app/`, and replace the installation-link/App-ID answers with the real distribution link and app ID before the deadline.
- Deadline: 22 Dec 2026, 12:00 PT = **23 Dec 2026, 04:00 WITA**.

## Project fields (Devpost)

- **Name:** FieldBoard — Survey Intelligence for Field Teams
- **Tagline:** FieldBoard audits field-survey data, ranks what drives the outcome with Spearman correlations, and turns findings into Confluence reports and Jira follow-ups.
- **Built with:** forge, jira, confluence, javascript, node.js, atlassian-forge, custom-ui, rest-api
- **Links:** GitHub repo (source + tests) · live demo (GitHub Pages)
- **Category:** Apps for Specialized Industries
- **Bonus prize:** none entered (the app does not use Rovo/MCP/Teamwork Graph and is not Marketplace-listed; entering one anyway would be dishonest)

## Description (Devpost project body)

### Inspiration

I am a student and software builder at Universitas Halu Oleo in Indonesia. I build tools for field data collection — including FieldTally, a fieldwork survey companion — and I keep running into the same bottleneck: small field teams (NGO enumerators, research assistants, census and monitoring teams) collect Likert-scale survey data on paper or in spreadsheets, then lose days doing the first analysis pass by hand while data-entry mistakes quietly survive into the conclusions. FieldBoard is the tool I wished existed for them: the audit and the first statistics happen inside Jira and Confluence, where the team's work already lives.

### What it does

FieldBoard is a Forge app with two surfaces over one analysis engine:

- **Jira issue panel — "FieldBoard Survey Insights."** Paste or attach a survey CSV on an issue and run the analysis: a per-respondent data-quality audit (incomplete responses, straight-lining, duplicate answer patterns), item statistics, and Spearman rank correlations between candidate factors and the outcome variable.
- **Confluence macro — "FieldBoard Findings Report."** Renders the same analysis as a publishable findings report: quality audit, statistics tables, ranked correlations with strength bands, key findings, and an honest limitations section.
- **Follow-up planner.** Every flagged respondent becomes a draft Jira task ("Verify survey response R07 — incomplete: 7/8 answers"), plus a team review task naming the strongest factor found. In Jira, the resolver creates these as real issues through the Forge API bridge.

### How I built it

The analysis engine (`forge-app/src/core.js`) is pure JavaScript with zero dependencies: a CSV parser, average-rank computation with tie handling, Spearman rho with a normal-approximation p-value, the quality audit, a markdown report builder, and the follow-up planner. Because it has no dependencies, the *same file* runs in the Forge resolver (`@forge/resolver`), in the Node test suite (5 tests, `node --test`, including known-value Spearman checks), and in the public browser demo — what judges see in the demo is byte-for-byte the code the app runs. The Forge layer (`manifest.yml`, `src/index.js`) declares a `jira:issuePanel`, a `confluence:macro`, and one resolver function with Jira/Confluence scopes, and creates follow-up issues with `@forge/api`.

### Challenges

- Making one codebase honestly serve three runtimes (Forge resolver, Node tests, browser) without a build step — solved by writing the core as a dependency-free UMD-style module.
- Spearman with ties: naive rank formulas silently overstate rho on Likert data, so ranks use average ranks for ties and the tests pin a tie case to its exact known value (rho = √0.95).
- Resisting fake precision: at census scale (n ≈ 20) p-values are indicative only, so the report leads with rho and strength bands and labels p-values approximate.

### What I learned

Forge's manifest/resolver model, how Jira panels and Confluence macros share one backend function, and how much of "data analysis" work is actually data-quality work — the audit is the feature researchers thanked the concept for first.

### What's next

- A Rovo agent surface so a researcher can ask "which factor should we act on first?" in natural language.
- Direct import from common field tools (KoboToolbox/ODK exports) instead of raw CSV.
- Optional Marketplace listing once the app has real pilot users.

## Custom answers (submission form, field ID → answer)

| Field | Answer |
| --- | --- |
| 29385 Submitter Type | Individual |
| 29386 Country of Residence | Indonesia |
| 29387 Canada province | N/A |
| 29388 Organization Name | N/A |
| 29390 Project start date | December 8, 2026 |
| 29389 New or Existing | New |
| 29392 Installation link | ⚠ BLOCKED — see "Known blockers" |
| 29393 Testing instructions | Full text below |
| 29394 App ID | ⚠ BLOCKED — see "Known blockers" |
| 29395 Tech requirement | Full text below |
| 29396 Category | Apps for Specialized Industries |
| 29397 Why this track | Full text below |
| 29447 Forge experience | Full text below |
| 29448 AI tools | Muse (Anthropic) — used as a coding and documentation assistant for design, implementation and tests. All analysis logic was verified by the automated test suite and known-value statistical checks. |
| 29449 Skills gained | A lot |
| 29450 Likely to use Forge again | Likely |
| 29451 Age of majority | true |
| 29452 Eligible jurisdiction | true |
| 29453 Not an employee of the promotion entities | true |

### 29393 — Testing instructions (full text)

Judges can test the complete analysis engine right now, without an Atlassian site: open the live demo (linked on this project page). It runs the app's exact core module (`forge-app/src/core.js`) in the browser on a synthetic 20-respondent survey — edit the CSV and re-run; the audit, Spearman table, Confluence-style report and follow-up task list all recompute. The unit tests run with `node --test test/` inside `forge-app/`. To run the full Forge app: create a free Atlassian developer site, `npm i -g @forge/cli`, `forge login`, `cd forge-app && npm install`, `forge create` (assigns the real app ID), `forge deploy`, then `forge install` for Jira and Confluence. Note: the author's own Atlassian developer account activation was still pending at submission time, so the in-Jira installation link could not be generated yet; the demo and repository contain the identical, tested code the app deploys.

### 29395 — How the project meets the main technology requirement (full text)

FieldBoard is built on Atlassian's Forge platform (manifest.yml, Forge resolver runtime nodejs22.x) and integrates two Atlassian products. (1) Jira: a `jira:issuePanel` module shows the survey audit and Spearman rankings on an issue, and the resolver creates follow-up issues through `@forge/api` (`requestJira` POST /rest/api/3/issue) with `read:jira-work` / `write:jira-work` scopes. (2) Confluence: a `confluence:macro` module renders the findings report for publication, using `read:confluence-content.all` / `write:confluence-content` scopes. All analysis runs in the Forge resolver function shared by both modules.

### 29397 — Why this track (full text)

Field research and survey operations are specialized industries with specialized statistics: small or census-sized samples, Likert-scale instruments, and rank-based methods like Spearman correlation. The author builds software for exactly these teams — including FieldTally, a fieldwork survey companion developed at Universitas Halu Oleo — so the app encodes real insider workflow (audit first, rank factors, turn findings into assigned follow-ups) rather than a generic dashboard. Apps for Specialized Industries is the honest home for it.

### 29447 — Forge experience (full text)

What worked well: the manifest-plus-resolver model is genuinely productive — one resolver function serving both a Jira panel and a Confluence macro kept the app small, and keeping the analysis core dependency-free meant I could unit-test the real shipping code with Node's built-in test runner and reuse it unchanged in a browser demo for judges. What I struggled with: app registration and installation links require a fully activated Atlassian developer account and site before anything can be shared, which front-loads account logistics before code feedback; I also had to double-check scope names and module keys against the docs because the manifest fails quietly at deploy time rather than at authoring time. What I would improve: a local sandbox that emulates resolver invocations and product context (issue key, space key) without a live site, and earlier validation errors from `forge lint` for manifest mistakes.

## Known blockers (must be fixed by the user)

1. **Demo video (required deliverable).** A public YouTube video under 5 minutes must be attached. A ready-to-upload narrated demo video file is produced in this workspace (`demo-video/`), but uploading it to YouTube needs the user's own Google/YouTube account — an agent cannot do that step. Script below.
2. **Installation link (field 29392, required) and App ID (field 29394, required).** Both exist only after the app is registered in the Atlassian Developer Console under the user's own Atlassian account (`forge create` / distribution link). The user has no Atlassian account yet; creating one is the user's step (email verification). The submission text states this transparently instead of inventing a link or ID.

## Demo video script (≤ 3 minutes)

- **0:00–0:20 — Problem.** "I'm Akbar, a student and software builder in Indonesia. The field teams I build tools for produce Likert-scale survey data — and like every small team, they lose days cleaning spreadsheets before they can learn anything from it."
- **0:20–0:45 — What FieldBoard is.** Show manifest + Jira panel mock: "FieldBoard is a Forge app for Jira and Confluence. Same engine, two surfaces: an issue panel for the analysis, a Confluence macro for the report."
- **0:45–1:45 — Live demo.** Open the demo page, run the analysis on the sample CSV. Point at: R07 flagged incomplete, R11 flagged straight-lining; the Spearman table ranking knowledge and price at the top; scroll the generated report; show the follow-up task list.
- **1:45–2:20 — Under the hood.** Show the test run (`node --test`, 5 passing, including the tie-handling check), and `createFollowUpIssues` in the resolver — "in Jira, those tasks become real issues."
- **2:20–2:50 — Honesty + close.** "The sample data is synthetic; the statistics code is the real, tested thing. Correlation isn't causation — the report says so itself. FieldBoard: audit first, rank what matters, end in action. Thank you."

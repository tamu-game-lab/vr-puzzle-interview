# Data Dictionary (Google Sheets & Excel CSV)

Every completed interview writes structured, coded rows (no participant names, emails, or audio/video recordings).

## Tabs Created Automatically in Google Sheets

| Tab | Mode | Granularity | Purpose |
|---|---|---|---|
| `sessions` | Study | 1 row per interview | High-level tracking table: Participant ID, date, interviewer initials, start/end time, duration, breaks, stage scope, and **Top 1 / Top 2 / Top 3 puzzle picks** + source URLs. |
| `responses` | Study | 1 row per question (`Q1`–`Q18`, `P-01`, plus `B-01`–`B-03` if enabled) | Full answer detail, category narrowing path, custom answers, verbatim interviewer probe notes, and 3D model links + Nano Banana fallback prompt. |
| `showdown` | Study | 1 row per head-to-head match | Every P-01 visual showdown (`left` vs. `right` → `winner`) for preference ranking traceability. |
| `practice_sessions`, `practice_responses`, `practice_showdown` | Practice / Demo | Same schema | Isolated practice/rehearsal runs so demos never mix with IRB study rows. |

## Missing Data & Protocol Compliance (v0.9.1)

Per the protocol packet (p. 5), skipped responses are recorded explicitly rather than converted to blank/zero:
- `answered` — participant selected ≥ 1 visual item, provided a custom answer, or the interviewer recorded notes.
- `skipped` — participant explicitly pressed **Skip**.
- `not_answered` — question was passed without selection or explicit Skip.

## Key Columns (`sessions` Tab)

| Column | Example | Notes |
|---|---|---|
| `server_time` | `2026-12-10T23:32:14.120Z` | Stamped by Google Apps Script |
| `session_uuid` | `a8f1...` | Unique UUID per interview |
| `participant_id` | `P001` | Coded Study ID from Interviewer Setup |
| `interview_date` | `2026-12-10` | Editable date from Setup |
| `interviewer_initials` | `BK` | Interviewer initials |
| `start_time` / `end_time` | `02:15 PM` / `02:32 PM` | Auto-captured local clock times |
| `duration_minutes` | `17.2` | Elapsed minutes from Begin → Finish |
| `breaks_taken` | `1` | Count of "Break" button pauses |
| `stage_scope` | `A1+P01` or `B+A1+P01` | Tracks whether optional Section B pitch mode was on |
| `consent_confirmed` | `TRUE` | Interviewer-only Form S confirmation checkbox |
| `top_1_label` ... `top_3_label` | `Apple Pie` | Final P-01 prioritized objects for VR puzzle creation |
| `top_1_source` ... `top_3_source` | `https://www.fab.com/listings/...` | Direct 3D source link for Unity production |

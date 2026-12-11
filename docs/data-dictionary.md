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
| `top_1_source` ... `top_3_source` | `https://sketchfab.com/3d-models/...` | Direct downloadable 3D source link for Unity production |

## Automated Metadata & 3D Asset Columns (`responses` Tab)

Every catalog pick **and** every free-text custom participant answer is automatically categorized before being saved to Google Sheets and Excel CSV:

| Column | Example | Purpose |
|---|---|---|
| `meta_domain` | `Food & Drink` | Top-level preference domain |
| `meta_category` | `Meals` | Mid-level category |
| `meta_subcategory` | `Mexican & Tex-Mex` | Fine-grained subcategory |
| `meta_object_type` | `edible_dish`, `vehicle`, `animal_pet`, `botanical` | Machine-readable object word type for automated grouping & Unity pool routing |
| `meta_keywords` | `tamale, mexican, holiday, corn husk` | Normalized searchable keywords (merged with real 3D model API tags) |
| `meta_attributes` | `color:red, year:1967, attr:vintage` | Auto-extracted colors, years, materials, and style attributes from custom text & probe notes |
| `puzzle_complexity` | `simple` / `medium` / `complex` | Aligned with Neurovert VR puzzle pools (S / M / L) |
| `asset_uid` | `58088fde80bb449c9da4e595ef8ea0d6` | Exact Sketchfab UID or Poly Haven CC0 ID |
| `asset_license` | `CC0 (Public Domain)` / `CC Attribution` | License verified directly from the 3D platform API |
| `asset_url` | `https://sketchfab.com/3d-models/...` | Direct page to grab the `.glb` / `.fbx` 3D mesh |
| `embed_3d_url` | `https://sketchfab.com/models/.../embed` | Interactive 360° rotatable 3D viewer URL |

# VR 3D Puzzle — Interactive Participant Preference Interview

An elder-friendly, interactive visual interview web app for the **Usability and Acceptability of a VR 3D Puzzle** study (protocol v0.9.1, TAMU Game Lab / Creative Care).

**Live Link (GitHub Pages):** `https://tamu-game-lab.github.io/vr-puzzle-interview/`

---

## What It Does

1. **Interviewer-Only Setup Screen**: Clean, minimal form capturing `Participant ID`, `Interview Date`, `Interviewer Initials`, optional private consent/eligibility confirmation (Form S), and recording mode (`Study` vs. `Practice`), with Google Sheets settings neatly collapsed.
2. **Co-Viewed Elder Mode (Appendix A1: Q1–Q18)**:
   - **One question per screen**, large **Atkinson Hyperlegible Next** typography (with `A+` text-size booster), and clean **image + short title only** cards (no subtitle clutter).
   - **Always fewer than 5 options on screen (3–4 real 3D model cards)** using Akinator-style high-to-low category narrowing with **"Not here →"** pagination and **"Something else"** custom entry.
   - **Interactive 360° 3D Spin Preview (`3D ↻`)**: Participants and interviewers can rotate downloadable Sketchfab 3D models in 360° right inside the interview so there are zero surprises in VR.
   - **Automated 3D Catalog & Word-Type Metadata Categorizer**:
     - Run `node scripts/build-3d-catalog.mjs` anytime to auto-fetch downloadable CC0 / CC-BY 3D models, thumbnails, licenses, poly counts, and 360° embeds from **Poly Haven** and **Sketchfab**.
     - Every catalog selection **and** custom typed answer is automatically categorized (`Domain → Category → Subcategory → Object Type → Visual Attributes → Puzzle Complexity`), with 1-click live Sketchfab 3D auto-lookup inside the quiet **Interviewer Drawer**.
   - **Category-themed gentle sound effects** with instant **Sound On/Off** mute toggle, plus **Back**, **Skip**, and **Take a Break**.
3. **P-01 Visual Showdown (이상형 월드컵 / Piku Tournament)**:
   - Automatically gathers every object liked across Q1–Q18 into a head-to-head visual showdown to crown **Top 2–3 VR 3D puzzle objects**.
4. **Automatic Google Sheets Sync + Excel Backup**:
   - Sends coded session, response (with full automated metadata & 3D links), and showdown rows directly to Google Sheets via `apps-script/Code.gs`, plus 1-click **Excel CSV** and **JSON** exports.

---

## Useful Shareable Links

| URL | Behavior |
|---|---|
| `https://tamu-game-lab.github.io/vr-puzzle-interview/` | Default study flow: Interviewer Setup → Appendix A1 (Q1–Q18) → P-01 Showdown. |
| `...?include_bg=1` | **Co-investigator pitch preview**: includes Brief Background (**B-01 to B-03**) before Appendix A1 for the full pre-content stage. |
| `...?mode=practice` | Defaults to Practice / Demo mode (routes to `practice_*` tabs in Google Sheets). |
| `...?id=P001` | Pre-fills the Participant ID on the setup screen. |
| `...?endpoint=https://script.google.com/macros/s/.../exec` | Configures and saves the Google Apps Script receiver URL automatically. |

---

## Documentation

- [Google Sheets & Apps Script Setup](docs/apps-script-setup.md)
- [Data Dictionary](docs/data-dictionary.md)
- [3D Model Platforms & Asset Sourcing Guide (Sketchfab, Poly Haven, Fab, Smithsonian 3D, Nano Banana)](docs/3d-model-sources.md)

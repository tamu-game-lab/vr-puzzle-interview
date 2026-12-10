# VR 3D Puzzle — Interactive Participant Preference Interview

An elder-friendly, interactive visual interview web app for the **Usability and Acceptability of a VR 3D Puzzle** study (protocol v0.9.1, TAMU Game Lab / Creative Care).

**Live Link (GitHub Pages):** `https://tamu-game-lab.github.io/vr-puzzle-interview/`

---

## What It Does

1. **Interviewer-Only Setup Screen**: Captures `Participant ID`, `Interview Date`, `Interviewer Initials`, optional private consent/eligibility confirmation (Form S), recording mode (`Study` vs. `Practice`), and Google Sheets receiver connection — before sharing the screen with the participant.
2. **Co-Viewed Elder Mode (Appendix A1: Q1–Q18)**:
   - **One question per screen**, large **Atkinson Hyperlegible Next** typography (with `A+` text-size booster), high-contrast warm cream/walnut palette matching the VR 3D puzzle design.
   - **Always fewer than 5 options on screen (3–4 large photorealistic 3D studio cards)** using Akinator-style high-to-low category narrowing with **"Not here →"** pagination and **"Something else"** custom entry.
   - **Category-themed gentle sound effects** (kitchen sizzle, oven ding, ice clink, stadium cheer, songbird chirp, travel bell) with instant **Sound On/Off** mute toggle.
   - **Quiet collapsible Interviewer Drawer** containing verbatim Appendix A1 probes, written notes box (no audio/video recording), custom item quick-add, live 3D asset source check, and question jump bar.
   - Always supports **Back**, **Skip**, and **Take a Break**.
3. **P-01 Visual Showdown (이상형 월드컵 / Piku Tournament)**:
   - Automatically gathers every object the participant liked across Q1–Q18 into a fun, low-effort head-to-head visual showdown to crown their **Top 2–3 VR 3D puzzle objects** (with an option to pick Top 3 directly).
4. **Automatic Google Sheets Sync + Excel Backup**:
   - Sends coded session, response, and showdown rows directly to Google Sheets via Google Apps Script (`apps-script/Code.gs`) with offline retry queuing.
   - Includes 1-click **Excel-ready `.csv`** (UTF-8 BOM) and **`.json`** downloads, plus direct **Fab / Sketchfab / Poly Haven** 3D model links and **Nano Banana fallback prompts** for the Unity team.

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

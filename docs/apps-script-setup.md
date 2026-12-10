# Google Sheets Setup Guide (Google Apps Script Receiver)

Connect the interactive Participant Preference Interview directly to a private Google Sheet (exportable to Excel `.xlsx` at any time), using the same zero-sign-in receiver pattern as `tamu-game-lab/lob-game`.

> **Important (TAMU vs. Personal / Study Account):** Just like in `lob-game`, TAMU Workspace accounts restrict Google Apps Script web apps from allowing **Anyone** access. Because interviewers and tablets open the GitHub Pages link without signing in to Google inside the app, create the Google Sheet and bound script in your IRB-approved personal/study Google account where **Who has access: Anyone** is enabled.

---

## Step 1: Create the Google Sheet (2 minutes)

1. Open [sheets.google.com](https://sheets.google.com) in your approved study Google account (check the profile avatar in the top-right corner).
2. Click **Blank spreadsheet**.
3. Rename it to `VR 3D Puzzle - Preference Interviews`.
4. Leave `Sheet1` alone for now — the receiver automatically creates and formats the real tabs (`sessions`, `responses`, `showdown`, and `practice_*`) when the first interview arrives.

---

## Step 2: Attach the Apps Script Receiver (3 minutes)

1. Inside your new Google Sheet, click **Extensions → Apps Script**.
2. Rename the Apps Script project (top-left) to `VR Puzzle Interview Receiver`.
3. Open `Code.gs`, select all (`Ctrl+A`), delete everything, and paste the full contents of [`apps-script/Code.gs`](../apps-script/Code.gs).
4. Click the gear icon (**Project Settings**) on the left sidebar and check **Show "appsscript.json" manifest file in editor**.
5. Switch back to the **Editor (`< >`)**, open `appsscript.json`, and replace its contents with [`apps-script/appsscript.json`](../apps-script/appsscript.json).
6. Press `Ctrl+S` to save.

---

## Step 3: Deploy as a Web App (2 minutes)

1. Click the blue **Deploy** button (top-right) → **New deployment**.
2. Next to **Select type**, click the gear icon and choose **Web app**.
3. Set:
   - **Description**: `v1.0.0`
   - **Execute as**: **Me**
   - **Who has access**: **Anyone**
4. Click **Deploy** and authorize spreadsheet access when prompted (if Google shows "Google hasn't verified this app", click **Advanced → Go to VR Puzzle Interview Receiver (unsafe)** → **Allow**).
5. Copy the **Web app URL** ending in `/exec`.

---

## Step 4: Connect to the Interview Web App (1 minute)

You have three ways to connect the `/exec` URL:

1. **Permanent default (recommended for the whole lab):**
   Open `js/sheets.js`, paste your `/exec` URL into `DEFAULT_ENDPOINT`, commit, and push to GitHub. Every phone, tablet, and laptop that opens the shareable link will send data automatically!
2. **Per-device setup (no code edit needed):**
   Open the Interviewer Setup screen → expand **Study Options & Google Sheets Connection** → paste your `/exec` URL → click **Save URL** and **Test Sheet**.
3. **Shareable link parameter:**
   Append `?endpoint=https://script.google.com/macros/s/.../exec` once; the browser remembers it automatically.

---

## Step 5: Export to Excel Anytime

- Inside Google Sheets: click **File → Download → Microsoft Excel (.xlsx)**.
- Inside the web app Finish screen: click **⬇ Download Excel CSV** for an instant UTF-8 BOM `.csv` that opens cleanly in Microsoft Excel even if Wi-Fi was unavailable during the visit.

---

## Offline Receiver Tests

Verify the Apps Script logic locally with Node.js (zero packages required):

```bash
node apps-script/test/run-tests.js
```

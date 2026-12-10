/**
 * VR 3D Puzzle — Interactive Participant Preference Interview
 *
 * Flow:
 *  1. Interviewer-Only Setup (Participant ID, Date, Initials, Consent Check, Sheets Config, optional Section B pitch toggle)
 *  2. Co-Viewed Welcome Card (warm elder greeting + collapsed verbatim Appendix A1 read-aloud script)
 *  3. [Optional if enabled] Section B (B-01 to B-03)
 *  4. Appendix A1 (Q1 to Q18) — One question per card, Akinator high→low narrowing, strictly <= 4 visual cards + "Not here" pagination,
 *     category sound effects, quiet collapsible Interviewer Drawer with verbatim probes & notes, Break & Skip support
 *  5. P-01 Visual Showdown (이상형 월드컵 / Piku 2-card tournament crowning Top 2-3 VR puzzle objects)
 *  6. Finish & Handoff (Top 3 celebration + automatic Google Sheets sync + Excel CSV/JSON export + Multi-Platform 3D Asset Links)
 */

import {
  PROTOCOL_META,
  ITEMS,
  BACKGROUND_QUESTIONS,
  PREFERENCE_QUESTIONS,
  buildFabSearchUrl,
  buildSketchfabSearchUrl,
  buildPolyHavenSearchUrl,
  buildNanoBananaPrompt
} from "./catalog.js";
import { soundEngine } from "./audio.js";
import {
  SCHEMA_VERSION,
  APP_VERSION,
  getEndpoint,
  saveEndpoint,
  testEndpointHealth,
  makeUuid,
  SheetsSyncClient,
  downloadExcelCsv,
  downloadSessionJson
} from "./sheets.js";

const TEXT_SCALES = ["normal", "large", "xlarge"];
const TEXT_SCALE_KEY = "vr_puzzle_interview_text_scale_v1";

// ---- DOM References ----
const dom = {
  topbar: document.getElementById("topbar"),
  sectionPill: document.getElementById("section-pill"),
  progressLabel: document.getElementById("progress-label"),
  progressTrack: document.getElementById("progress-track"),
  progressFill: document.getElementById("progress-fill"),
  stage: document.getElementById("stage"),
  footbar: document.getElementById("footbar"),
  footCenter: document.getElementById("foot-center"),
  btnBack: document.getElementById("btn-back"),
  btnSkip: document.getElementById("btn-skip"),
  btnNext: document.getElementById("btn-next"),
  btnTextSize: document.getElementById("btn-text-size"),
  btnSound: document.getElementById("btn-sound"),
  soundIcon: document.getElementById("sound-icon"),
  soundLabel: document.getElementById("sound-label"),
  btnBreak: document.getElementById("btn-break"),
  btnInterviewerToggle: document.getElementById("btn-interviewer-toggle"),
  interviewerDrawer: document.getElementById("interviewer-drawer"),
  btnDrawerClose: document.getElementById("btn-drawer-close"),
  drawerQTitle: document.getElementById("drawer-q-title"),
  drawerProbe: document.getElementById("drawer-probe"),
  drawerNotes: document.getElementById("drawer-notes"),
  drawerCustomInput: document.getElementById("drawer-custom-input"),
  btnDrawerAddCustom: document.getElementById("btn-drawer-add-custom"),
  drawerCustomList: document.getElementById("drawer-custom-list"),
  drawerSources: document.getElementById("drawer-sources"),
  drawerJumpGrid: document.getElementById("drawer-jump-grid"),
  customModal: document.getElementById("custom-modal"),
  customModalTitle: document.getElementById("custom-modal-title"),
  customModalSub: document.getElementById("custom-modal-sub"),
  customModalInput: document.getElementById("custom-modal-input"),
  btnCustomCancel: document.getElementById("btn-custom-cancel"),
  btnCustomSave: document.getElementById("btn-custom-save"),
  breakModal: document.getElementById("break-modal"),
  btnBreakResume: document.getElementById("btn-break-resume"),
  toast: document.getElementById("toast")
};

// ---- Helpers ----
function todayIsoDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function localTimeString(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

let toastTimer = null;
function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 2600);
}

// ---- Application State ----
const urlParams = new URLSearchParams(window.location.search);

const state = {
  phase: "setup", // setup | welcome | question | showdown | finish
  sessionUuid: makeUuid(),
  participantId: (urlParams.get("id") || "").trim(),
  interviewDate: todayIsoDate(),
  interviewerInitials: "",
  consentConfirmed: false,
  mode: urlParams.get("mode") === "practice" ? "practice" : "study",
  includeBackground: urlParams.get("include_bg") === "1" || urlParams.get("stage") === "full",
  startIso: "",
  startClock: "",
  endIso: "",
  endClock: "",
  breaksTaken: 0,
  questionIndex: 0,
  // Per-question view sub-state (category narrowing & pagination)
  activeCategoryId: null,
  page: 0,
  // Answers keyed by questionId: { status, selectedIds[], customItems[{id,label}], categoryPath[], probeNotes }
  answers: {},
  // P-01 Showdown state
  showdown: {
    mode: "bracket", // bracket | direct | empty
    allCandidates: [],
    seededCandidates: [],
    currentRound: [],
    nextRound: [],
    pairIndex: 0,
    roundNumber: 1,
    totalMatchesEstimate: 0,
    matchesPlayed: 0,
    history: [], // { round, match, left_id, left_label, right_id, right_label, winner_id, winner_label }
    semifinalLosers: [],
    runnerUp: null,
    champion: null,
    directPickedIds: [],
    finalTop: [] // array of up to 3 candidate objects
  },
  finalPayload: null,
  syncStatus: null
};

const syncClient = new SheetsSyncClient((status) => {
  state.syncStatus = status;
  if (state.phase === "finish") {
    renderFinishSyncBanner();
  }
});
state.syncStatus = syncClient.getStatus();

function getQuestionList() {
  return state.includeBackground
    ? [...BACKGROUND_QUESTIONS, ...PREFERENCE_QUESTIONS]
    : [...PREFERENCE_QUESTIONS];
}

function getCurrentQuestion() {
  const list = getQuestionList();
  return list[state.questionIndex] || null;
}

function ensureAnswer(qId) {
  if (!state.answers[qId]) {
    state.answers[qId] = {
      status: "unanswered", // unanswered | answered | skipped
      selectedIds: [],
      customItems: [], // { id, label, fromQuestion }
      categoryPath: [],
      probeNotes: ""
    };
  }
  return state.answers[qId];
}

function makeCustomItemObject(label, qId, sfx = "object") {
  const clean = String(label || "").trim();
  const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 28) || "custom";
  return {
    id: `custom_${qId}_${slug}`,
    label: clean,
    shortDesc: "Your custom favorite",
    image: "",
    isCustom: true,
    sfx,
    status: "nano_banana_fallback",
    bestPlatform: "Search Fab / Sketchfab → Nano Banana Fallback",
    fabUrl: buildFabSearchUrl(clean),
    fabTitle: `Search Fab for "${clean}"`,
    sketchfabUrl: buildSketchfabSearchUrl(clean),
    polyHavenUrl: buildPolyHavenSearchUrl(clean),
    nanoBananaPrompt: buildNanoBananaPrompt(clean)
  };
}

function resolveCandidateById(id, customLookup = null) {
  if (ITEMS[id]) return ITEMS[id];
  if (customLookup && customLookup[id]) return customLookup[id];
  for (const q of PREFERENCE_QUESTIONS) {
    const ans = state.answers[q.id];
    if (!ans) continue;
    const found = ans.customItems.find((c) => c.id === id);
    if (found) return makeCustomItemObject(found.label, q.id, q.sfx);
  }
  return null;
}

function collectAllShortlistCandidates() {
  const seen = new Set();
  const list = [];
  for (const q of PREFERENCE_QUESTIONS) {
    const ans = state.answers[q.id];
    if (!ans || ans.status === "skipped") continue;

    for (const id of ans.selectedIds) {
      if (ITEMS[id] && !seen.has(id)) {
        seen.add(id);
        const override = q.itemLabelsOverride && q.itemLabelsOverride[id];
        list.push({
          ...ITEMS[id],
          label: override ? override.label : ITEMS[id].label,
          shortDesc: override ? override.shortDesc : ITEMS[id].shortDesc,
          fromQuestion: q.id,
          sectionTitle: q.sectionTitle
        });
      }
    }

    for (const cust of ans.customItems) {
      const key = `custom:${cust.label.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        const obj = makeCustomItemObject(cust.label, q.id, q.sfx);
        list.push({
          ...obj,
          fromQuestion: q.id,
          sectionTitle: q.sectionTitle
        });
      }
    }
  }
  return list;
}

// ---- Text Size & Sound Controls ----
function initTextScale() {
  let saved = "normal";
  try {
    const v = localStorage.getItem(TEXT_SCALE_KEY);
    if (TEXT_SCALES.includes(v)) saved = v;
  } catch (_) {}
  document.body.dataset.textScale = saved;
  updateTextScaleButton();
}

function cycleTextScale() {
  const cur = document.body.dataset.textScale || "normal";
  const next = TEXT_SCALES[(TEXT_SCALES.indexOf(cur) + 1) % TEXT_SCALES.length];
  document.body.dataset.textScale = next;
  try {
    localStorage.setItem(TEXT_SCALE_KEY, next);
  } catch (_) {}
  updateTextScaleButton();
  soundEngine.play("tap");
  showToast(next === "normal" ? "Standard text size" : next === "large" ? "Larger text size" : "Extra large text size");
}

function updateTextScaleButton() {
  const cur = document.body.dataset.textScale || "normal";
  const labels = { normal: "A+", large: "A++", xlarge: "A" };
  dom.btnTextSize.querySelector(".btn-glyph").textContent = labels[cur] || "A+";
}

function updateSoundButton() {
  const on = soundEngine.isEnabled();
  dom.soundIcon.textContent = on ? "🔊" : "🔇";
  dom.soundLabel.textContent = on ? "Sound On" : "Muted";
  dom.btnSound.classList.toggle("is-muted", !on);
}

// ---- Interviewer Drawer ----
function openDrawer() {
  dom.interviewerDrawer.hidden = false;
  dom.btnInterviewerToggle.setAttribute("aria-expanded", "true");
  syncDrawerContent();
}

function closeDrawer() {
  dom.interviewerDrawer.hidden = true;
  dom.btnInterviewerToggle.setAttribute("aria-expanded", "false");
}

function syncDrawerContent() {
  const q = getCurrentQuestion();
  if (state.phase === "question" && q) {
    const ans = ensureAnswer(q.id);
    dom.drawerQTitle.textContent = `${q.id} · ${q.sectionTitle}`;
    dom.drawerProbe.textContent = q.probe || "No specific probe listed.";
    dom.drawerNotes.value = ans.probeNotes || "";
    dom.drawerNotes.disabled = false;
    dom.drawerCustomInput.disabled = false;
    dom.btnDrawerAddCustom.disabled = false;

    // Custom chips
    dom.drawerCustomList.innerHTML = ans.customItems
      .map(
        (c) => `
        <span class="picked-chip">
          ${escapeHtml(c.label)}
          <button type="button" data-remove-custom="${escapeHtml(c.id)}" aria-label="Remove ${escapeHtml(c.label)}">✕</button>
        </span>`
      )
      .join("");

    // 3D Source check for current question's picks
    const pickedObjs = [
      ...ans.selectedIds.filter((id) => ITEMS[id]).map((id) => ITEMS[id]),
      ...ans.customItems.map((c) => makeCustomItemObject(c.label, q.id, q.sfx))
    ];
    if (!pickedObjs.length) {
      dom.drawerSources.innerHTML = `<div class="field-help">Select an object to see Fab / Sketchfab / Poly Haven 3D links.</div>`;
    } else {
      dom.drawerSources.innerHTML = pickedObjs
        .map((obj) => {
          const badgeLabel =
            obj.status === "verified_3d"
              ? "3D Match Ready"
              : obj.status === "search_3d"
              ? "Search 3D Library"
              : "Nano Banana Fallback";
          return `
            <div class="drawer-source-item">
              <div><strong>${escapeHtml(obj.label)}</strong> <span class="source-badge ${obj.status}">${badgeLabel}</span></div>
              <div class="field-help">${escapeHtml(obj.fabTitle || obj.bestPlatform)}</div>
              <div class="source-links">
                <a class="source-link" href="${escapeHtml(obj.fabUrl)}" target="_blank" rel="noopener">Fab ↗</a>
                <a class="source-link" href="${escapeHtml(obj.sketchfabUrl)}" target="_blank" rel="noopener">Sketchfab 3D ↗</a>
                <a class="source-link" href="${escapeHtml(obj.polyHavenUrl)}" target="_blank" rel="noopener">Poly Haven ↗</a>
              </div>
            </div>`;
        })
        .join("");
    }
  } else {
    dom.drawerQTitle.textContent = state.phase === "showdown" ? "P-01 · Prioritization Showdown" : "Interview Overview";
    dom.drawerProbe.textContent = PROTOCOL_META.p01Text;
    dom.drawerNotes.value = "";
    dom.drawerNotes.disabled = true;
    dom.drawerCustomInput.disabled = true;
    dom.btnDrawerAddCustom.disabled = true;
    dom.drawerCustomList.innerHTML = "";
    dom.drawerSources.innerHTML = `<div class="field-help">Full 3D source table appears on the Finish screen and in the Excel CSV export.</div>`;
  }

  // Jump pills
  const list = getQuestionList();
  dom.drawerJumpGrid.innerHTML =
    list
      .map((item, idx) => {
        const a = state.answers[item.id];
        const done = a && (a.status === "answered" || a.status === "skipped");
        const isCurrent = state.phase === "question" && idx === state.questionIndex;
        return `<button type="button" class="jump-pill ${done ? "is-done" : ""} ${isCurrent ? "is-current" : ""}" data-jump-idx="${idx}">${escapeHtml(item.id)}</button>`;
      })
      .join("") +
    `<button type="button" class="jump-pill ${state.phase === "showdown" ? "is-current" : ""}" data-jump-showdown="1">P-01</button>`;
}

// ---- Custom "Something Else" Modal ----
function openCustomModal(title = "Tell us what you like", sub = "Type a word or two — the interviewer can type it for you.") {
  dom.customModalTitle.textContent = title;
  dom.customModalSub.textContent = sub;
  dom.customModalInput.value = "";
  dom.customModal.hidden = false;
  setTimeout(() => dom.customModalInput.focus(), 40);
}

function closeCustomModal() {
  dom.customModal.hidden = true;
}

function addCustomAnswerToCurrentQuestion(text) {
  const clean = String(text || "").trim();
  if (!clean) return;
  const q = getCurrentQuestion();
  if (!q) return;
  const ans = ensureAnswer(q.id);
  const exists = ans.customItems.some((c) => c.label.toLowerCase() === clean.toLowerCase());
  if (!exists) {
    ans.customItems.push({ id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, label: clean });
  }
  ans.status = "answered";
  soundEngine.play(q.sfx || "tap");
  showToast(`Added "${clean}"`);
  render();
  if (!dom.interviewerDrawer.hidden) syncDrawerContent();
}

// ---- Chrome Visibility ----
function updateChrome() {
  const showElderChrome = state.phase === "question" || state.phase === "showdown";
  dom.topbar.hidden = !showElderChrome;
  dom.progressTrack.hidden = !showElderChrome;
  dom.footbar.hidden = state.phase !== "question";
  dom.btnInterviewerToggle.hidden = !(state.phase === "question" || state.phase === "showdown");

  if (state.phase === "question") {
    const list = getQuestionList();
    const q = getCurrentQuestion();
    const total = list.length + 1; // +1 for P-01
    const pct = Math.round(((state.questionIndex + 1) / total) * 100);
    dom.sectionPill.textContent = q.sectionNum === 0 ? "Brief Background" : `Section ${q.sectionNum} of 5 · ${q.sectionTitle}`;
    dom.progressLabel.textContent = `${q.id} (${state.questionIndex + 1} of ${list.length})`;
    dom.progressFill.style.width = `${pct}%`;

    const ans = ensureAnswer(q.id);
    const count = ans.selectedIds.length + ans.customItems.length;
    dom.footCenter.textContent = count > 0 ? `${count} favorite${count > 1 ? "s" : ""} chosen on this question` : "You may pick one, several, or skip";
    dom.btnNext.textContent = state.questionIndex === list.length - 1 ? "Pick Top Favorites →" : "Next →";
    dom.btnNext.classList.toggle("nav-btn-avocado", count > 0);
    dom.btnNext.classList.toggle("nav-btn-primary", count === 0);
  } else if (state.phase === "showdown") {
    dom.sectionPill.textContent = "Final Step · P-01";
    dom.progressLabel.textContent = "Choosing Top 2–3 Puzzles";
    dom.progressFill.style.width = "96%";
  }
}

// ---- Phase 1: Interviewer-Only Setup Screen ----
function renderSetup() {
  const currentEndpoint = getEndpoint();
  const pendingCount = syncClient.pending().length;

  dom.stage.innerHTML = `
    <section class="setup-shell" aria-label="Interviewer setup">
      <div class="setup-banner">
        <span class="setup-badge">Interviewer Only · Before Co-Viewing</span>
        <h1 class="setup-title">VR 3D Puzzle Preference Interview</h1>
        <p class="setup-sub">Complete session details below first. Only the visual preference interview is co-viewed with the participant.</p>
      </div>

      <form id="setup-form" class="form-grid" novalidate>
        <div class="field">
          <label for="f-pid">Participant ID *</label>
          <input id="f-pid" type="text" required placeholder="e.g., P001" value="${escapeHtml(state.participantId)}" autocomplete="off" />
          <span class="field-help">Coded study ID only — no participant names.</span>
        </div>

        <div class="field">
          <label for="f-date">Interview Date *</label>
          <input id="f-date" type="date" required value="${escapeHtml(state.interviewDate)}" />
        </div>

        <div class="field">
          <label for="f-initials">Interviewer Initials *</label>
          <input id="f-initials" type="text" required maxlength="8" placeholder="e.g., BK" value="${escapeHtml(state.interviewerInitials)}" autocomplete="off" />
        </div>

        <div class="field">
          <label for="f-mode">Recording Mode</label>
          <select id="f-mode">
            <option value="study" ${state.mode === "study" ? "selected" : ""}>Study Session (Save to Google Sheet)</option>
            <option value="practice" ${state.mode === "practice" ? "selected" : ""}>Practice / Demo (Test tabs / local only)</option>
          </select>
        </div>

        <label class="check-card field-full">
          <input id="f-consent" type="checkbox" ${state.consentConfirmed ? "checked" : ""} />
          <div>
            <div class="check-card-title">Interviewer check: Consent &amp; eligibility completed separately (Form S)</div>
            <div class="check-card-desc">This check stays private to the interviewer and will not appear during the co-viewed interview. Written/entered answers only; no audio or video recording.</div>
          </div>
        </label>

        <details class="setup-details field-full" ${!currentEndpoint || state.includeBackground ? "open" : ""}>
          <summary>Study Options &amp; Google Sheets Connection ${currentEndpoint ? "(Connected)" : "(Not linked yet — CSV backup always works)"}</summary>
          <div class="setup-details-body">
            <label class="check-card">
              <input id="f-include-bg" type="checkbox" ${state.includeBackground ? "checked" : ""} />
              <div>
                <div class="check-card-title">Optional Pitch Preview: Include Brief Background (B-01 to B-03)</div>
                <div class="check-card-desc">Off by default (pure Appendix A1 Q1–Q18 + P-01). Turn on or add <code>?include_bg=1</code> to demo the full pre-content stage for co-investigators.</div>
              </div>
            </label>

            <div class="field">
              <label for="f-endpoint">Google Apps Script Web App URL (ends in <code>/exec</code>)</label>
              <div class="endpoint-row">
                <input id="f-endpoint" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(currentEndpoint)}" />
                <button id="btn-save-endpoint" class="mini-btn" type="button">Save URL</button>
                <button id="btn-test-endpoint" class="mini-btn" type="button">Test Sheet</button>
              </div>
              <div id="endpoint-status" class="status-pill ${currentEndpoint ? "is-ok" : "is-warn"}">
                ${currentEndpoint ? "Google Sheet URL configured. Click 'Test Sheet' to verify." : "No Google Sheet URL set yet. Follow docs/apps-script-setup.md — or use the built-in Excel CSV download."}
              </div>
            </div>

            ${
              pendingCount > 0
                ? `<div class="status-pill is-warn">${pendingCount} completed session(s) queued offline in this browser. <button id="btn-flush-queue" class="mini-btn" type="button" style="margin-left:8px;min-height:34px;">Sync Now</button></div>`
                : ""
            }
          </div>
        </details>

        <div class="field-full" style="display:flex;justify-content:flex-end;gap:12px;flex-wrap:wrap;margin-top:6px;">
          <button type="submit" class="nav-btn nav-btn-avocado nav-btn-lg">Start Co-Viewed Interview →</button>
        </div>
      </form>
    </section>
  `;

  const form = document.getElementById("setup-form");
  const statusEl = document.getElementById("endpoint-status");
  const endpointInput = document.getElementById("f-endpoint");

  document.getElementById("btn-save-endpoint").addEventListener("click", () => {
    const res = saveEndpoint(endpointInput.value);
    if (res.ok) {
      statusEl.className = `status-pill ${res.cleared ? "is-warn" : "is-ok"}`;
      statusEl.textContent = res.cleared ? "Cleared saved Google Sheet URL." : "Saved Google Sheet URL in this browser.";
    } else {
      statusEl.className = "status-pill is-err";
      statusEl.textContent = res.error;
    }
  });

  document.getElementById("btn-test-endpoint").addEventListener("click", async () => {
    statusEl.className = "status-pill is-warn";
    statusEl.textContent = "Checking Google Apps Script receiver...";
    const res = await testEndpointHealth(endpointInput.value);
    if (res.ok) {
      saveEndpoint(endpointInput.value);
      statusEl.className = "status-pill is-ok";
      statusEl.textContent = `✓ Connected! Receiver version: ${res.version}`;
    } else {
      statusEl.className = "status-pill is-err";
      statusEl.textContent = `✗ ${res.error}`;
    }
  });

  const flushBtn = document.getElementById("btn-flush-queue");
  if (flushBtn) {
    flushBtn.addEventListener("click", async () => {
      await syncClient.flush();
      renderSetup();
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const pid = document.getElementById("f-pid").value.trim();
    const date = document.getElementById("f-date").value.trim();
    const initials = document.getElementById("f-initials").value.trim().toUpperCase();
    if (!pid) {
      showToast("Please enter a Participant ID.");
      document.getElementById("f-pid").focus();
      return;
    }
    if (!initials) {
      showToast("Please enter Interviewer Initials.");
      document.getElementById("f-initials").focus();
      return;
    }
    state.participantId = pid;
    state.interviewDate = date || todayIsoDate();
    state.interviewerInitials = initials;
    state.mode = document.getElementById("f-mode").value;
    state.consentConfirmed = document.getElementById("f-consent").checked;
    state.includeBackground = document.getElementById("f-include-bg").checked;
    state.phase = "welcome";
    soundEngine.play("tap");
    render();
  });
}

// ---- Phase 2: Co-Viewed Welcome Screen ----
function renderWelcome() {
  dom.stage.innerHTML = `
    <section class="welcome-card">
      <h1 class="welcome-title">Let's design your 3D puzzles</h1>
      <p class="welcome-lead">
        We will look at pictures together — foods, hobbies, animals, and favorite places.
        Tap anything you enjoy. You can skip any question or take a break anytime.
      </p>

      <div class="welcome-preview-strip" aria-hidden="true">
        <img class="welcome-thumb" src="assets/items/apple_pie.jpg" alt="" />
        <img class="welcome-thumb" src="assets/items/pickup_truck.jpg" alt="" />
        <img class="welcome-thumb" src="assets/items/golden_retriever.jpg" alt="" />
        <img class="welcome-thumb" src="assets/items/lighthouse.jpg" alt="" />
      </div>

      <button id="btn-begin-interview" class="nav-btn nav-btn-avocado nav-btn-lg" type="button">
        Begin Together →
      </button>

      <details class="read-aloud-box">
        <summary>Interviewer: Read-aloud introduction script (Appendix A1)</summary>
        <p>${escapeHtml(PROTOCOL_META.introScript)}</p>
        ${state.includeBackground ? `<p><strong>Background intro (Section B):</strong> ${escapeHtml(PROTOCOL_META.bgIntroScript)}</p>` : ""}
      </details>

      <button id="btn-back-setup" class="nav-btn nav-btn-ghost" type="button" style="min-height:40px;font-size:0.84rem;">
        ← Back to Interviewer Setup (${escapeHtml(state.participantId)})
      </button>
    </section>
  `;

  document.getElementById("btn-begin-interview").addEventListener("click", () => {
    const now = new Date();
    if (!state.startIso) {
      state.startIso = now.toISOString();
      state.startClock = localTimeString(now);
    }
    state.phase = "question";
    state.questionIndex = 0;
    state.activeCategoryId = null;
    state.page = 0;
    soundEngine.play("place");
    render();
  });

  document.getElementById("btn-back-setup").addEventListener("click", () => {
    state.phase = "setup";
    render();
  });
}

// ---- Phase 3: Question Card (Strict <= 4 Options per Screen + Akinator Funneling) ----
function renderQuestion() {
  const q = getCurrentQuestion();
  if (!q) {
    startShowdown();
    return;
  }
  const ans = ensureAnswer(q.id);

  // Selected chips for current question
  const selectedChipsHtml = buildSelectedChipsHtml(q, ans);

  // Branch by question type
  if (q.kind === "choice_paged" || q.kind === "choice_multi_custom") {
    renderBackgroundQuestion(q, ans, selectedChipsHtml);
    return;
  }

  let bodyHtml = "";
  let crumbHtml = "";
  let underGridHtml = "";

  if (q.mode === "funnel" && !state.activeCategoryId) {
    // High-level categories, strictly 3 categories + 1 "Not here →" (or "Something else") = 4 cards!
    const cats = q.categories;
    const perPage = 3;
    const totalPages = Math.max(1, Math.ceil(cats.length / perPage));
    const page = Math.min(state.page, totalPages - 1);
    const slice = cats.slice(page * perPage, page * perPage + perPage);
    const hasMore = page < totalPages - 1;

    if (page > 0) {
      crumbHtml = `
        <div class="crumb-bar">
          <button type="button" class="crumb-back-btn" id="btn-prev-page">← Earlier choices</button>
          <span class="crumb-tag">More choices (${page + 1} of ${totalPages})</span>
        </div>`;
    }

    const cardsHtml = slice
      .map(
        (cat) => `
        <button type="button" class="visual-card" data-cat-id="${escapeHtml(cat.id)}">
          <div class="visual-card-media">
            <img src="${escapeHtml(cat.image)}" alt="${escapeHtml(cat.label)}" loading="eager" />
          </div>
          <div class="visual-card-title">${escapeHtml(cat.label)}</div>
          <div class="visual-card-desc">${escapeHtml(cat.shortDesc)}</div>
        </button>`
      )
      .join("");

    const fourthCardHtml = hasMore
      ? `
        <button type="button" class="visual-card visual-card-action" id="btn-not-here">
          <div class="action-circle" aria-hidden="true">→</div>
          <div class="visual-card-title">Not here</div>
          <div class="visual-card-desc">Show more categories</div>
        </button>`
      : `
        <button type="button" class="visual-card visual-card-action visual-card-custom" id="btn-something-else">
          <div class="action-circle" aria-hidden="true">✎</div>
          <div class="visual-card-title">Something else</div>
          <div class="visual-card-desc">Tell us your favorite</div>
        </button>`;

    bodyHtml = `<div class="choice-grid">${cardsHtml}${fourthCardHtml}</div>`;
    if (hasMore) {
      underGridHtml = `
        <div class="under-grid-bar">
          <button type="button" class="pill-action-btn" id="btn-quick-custom">✎ Or say your own right away</button>
        </div>`;
    }
  } else {
    // Either Funnel Level 2 (specific items inside activeCategoryId) OR Direct Visual Items
    let itemIds = [];
    let activeCat = null;
    if (q.mode === "funnel") {
      activeCat = q.categories.find((c) => c.id === state.activeCategoryId);
      itemIds = activeCat ? activeCat.items : [];
      crumbHtml = `
        <div class="crumb-bar">
          <button type="button" class="crumb-back-btn" id="btn-back-categories">← All categories</button>
          <span class="crumb-tag">${escapeHtml(activeCat ? activeCat.label : "")}</span>
        </div>`;
    } else {
      itemIds = q.items || [];
    }

    // Strict < 5 options rule:
    //  - If <= 3 items: show all items + 1 "Something else" card (<= 4 cards total!)
    //  - If === 4 items: show all 4 visual cards cleanly in 2x2 grid + subtle pill "Not here? Tell us something else"
    //  - If > 4 items: paginate at 3 visual cards + 1 "Not here →" (last page: remaining + "Something else")
    let sliceIds = [];
    let showFourthMore = false;
    let showFourthCustom = false;
    let totalPages = 1;
    let page = 0;

    if (itemIds.length <= 3) {
      sliceIds = itemIds;
      showFourthCustom = true;
    } else if (itemIds.length === 4) {
      sliceIds = itemIds;
      underGridHtml = `
        <div class="under-grid-bar">
          <button type="button" class="pill-action-btn" id="btn-quick-custom">✎ Not here? Tell us something else</button>
        </div>`;
    } else {
      const perPage = 3;
      totalPages = Math.ceil(itemIds.length / perPage);
      page = Math.min(state.page, totalPages - 1);
      sliceIds = itemIds.slice(page * perPage, page * perPage + perPage);
      showFourthMore = page < totalPages - 1;
      showFourthCustom = !showFourthMore;
      if (page > 0) {
        crumbHtml += `
          <div class="crumb-bar">
            <button type="button" class="crumb-back-btn" id="btn-prev-page">← Earlier choices</button>
            <span class="crumb-tag">Page ${page + 1} of ${totalPages}</span>
          </div>`;
      }
      if (showFourthMore) {
        underGridHtml = `
          <div class="under-grid-bar">
            <button type="button" class="pill-action-btn" id="btn-quick-custom">✎ Or say your own right away</button>
          </div>`;
      }
    }

    const cardsHtml = sliceIds
      .map((id) => {
        const obj = ITEMS[id];
        if (!obj) return "";
        const override = q.itemLabelsOverride && q.itemLabelsOverride[id];
        const label = override ? override.label : obj.label;
        const desc = override ? override.shortDesc : obj.shortDesc;
        const selected = ans.selectedIds.includes(id);
        return `
          <button type="button" class="visual-card ${selected ? "is-selected" : ""}" data-item-id="${escapeHtml(id)}" aria-pressed="${selected}">
            ${selected ? `<span class="visual-card-badge">✓ Chosen</span>` : ""}
            <div class="visual-card-media">
              <img src="${escapeHtml(obj.image)}" alt="${escapeHtml(label)}" loading="eager" />
            </div>
            <div class="visual-card-title">${escapeHtml(label)}</div>
            <div class="visual-card-desc">${escapeHtml(desc)}</div>
          </button>`;
      })
      .join("");

    let fourthHtml = "";
    if (showFourthMore) {
      fourthHtml = `
        <button type="button" class="visual-card visual-card-action" id="btn-not-here">
          <div class="action-circle" aria-hidden="true">→</div>
          <div class="visual-card-title">Not here</div>
          <div class="visual-card-desc">See more choices</div>
        </button>`;
    } else if (showFourthCustom) {
      fourthHtml = `
        <button type="button" class="visual-card visual-card-action visual-card-custom" id="btn-something-else">
          <div class="action-circle" aria-hidden="true">✎</div>
          <div class="visual-card-title">Something else</div>
          <div class="visual-card-desc">Tell us your own</div>
        </button>`;
    }

    const totalCards = sliceIds.length + (fourthHtml ? 1 : 0);
    const gridClass = totalCards === 3 ? "choice-grid is-three" : "choice-grid";
    bodyHtml = `<div class="${gridClass}">${cardsHtml}${fourthHtml}</div>`;
  }

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="question-header">
        <h1 class="question-title">${escapeHtml(q.text)}</h1>
        ${q.promptHint ? `<p class="question-hint">${escapeHtml(q.promptHint)}</p>` : ""}
        ${crumbHtml}
      </div>

      ${selectedChipsHtml}
      ${bodyHtml}
      ${underGridHtml}
    </section>
  `;

  bindQuestionEvents(q, ans);
}

function renderBackgroundQuestion(q, ans, selectedChipsHtml) {
  const opts = q.options || [];
  let slice = opts;
  let hasMore = false;
  let page = 0;
  let totalPages = 1;

  if (opts.length > 4) {
    const perPage = 3;
    totalPages = Math.ceil(opts.length / perPage);
    page = Math.min(state.page, totalPages - 1);
    slice = opts.slice(page * perPage, page * perPage + perPage);
    hasMore = page < totalPages - 1;
  }

  const crumbHtml =
    page > 0
      ? `<div class="crumb-bar"><button type="button" class="crumb-back-btn" id="btn-prev-page">← Earlier choices</button><span class="crumb-tag">More choices (${page + 1} of ${totalPages})</span></div>`
      : "";

  const cardsHtml = slice
    .map((opt) => {
      const selected = ans.selectedIds.includes(opt.id);
      return `
        <button type="button" class="visual-card text-choice-card ${selected ? "is-selected" : ""}" data-bg-opt="${escapeHtml(opt.id)}" aria-pressed="${selected}">
          ${selected ? `<span class="visual-card-badge">✓ Chosen</span>` : ""}
          <div class="visual-card-title">${escapeHtml(opt.label)}</div>
          <div class="visual-card-desc">${escapeHtml(opt.shortDesc || "")}</div>
        </button>`;
    })
    .join("");

  const moreCard = hasMore
    ? `
      <button type="button" class="visual-card visual-card-action text-choice-card" id="btn-not-here">
        <div class="visual-card-title">More choices →</div>
        <div class="visual-card-desc">See other options</div>
      </button>`
    : "";

  const underHtml =
    q.kind === "choice_multi_custom"
      ? `<div class="under-grid-bar"><button type="button" class="pill-action-btn" id="btn-quick-custom">✎ Add another puzzle type</button></div>`
      : "";

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="question-header">
        <h1 class="question-title">${escapeHtml(q.text)}</h1>
        ${crumbHtml}
      </div>
      ${selectedChipsHtml}
      <div class="choice-grid">${cardsHtml}${moreCard}</div>
      ${underHtml}
    </section>
  `;

  dom.stage.querySelectorAll("[data-bg-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.bgOpt;
      if (q.kind === "choice_paged") {
        ans.selectedIds = [id];
      } else {
        const idx = ans.selectedIds.indexOf(id);
        if (idx >= 0) ans.selectedIds.splice(idx, 1);
        else ans.selectedIds.push(id);
      }
      ans.status = ans.selectedIds.length || ans.customItems.length ? "answered" : "unanswered";
      soundEngine.play("tap");
      render();
    });
  });

  bindCommonQuestionNavEvents(q, ans);
}

function buildSelectedChipsHtml(q, ans) {
  const chips = [];
  for (const id of ans.selectedIds) {
    if (ITEMS[id]) {
      const override = q.itemLabelsOverride && q.itemLabelsOverride[id];
      const label = override ? override.label : ITEMS[id].label;
      chips.push(`
        <span class="picked-chip">
          <img src="${escapeHtml(ITEMS[id].image)}" alt="" />
          ${escapeHtml(label)}
          <button type="button" data-unpick-id="${escapeHtml(id)}" aria-label="Remove ${escapeHtml(label)}">✕</button>
        </span>`);
    } else if (q.options) {
      const opt = q.options.find((o) => o.id === id);
      if (opt) {
        chips.push(`
          <span class="picked-chip">
            ${escapeHtml(opt.label)}
            <button type="button" data-unpick-id="${escapeHtml(id)}" aria-label="Remove ${escapeHtml(opt.label)}">✕</button>
          </span>`);
      }
    }
  }
  for (const cust of ans.customItems) {
    chips.push(`
      <span class="picked-chip">
        ✎ ${escapeHtml(cust.label)}
        <button type="button" data-unpick-custom="${escapeHtml(cust.id)}" aria-label="Remove ${escapeHtml(cust.label)}">✕</button>
      </span>`);
  }
  return chips.length ? `<div class="selected-strip">${chips.join("")}</div>` : "";
}

function bindQuestionEvents(q, ans) {
  // High-level category click → drill down!
  dom.stage.querySelectorAll("[data-cat-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const catId = btn.dataset.catId;
      const cat = q.categories.find((c) => c.id === catId);
      state.activeCategoryId = catId;
      state.page = 0;
      if (cat && !ans.categoryPath.includes(cat.label)) {
        ans.categoryPath.push(cat.label);
      }
      soundEngine.play("tap");
      render();
    });
  });

  // Specific 3D item click → toggle selection + play category SFX!
  dom.stage.querySelectorAll("[data-item-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.itemId;
      const idx = ans.selectedIds.indexOf(id);
      if (idx >= 0) {
        ans.selectedIds.splice(idx, 1);
        soundEngine.play("tap");
      } else {
        ans.selectedIds.push(id);
        const sfx = (ITEMS[id] && ITEMS[id].sfx) || q.sfx || "tap";
        soundEngine.play(sfx);
      }
      ans.status = ans.selectedIds.length || ans.customItems.length ? "answered" : "unanswered";
      render();
      if (!dom.interviewerDrawer.hidden) syncDrawerContent();
    });
  });

  const backCatBtn = document.getElementById("btn-back-categories");
  if (backCatBtn) {
    backCatBtn.addEventListener("click", () => {
      state.activeCategoryId = null;
      state.page = 0;
      soundEngine.play("tap");
      render();
    });
  }

  bindCommonQuestionNavEvents(q, ans);
}

function bindCommonQuestionNavEvents(q, ans) {
  const notHereBtn = document.getElementById("btn-not-here");
  if (notHereBtn) {
    notHereBtn.addEventListener("click", () => {
      state.page += 1;
      soundEngine.play("tap");
      render();
    });
  }

  const prevPageBtn = document.getElementById("btn-prev-page");
  if (prevPageBtn) {
    prevPageBtn.addEventListener("click", () => {
      state.page = Math.max(0, state.page - 1);
      soundEngine.play("tap");
      render();
    });
  }

  const customBtns = [document.getElementById("btn-something-else"), document.getElementById("btn-quick-custom")].filter(Boolean);
  customBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      soundEngine.play("tap");
      openCustomModal("What would you like to add?", q.probe ? `Ideas: ${q.probe}` : "Type a word or two.");
    });
  });

  dom.stage.querySelectorAll("[data-unpick-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.unpickId;
      ans.selectedIds = ans.selectedIds.filter((x) => x !== id);
      ans.status = ans.selectedIds.length || ans.customItems.length ? "answered" : "unanswered";
      render();
    });
  });

  dom.stage.querySelectorAll("[data-unpick-custom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cid = btn.dataset.unpickCustom;
      ans.customItems = ans.customItems.filter((x) => x.id !== cid);
      ans.status = ans.selectedIds.length || ans.customItems.length ? "answered" : "unanswered";
      render();
    });
  });
}

// ---- Phase 4: P-01 Visual Showdown (이상형 월드컵 / Piku Tournament) ----
function selectDiverseSeeds(candidates, maxCount = 8) {
  if (candidates.length <= maxCount) return [...candidates];
  // Pick round-robin across sections so every part of the interview is represented
  const bySection = new Map();
  for (const c of candidates) {
    const key = c.sectionTitle || "Other";
    if (!bySection.has(key)) bySection.set(key, []);
    bySection.get(key).push(c);
  }
  const seeded = [];
  let added = true;
  while (seeded.length < maxCount && added) {
    added = false;
    for (const arr of bySection.values()) {
      if (arr.length && seeded.length < maxCount) {
        seeded.push(arr.shift());
        added = true;
      }
    }
  }
  return seeded;
}

function startShowdown() {
  state.phase = "showdown";
  const all = collectAllShortlistCandidates();
  const sd = state.showdown;
  sd.allCandidates = all;
  sd.history = [];
  sd.semifinalLosers = [];
  sd.runnerUp = null;
  sd.champion = null;
  sd.directPickedIds = [];
  sd.finalTop = [];

  if (all.length === 0) {
    sd.mode = "empty";
  } else if (all.length <= 3) {
    sd.mode = "direct";
    sd.directPickedIds = all.map((c) => c.id);
    sd.finalTop = [...all];
  } else {
    sd.mode = "bracket";
    const seeded = selectDiverseSeeds(all, 8);
    sd.seededCandidates = seeded;
    sd.currentRound = [...seeded];
    sd.nextRound = [];
    sd.pairIndex = 0;
    sd.roundNumber = 1;
    sd.matchesPlayed = 0;
    sd.totalMatchesEstimate = seeded.length - 1;
  }

  soundEngine.play("sports");
  render();
}

function renderShowdown() {
  const sd = state.showdown;

  if (sd.mode === "empty") {
    dom.stage.innerHTML = `
      <section class="welcome-card">
        <span class="showdown-round-pill">Final Question · P-01</span>
        <h1 class="question-title">${escapeHtml(PROTOCOL_META.p01Text)}</h1>
        <p class="question-hint">No objects were picked yet. Add 1 to 3 ideas below to finish the interview.</p>
        <div class="endpoint-row" style="width:100%;max-width:560px;">
          <input id="p01-empty-input" class="modal-input" type="text" placeholder="e.g., Apple Pie, Golden Retriever..." />
          <button id="btn-p01-empty-add" class="nav-btn nav-btn-primary" type="button">Add</button>
        </div>
        <div class="selected-strip">
          ${sd.finalTop.map((c) => `<span class="picked-chip">★ ${escapeHtml(c.label)}</span>`).join("")}
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
          <button id="btn-sd-back-q" class="nav-btn nav-btn-secondary" type="button">← Back to Questions</button>
          <button id="btn-sd-finish-now" class="nav-btn nav-btn-avocado nav-btn-lg" type="button">Finish Interview →</button>
        </div>
      </section>
    `;
    document.getElementById("btn-p01-empty-add").addEventListener("click", () => {
      const val = document.getElementById("p01-empty-input").value.trim();
      if (!val) return;
      sd.finalTop.push(makeCustomItemObject(val, "P01", "victory"));
      soundEngine.play("showdown_pick");
      render();
    });
    document.getElementById("btn-sd-back-q").addEventListener("click", () => {
      state.phase = "question";
      state.questionIndex = getQuestionList().length - 1;
      render();
    });
    document.getElementById("btn-sd-finish-now").addEventListener("click", () => completeInterview());
    return;
  }

  if (sd.mode === "direct") {
    const candidates = sd.allCandidates;
    const perPage = 4;
    const totalPages = Math.max(1, Math.ceil(candidates.length / perPage));
    const page = Math.min(state.page, totalPages - 1);
    const slice = candidates.slice(page * perPage, page * perPage + perPage);

    dom.stage.innerHTML = `
      <section class="card-screen">
        <div class="showdown-header">
          <span class="showdown-round-pill">Final Question · P-01</span>
          <h1 class="question-title">${escapeHtml(PROTOCOL_META.p01Text)}</h1>
          <p class="question-hint">Choose up to 3 favorites (${sd.directPickedIds.length} of 3 selected).</p>
          ${
            totalPages > 1
              ? `<div class="crumb-bar">
                   ${page > 0 ? `<button type="button" class="crumb-back-btn" id="btn-direct-prev">← Previous</button>` : ""}
                   <span class="crumb-tag">Page ${page + 1} of ${totalPages}</span>
                   ${page < totalPages - 1 ? `<button type="button" class="crumb-back-btn" id="btn-direct-next">More choices →</button>` : ""}
                 </div>`
              : ""
          }
        </div>

        <div class="choice-grid ${slice.length === 3 ? "is-three" : ""}">
          ${slice
            .map((c) => {
              const rankIdx = sd.directPickedIds.indexOf(c.id);
              const selected = rankIdx >= 0;
              return `
                <button type="button" class="visual-card ${selected ? "is-selected" : ""}" data-direct-id="${escapeHtml(c.id)}">
                  ${selected ? `<span class="visual-card-badge">#${rankIdx + 1} Pick</span>` : ""}
                  ${
                    c.image
                      ? `<div class="visual-card-media"><img src="${escapeHtml(c.image)}" alt="${escapeHtml(c.label)}" /></div>`
                      : `<div class="action-circle" style="background:var(--avocado);color:#fff;">★</div>`
                  }
                  <div class="visual-card-title">${escapeHtml(c.label)}</div>
                  <div class="visual-card-desc">${escapeHtml(c.shortDesc || "")}</div>
                </button>`;
            })
            .join("")}
        </div>

        <div class="under-grid-bar" style="margin-top:10px;">
          <button id="btn-sd-back-q" class="nav-btn nav-btn-secondary" type="button">← Back</button>
          <button id="btn-sd-confirm" class="nav-btn nav-btn-avocado nav-btn-lg" type="button">Finish &amp; Save Top Picks →</button>
        </div>
      </section>
    `;

    dom.stage.querySelectorAll("[data-direct-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.directId;
        const idx = sd.directPickedIds.indexOf(id);
        if (idx >= 0) {
          sd.directPickedIds.splice(idx, 1);
          soundEngine.play("tap");
        } else if (sd.directPickedIds.length < 3) {
          sd.directPickedIds.push(id);
          soundEngine.play("showdown_pick");
        } else {
          showToast("Tap a chosen item to unpick it first (up to 3).");
        }
        render();
      });
    });

    const pBtn = document.getElementById("btn-direct-prev");
    if (pBtn) pBtn.addEventListener("click", () => { state.page = Math.max(0, state.page - 1); render(); });
    const nBtn = document.getElementById("btn-direct-next");
    if (nBtn) nBtn.addEventListener("click", () => { state.page += 1; render(); });

    document.getElementById("btn-sd-back-q").addEventListener("click", () => {
      state.phase = "question";
      state.questionIndex = getQuestionList().length - 1;
      render();
    });

    document.getElementById("btn-sd-confirm").addEventListener("click", () => {
      sd.finalTop = sd.directPickedIds
        .map((id) => sd.allCandidates.find((c) => c.id === id))
        .filter(Boolean);
      completeInterview();
    });
    return;
  }

  // Bracket Piku Showdown (2 big cards head-to-head!)
  const left = sd.currentRound[sd.pairIndex];
  const right = sd.currentRound[sd.pairIndex + 1];

  // Auto-bye if odd item remains at end of a round
  if (left && !right) {
    sd.nextRound.push(left);
    advanceBracketRound();
    return;
  }
  if (!left) {
    advanceBracketRound();
    return;
  }

  const isFinal = sd.currentRound.length === 2;
  const roundLabel = isFinal
    ? "Final Match · Pick Your #1 Puzzle!"
    : `Match ${sd.matchesPlayed + 1} of ${sd.totalMatchesEstimate} · Round ${sd.roundNumber}`;

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="showdown-header">
        <span class="showdown-round-pill">${escapeHtml(roundLabel)}</span>
        <h1 class="question-title">Which one would you rather turn into a 3D puzzle?</h1>
        <p class="question-hint">Tap the picture you like more!</p>
      </div>

      <div class="showdown-arena">
        ${renderShowdownCard(left, "left")}
        <div class="showdown-or" aria-hidden="true">OR</div>
        ${renderShowdownCard(right, "right")}
      </div>

      <div class="under-grid-bar" style="margin-top:8px;">
        <button id="btn-switch-direct" class="pill-action-btn" type="button">Or pick Top 3 directly from all ${sd.allCandidates.length} items</button>
      </div>
    </section>
  `;

  dom.stage.querySelectorAll("[data-sd-side]").forEach((cardBtn) => {
    cardBtn.addEventListener("click", () => {
      const side = cardBtn.dataset.sdSide;
      const winner = side === "left" ? left : right;
      const loser = side === "left" ? right : left;

      cardBtn.classList.add("is-winner");
      soundEngine.play(isFinal ? "victory" : "showdown_pick");

      sd.matchesPlayed += 1;
      sd.history.push({
        round: sd.roundNumber,
        match: sd.matchesPlayed,
        left_id: left.id,
        left_label: left.label,
        right_id: right.id,
        right_label: right.label,
        winner_id: winner.id,
        winner_label: winner.label
      });

      if (sd.currentRound.length === 4 || sd.currentRound.length === 3) {
        sd.semifinalLosers.push(loser);
      }
      if (isFinal) {
        sd.champion = winner;
        sd.runnerUp = loser;
      }

      sd.nextRound.push(winner);
      sd.pairIndex += 2;

      setTimeout(() => {
        if (sd.pairIndex >= sd.currentRound.length) {
          advanceBracketRound();
        } else {
          render();
        }
      }, 340);
    });
  });

  document.getElementById("btn-switch-direct").addEventListener("click", () => {
    sd.mode = "direct";
    state.page = 0;
    sd.directPickedIds = [];
    soundEngine.play("tap");
    render();
  });
}

function renderShowdownCard(itemObj, side) {
  return `
    <button type="button" class="visual-card showdown-card" data-sd-side="${side}">
      ${
        itemObj.image
          ? `<div class="visual-card-media"><img src="${escapeHtml(itemObj.image)}" alt="${escapeHtml(itemObj.label)}" /></div>`
          : `<div class="action-circle" style="width:110px;height:110px;font-size:44px;background:var(--avocado);color:#fff;">★</div>`
      }
      <div class="visual-card-title">${escapeHtml(itemObj.label)}</div>
      <div class="visual-card-desc">${escapeHtml(itemObj.shortDesc || "Your custom favorite")}</div>
    </button>
  `;
}

function advanceBracketRound() {
  const sd = state.showdown;
  if (sd.nextRound.length === 1) {
    const top = [];
    if (sd.champion) top.push(sd.champion);
    else if (sd.nextRound[0]) top.push(sd.nextRound[0]);
    if (sd.runnerUp && !top.some((x) => x.id === sd.runnerUp.id)) top.push(sd.runnerUp);
    for (const semi of sd.semifinalLosers) {
      if (top.length < 3 && !top.some((x) => x.id === semi.id)) top.push(semi);
    }
    for (const cand of sd.allCandidates) {
      if (top.length < 3 && !top.some((x) => x.id === cand.id)) top.push(cand);
    }
    sd.finalTop = top.slice(0, 3);
    completeInterview();
    return;
  }

  sd.currentRound = [...sd.nextRound];
  sd.nextRound = [];
  sd.pairIndex = 0;
  sd.roundNumber += 1;
  render();
}

// ---- Phase 5: Build Payload, Auto-Sync to Google Sheets & Render Finish Screen ----
function buildFinalPayload() {
  const endDate = new Date();
  state.endIso = endDate.toISOString();
  state.endClock = localTimeString(endDate);
  const startMs = state.startIso ? Date.parse(state.startIso) : endDate.getTime();
  const durationMin = Math.max(0.1, Math.round(((endDate.getTime() - startMs) / 60000) * 10) / 10);

  const top = state.showdown.finalTop || [];
  const list = getQuestionList();
  const responses = list.map((q) => {
    const ans = ensureAnswer(q.id);
    const selectedLabels = [];
    const assetObjects = [];

    for (const id of ans.selectedIds) {
      if (ITEMS[id]) {
        const override = q.itemLabelsOverride && q.itemLabelsOverride[id];
        selectedLabels.push(override ? override.label : ITEMS[id].label);
        assetObjects.push(ITEMS[id]);
      } else if (q.options) {
        const opt = q.options.find((o) => o.id === id);
        if (opt) selectedLabels.push(opt.label);
      }
    }
    for (const c of ans.customItems) {
      assetObjects.push(makeCustomItemObject(c.label, q.id, q.sfx));
    }

    const customText = ans.customItems.map((c) => c.label).join("; ");
    const hasContent = selectedLabels.length > 0 || customText.length > 0 || (ans.probeNotes || "").trim().length > 0;
    const status = ans.status === "skipped" ? "skipped" : hasContent ? "answered" : "not_answered";

    const primaryAsset = assetObjects[0] || null;
    const anyFallback = assetObjects.some((a) => a.status === "nano_banana_fallback");
    const assetStatus = !primaryAsset
      ? ""
      : anyFallback
      ? "needs_search_or_nano_banana"
      : primaryAsset.status;

    return {
      question_id: q.id,
      section_num: q.sectionNum,
      section_title: q.sectionTitle,
      question_text: q.text,
      status,
      category_path: ans.categoryPath.join(" > "),
      selected_ids: ans.selectedIds.join("; "),
      selected_labels: selectedLabels.join("; "),
      custom_answer: customText,
      probe_notes: (ans.probeNotes || "").trim(),
      asset_status: assetStatus,
      best_platform: assetObjects.map((a) => a.bestPlatform).join(" | "),
      fab_url: assetObjects.map((a) => a.fabUrl).join(" | "),
      sketchfab_url: assetObjects.map((a) => a.sketchfabUrl).join(" | "),
      poly_haven_url: assetObjects.map((a) => a.polyHavenUrl).join(" | "),
      nano_banana_prompt: assetObjects
        .filter((a) => a.status === "nano_banana_fallback" || a.isCustom)
        .map((a) => a.nanoBananaPrompt)
        .join(" | ")
    };
  });

  // Add P-01 row cleanly into responses too so Excel exports include P-01
  responses.push({
    question_id: "P-01",
    section_num: 6,
    section_title: "Prioritization",
    question_text: PROTOCOL_META.p01Text,
    status: top.length ? "answered" : "skipped",
    category_path: `showdown:${state.showdown.mode}`,
    selected_ids: top.map((t) => t.id).join("; "),
    selected_labels: top.map((t, i) => `#${i + 1} ${t.label}`).join("; "),
    custom_answer: top.filter((t) => t.isCustom).map((t) => t.label).join("; "),
    probe_notes: `Matches played: ${state.showdown.history.length}`,
    asset_status: top.map((t) => t.status).join(" | "),
    best_platform: top.map((t) => t.bestPlatform).join(" | "),
    fab_url: top.map((t) => t.fabUrl).join(" | "),
    sketchfab_url: top.map((t) => t.sketchfabUrl).join(" | "),
    poly_haven_url: top.map((t) => t.polyHavenUrl).join(" | "),
    nano_banana_prompt: top
      .filter((t) => t.status === "nano_banana_fallback" || t.isCustom)
      .map((t) => t.nanoBananaPrompt)
      .join(" | ")
  });

  return {
    schema: SCHEMA_VERSION,
    app_version: APP_VERSION,
    protocol_version: PROTOCOL_META.version,
    mode: state.mode,
    batch: makeUuid(),
    sent_at: state.endIso,
    session: {
      session_uuid: state.sessionUuid,
      participant_id: state.participantId,
      interview_date: state.interviewDate,
      interviewer_initials: state.interviewerInitials,
      start_time: state.startClock || localTimeString(),
      end_time: state.endClock,
      start_iso: state.startIso || state.endIso,
      end_iso: state.endIso,
      duration_minutes: durationMin,
      breaks_taken: state.breaksTaken,
      stage_scope: state.includeBackground ? "B+A1+P01" : "A1+P01",
      consent_confirmed: state.consentConfirmed,
      answered_count: responses.filter((r) => r.status === "answered").length,
      skipped_count: responses.filter((r) => r.status === "skipped").length,
      top_1_label: top[0] ? top[0].label : "",
      top_1_source: top[0] ? top[0].fabUrl : "",
      top_2_label: top[1] ? top[1].label : "",
      top_2_source: top[1] ? top[1].fabUrl : "",
      top_3_label: top[2] ? top[2].label : "",
      top_3_source: top[2] ? top[2].fabUrl : ""
    },
    responses,
    showdown: state.showdown.history.map((h) => ({
      session_uuid: state.sessionUuid,
      participant_id: state.participantId,
      ...h
    }))
  };
}

function completeInterview() {
  closeDrawer();
  state.phase = "finish";
  state.finalPayload = buildFinalPayload();
  soundEngine.play("victory");
  render();
  // Send automatically to Google Sheets (respects offline retry queue!)
  syncClient.enqueue(state.finalPayload);
}

function renderFinishSyncBanner() {
  const el = document.getElementById("finish-sync-status");
  if (!el) return;
  const st = syncClient.getStatus();
  if (!st.endpointConfigured) {
    el.className = "status-pill is-warn";
    el.textContent = "Google Sheet URL not configured yet — download the Excel CSV below to save this interview right now.";
  } else if (st.sending) {
    el.className = "status-pill is-warn";
    el.textContent = "Saving interview to Google Sheets...";
  } else if (st.pendingCount === 0 && st.failedCount === 0) {
    el.className = "status-pill is-ok";
    el.textContent = `✓ Saved to Google Sheets (${state.mode === "practice" ? "Practice tabs" : "Study tabs"})!`;
  } else if (st.pendingCount > 0) {
    el.className = "status-pill is-warn";
    el.textContent = `Saved locally (${st.pendingCount} waiting for internet). Will auto-sync when online, or download Excel CSV below.`;
  } else {
    el.className = "status-pill is-err";
    el.textContent = `Could not sync (${st.lastError}). Please download the Excel CSV / JSON backup below.`;
  }
}

function renderFinish() {
  const p = state.finalPayload;
  const s = p.session;
  const top = state.showdown.finalTop || [];
  const allLiked = state.showdown.allCandidates || [];

  const podiumHtml = top.length
    ? top
        .map(
          (item, i) => `
          <div class="podium-card">
            <span class="podium-rank">#${i + 1} Puzzle Choice</span>
            ${
              item.image
                ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.label)}" />`
                : `<div class="action-circle" style="width:120px;height:120px;font-size:48px;background:var(--avocado);color:#fff;">★</div>`
            }
            <div class="podium-name">${escapeHtml(item.label)}</div>
          </div>`
        )
        .join("")
    : `<p class="question-hint">Session complete! Thank you for sharing your preferences.</p>`;

  const handoffRows = (top.length ? top : allLiked)
    .concat(allLiked.filter((a) => !top.some((t) => t.id === a.id)))
    .map((obj, idx) => {
      const rankTag = idx < top.length ? `<strong>Top #${idx + 1}</strong>` : escapeHtml(obj.fromQuestion || "Liked");
      const badgeLabel =
        obj.status === "verified_3d"
          ? "3D Match Ready"
          : obj.status === "search_3d"
          ? "Search 3D Library"
          : "Nano Banana Fallback";
      return `
        <tr>
          <td>${rankTag}</td>
          <td>
            <strong>${escapeHtml(obj.label)}</strong><br />
            <span class="source-badge ${obj.status}">${badgeLabel}</span>
          </td>
          <td>
            <div class="source-links">
              <a class="source-link" href="${escapeHtml(obj.fabUrl)}" target="_blank" rel="noopener">Fab ↗</a>
              <a class="source-link" href="${escapeHtml(obj.sketchfabUrl)}" target="_blank" rel="noopener">Sketchfab 3D ↗</a>
              <a class="source-link" href="${escapeHtml(obj.polyHavenUrl)}" target="_blank" rel="noopener">Poly Haven ↗</a>
            </div>
          </td>
          <td>
            <button type="button" class="mini-btn" style="min-height:34px;padding:0 10px;font-size:0.74rem;" data-copy-prompt="${escapeHtml(obj.nanoBananaPrompt)}">
              Copy Prompt
            </button>
          </td>
        </tr>`;
    })
    .join("");

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="welcome-card" style="max-width:880px;">
        <h1 class="welcome-title">Thank you!</h1>
        <p class="welcome-lead">Here are the favorite objects we will prepare for your 3D VR puzzles.</p>
        <div class="podium-grid">${podiumHtml}</div>
      </div>

      <div class="handoff-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <div class="drawer-eyebrow" style="color:var(--walnut-soft);">Interviewer Summary &amp; 3D Handoff</div>
            <div style="font-weight:700;font-size:1rem;color:var(--walnut);">
              ID: ${escapeHtml(s.participant_id)} · Date: ${escapeHtml(s.interview_date)} · Initials: ${escapeHtml(s.interviewer_initials)} · ${escapeHtml(s.start_time)} – ${escapeHtml(s.end_time)} (${s.duration_minutes} min)
            </div>
          </div>
        </div>

        <div id="finish-sync-status" class="status-pill is-warn">Checking sync status...</div>

        <div class="handoff-actions">
          <button id="btn-dl-csv" class="nav-btn nav-btn-avocado" type="button">⬇ Download Excel CSV</button>
          <button id="btn-dl-json" class="nav-btn nav-btn-secondary" type="button">⬇ Download JSON Backup</button>
          <button id="btn-retry-sync" class="nav-btn nav-btn-secondary" type="button">↻ Retry Sheet Sync</button>
          <button id="btn-new-session" class="nav-btn nav-btn-primary" type="button">+ New Participant</button>
        </div>

        ${
          handoffRows
            ? `
          <details open style="margin-top:6px;">
            <summary style="font-weight:700;cursor:pointer;color:var(--walnut);">3D Model Sourcing Links (Fab · Sketchfab Interactive 3D · Poly Haven · Nano Banana Fallback)</summary>
            <div style="overflow-x:auto;margin-top:10px;">
              <table class="handoff-table">
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>Chosen Object</th>
                    <th>3D Model Sources</th>
                    <th>Last-Resort Prompt</th>
                  </tr>
                </thead>
                <tbody>${handoffRows}</tbody>
              </table>
            </div>
          </details>`
            : ""
        }
      </div>
    </section>
  `;

  renderFinishSyncBanner();

  document.getElementById("btn-dl-csv").addEventListener("click", () => {
    downloadExcelCsv(state.finalPayload);
    showToast("Downloaded Excel-ready CSV!");
  });

  document.getElementById("btn-dl-json").addEventListener("click", () => {
    downloadSessionJson(state.finalPayload);
    showToast("Downloaded JSON backup!");
  });

  document.getElementById("btn-retry-sync").addEventListener("click", async () => {
    if (!getEndpoint()) {
      showToast("Set a Google Apps Script URL on Setup first.");
      return;
    }
    await syncClient.flush();
    renderFinishSyncBanner();
  });

  document.getElementById("btn-new-session").addEventListener("click", () => {
    resetForNextParticipant();
  });

  dom.stage.querySelectorAll("[data-copy-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prompt = btn.dataset.copyPrompt;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(prompt).then(
          () => showToast("Copied Nano Banana prompt!"),
          () => showToast("Prompt ready in exported CSV.")
        );
      } else {
        showToast("Prompt included in exported CSV.");
      }
    });
  });
}

function resetForNextParticipant() {
  state.phase = "setup";
  state.sessionUuid = makeUuid();
  state.participantId = "";
  state.interviewDate = todayIsoDate();
  state.consentConfirmed = false;
  state.startIso = "";
  state.startClock = "";
  state.endIso = "";
  state.endClock = "";
  state.breaksTaken = 0;
  state.questionIndex = 0;
  state.activeCategoryId = null;
  state.page = 0;
  state.answers = {};
  state.finalPayload = null;
  render();
}

// ---- Main Render Dispatcher ----
function render() {
  updateChrome();
  switch (state.phase) {
    case "setup":
      renderSetup();
      break;
    case "welcome":
      renderWelcome();
      break;
    case "question":
      renderQuestion();
      break;
    case "showdown":
      renderShowdown();
      break;
    case "finish":
      renderFinish();
      break;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (!dom.interviewerDrawer.hidden) {
    syncDrawerContent();
  }
}

// ---- Global Event Wiring ----
dom.btnTextSize.addEventListener("click", cycleTextScale);

dom.btnSound.addEventListener("click", () => {
  soundEngine.toggle();
  updateSoundButton();
});

dom.btnBreak.addEventListener("click", () => {
  state.breaksTaken += 1;
  dom.breakModal.hidden = false;
  soundEngine.play("place");
});

dom.btnBreakResume.addEventListener("click", () => {
  dom.breakModal.hidden = true;
  soundEngine.play("tap");
});

dom.btnBack.addEventListener("click", () => {
  soundEngine.play("tap");
  if (state.activeCategoryId) {
    state.activeCategoryId = null;
    state.page = 0;
    render();
    return;
  }
  if (state.page > 0) {
    state.page -= 1;
    render();
    return;
  }
  if (state.questionIndex > 0) {
    state.questionIndex -= 1;
    state.activeCategoryId = null;
    state.page = 0;
    render();
  } else {
    state.phase = "welcome";
    render();
  }
});

dom.btnSkip.addEventListener("click", () => {
  const q = getCurrentQuestion();
  if (q) {
    const ans = ensureAnswer(q.id);
    if (!ans.selectedIds.length && !ans.customItems.length) {
      ans.status = "skipped";
    }
  }
  soundEngine.play("tap");
  goToNextQuestion();
});

dom.btnNext.addEventListener("click", () => {
  const q = getCurrentQuestion();
  if (q) {
    const ans = ensureAnswer(q.id);
    if (ans.status === "unanswered" && (ans.selectedIds.length || ans.customItems.length || ans.probeNotes.trim())) {
      ans.status = "answered";
    }
  }
  soundEngine.play("tap");
  goToNextQuestion();
});

function goToNextQuestion() {
  const list = getQuestionList();
  if (state.questionIndex < list.length - 1) {
    state.questionIndex += 1;
    state.activeCategoryId = null;
    state.page = 0;
    render();
  } else {
    state.activeCategoryId = null;
    state.page = 0;
    startShowdown();
  }
}

// Interviewer Drawer Wiring
dom.btnInterviewerToggle.addEventListener("click", () => {
  if (dom.interviewerDrawer.hidden) openDrawer();
  else closeDrawer();
});

dom.btnDrawerClose.addEventListener("click", closeDrawer);

dom.drawerNotes.addEventListener("input", () => {
  const q = getCurrentQuestion();
  if (!q) return;
  const ans = ensureAnswer(q.id);
  ans.probeNotes = dom.drawerNotes.value;
  if (ans.probeNotes.trim() && ans.status === "unanswered") {
    ans.status = "answered";
  }
});

dom.btnDrawerAddCustom.addEventListener("click", () => {
  const val = dom.drawerCustomInput.value.trim();
  if (!val) return;
  dom.drawerCustomInput.value = "";
  addCustomAnswerToCurrentQuestion(val);
});

dom.drawerCustomInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    dom.btnDrawerAddCustom.click();
  }
});

dom.drawerCustomList.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-remove-custom]");
  if (!btn) return;
  const q = getCurrentQuestion();
  if (!q) return;
  const ans = ensureAnswer(q.id);
  ans.customItems = ans.customItems.filter((c) => c.id !== btn.dataset.removeCustom);
  render();
  syncDrawerContent();
});

dom.drawerJumpGrid.addEventListener("click", (e) => {
  const jumpBtn = e.target.closest("[data-jump-idx]");
  if (jumpBtn) {
    state.phase = "question";
    state.questionIndex = Number(jumpBtn.dataset.jumpIdx);
    state.activeCategoryId = null;
    state.page = 0;
    closeDrawer();
    render();
    return;
  }
  if (e.target.closest("[data-jump-showdown]")) {
    closeDrawer();
    startShowdown();
  }
});

// Custom Modal Wiring
dom.btnCustomCancel.addEventListener("click", closeCustomModal);
dom.btnCustomSave.addEventListener("click", () => {
  const val = dom.customModalInput.value.trim();
  closeCustomModal();
  if (val) addCustomAnswerToCurrentQuestion(val);
});
dom.customModalInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    dom.btnCustomSave.click();
  } else if (e.key === "Escape") {
    closeCustomModal();
  }
});

// ---- Boot ----
initTextScale();
updateSoundButton();
render();

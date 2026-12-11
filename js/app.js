/**
 * VR 3D Puzzle — Interactive Participant Preference Interview (v2.0.0)
 *
 * Unified Elder-Proof Design:
 *  - Ultra-condensed Interviewer Setup with a crisp top-right "+ Pre-Content" pill (for pitching B-01–B-03).
 *  - Minimal center-aligned Welcome screen: "Let's design your 3D puzzle" / "Tap anything you enjoy."
 *  - ONE single consistent flat-deck pattern across all 18 questions:
 *      3 authentic free 3D models (or 3D Reading Banners) + 1 "Not here →" card = always 4 tiles!
 *  - ONE single clear ← Back button (no competing "Earlier choices" / "All categories" controls).
 *  - Zero layout-shifting chip strip above the grid — selected cards highlight cleanly in place.
 *  - Dual "Pick 1 or 2" feedback: upfront cue pill + gentle inline "Want to pick 1 more?" prompt on Next.
 *  - Interactive 360° 3D spin preview, category sound effects, automated word-type metadata categorization,
 *    P-01 Piku Showdown, and live Google Sheets + Excel CSV sync.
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
import {
  categorizeCustomWord,
  extractVisualAttributes,
  searchLiveSketchfab3D
} from "./categorizer.js";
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
  viewer3dModal: document.getElementById("viewer-3d-modal"),
  viewer3dTitle: document.getElementById("viewer-3d-title"),
  viewer3dMeta: document.getElementById("viewer-3d-meta"),
  viewer3dIframe: document.getElementById("viewer-3d-iframe"),
  btn3dCloseX: document.getElementById("btn-3d-close-x"),
  btn3dClose: document.getElementById("btn-3d-close"),
  btn3dPick: document.getElementById("btn-3d-pick"),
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

function todayIsoDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
  }, 2400);
}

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
  page: 0,
  showSecondPickNudge: false,
  answers: {},
  preview3dTarget: null,
  showdown: {
    mode: "bracket",
    allCandidates: [],
    seededCandidates: [],
    currentRound: [],
    nextRound: [],
    pairIndex: 0,
    roundNumber: 1,
    totalMatchesEstimate: 0,
    matchesPlayed: 0,
    history: [],
    semifinalLosers: [],
    runnerUp: null,
    champion: null,
    directPickedIds: [],
    finalTop: []
  },
  finalPayload: null,
  syncStatus: null
};

const syncClient = new SheetsSyncClient((status) => {
  state.syncStatus = status;
  if (state.phase === "finish") renderFinishSyncBanner();
});
state.syncStatus = syncClient.getStatus();

// Co-viewed visual questions are always strictly Q1–Q18 (Pre-Content B-01–B-03 is logged in one fast list on Setup)
function getQuestionList() {
  return [...PREFERENCE_QUESTIONS];
}

function getCurrentQuestion() {
  return getQuestionList()[state.questionIndex] || null;
}

function ensureAnswer(qId) {
  if (!state.answers[qId]) {
    state.answers[qId] = {
      status: "unanswered",
      selectedIds: [],
      customItems: [],
      pagesViewed: 1,
      probeNotes: ""
    };
  }
  return state.answers[qId];
}

function buildCustomItemRecord(custEntry, q) {
  const label = String(custEntry.label || "").trim();
  const meta = custEntry.meta || categorizeCustomWord(label, q);
  const linked = custEntry.linked3d || null;
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 28) || "custom";

  return {
    id: custEntry.id || `custom_${q ? q.id : "x"}_${slug}`,
    kind: linked ? "model3d" : "banner",
    label,
    banner: { bg: "#3A2416", accent: "#F2B13A", text: "#FFFDF8", icon: "★", subtitle: meta.category || "Custom Choice" },
    image: (linked && linked.thumbUrl) || "",
    fallbackImage: "",
    isCustom: true,
    sfx: meta.sfx || (q && q.sfx) || "object",
    status: linked ? "verified_3d" : "nano_banana_fallback",
    bestPlatform: linked ? linked.platform : "Search 3D / Banner or Nano Banana",
    assetUid: linked ? linked.uid : "",
    assetTitle: linked ? linked.title : label,
    assetAuthor: linked ? linked.author : "",
    assetLicense: linked ? linked.license : "",
    faceCount: linked ? linked.faceCount : null,
    assetUrl: linked ? linked.assetUrl : buildSketchfabSearchUrl(label),
    embedUrl: linked ? linked.embedUrl : "",
    fabUrl: buildFabSearchUrl(label),
    sketchfabUrl: linked ? linked.assetUrl : buildSketchfabSearchUrl(label),
    polyHavenUrl: buildPolyHavenSearchUrl(label),
    nanoBananaPrompt: buildNanoBananaPrompt(label, (meta.visual_attributes || []).join(", ")),
    meta: {
      domain: meta.domain,
      category: meta.category,
      subcategory: meta.subcategory,
      object_type: meta.object_type,
      puzzle_complexity: meta.puzzle_complexity,
      keywords: [...new Set([...(meta.keywords || []), ...((linked && linked.sourceTags) || [])])],
      visual_attributes: meta.visual_attributes || []
    }
  };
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
        const overrideLabel = q.itemLabelsOverride && q.itemLabelsOverride[id];
        list.push({
          ...ITEMS[id],
          label: overrideLabel || ITEMS[id].label,
          fromQuestion: q.id,
          sectionTitle: q.sectionTitle
        });
      }
    }

    for (const cust of ans.customItems) {
      const key = `custom:${cust.label.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({
          ...buildCustomItemRecord(cust, q),
          fromQuestion: q.id,
          sectionTitle: q.sectionTitle
        });
      }
    }
  }
  return list;
}

/**
 * Renders either a real 3D model thumbnail OR a chunky beveled 3D Reading Banner Plaque.
 */
function renderItemVisual(itemObj, displayLabel) {
  if (itemObj.kind === "banner" && itemObj.banner && !itemObj.image) {
    const b = itemObj.banner;
    return `
      <div class="banner-plaque" style="--plaque-bg:${escapeHtml(b.bg)};--plaque-accent:${escapeHtml(b.accent)};--plaque-text:${escapeHtml(b.text || "#FFFFFF")};">
        <div class="banner-plaque-face">
          <div class="banner-plaque-icon" aria-hidden="true">${escapeHtml(b.icon || "★")}</div>
          <div class="banner-plaque-main">${escapeHtml(displayLabel || itemObj.label)}</div>
          ${b.subtitle ? `<div class="banner-plaque-sub">${escapeHtml(b.subtitle)}</div>` : ""}
        </div>
      </div>`;
  }
  return `
    <div class="visual-card-media">
      <img src="${escapeHtml(itemObj.image)}" onerror="this.src='${escapeHtml(itemObj.fallbackImage || "")}'" alt="${escapeHtml(displayLabel || itemObj.label)}" loading="eager" />
    </div>`;
}

// ---- 360° Interactive 3D Viewer Modal ----
function open3DPreviewModal(itemObj, onPickCallback = null) {
  if (!itemObj || !itemObj.embedUrl) return;
  state.preview3dTarget = { itemObj, onPickCallback };
  dom.viewer3dTitle.textContent = itemObj.label;
  const parts = [];
  if (itemObj.bestPlatform) parts.push(itemObj.bestPlatform);
  if (itemObj.assetLicense) parts.push(itemObj.assetLicense);
  dom.viewer3dMeta.textContent = parts.join(" · ");
  dom.viewer3dIframe.src = itemObj.embedUrl;
  dom.btn3dPick.hidden = typeof onPickCallback !== "function";
  dom.viewer3dModal.hidden = false;
  soundEngine.play("tap");
}

function close3DPreviewModal() {
  dom.viewer3dModal.hidden = true;
  dom.viewer3dIframe.src = "about:blank";
  state.preview3dTarget = null;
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
  try { localStorage.setItem(TEXT_SCALE_KEY, next); } catch (_) {}
  updateTextScaleButton();
  soundEngine.play("tap");
}

function updateTextScaleButton() {
  const cur = document.body.dataset.textScale || "normal";
  dom.btnTextSize.querySelector(".btn-glyph").textContent = { normal: "A+", large: "A++", xlarge: "A" }[cur] || "A+";
}

function updateSoundButton() {
  const on = soundEngine.isEnabled();
  dom.soundIcon.textContent = on ? "🔊" : "🔇";
  dom.soundLabel.textContent = on ? "Sound" : "Muted";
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

    dom.drawerCustomList.innerHTML = ans.customItems
      .map((c) => {
        const rec = buildCustomItemRecord(c, q);
        return `
          <div class="drawer-source-item" style="width:100%;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong>${escapeHtml(c.label)}</strong>
              <div style="display:flex;gap:6px;">
                <button type="button" class="mini-btn" style="min-height:30px;padding:0 9px;font-size:0.72rem;" data-find-3d-id="${escapeHtml(c.id)}">🔍 Find 3D</button>
                <button type="button" class="mini-btn" style="min-height:30px;padding:0 9px;font-size:0.72rem;" data-remove-custom="${escapeHtml(c.id)}">✕</button>
              </div>
            </div>
            <div class="meta-pill-row">
              <span class="meta-pill">${escapeHtml(rec.meta.domain)}</span>
              <span class="meta-pill">${escapeHtml(rec.meta.category)}</span>
              <span class="meta-pill">${escapeHtml(rec.meta.object_type)}${c.linked3d ? " · 3D ✓" : ""}</span>
              ${(rec.meta.visual_attributes || []).map((a) => `<span class="meta-pill">${escapeHtml(a)}</span>`).join("")}
            </div>
            <div id="live-3d-box-${escapeHtml(c.id)}" class="live-3d-results"></div>
          </div>`;
      })
      .join("");

    const pickedObjs = [
      ...ans.selectedIds.filter((id) => ITEMS[id]).map((id) => ITEMS[id]),
      ...ans.customItems.map((c) => buildCustomItemRecord(c, q))
    ];
    if (!pickedObjs.length) {
      dom.drawerSources.innerHTML = `<div class="field-help">Pick an object to see its automated metadata tags and 3D source links.</div>`;
    } else {
      dom.drawerSources.innerHTML = pickedObjs
        .map((obj) => {
          const badge =
            obj.status === "verified_3d"
              ? "3D Model Ready"
              : obj.status === "banner_plaque"
              ? "3D Reading Banner"
              : "Nano Banana / Banner";
          return `
            <div class="drawer-source-item">
              <div><strong>${escapeHtml(obj.label)}</strong> <span class="source-badge ${obj.status === "banner_plaque" ? "verified_3d" : obj.status}">${badge}</span></div>
              <div class="meta-pill-row">
                <span class="meta-pill">${escapeHtml(obj.meta.domain)}</span>
                <span class="meta-pill">${escapeHtml(obj.meta.object_type)}</span>
                <span class="meta-pill">pool:${escapeHtml(obj.meta.puzzle_complexity)}</span>
              </div>
              <div class="field-help">${escapeHtml(obj.bestPlatform)}${obj.assetLicense ? ` · ${escapeHtml(obj.assetLicense)}` : ""}</div>
              <div class="source-links">
                ${obj.assetUrl ? `<a class="source-link" href="${escapeHtml(obj.assetUrl)}" target="_blank" rel="noopener">Get 3D ↗</a>` : ""}
                <a class="source-link" href="${escapeHtml(obj.sketchfabUrl)}" target="_blank" rel="noopener">Sketchfab ↗</a>
                <a class="source-link" href="${escapeHtml(obj.polyHavenUrl)}" target="_blank" rel="noopener">Poly Haven ↗</a>
              </div>
            </div>`;
        })
        .join("");
    }
  } else {
    dom.drawerQTitle.textContent = state.phase === "showdown" ? "P-01 · Prioritization" : "Overview";
    dom.drawerProbe.textContent = PROTOCOL_META.p01Text;
    dom.drawerNotes.value = "";
    dom.drawerNotes.disabled = true;
    dom.drawerCustomInput.disabled = true;
    dom.btnDrawerAddCustom.disabled = true;
    dom.drawerCustomList.innerHTML = "";
    dom.drawerSources.innerHTML = `<div class="field-help">Full 3D catalog links & metadata appear on Finish and in Google Sheets.</div>`;
  }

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

async function handleLiveFind3D(customId) {
  const q = getCurrentQuestion();
  if (!q) return;
  const ans = ensureAnswer(q.id);
  const cust = ans.customItems.find((c) => c.id === customId);
  if (!cust) return;
  const box = document.getElementById(`live-3d-box-${customId}`);
  if (!box) return;
  box.innerHTML = `<div class="field-help">Searching Sketchfab for "${escapeHtml(cust.label)}"...</div>`;
  try {
    const hits = await searchLiveSketchfab3D(cust.label, 3);
    if (!hits.length) {
      box.innerHTML = `<div class="field-help">No downloadable 3D mesh found — use a 3D Reading Banner or Nano Banana fallback.</div>`;
      return;
    }
    box.innerHTML = hits
      .map(
        (h, i) => `
        <div class="live-3d-card">
          ${h.thumbUrl ? `<img src="${escapeHtml(h.thumbUrl)}" alt="" />` : ""}
          <div class="live-3d-info">
            <div class="live-3d-title">${escapeHtml(h.title)}</div>
            <div class="field-help">${escapeHtml(h.license)}</div>
            <div style="display:flex;gap:6px;margin-top:4px;">
              <button type="button" class="mini-btn" style="min-height:28px;padding:0 8px;font-size:0.72rem;" data-link-hit="${i}">Link 3D ✓</button>
              <a class="source-link" href="${escapeHtml(h.assetUrl)}" target="_blank" rel="noopener">View ↗</a>
            </div>
          </div>
        </div>`
      )
      .join("");
    box.querySelectorAll("[data-link-hit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hit = hits[Number(btn.dataset.linkHit)];
        if (!hit) return;
        cust.linked3d = hit;
        soundEngine.play("showdown_pick");
        showToast(`Linked 3D model to "${cust.label}"!`);
        render();
        syncDrawerContent();
      });
    });
  } catch (_) {
    box.innerHTML = `<div class="field-help">Could not reach Sketchfab right now.</div>`;
  }
}

// ---- Custom "Something Else" Modal ----
function openCustomModal(title = "Type your own", sub = "Enter a word or name.") {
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
    const autoMeta = categorizeCustomWord(clean, q);
    ans.customItems.push({
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: clean,
      meta: autoMeta,
      linked3d: null
    });
    soundEngine.play(autoMeta.sfx || q.sfx || "tap");
    showToast(`Added "${clean}"`);
  }
  ans.status = "answered";
  state.showSecondPickNudge = false;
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
    const total = list.length + 1;
    const pct = Math.round(((state.questionIndex + 1) / total) * 100);
    dom.sectionPill.textContent = q.sectionNum === 0 ? "Pre-Content" : `Section ${q.sectionNum} of 5`;
    dom.progressLabel.textContent = `${state.questionIndex + 1} / ${list.length}`;
    dom.progressFill.style.width = `${pct}%`;

    const ans = ensureAnswer(q.id);
    const count = ans.selectedIds.length + ans.customItems.length;
    dom.footCenter.textContent = count > 0 ? `${count} picked` : "";
    dom.btnNext.textContent = state.questionIndex === list.length - 1 ? "Top Favorites →" : "Next →";
    dom.btnNext.classList.toggle("nav-btn-avocado", count > 0);
    dom.btnNext.classList.toggle("nav-btn-primary", count === 0);
  } else if (state.phase === "showdown") {
    dom.sectionPill.textContent = "Final Step";
    dom.progressLabel.textContent = "Top 2–3 Puzzles";
    dom.progressFill.style.width = "96%";
  }
}

function buildPreContentChecklistHtml() {
  if (!state.includeBackground) return "";
  const rowsHtml = BACKGROUND_QUESTIONS.map((q) => {
    const ans = ensureAnswer(q.id);
    const pillsHtml = (q.options || [])
      .map((opt) => {
        const sel = ans.selectedIds.includes(opt.id);
        return `<button type="button" class="quick-pill ${sel ? "is-selected" : ""}" data-pre-q="${escapeHtml(q.id)}" data-pre-kind="${escapeHtml(q.kind)}" data-pre-opt="${escapeHtml(opt.id)}" aria-pressed="${sel}">${escapeHtml(opt.label)}</button>`;
      })
      .join("");
    const extraInput =
      q.id === "B-03"
        ? `<input id="pre-b03-note" class="precontent-note-input" type="text" placeholder="Other puzzle types / notes..." value="${escapeHtml(ans.probeNotes || "")}" />`
        : "";
    return `
      <div class="precontent-item">
        <div class="precontent-q"><span>${escapeHtml(q.id)}</span>${escapeHtml(q.text)}</div>
        <div class="quick-pills">${pillsHtml}</div>
        ${extraInput}
      </div>`;
  }).join("");

  return `
    <div class="precontent-list field-full" aria-label="Investigator pre-content log">
      <div class="precontent-list-head">
        <span>Pre-Content Quick Log (Investigator Only)</span>
        <span>Logged to Sheets</span>
      </div>
      ${rowsHtml}
    </div>`;
}

// ---- Phase 1: Condensed Setup Screen with Top-Right "+ Pre-Content" Quick List ----
function renderSetup() {
  const currentEndpoint = getEndpoint();
  const pendingCount = syncClient.pending().length;

  dom.stage.innerHTML = `
    <section class="setup-shell" aria-label="Interviewer setup">
      <div class="setup-top-row">
        <span class="field-help" style="font-weight:700;">Interviewer Setup</span>
        <button id="btn-precontent-toggle" type="button" class="precontent-pill ${state.includeBackground ? "is-on" : ""}" aria-pressed="${state.includeBackground}" title="Show one-page B-01–B-03 quick checklist">
          ${state.includeBackground ? "✓ Pre-Content (B-01–B-03)" : "+ Pre-Content"}
        </button>
      </div>

      <div class="setup-header-center">
        <h1 class="setup-title">Participant Preference Interview</h1>
      </div>

      <form id="setup-form" class="form-grid" novalidate>
        <div class="field">
          <label for="f-pid">Participant ID *</label>
          <input id="f-pid" type="text" required placeholder="P001" value="${escapeHtml(state.participantId)}" autocomplete="off" />
        </div>

        <div class="field">
          <label for="f-date">Date *</label>
          <input id="f-date" type="date" required value="${escapeHtml(state.interviewDate)}" />
        </div>

        <div class="field">
          <label for="f-initials">Initials *</label>
          <input id="f-initials" type="text" required maxlength="8" placeholder="BK" value="${escapeHtml(state.interviewerInitials)}" autocomplete="off" />
        </div>

        <div class="field">
          <label for="f-mode">Mode</label>
          <select id="f-mode">
            <option value="study" ${state.mode === "study" ? "selected" : ""}>Study</option>
            <option value="practice" ${state.mode === "practice" ? "selected" : ""}>Practice / Demo</option>
          </select>
        </div>

        <label class="check-card field-full">
          <input id="f-consent" type="checkbox" ${state.consentConfirmed ? "checked" : ""} />
          <div class="check-card-title">Consent &amp; eligibility confirmed (Form S)</div>
        </label>

        ${buildPreContentChecklistHtml()}

        ${
          pendingCount > 0
            ? `<div class="status-pill is-warn field-full">${pendingCount} offline session(s) queued. <button id="btn-flush-queue" class="mini-btn" type="button" style="margin-left:8px;min-height:32px;">Sync</button></div>`
            : ""
        }

        <div class="field-full" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:4px;">
          <details class="setup-details" style="flex:1;min-width:190px;">
            <summary>Sheet ${currentEndpoint ? "✓" : "(not set)"}</summary>
            <div class="setup-details-body">
              <div class="endpoint-row">
                <input id="f-endpoint" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(currentEndpoint)}" />
                <button id="btn-save-endpoint" class="mini-btn" type="button">Save</button>
                <button id="btn-test-endpoint" class="mini-btn" type="button">Test</button>
              </div>
              <div id="endpoint-status" class="status-pill ${currentEndpoint ? "is-ok" : "is-warn"}">
                ${currentEndpoint ? "Connected to Google Sheet." : "Paste Apps Script /exec URL."}
              </div>
            </div>
          </details>

          <button type="submit" class="nav-btn nav-btn-avocado nav-btn-lg">Start →</button>
        </div>
      </form>
    </section>
  `;

  // Preserve typed setup fields if toggling + Pre-Content mid-entry
  function captureSetupDraft() {
    const pidEl = document.getElementById("f-pid");
    const dateEl = document.getElementById("f-date");
    const initEl = document.getElementById("f-initials");
    const modeEl = document.getElementById("f-mode");
    const consEl = document.getElementById("f-consent");
    if (pidEl) state.participantId = pidEl.value.trim();
    if (dateEl && dateEl.value) state.interviewDate = dateEl.value;
    if (initEl) state.interviewerInitials = initEl.value.trim().toUpperCase();
    if (modeEl) state.mode = modeEl.value;
    if (consEl) state.consentConfirmed = consEl.checked;
  }

  document.getElementById("btn-precontent-toggle").addEventListener("click", () => {
    captureSetupDraft();
    state.includeBackground = !state.includeBackground;
    soundEngine.play("tap");
    renderSetup();
  });

  // Fast 1-tap in-place pill selection for B-01, B-02, B-03 (zero flash!)
  dom.stage.querySelectorAll("[data-pre-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qId = btn.dataset.preQ;
      const kind = btn.dataset.preKind;
      const optId = btn.dataset.preOpt;
      const ans = ensureAnswer(qId);

      if (kind === "choice_single") {
        ans.selectedIds = ans.selectedIds[0] === optId ? [] : [optId];
      } else {
        const idx = ans.selectedIds.indexOf(optId);
        if (idx >= 0) ans.selectedIds.splice(idx, 1);
        else ans.selectedIds.push(optId);
      }
      ans.status = ans.selectedIds.length || (ans.probeNotes || "").trim() ? "answered" : "unanswered";
      soundEngine.play("tap");

      dom.stage.querySelectorAll(`[data-pre-q="${qId}"]`).forEach((b) => {
        const sel = ans.selectedIds.includes(b.dataset.preOpt);
        b.classList.toggle("is-selected", sel);
        b.setAttribute("aria-pressed", String(sel));
      });
    });
  });

  const b03Note = document.getElementById("pre-b03-note");
  if (b03Note) {
    b03Note.addEventListener("input", () => {
      const ans = ensureAnswer("B-03");
      ans.probeNotes = b03Note.value;
      ans.status = ans.selectedIds.length || ans.probeNotes.trim() ? "answered" : "unanswered";
    });
  }

  const form = document.getElementById("setup-form");
  const statusEl = document.getElementById("endpoint-status");
  const endpointInput = document.getElementById("f-endpoint");

  document.getElementById("btn-save-endpoint").addEventListener("click", () => {
    const res = saveEndpoint(endpointInput.value);
    statusEl.className = `status-pill ${res.ok ? (res.cleared ? "is-warn" : "is-ok") : "is-err"}`;
    statusEl.textContent = res.ok ? (res.cleared ? "Cleared URL." : "Saved URL.") : res.error;
  });

  document.getElementById("btn-test-endpoint").addEventListener("click", async () => {
    statusEl.className = "status-pill is-warn";
    statusEl.textContent = "Testing...";
    const res = await testEndpointHealth(endpointInput.value);
    if (res.ok) {
      saveEndpoint(endpointInput.value);
      statusEl.className = "status-pill is-ok";
      statusEl.textContent = `✓ Connected (${res.version})`;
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
      showToast("Enter Participant ID");
      document.getElementById("f-pid").focus();
      return;
    }
    if (!initials) {
      showToast("Enter Initials");
      document.getElementById("f-initials").focus();
      return;
    }
    state.participantId = pid;
    state.interviewDate = date || todayIsoDate();
    state.interviewerInitials = initials;
    state.mode = document.getElementById("f-mode").value;
    state.consentConfirmed = document.getElementById("f-consent").checked;
    state.phase = "welcome";
    soundEngine.play("tap");
    render();
  });
}

// ---- Phase 2: Minimal Center-Aligned Start Screen ----
function renderWelcome() {
  dom.stage.innerHTML = `
    <section class="welcome-card" style="max-width:640px;padding:44px 30px;gap:24px;">
      <h1 class="welcome-title">Let's design your 3D puzzle</h1>
      <p class="welcome-lead">Tap anything you enjoy.</p>

      <button id="btn-begin-interview" class="nav-btn nav-btn-avocado nav-btn-lg" type="button" style="min-width:220px;">
        Start →
      </button>

      <details class="read-aloud-box" style="margin-top:8px;">
        <summary>Read-aloud script (Appendix A1)</summary>
        <p>${escapeHtml(PROTOCOL_META.introScript)}</p>
        ${state.includeBackground ? `<p><strong>Pre-Content (Section B):</strong> ${escapeHtml(PROTOCOL_META.bgIntroScript)}</p>` : ""}
      </details>

      <button id="btn-back-setup" class="nav-btn nav-btn-ghost" type="button" style="min-height:38px;font-size:0.82rem;">
        ← Setup (${escapeHtml(state.participantId)})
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
    state.page = 0;
    state.showSecondPickNudge = false;
    soundEngine.play("place");
    render();
  });

  document.getElementById("btn-back-setup").addEventListener("click", () => {
    state.phase = "setup";
    render();
  });
}

// ---- Phase 3: Unified Flat 3-Card + "Not here →" Deck (Zero Chips, Single Back Button!) ----
function renderQuestion() {
  const q = getCurrentQuestion();
  if (!q) {
    startShowdown();
    return;
  }
  const ans = ensureAnswer(q.id);

  if (q.kind === "choice_single" || q.kind === "choice_multi") {
    renderBackgroundQuestion(q, ans);
    return;
  }

  const allItemIds = q.items || [];
  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(allItemIds.length / perPage));
  const page = Math.min(state.page, totalPages - 1);
  const sliceIds = allItemIds.slice(page * perPage, page * perPage + perPage);
  const hasMore = page < totalPages - 1;
  ans.pagesViewed = Math.max(ans.pagesViewed || 1, page + 1);

  const pickCount = ans.selectedIds.length + ans.customItems.length;
  const targetPicks = q.targetPicks || 1;

  // Upfront + dynamic pick feedback pill
  let cueHtml = "";
  if (targetPicks >= 2) {
    const cueText =
      pickCount === 0
        ? "Pick 1 or 2"
        : pickCount === 1
        ? "1 picked · pick 1 more or tap Next"
        : `${pickCount} picked ✓`;
    cueHtml = `<span class="pick-cue-pill ${pickCount >= 2 ? "is-complete" : ""}">${escapeHtml(cueText)}</span>`;
  } else if (pickCount > 0) {
    cueHtml = `<span class="pick-cue-pill is-complete">${pickCount} picked ✓</span>`;
  }

  // Gentle inline second-pick nudge (triggered only when tapping Next with 1 pick on a 2-pick question)
  const nudgeHtml = state.showSecondPickNudge
    ? `
      <div class="nudge-bar" role="status">
        <div class="nudge-text">Great choice! Would you like to pick one more?</div>
        <div class="nudge-actions">
          <button type="button" class="nav-btn nav-btn-secondary" id="btn-nudge-more" style="min-height:46px;padding:0 18px;">Pick 1 More</button>
          <button type="button" class="nav-btn nav-btn-avocado" id="btn-nudge-continue" style="min-height:46px;padding:0 20px;">Move On →</button>
        </div>
      </div>`
    : "";

  const cardsHtml = sliceIds
    .map((id) => {
      const obj = ITEMS[id];
      if (!obj) return "";
      const label = (q.itemLabelsOverride && q.itemLabelsOverride[id]) || obj.label;
      const pickPos = ans.selectedIds.indexOf(id);
      const selected = pickPos >= 0;
      const spinBtn = obj.embedUrl
        ? `<span class="btn-spin-3d" role="button" tabindex="0" data-spin-id="${escapeHtml(id)}" title="Spin in 3D">3D ↻</span>`
        : "";
      const badgeText = selected ? (targetPicks >= 2 ? `✓ #${pickPos + 1}` : "✓") : "";
      return `
        <button type="button" class="visual-card ${selected ? "is-selected" : ""}" data-item-id="${escapeHtml(id)}" aria-pressed="${selected}">
          ${spinBtn}
          ${selected ? `<span class="visual-card-badge">${badgeText}</span>` : ""}
          ${renderItemVisual(obj, label)}
          ${obj.kind === "banner" ? "" : `<div class="visual-card-title">${escapeHtml(label)}</div>`}
        </button>`;
    })
    .join("");

  // Strictly 4th tile: "Not here →" while more pages exist; "Something else" on final page!
  const fourthCardHtml = hasMore
    ? `
      <button type="button" class="visual-card visual-card-action" id="btn-not-here">
        <div class="action-circle" aria-hidden="true">→</div>
        <div class="visual-card-title">Not here</div>
      </button>`
    : `
      <button type="button" class="visual-card visual-card-action visual-card-custom" id="btn-something-else">
        <div class="action-circle" aria-hidden="true">✎</div>
        <div class="visual-card-title">Something else</div>
      </button>`;

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="question-header">
        <h1 class="question-title">${escapeHtml(q.text)}</h1>
        ${cueHtml}
      </div>

      ${nudgeHtml}

      <div class="choice-grid">
        ${cardsHtml}
        ${fourthCardHtml}
      </div>
    </section>
  `;

  bindQuestionEvents(q, ans, hasMore);
}

function renderBackgroundQuestion(q, ans) {
  const opts = q.options || [];
  const perPage = opts.length > 4 ? 3 : 4;
  const totalPages = Math.max(1, Math.ceil(opts.length / perPage));
  const page = Math.min(state.page, totalPages - 1);
  const slice = opts.slice(page * perPage, page * perPage + perPage);
  const hasMore = page < totalPages - 1;

  const cardsHtml = slice
    .map((opt) => {
      const selected = ans.selectedIds.includes(opt.id);
      return `
        <button type="button" class="visual-card text-choice-card ${selected ? "is-selected" : ""}" data-bg-opt="${escapeHtml(opt.id)}" aria-pressed="${selected}">
          ${selected ? `<span class="visual-card-badge">✓</span>` : ""}
          <div class="visual-card-title">${escapeHtml(opt.label)}</div>
        </button>`;
    })
    .join("");

  const fourthHtml = hasMore
    ? `
      <button type="button" class="visual-card visual-card-action text-choice-card" id="btn-not-here">
        <div class="visual-card-title">Not here →</div>
      </button>`
    : "";

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="question-header">
        <h1 class="question-title">${escapeHtml(q.text)}</h1>
      </div>
      <div class="choice-grid">${cardsHtml}${fourthHtml}</div>
    </section>
  `;

  dom.stage.querySelectorAll("[data-bg-opt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.bgOpt;
      if (q.kind === "choice_single") {
        ans.selectedIds = [id];
      } else {
        const idx = ans.selectedIds.indexOf(id);
        if (idx >= 0) ans.selectedIds.splice(idx, 1);
        else ans.selectedIds.push(id);
      }
      ans.status = ans.selectedIds.length ? "answered" : "unanswered";
      soundEngine.play("tap");
      // Update background choice cards in place (no screen flash)
      dom.stage.querySelectorAll("[data-bg-opt]").forEach((b) => {
        const isSel = ans.selectedIds.includes(b.dataset.bgOpt);
        b.classList.toggle("is-selected", isSel);
        b.setAttribute("aria-pressed", String(isSel));
        let badge = b.querySelector(".visual-card-badge");
        if (isSel && !badge) {
          badge = document.createElement("span");
          badge.className = "visual-card-badge";
          badge.textContent = "✓";
          b.prepend(badge);
        } else if (!isSel && badge) {
          badge.remove();
        }
      });
      updateChrome();
    });
  });

  const notHere = document.getElementById("btn-not-here");
  if (notHere) {
    notHere.addEventListener("click", () => {
      state.page += 1;
      soundEngine.play("tap");
      render();
    });
  }
}

function updateQuestionSelectionInPlace(q, ans) {
  const targetPicks = q.targetPicks || 1;
  const pickCount = ans.selectedIds.length + ans.customItems.length;

  // Update visual cards in place — zero innerHTML rebuild, zero image flicker!
  dom.stage.querySelectorAll("[data-item-id]").forEach((btn) => {
    const id = btn.dataset.itemId;
    const pickPos = ans.selectedIds.indexOf(id);
    const selected = pickPos >= 0;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-pressed", String(selected));
    let badge = btn.querySelector(".visual-card-badge");
    if (selected) {
      const badgeText = targetPicks >= 2 ? `✓ #${pickPos + 1}` : "✓";
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "visual-card-badge";
        btn.prepend(badge);
      }
      badge.textContent = badgeText;
    } else if (badge) {
      badge.remove();
    }
  });

  // Update Pick 1-or-2 cue pill in place
  const header = dom.stage.querySelector(".question-header");
  if (header) {
    let cue = header.querySelector(".pick-cue-pill");
    if (targetPicks >= 2) {
      const cueText =
        pickCount === 0
          ? "Pick 1 or 2"
          : pickCount === 1
          ? "1 picked · pick 1 more or tap Next"
          : `${pickCount} picked ✓`;
      if (!cue) {
        cue = document.createElement("span");
        cue.className = "pick-cue-pill";
        header.appendChild(cue);
      }
      cue.textContent = cueText;
      cue.classList.toggle("is-complete", pickCount >= 2);
    } else if (pickCount > 0) {
      if (!cue) {
        cue = document.createElement("span");
        cue.className = "pick-cue-pill is-complete";
        header.appendChild(cue);
      }
      cue.textContent = `${pickCount} picked ✓`;
      cue.classList.add("is-complete");
    } else if (cue) {
      cue.remove();
    }
  }

  // Dismiss inline nudge bar if present
  const nudge = dom.stage.querySelector(".nudge-bar");
  if (nudge) nudge.remove();

  // Update bottom footer button state in place
  updateChrome();
}

function toggleItemPick(q, ans, id) {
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
  state.showSecondPickNudge = false;
  updateQuestionSelectionInPlace(q, ans);
  if (!dom.interviewerDrawer.hidden) syncDrawerContent();
}

function bindQuestionEvents(q, ans, hasMore) {
  dom.stage.querySelectorAll("[data-spin-id]").forEach((spinEl) => {
    const triggerSpin = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = spinEl.dataset.spinId;
      const obj = ITEMS[id];
      if (!obj) return;
      open3DPreviewModal(obj, () => {
        if (!ans.selectedIds.includes(id)) toggleItemPick(q, ans, id);
        close3DPreviewModal();
      });
    };
    spinEl.addEventListener("click", triggerSpin);
    spinEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") triggerSpin(e);
    });
  });

  dom.stage.querySelectorAll("[data-item-id]").forEach((btn) => {
    btn.addEventListener("click", () => toggleItemPick(q, ans, btn.dataset.itemId));
  });

  const notHereBtn = document.getElementById("btn-not-here");
  if (notHereBtn) {
    notHereBtn.addEventListener("click", () => {
      state.page += 1;
      state.showSecondPickNudge = false;
      soundEngine.play("tap");
      render();
    });
  }

  const customBtn = document.getElementById("btn-something-else");
  if (customBtn) {
    customBtn.addEventListener("click", () => {
      soundEngine.play("tap");
      openCustomModal("Something else?", q.probe ? `Ideas: ${q.probe}` : "Type your favorite.");
    });
  }

  const nudgeMore = document.getElementById("btn-nudge-more");
  if (nudgeMore) {
    nudgeMore.addEventListener("click", () => {
      state.showSecondPickNudge = false;
      if (hasMore) state.page += 1;
      soundEngine.play("tap");
      render();
    });
  }

  const nudgeCont = document.getElementById("btn-nudge-continue");
  if (nudgeCont) {
    nudgeCont.addEventListener("click", () => {
      state.showSecondPickNudge = false;
      soundEngine.play("tap");
      goToNextQuestion();
    });
  }
}

// ---- Phase 4: P-01 Visual Showdown (이상형 월드컵 / Piku) ----
function selectDiverseSeeds(candidates, maxCount = 8) {
  if (candidates.length <= maxCount) return [...candidates];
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
  state.showSecondPickNudge = false;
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
        <span class="showdown-round-pill">Final Question</span>
        <h1 class="question-title">${escapeHtml(PROTOCOL_META.p01Text)}</h1>
        <div class="endpoint-row" style="width:100%;max-width:540px;">
          <input id="p01-empty-input" class="modal-input" type="text" placeholder="Type a puzzle idea..." />
          <button id="btn-p01-empty-add" class="nav-btn nav-btn-primary" type="button">Add</button>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:8px;">
          <button id="btn-sd-back-q" class="nav-btn nav-btn-secondary" type="button">← Back</button>
          <button id="btn-sd-finish-now" class="nav-btn nav-btn-avocado nav-btn-lg" type="button">Finish →</button>
        </div>
      </section>
    `;
    document.getElementById("btn-p01-empty-add").addEventListener("click", () => {
      const val = document.getElementById("p01-empty-input").value.trim();
      if (!val) return;
      sd.finalTop.push(buildCustomItemRecord({ id: `p01_${Date.now()}`, label: val }, { id: "P-01", sectionNum: 3, sfx: "victory" }));
      soundEngine.play("showdown_pick");
      showToast(`Added "${val}"`);
      render();
    });
    document.getElementById("btn-sd-back-q").addEventListener("click", () => {
      state.phase = "question";
      state.questionIndex = getQuestionList().length - 1;
      state.page = 0;
      render();
    });
    document.getElementById("btn-sd-finish-now").addEventListener("click", completeInterview);
    return;
  }

  if (sd.mode === "direct") {
    const candidates = sd.allCandidates;
    const perPage = 3;
    const totalPages = Math.max(1, Math.ceil(candidates.length / perPage));
    const page = Math.min(state.page, totalPages - 1);
    const slice = candidates.slice(page * perPage, page * perPage + perPage);
    const hasMore = page < totalPages - 1;

    dom.stage.innerHTML = `
      <section class="card-screen">
        <div class="showdown-header">
          <span class="showdown-round-pill">Final Question</span>
          <h1 class="question-title">${escapeHtml(PROTOCOL_META.p01Text)}</h1>
          <span class="pick-cue-pill ${sd.directPickedIds.length >= 2 ? "is-complete" : ""}">${sd.directPickedIds.length} of 3 selected</span>
        </div>

        <div class="choice-grid ${!hasMore && slice.length === 3 ? "is-three" : ""}">
          ${slice
            .map((c) => {
              const rankIdx = sd.directPickedIds.indexOf(c.id);
              const selected = rankIdx >= 0;
              return `
                <button type="button" class="visual-card ${selected ? "is-selected" : ""}" data-direct-id="${escapeHtml(c.id)}">
                  ${c.embedUrl ? `<span class="btn-spin-3d" role="button" tabindex="0" data-sd-spin="${escapeHtml(c.id)}">3D ↻</span>` : ""}
                  ${selected ? `<span class="visual-card-badge">#${rankIdx + 1}</span>` : ""}
                  ${renderItemVisual(c, c.label)}
                  ${c.kind === "banner" && !c.image ? "" : `<div class="visual-card-title">${escapeHtml(c.label)}</div>`}
                </button>`;
            })
            .join("")}
          ${
            hasMore
              ? `<button type="button" class="visual-card visual-card-action" id="btn-direct-next">
                   <div class="action-circle" aria-hidden="true">→</div>
                   <div class="visual-card-title">More choices</div>
                 </button>`
              : ""
          }
        </div>

        <div class="under-grid-bar" style="margin-top:10px;">
          <button id="btn-sd-back-q" class="nav-btn nav-btn-secondary" type="button">← Back</button>
          <button id="btn-sd-confirm" class="nav-btn nav-btn-avocado nav-btn-lg" type="button">Finish &amp; Save →</button>
        </div>
      </section>
    `;

    dom.stage.querySelectorAll("[data-sd-spin]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const found = sd.allCandidates.find((x) => x.id === el.dataset.sdSpin);
        if (found) open3DPreviewModal(found, null);
      });
    });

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
          showToast("Tap a chosen pick to swap (max 3).");
        }
        // Update P-01 direct selection cards in place (no screen flash)
        dom.stage.querySelectorAll("[data-direct-id]").forEach((b) => {
          const rIdx = sd.directPickedIds.indexOf(b.dataset.directId);
          const isSel = rIdx >= 0;
          b.classList.toggle("is-selected", isSel);
          let badge = b.querySelector(".visual-card-badge");
          if (isSel) {
            if (!badge) {
              badge = document.createElement("span");
              badge.className = "visual-card-badge";
              b.prepend(badge);
            }
            badge.textContent = `#${rIdx + 1}`;
          } else if (badge) {
            badge.remove();
          }
        });
        const cue = dom.stage.querySelector(".pick-cue-pill");
        if (cue) {
          cue.textContent = `${sd.directPickedIds.length} of 3 selected`;
          cue.classList.toggle("is-complete", sd.directPickedIds.length >= 2);
        }
      });
    });

    const nBtn = document.getElementById("btn-direct-next");
    if (nBtn) nBtn.addEventListener("click", () => { state.page += 1; render(); });

    document.getElementById("btn-sd-back-q").addEventListener("click", () => {
      if (state.page > 0) {
        state.page -= 1;
        render();
      } else {
        state.phase = "question";
        state.questionIndex = getQuestionList().length - 1;
        state.page = 0;
        render();
      }
    });

    document.getElementById("btn-sd-confirm").addEventListener("click", () => {
      sd.finalTop = sd.directPickedIds
        .map((id) => sd.allCandidates.find((c) => c.id === id))
        .filter(Boolean);
      completeInterview();
    });
    return;
  }

  // Head-to-head 2-card Piku Showdown
  const left = sd.currentRound[sd.pairIndex];
  const right = sd.currentRound[sd.pairIndex + 1];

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
    ? "Final Match · #1 Puzzle!"
    : `Match ${sd.matchesPlayed + 1} of ${sd.totalMatchesEstimate}`;

  dom.stage.innerHTML = `
    <section class="card-screen">
      <div class="showdown-header">
        <span class="showdown-round-pill">${escapeHtml(roundLabel)}</span>
        <h1 class="question-title">Which one would you rather build as a 3D puzzle?</h1>
      </div>

      <div class="showdown-arena">
        ${renderShowdownCard(left, "left")}
        <div class="showdown-or" aria-hidden="true">OR</div>
        ${renderShowdownCard(right, "right")}
      </div>

      <div class="under-grid-bar" style="margin-top:8px;">
        <button id="btn-switch-direct" class="pill-action-btn" type="button">Or pick Top 3 directly</button>
      </div>
    </section>
  `;

  dom.stage.querySelectorAll("[data-sd-spin-side]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      open3DPreviewModal(el.dataset.sdSpinSide === "left" ? left : right, null);
    });
  });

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
      }, 320);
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
      ${itemObj.embedUrl ? `<span class="btn-spin-3d" role="button" tabindex="0" data-sd-spin-side="${side}">3D ↻</span>` : ""}
      ${renderItemVisual(itemObj, itemObj.label)}
      ${itemObj.kind === "banner" && !itemObj.image ? "" : `<div class="visual-card-title">${escapeHtml(itemObj.label)}</div>`}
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

// ---- Phase 5: Rich Metadata Payload, Sync & Finish Screen ----
function joinUnique(arr, sep = "; ") {
  return [...new Set(arr.filter(Boolean))].join(sep);
}

function buildFinalPayload() {
  const endDate = new Date();
  state.endIso = endDate.toISOString();
  state.endClock = localTimeString(endDate);
  const startMs = state.startIso ? Date.parse(state.startIso) : endDate.getTime();
  const durationMin = Math.max(0.1, Math.round(((endDate.getTime() - startMs) / 60000) * 10) / 10);

  const top = state.showdown.finalTop || [];
  // Include logged B-01–B-03 rows in Sheets/CSV export whenever Pre-Content was enabled!
  const list = state.includeBackground
    ? [...BACKGROUND_QUESTIONS, ...PREFERENCE_QUESTIONS]
    : [...PREFERENCE_QUESTIONS];
  const responses = list.map((q) => {
    const ans = ensureAnswer(q.id);
    const selectedLabels = [];
    const assetObjects = [];

    for (const id of ans.selectedIds) {
      if (ITEMS[id]) {
        const overrideLabel = q.itemLabelsOverride && q.itemLabelsOverride[id];
        selectedLabels.push(overrideLabel || ITEMS[id].label);
        assetObjects.push(ITEMS[id]);
      } else if (q.options) {
        const opt = q.options.find((o) => o.id === id);
        if (opt) selectedLabels.push(opt.label);
      }
    }
    for (const c of ans.customItems) {
      assetObjects.push(buildCustomItemRecord(c, q));
    }

    const customText = ans.customItems.map((c) => c.label).join("; ");
    const probeText = (ans.probeNotes || "").trim();
    const hasContent = selectedLabels.length > 0 || customText.length > 0 || probeText.length > 0;
    const status = ans.status === "skipped" ? "skipped" : hasContent ? "answered" : "not_answered";

    const noteAttrs = extractVisualAttributes(`${customText} ${probeText}`);
    const allAttrs = [
      ...assetObjects.flatMap((a) => (a.meta && a.meta.visual_attributes) || []),
      ...noteAttrs
    ];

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
      category_path: `pages_viewed:${ans.pagesViewed || 1}`,
      selected_ids: ans.selectedIds.join("; "),
      selected_labels: selectedLabels.join("; "),
      custom_answer: customText,
      probe_notes: probeText,
      meta_domain: joinUnique(assetObjects.map((a) => a.meta && a.meta.domain)),
      meta_category: joinUnique(assetObjects.map((a) => a.meta && a.meta.category)),
      meta_subcategory: joinUnique(assetObjects.map((a) => a.meta && a.meta.subcategory)),
      meta_object_type: joinUnique(assetObjects.map((a) => a.meta && a.meta.object_type)),
      meta_keywords: joinUnique(assetObjects.flatMap((a) => (a.meta && a.meta.keywords) || []).slice(0, 12), ", "),
      meta_attributes: joinUnique(allAttrs, ", "),
      puzzle_complexity: joinUnique(assetObjects.map((a) => a.meta && a.meta.puzzle_complexity)),
      asset_status: assetStatus,
      best_platform: joinUnique(assetObjects.map((a) => a.bestPlatform), " | "),
      asset_uid: joinUnique(assetObjects.map((a) => a.assetUid), " | "),
      asset_license: joinUnique(assetObjects.map((a) => a.assetLicense), " | "),
      asset_url: joinUnique(assetObjects.map((a) => a.assetUrl), " | "),
      embed_3d_url: joinUnique(assetObjects.map((a) => a.embedUrl), " | "),
      fab_url: joinUnique(assetObjects.map((a) => a.fabUrl), " | "),
      sketchfab_url: joinUnique(assetObjects.map((a) => a.sketchfabUrl), " | "),
      poly_haven_url: joinUnique(assetObjects.map((a) => a.polyHavenUrl), " | "),
      nano_banana_prompt: assetObjects
        .filter((a) => a.status === "nano_banana_fallback")
        .map((a) => a.nanoBananaPrompt)
        .join(" | ")
    };
  });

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
    meta_domain: joinUnique(top.map((t) => t.meta && t.meta.domain)),
    meta_category: joinUnique(top.map((t) => t.meta && t.meta.category)),
    meta_subcategory: joinUnique(top.map((t) => t.meta && t.meta.subcategory)),
    meta_object_type: joinUnique(top.map((t) => t.meta && t.meta.object_type)),
    meta_keywords: joinUnique(top.flatMap((t) => (t.meta && t.meta.keywords) || []).slice(0, 12), ", "),
    meta_attributes: joinUnique(top.flatMap((t) => (t.meta && t.meta.visual_attributes) || []), ", "),
    puzzle_complexity: joinUnique(top.map((t) => t.meta && t.meta.puzzle_complexity)),
    asset_status: joinUnique(top.map((t) => t.status), " | "),
    best_platform: joinUnique(top.map((t) => t.bestPlatform), " | "),
    asset_uid: joinUnique(top.map((t) => t.assetUid), " | "),
    asset_license: joinUnique(top.map((t) => t.assetLicense), " | "),
    asset_url: joinUnique(top.map((t) => t.assetUrl), " | "),
    embed_3d_url: joinUnique(top.map((t) => t.embedUrl), " | "),
    fab_url: joinUnique(top.map((t) => t.fabUrl), " | "),
    sketchfab_url: joinUnique(top.map((t) => t.sketchfabUrl), " | "),
    poly_haven_url: joinUnique(top.map((t) => t.polyHavenUrl), " | "),
    nano_banana_prompt: top
      .filter((t) => t.status === "nano_banana_fallback")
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
      top_1_source: top[0] ? (top[0].assetUrl || top[0].bestPlatform) : "",
      top_2_label: top[1] ? top[1].label : "",
      top_2_source: top[1] ? (top[1].assetUrl || top[1].bestPlatform) : "",
      top_3_label: top[2] ? top[2].label : "",
      top_3_source: top[2] ? (top[2].assetUrl || top[2].bestPlatform) : ""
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
  syncClient.enqueue(state.finalPayload);
}

function renderFinishSyncBanner() {
  const el = document.getElementById("finish-sync-status");
  if (!el) return;
  const st = syncClient.getStatus();
  if (!st.endpointConfigured) {
    el.className = "status-pill is-warn";
    el.textContent = "Google Sheet URL not set — download Excel CSV below.";
  } else if (st.sending) {
    el.className = "status-pill is-warn";
    el.textContent = "Saving interview to Google Sheets...";
  } else if (st.pendingCount === 0 && st.failedCount === 0) {
    el.className = "status-pill is-ok";
    el.textContent = `✓ Saved to Google Sheets (${state.mode === "practice" ? "Practice tabs" : "Study tabs"})!`;
  } else if (st.pendingCount > 0) {
    el.className = "status-pill is-warn";
    el.textContent = `Saved locally (${st.pendingCount} waiting for internet).`;
  } else {
    el.className = "status-pill is-err";
    el.textContent = `Could not sync (${st.lastError}). Download Excel CSV below.`;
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
          <div class="podium-card" style="position:relative;">
            ${item.embedUrl ? `<button type="button" class="btn-spin-3d" data-finish-spin="${i}">3D ↻</button>` : ""}
            <span class="podium-rank">#${i + 1} Puzzle Choice</span>
            ${renderItemVisual(item, item.label)}
            ${item.kind === "banner" && !item.image ? "" : `<div class="podium-name">${escapeHtml(item.label)}</div>`}
          </div>`
        )
        .join("")
    : `<p class="question-hint">Thank you for sharing your favorites!</p>`;

  const orderedItems = (top.length ? top : allLiked).concat(allLiked.filter((a) => !top.some((t) => t.id === a.id)));
  const handoffRows = orderedItems
    .map((obj, idx) => {
      const rankTag = idx < top.length ? `<strong>Top #${idx + 1}</strong>` : escapeHtml(obj.fromQuestion || "Liked");
      const badgeLabel =
        obj.status === "verified_3d"
          ? "Downloadable 3D"
          : obj.status === "banner_plaque"
          ? "3D Reading Banner"
          : "Nano Banana / Banner";
      const badgeClass = obj.status === "banner_plaque" ? "verified_3d" : obj.status;
      const m = obj.meta || {};
      return `
        <tr>
          <td>${rankTag}</td>
          <td>
            <strong>${escapeHtml(obj.label)}</strong><br />
            <span class="source-badge ${badgeClass}">${badgeLabel}</span>
            <div class="meta-pill-row">
              ${m.domain ? `<span class="meta-pill">${escapeHtml(m.domain)}</span>` : ""}
              ${m.object_type ? `<span class="meta-pill">${escapeHtml(m.object_type)}</span>` : ""}
              ${m.puzzle_complexity ? `<span class="meta-pill">${escapeHtml(m.puzzle_complexity)}</span>` : ""}
            </div>
          </td>
          <td>
            <div class="field-help" style="margin-bottom:4px;">${escapeHtml(obj.bestPlatform || "")}${obj.assetLicense ? ` · ${escapeHtml(obj.assetLicense)}` : ""}</div>
            <div class="source-links">
              ${obj.assetUrl ? `<a class="source-link" href="${escapeHtml(obj.assetUrl)}" target="_blank" rel="noopener">Get 3D Model ↗</a>` : ""}
              <a class="source-link" href="${escapeHtml(obj.sketchfabUrl)}" target="_blank" rel="noopener">Sketchfab ↗</a>
              <a class="source-link" href="${escapeHtml(obj.fabUrl)}" target="_blank" rel="noopener">Fab ↗</a>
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
        <p class="welcome-lead">Here are the puzzles we will prepare for you.</p>
        <div class="podium-grid">${podiumHtml}</div>
      </div>

      <div class="handoff-box">
        <div>
          <div class="drawer-eyebrow" style="color:var(--walnut-soft);">Interviewer Summary &amp; Automated 3D Handoff</div>
          <div style="font-weight:700;font-size:1rem;color:var(--walnut);">
            ID: ${escapeHtml(s.participant_id)} · Date: ${escapeHtml(s.interview_date)} · Initials: ${escapeHtml(s.interviewer_initials)} · ${escapeHtml(s.start_time)} – ${escapeHtml(s.end_time)} (${s.duration_minutes} min)
          </div>
        </div>

        <div id="finish-sync-status" class="status-pill is-warn">Checking sync...</div>

        <div class="handoff-actions">
          <button id="btn-dl-csv" class="nav-btn nav-btn-avocado" type="button">⬇ Download Excel CSV</button>
          <button id="btn-dl-json" class="nav-btn nav-btn-secondary" type="button">⬇ Download JSON</button>
          <button id="btn-retry-sync" class="nav-btn nav-btn-secondary" type="button">↻ Retry Sync</button>
          <button id="btn-new-session" class="nav-btn nav-btn-primary" type="button">+ New Participant</button>
        </div>

        ${
          handoffRows
            ? `
          <details open style="margin-top:6px;">
            <summary style="font-weight:700;cursor:pointer;color:var(--walnut);">Categorized Metadata &amp; 3D Model / Banner Handoff</summary>
            <div style="overflow-x:auto;margin-top:10px;">
              <table class="handoff-table">
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>Object &amp; Metadata</th>
                    <th>3D Model / Plaque Source</th>
                    <th>Fallback Prompt</th>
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

  dom.stage.querySelectorAll("[data-finish-spin]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = top[Number(btn.dataset.finishSpin)];
      if (target) open3DPreviewModal(target, null);
    });
  });

  document.getElementById("btn-dl-csv").addEventListener("click", () => {
    downloadExcelCsv(state.finalPayload);
    showToast("Downloaded Excel CSV!");
  });
  document.getElementById("btn-dl-json").addEventListener("click", () => {
    downloadSessionJson(state.finalPayload);
    showToast("Downloaded JSON!");
  });
  document.getElementById("btn-retry-sync").addEventListener("click", async () => {
    await syncClient.flush();
    renderFinishSyncBanner();
  });
  document.getElementById("btn-new-session").addEventListener("click", resetForNextParticipant);

  dom.stage.querySelectorAll("[data-copy-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(btn.dataset.copyPrompt).then(() => showToast("Copied prompt!"), () => showToast("Prompt in CSV."));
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
  state.page = 0;
  state.showSecondPickNudge = false;
  state.answers = {};
  state.finalPayload = null;
  render();
}

function render() {
  updateChrome();
  switch (state.phase) {
    case "setup": renderSetup(); break;
    case "welcome": renderWelcome(); break;
    case "question": renderQuestion(); break;
    case "showdown": renderShowdown(); break;
    case "finish": renderFinish(); break;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (!dom.interviewerDrawer.hidden) syncDrawerContent();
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

dom.btn3dCloseX.addEventListener("click", close3DPreviewModal);
dom.btn3dClose.addEventListener("click", close3DPreviewModal);
dom.btn3dPick.addEventListener("click", () => {
  if (state.preview3dTarget && typeof state.preview3dTarget.onPickCallback === "function") {
    state.preview3dTarget.onPickCallback();
  } else {
    close3DPreviewModal();
  }
});
dom.viewer3dModal.addEventListener("click", (e) => {
  if (e.target === dom.viewer3dModal) close3DPreviewModal();
});

// ONE single unmistakable ← Back button!
dom.btnBack.addEventListener("click", () => {
  soundEngine.play("tap");
  state.showSecondPickNudge = false;
  if (state.page > 0) {
    state.page -= 1;
    render();
    return;
  }
  if (state.questionIndex > 0) {
    state.questionIndex -= 1;
    state.page = 0;
    render();
  } else {
    state.phase = "welcome";
    render();
  }
});

dom.btnSkip.addEventListener("click", () => {
  state.showSecondPickNudge = false;
  const q = getCurrentQuestion();
  if (q) {
    const ans = ensureAnswer(q.id);
    if (!ans.selectedIds.length && !ans.customItems.length) ans.status = "skipped";
  }
  soundEngine.play("tap");
  goToNextQuestion();
});

dom.btnNext.addEventListener("click", () => {
  const q = getCurrentQuestion();
  if (q) {
    const ans = ensureAnswer(q.id);
    const totalPicks = ans.selectedIds.length + ans.customItems.length;
    if (ans.status === "unanswered" && (totalPicks > 0 || ans.probeNotes.trim())) {
      ans.status = "answered";
    }
    // Dual feedback: if multi-pick question has exactly 1 pick, gently invite 1 more once before advancing!
    if ((q.targetPicks || 1) >= 2 && totalPicks === 1 && !state.showSecondPickNudge) {
      state.showSecondPickNudge = true;
      soundEngine.play("tap");
      render();
      return;
    }
  }
  state.showSecondPickNudge = false;
  soundEngine.play("tap");
  goToNextQuestion();
});

function goToNextQuestion() {
  const list = getQuestionList();
  if (state.questionIndex < list.length - 1) {
    state.questionIndex += 1;
    state.page = 0;
    state.showSecondPickNudge = false;
    render();
  } else {
    state.page = 0;
    state.showSecondPickNudge = false;
    startShowdown();
  }
}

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
  if (ans.probeNotes.trim() && ans.status === "unanswered") ans.status = "answered";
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
  const findBtn = e.target.closest("[data-find-3d-id]");
  if (findBtn) {
    handleLiveFind3D(findBtn.dataset.find3dId);
    return;
  }
  const remBtn = e.target.closest("[data-remove-custom]");
  if (remBtn) {
    const q = getCurrentQuestion();
    if (!q) return;
    const ans = ensureAnswer(q.id);
    ans.customItems = ans.customItems.filter((c) => c.id !== remBtn.dataset.removeCustom);
    render();
    syncDrawerContent();
  }
});

dom.drawerJumpGrid.addEventListener("click", (e) => {
  const jumpBtn = e.target.closest("[data-jump-idx]");
  if (jumpBtn) {
    state.phase = "question";
    state.questionIndex = Number(jumpBtn.dataset.jumpIdx);
    state.page = 0;
    state.showSecondPickNudge = false;
    closeDrawer();
    render();
    return;
  }
  if (e.target.closest("[data-jump-showdown]")) {
    closeDrawer();
    startShowdown();
  }
});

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

initTextScale();
updateSoundButton();
render();

/**
 * Google Sheets (Apps Script Web App) sync client + Offline Retry Queue + Excel-Ready CSV/JSON Export.
 *
 * Mirrors the privacy-first, no-CORS-preflight text/plain POST architecture of tamu-game-lab/lob-game.
 * Once you deploy apps-script/Code.gs to your study Google Sheet, either:
 *   1. Paste the /exec URL into DEFAULT_ENDPOINT below and commit, OR
 *   2. Paste it in the Interviewer Setup panel (saved in this browser's localStorage), OR
 *   3. Pass ?endpoint=https://script.google.com/macros/s/.../exec in the shareable link.
 */

export const SCHEMA_VERSION = 1;
export const APP_VERSION = "2.0.0";

// Deployed Google Apps Script Web App URL (bound to study Google Sheet)
export const DEFAULT_ENDPOINT = "https://script.google.com/macros/s/AKfycbxOqYIIAjsxo5xQuF6dczUr1LJqKq3Z8sM7Vl4i-IPiBXQnH7pGBRlkuZ0Xq8iC8o1DnQ/exec";

const ENDPOINT_STORAGE_KEY = "vr_puzzle_interview_endpoint_v1";
const QUEUE_STORAGE_KEY = "vr_puzzle_interview_queue_v1";
const ENDPOINT_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/;
const RETRY_DELAYS_SEC = [5, 15, 45, 120];

export function isValidEndpoint(url) {
  return ENDPOINT_RE.test(String(url || "").trim());
}

export function getEndpoint() {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramUrl = (params.get("endpoint") || "").trim();
    if (isValidEndpoint(paramUrl)) {
      localStorage.setItem(ENDPOINT_STORAGE_KEY, paramUrl);
      return paramUrl;
    }
    const stored = (localStorage.getItem(ENDPOINT_STORAGE_KEY) || "").trim();
    if (isValidEndpoint(stored)) return stored;
  } catch (_) {
    // ignore storage errors
  }
  return isValidEndpoint(DEFAULT_ENDPOINT) ? DEFAULT_ENDPOINT : "";
}

export function saveEndpoint(url) {
  const clean = String(url || "").trim();
  try {
    if (!clean) {
      localStorage.removeItem(ENDPOINT_STORAGE_KEY);
      return { ok: true, cleared: true };
    }
    if (!isValidEndpoint(clean)) {
      return { ok: false, error: "URL must look like https://script.google.com/macros/s/.../exec" };
    }
    localStorage.setItem(ENDPOINT_STORAGE_KEY, clean);
    return { ok: true, endpoint: clean };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export async function testEndpointHealth(url) {
  const target = String(url || getEndpoint() || "").trim();
  if (!isValidEndpoint(target)) {
    return { ok: false, error: "Enter a valid Google Apps Script /exec URL first." };
  }
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => controller && controller.abort(), 12000);
  try {
    const sep = target.includes("?") ? "&" : "?";
    const resp = await fetch(`${target}${sep}op=health`, {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      redirect: "follow",
      signal: controller ? controller.signal : undefined
    });
    const text = await resp.text();
    clearTimeout(timer);
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      return { ok: false, error: "Unexpected response (check 'Who has access: Anyone' in Apps Script)." };
    }
    if (parsed && parsed.ok) {
      return { ok: true, version: parsed.version || "ready", schema: parsed.schema };
    }
    return { ok: false, error: (parsed && parsed.error) || "Health check failed." };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, error: "Could not reach Google Apps Script. Check your internet connection and URL." };
  }
}

export function makeUuid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function loadQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function persistQueue(queue) {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch (_) {
    // ignore quota errors
  }
}

export class SheetsSyncClient {
  constructor(onStatusChange) {
    this.queue = loadQueue();
    this.sending = false;
    this.retryTimer = null;
    this.onStatusChange = typeof onStatusChange === "function" ? onStatusChange : () => {};

    window.addEventListener("online", () => this.flush());
    window.addEventListener("pagehide", () => this.sendBeacons());
  }

  pending() {
    return this.queue.filter((entry) => !entry.dead);
  }

  enqueue(payload) {
    const entry = {
      batch: payload.batch || makeUuid(),
      participantId: payload.session?.participant_id || "",
      mode: payload.mode || "study",
      createdAt: new Date().toISOString(),
      tries: 0,
      dead: false,
      lastError: "",
      body: JSON.stringify(payload)
    };
    this.queue.push(entry);
    persistQueue(this.queue);
    this.onStatusChange(this.getStatus());
    return this.flush();
  }

  getStatus() {
    const active = this.pending();
    const dead = this.queue.filter((e) => e.dead);
    return {
      endpointConfigured: Boolean(getEndpoint()),
      pendingCount: active.length,
      failedCount: dead.length,
      sending: this.sending,
      lastError: (active[0] && active[0].lastError) || (dead[0] && dead[0].lastError) || ""
    };
  }

  async postEntry(entry, endpoint) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => controller && controller.abort(), 25000);
    try {
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: entry.body,
        credentials: "omit",
        cache: "no-store",
        redirect: "follow",
        signal: controller ? controller.signal : undefined
      });
      const text = await resp.text();
      clearTimeout(timer);
      try {
        return JSON.parse(text);
      } catch (_) {
        return { ok: false, error: "invalid_json", retry: true };
      }
    } catch (_) {
      clearTimeout(timer);
      return { ok: false, error: "network", retry: true };
    }
  }

  async flush() {
    if (this.sending) return this.getStatus();
    const endpoint = getEndpoint();
    const next = this.pending()[0];
    if (!next || !endpoint) {
      this.onStatusChange(this.getStatus());
      return this.getStatus();
    }

    this.sending = true;
    clearTimeout(this.retryTimer);
    this.onStatusChange(this.getStatus());

    const reply = await this.postEntry(next, endpoint);
    this.sending = false;

    if (reply && reply.ok === true) {
      this.queue = this.queue.filter((e) => e.batch !== next.batch);
      persistQueue(this.queue);
      this.onStatusChange(this.getStatus());
      if (this.pending().length) {
        return this.flush();
      }
      return { ...this.getStatus(), justSaved: true, reply };
    }

    if (reply && reply.ok === false && reply.retry === false) {
      next.dead = true;
      next.lastError = reply.error || "rejected";
      persistQueue(this.queue);
      this.onStatusChange(this.getStatus());
      return this.getStatus();
    }

    next.tries += 1;
    next.lastError = (reply && reply.error) || "network";
    persistQueue(this.queue);
    const delaySec = RETRY_DELAYS_SEC[Math.min(next.tries - 1, RETRY_DELAYS_SEC.length - 1)];
    this.retryTimer = setTimeout(() => this.flush(), delaySec * 1000);
    this.onStatusChange(this.getStatus());
    return this.getStatus();
  }

  sendBeacons() {
    const endpoint = getEndpoint();
    if (!endpoint || !navigator.sendBeacon) return;
    this.pending().forEach((entry) => {
      try {
        navigator.sendBeacon(endpoint, new Blob([entry.body], { type: "text/plain;charset=utf-8" }));
      } catch (_) {
        // stays queued in localStorage
      }
    });
  }
}

function csvEscape(val) {
  const s = val == null ? "" : String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Download an Excel-ready UTF-8 CSV (with BOM so Microsoft Excel preserves all characters & columns cleanly).
 */
export function downloadExcelCsv(payload) {
  const s = payload.session || {};
  const headers = [
    "participant_id",
    "interview_date",
    "interviewer_initials",
    "start_time",
    "end_time",
    "duration_minutes",
    "mode",
    "stage_scope",
    "consent_confirmed",
    "top_1_puzzle",
    "top_2_puzzle",
    "top_3_puzzle",
    "question_id",
    "section",
    "question_text",
    "status",
    "category_path",
    "selected_ids",
    "selected_labels",
    "custom_answer",
    "interviewer_probe_notes",
    "meta_domain",
    "meta_category",
    "meta_subcategory",
    "meta_object_type",
    "meta_keywords",
    "meta_attributes",
    "puzzle_complexity",
    "asset_source_status",
    "best_3d_platform",
    "asset_uid",
    "asset_license",
    "asset_url",
    "embed_3d_url",
    "fab_url",
    "sketchfab_url",
    "poly_haven_url",
    "nano_banana_prompt"
  ];

  const rows = [headers.map(csvEscape).join(",")];
  const responses = payload.responses || [];
  responses.forEach((r) => {
    const row = [
      s.participant_id,
      s.interview_date,
      s.interviewer_initials,
      s.start_time,
      s.end_time,
      s.duration_minutes,
      payload.mode,
      s.stage_scope,
      s.consent_confirmed ? "Yes" : "No",
      s.top_1_label,
      s.top_2_label,
      s.top_3_label,
      r.question_id,
      r.section_title,
      r.question_text,
      r.status,
      r.category_path,
      r.selected_ids,
      r.selected_labels,
      r.custom_answer,
      r.probe_notes,
      r.meta_domain,
      r.meta_category,
      r.meta_subcategory,
      r.meta_object_type,
      r.meta_keywords,
      r.meta_attributes,
      r.puzzle_complexity,
      r.asset_status,
      r.best_platform,
      r.asset_uid,
      r.asset_license,
      r.asset_url,
      r.embed_3d_url,
      r.fab_url,
      r.sketchfab_url,
      r.poly_haven_url,
      r.nano_banana_prompt
    ];
    rows.push(row.map(csvEscape).join(","));
  });

  const csvContent = "\uFEFF" + rows.join("\r\n");
  const pid = (s.participant_id || "participant").replace(/[^A-Za-z0-9_-]/g, "_");
  const dateStr = (s.interview_date || "today").replace(/[^0-9-]/g, "");
  triggerDownload(csvContent, `preference-interview-${pid}-${dateStr}.csv`, "text/csv;charset=utf-8");
}

export function downloadSessionJson(payload) {
  const s = payload.session || {};
  const pid = (s.participant_id || "participant").replace(/[^A-Za-z0-9_-]/g, "_");
  const dateStr = (s.interview_date || "today").replace(/[^0-9-]/g, "");
  triggerDownload(JSON.stringify(payload, null, 2), `preference-interview-${pid}-${dateStr}.json`, "application/json;charset=utf-8");
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 15000);
}

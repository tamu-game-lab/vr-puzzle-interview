/*
 * VR 3D Puzzle — Participant Preference Interview Google Apps Script Receiver (v1.1.0)
 * Modeled after tamu-game-lab/lob-game (V8 runtime, zero external libraries).
 *
 * v1.1.0 upgrades:
 *   - Adds automated structured metadata & 3D asset columns (meta_domain, meta_category,
 *     meta_subcategory, meta_object_type, meta_keywords, meta_attributes, puzzle_complexity,
 *     asset_uid, asset_license, asset_url, embed_3d_url).
 *   - Matches columns dynamically by Row 1 header name and auto-appends new columns to the right
 *     on existing tabs (safe in-place upgrade from v1.0.0 without shifting earlier rows!).
 *
 * Offline tests: node apps-script/test/run-tests.js
 */

const SCRIPT_VERSION = 'vr-puzzle-interview-receiver 1.1.0 (2026-12-10)';
const SCHEMA = 1;

const MAX_BODY_BYTES = 250 * 1024;
const MAX_RESPONSES = 40;
const MAX_SHOWDOWN = 40;
const MAX_TEXT = 2000;
const LOCK_WAIT_MS = 20000;
const BATCH_TTL_S = 21600; // 6 hours (CacheService max)

const MODE_PREFIX = {
  study: '',
  practice: 'practice_'
};

const SESSION_COLUMNS = [
  'server_time',
  'session_uuid',
  'participant_id',
  'interview_date',
  'interviewer_initials',
  'start_time',
  'end_time',
  'duration_minutes',
  'breaks_taken',
  'stage_scope',
  'consent_confirmed',
  'answered_count',
  'skipped_count',
  'top_1_label',
  'top_1_source',
  'top_2_label',
  'top_2_source',
  'top_3_label',
  'top_3_source',
  'app_version',
  'protocol_version',
  'batch'
];

const RESPONSE_COLUMNS = [
  'server_time',
  'session_uuid',
  'participant_id',
  'interview_date',
  'interviewer_initials',
  'question_id',
  'section_num',
  'section_title',
  'question_text',
  'status',
  'category_path',
  'selected_ids',
  'selected_labels',
  'custom_answer',
  'probe_notes',
  'meta_domain',
  'meta_category',
  'meta_subcategory',
  'meta_object_type',
  'meta_keywords',
  'meta_attributes',
  'puzzle_complexity',
  'asset_status',
  'best_platform',
  'asset_uid',
  'asset_license',
  'asset_url',
  'embed_3d_url',
  'fab_url',
  'sketchfab_url',
  'poly_haven_url',
  'nano_banana_prompt'
];

const SHOWDOWN_COLUMNS = [
  'server_time',
  'session_uuid',
  'participant_id',
  'round',
  'match',
  'left_id',
  'left_label',
  'right_id',
  'right_label',
  'winner_id',
  'winner_label'
];

function doGet(e) {
  const op = (e && e.parameter && e.parameter.op) ? String(e.parameter.op) : '';
  if (op === 'health') {
    return jsonReply({ ok: true, version: SCRIPT_VERSION, schema: SCHEMA });
  }
  return jsonReply({ ok: false, error: 'unknown_op' });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && typeof e.postData.contents === 'string') ? e.postData.contents : '';
    if (!raw) {
      return jsonReply({ ok: false, error: 'empty_body', retry: false });
    }
    if (utf8ByteLength(raw) > MAX_BODY_BYTES) {
      return jsonReply({ ok: false, error: 'body_too_large', retry: false });
    }

    let payload;
    try {
      payload = JSON.parse(raw);
    } catch (_) {
      return jsonReply({ ok: false, error: 'bad_json', retry: false });
    }

    const validation = validatePayload(payload);
    if (!validation.ok) {
      return jsonReply({ ok: false, error: validation.error, retry: false });
    }

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(LOCK_WAIT_MS)) {
      return jsonReply({ ok: false, error: 'busy', retry: true });
    }

    try {
      const cache = CacheService.getScriptCache();
      const cacheKey = 'batch:' + payload.batch;
      if (cache.get(cacheKey)) {
        return jsonReply({ ok: true, appended: 0, duplicate: true });
      }

      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const prefix = MODE_PREFIX[payload.mode];
      const serverTime = new Date().toISOString();
      const counts = {};

      // 1. Append session summary object
      const sessionObj = Object.assign({}, payload.session, {
        server_time: serverTime,
        app_version: payload.app_version || '',
        protocol_version: payload.protocol_version || '',
        batch: payload.batch
      });
      const sessionsTab = prefix + 'sessions';
      appendObjectsToTab(ss, sessionsTab, SESSION_COLUMNS, [sessionObj]);
      counts[sessionsTab] = 1;

      // 2. Append per-question response objects
      const respObjs = payload.responses.map(function (r) {
        return Object.assign({}, r, {
          server_time: serverTime,
          session_uuid: payload.session.session_uuid,
          participant_id: payload.session.participant_id,
          interview_date: payload.session.interview_date,
          interviewer_initials: payload.session.interviewer_initials
        });
      });
      const respTab = prefix + 'responses';
      if (respObjs.length) {
        appendObjectsToTab(ss, respTab, RESPONSE_COLUMNS, respObjs);
      }
      counts[respTab] = respObjs.length;

      // 3. Append P-01 showdown matchup objects
      const sdList = Array.isArray(payload.showdown) ? payload.showdown : [];
      const sdObjs = sdList.map(function (m) {
        return Object.assign({}, m, {
          server_time: serverTime,
          session_uuid: payload.session.session_uuid,
          participant_id: payload.session.participant_id
        });
      });
      const sdTab = prefix + 'showdown';
      if (sdObjs.length) {
        appendObjectsToTab(ss, sdTab, SHOWDOWN_COLUMNS, sdObjs);
        counts[sdTab] = sdObjs.length;
      }

      cache.put(cacheKey, '1', BATCH_TTL_S);
      const totalAppended = 1 + respObjs.length + sdObjs.length;
      return jsonReply({ ok: true, appended: totalAppended, tabs: counts });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error('doPost failed: ' + (err && err.name ? err.name : 'error'));
    return jsonReply({ ok: false, error: 'server', retry: true });
  }
}

function validatePayload(p) {
  if (!p || typeof p !== 'object') return { ok: false, error: 'not_object' };
  if (p.schema !== SCHEMA) return { ok: false, error: 'bad_schema' };
  if (!MODE_PREFIX.hasOwnProperty(p.mode)) return { ok: false, error: 'bad_mode' };
  if (typeof p.batch !== 'string' || p.batch.length < 8 || p.batch.length > 80) {
    return { ok: false, error: 'bad_batch' };
  }
  if (!p.session || typeof p.session !== 'object') return { ok: false, error: 'missing_session' };
  if (!p.session.participant_id || typeof p.session.participant_id !== 'string') {
    return { ok: false, error: 'missing_participant_id' };
  }
  if (!Array.isArray(p.responses) || p.responses.length === 0 || p.responses.length > MAX_RESPONSES) {
    return { ok: false, error: 'bad_responses' };
  }
  if (p.showdown && (!Array.isArray(p.showdown) || p.showdown.length > MAX_SHOWDOWN)) {
    return { ok: false, error: 'bad_showdown' };
  }
  return { ok: true };
}

function sanitizeCell(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number') return isFinite(val) ? val : '';
  var s = String(val);
  if (s.length > MAX_TEXT) s = s.slice(0, MAX_TEXT);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

/**
 * Matches columns by Row 1 header names and automatically appends any newly introduced
 * columns (e.g., v1.1.0 metadata columns on a v1.0.0 tab) on the right without shifting data.
 */
function appendObjectsToTab(ss, tabName, expectedColumns, objects) {
  var sheet = ss.getSheetByName(tabName);
  var headers;
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    headers = expectedColumns.slice();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    headers = expectedColumns.slice();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  } else {
    var lastCol = Math.max(1, sheet.getLastColumn());
    headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
      return String(h || '').trim();
    });
    var added = [];
    for (var i = 0; i < expectedColumns.length; i++) {
      var colName = expectedColumns[i];
      if (headers.indexOf(colName) === -1) {
        headers.push(colName);
        added.push(colName);
      }
    }
    if (added.length) {
      sheet.getRange(1, lastCol + 1, 1, added.length).setValues([added]);
    }
  }

  var rows = objects.map(function (obj) {
    return headers.map(function (col) {
      return sanitizeCell(obj[col]);
    });
  });

  var startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, headers.length).setValues(rows);
}

function utf8ByteLength(str) {
  if (typeof Utilities !== 'undefined' && Utilities.newBlob) {
    return Utilities.newBlob(str).getBytes().length;
  }
  return unescape(encodeURIComponent(str)).length;
}

function jsonReply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

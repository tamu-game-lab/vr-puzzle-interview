#!/usr/bin/env node
/**
 * Offline unit tests for apps-script/Code.gs (v1.1.0, including dynamic header migration).
 * Run: node apps-script/test/run-tests.js
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

function createFakeEnvironment() {
  const sheets = new Map();
  const cacheMap = new Map();

  function makeSheet(name) {
    const grid = [];
    return {
      name,
      grid,
      getLastRow() {
        return grid.length;
      },
      getLastColumn() {
        return grid.reduce((max, row) => Math.max(max, row.length), 0);
      },
      setFrozenRows() {},
      getRange(row, col, numRows, numCols) {
        return {
          getValues() {
            const out = [];
            for (let r = 0; r < numRows; r++) {
              const src = grid[row - 1 + r] || [];
              const line = [];
              for (let c = 0; c < numCols; c++) {
                line.push(src[col - 1 + c] !== undefined ? src[col - 1 + c] : "");
              }
              out.push(line);
            }
            return out;
          },
          setValues(values) {
            for (let r = 0; r < numRows; r++) {
              const targetRow = row - 1 + r;
              while (grid.length <= targetRow) grid.push([]);
              for (let c = 0; c < numCols; c++) {
                grid[targetRow][col - 1 + c] = values[r][c];
              }
            }
          }
        };
      }
    };
  }

  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    isFinite,
    encodeURIComponent,
    unescape,
    SpreadsheetApp: {
      getActiveSpreadsheet() {
        return {
          getSheetByName(name) {
            return sheets.get(name) || null;
          },
          insertSheet(name) {
            const s = makeSheet(name);
            sheets.set(name, s);
            return s;
          }
        };
      }
    },
    LockService: {
      getScriptLock() {
        return { tryLock() { return true; }, releaseLock() {} };
      }
    },
    CacheService: {
      getScriptCache() {
        return {
          get(k) { return cacheMap.get(k) || null; },
          put(k, v) { cacheMap.set(k, v); }
        };
      }
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput(txt) {
        return {
          _text: txt,
          setMimeType() { return this; },
          getContent() { return this._text; }
        };
      }
    },
    Utilities: {
      newBlob(str) {
        return { getBytes() { return Buffer.from(str, "utf8"); } };
      }
    }
  };

  const code = fs.readFileSync(path.join(__dirname, "..", "Code.gs"), "utf8");
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  return { sandbox, sheets, cacheMap };
}

function parseReply(output) {
  return JSON.parse(output.getContent());
}

const samplePayload = {
  schema: 1,
  app_version: "1.1.0",
  protocol_version: "0.9.1",
  mode: "study",
  batch: "11111111-2222-4333-8444-555555555555",
  sent_at: "2026-12-10T23:00:00.000Z",
  session: {
    session_uuid: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    participant_id: "P001",
    interview_date: "2026-12-10",
    interviewer_initials: "BK",
    start_time: "02:15 PM",
    end_time: "02:32 PM",
    duration_minutes: 17,
    breaks_taken: 1,
    stage_scope: "A1+P01",
    consent_confirmed: true,
    answered_count: 1,
    skipped_count: 0,
    top_1_label: "Tamales",
    top_1_source: "https://sketchfab.com/3d-models/tamales",
    top_2_label: "",
    top_2_source: "",
    top_3_label: "",
    top_3_source: ""
  },
  responses: [
    {
      question_id: "Q1",
      section_num: 1,
      section_title: "Favorite Foods and Drinks",
      question_text: "What are some of your favorite foods or meals?",
      status: "answered",
      category_path: "Mexican",
      selected_ids: "tamales",
      selected_labels: "Tamales",
      custom_answer: "=SUM(1,2) red pork tamales",
      probe_notes: "Grandmother made them at Christmas",
      meta_domain: "Food & Drink",
      meta_category: "Meals",
      meta_subcategory: "Mexican & Tex-Mex",
      meta_object_type: "edible_dish",
      meta_keywords: "tamale, mexican, holiday",
      meta_attributes: "color:red, attr:holiday",
      puzzle_complexity: "simple",
      asset_status: "verified_3d",
      best_platform: "Sketchfab (Downloadable)",
      asset_uid: "abc123",
      asset_license: "CC Attribution",
      asset_url: "https://sketchfab.com/3d-models/tamales",
      embed_3d_url: "https://sketchfab.com/models/abc123/embed",
      fab_url: "https://www.fab.com/search?q=tamales",
      sketchfab_url: "https://sketchfab.com/3d-models/tamales",
      poly_haven_url: "https://polyhaven.com/models?s=tamales",
      nano_banana_prompt: ""
    }
  ],
  showdown: [
    {
      round: 1,
      match: 1,
      left_id: "tamales",
      left_label: "Tamales",
      right_id: "apple_pie",
      right_label: "Apple Pie",
      winner_id: "tamales",
      winner_label: "Tamales"
    }
  ]
};

// Test 1: Health check
{
  const { sandbox } = createFakeEnvironment();
  const res = parseReply(sandbox.doGet({ parameter: { op: "health" } }));
  assert.strictEqual(res.ok, true);
  assert.ok(res.version.includes("1.1.0"));
  console.log("PASS: health check (v1.1.0)");
}

// Test 2: Valid study post writes sessions, responses (with metadata), showdown + guards formula injection
{
  const { sandbox, sheets } = createFakeEnvironment();
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify(samplePayload) } }));
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.appended, 3);
  const respHeaders = sheets.get("responses").grid[0];
  const respRow = sheets.get("responses").grid[1];
  assert.strictEqual(respRow[respHeaders.indexOf("custom_answer")], "'=SUM(1,2) red pork tamales");
  assert.strictEqual(respRow[respHeaders.indexOf("meta_domain")], "Food & Drink");
  assert.strictEqual(respRow[respHeaders.indexOf("meta_object_type")], "edible_dish");
  assert.strictEqual(respRow[respHeaders.indexOf("asset_uid")], "abc123");
  console.log("PASS: study post, metadata columns & formula-injection guard");
}

// Test 3: Upgrading a v1.0.0 tab dynamically appends new metadata columns on the right without shifting v1.0.0 rows
{
  const { sandbox, sheets } = createFakeEnvironment();
  const ss = sandbox.SpreadsheetApp.getActiveSpreadsheet();
  const oldTab = ss.insertSheet("responses");
  oldTab.getRange(1, 1, 2, 4).setValues([
    ["server_time", "participant_id", "question_id", "selected_labels"],
    ["2026-12-09T00:00:00Z", "OLD01", "Q1", "Pizza"]
  ]);
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify(samplePayload) } }));
  assert.strictEqual(res.ok, true);
  const headers = sheets.get("responses").grid[0];
  const oldRow = sheets.get("responses").grid[1];
  const newRow = sheets.get("responses").grid[2];
  assert.strictEqual(oldRow[1], "OLD01");
  assert.strictEqual(oldRow[3], "Pizza");
  assert.strictEqual(newRow[headers.indexOf("participant_id")], "P001");
  assert.strictEqual(newRow[headers.indexOf("meta_object_type")], "edible_dish");
  console.log("PASS: v1.0.0 -> v1.1.0 dynamic header upgrade preserves old rows");
}

// Test 4: Duplicate batch deduplication
{
  const { sandbox, sheets } = createFakeEnvironment();
  const body = JSON.stringify(samplePayload);
  sandbox.doPost({ postData: { contents: body } });
  const dup = parseReply(sandbox.doPost({ postData: { contents: body } }));
  assert.strictEqual(dup.ok, true);
  assert.strictEqual(dup.duplicate, true);
  assert.strictEqual(sheets.get("sessions").grid.length, 2);
  console.log("PASS: duplicate batch deduplication");
}

// Test 5: Practice mode isolation
{
  const { sandbox, sheets } = createFakeEnvironment();
  const practicePayload = { ...samplePayload, mode: "practice", batch: "99999999-2222-4333-8444-555555555555" };
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify(practicePayload) } }));
  assert.strictEqual(res.ok, true);
  assert.ok(sheets.has("practice_responses"));
  assert.ok(!sheets.has("responses"));
  console.log("PASS: practice mode tab isolation");
}

// Test 6: Invalid payload rejected
{
  const { sandbox } = createFakeEnvironment();
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify({ schema: 99 }) } }));
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.retry, false);
  console.log("PASS: invalid payload rejected");
}

console.log("All 6 Apps Script receiver tests passed.");

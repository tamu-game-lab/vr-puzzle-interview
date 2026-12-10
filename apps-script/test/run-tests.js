#!/usr/bin/env node
/**
 * Offline unit tests for apps-script/Code.gs (zero npm dependencies).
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
      setFrozenRows() {},
      getRange(row, col, numRows, numCols) {
        return {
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
        return {
          tryLock() { return true; },
          releaseLock() {}
        };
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
  app_version: "1.0.0",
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
    answered_count: 2,
    skipped_count: 1,
    top_1_label: "Apple Pie",
    top_1_source: "https://www.fab.com/listings/1ef9e4af-8ddd-4f96-b264-7f2324fd1c75",
    top_2_label: "Vintage Pickup Truck",
    top_2_source: "https://www.fab.com/listings/bd5df33f-8138-4aa8-95ea-9cb1d42319a5",
    top_3_label: "Golden Retriever Dog",
    top_3_source: "https://www.fab.com/listings/ef7ff00b-de69-46c1-aec1-c343534b543a"
  },
  responses: [
    {
      question_id: "Q1",
      section_num: 1,
      section_title: "Favorite Foods and Drinks",
      question_text: "What are some of your favorite foods or meals?",
      status: "answered",
      category_path: "Mexican & Tex-Mex",
      selected_ids: "tamales",
      selected_labels: "Handmade Tamales",
      custom_answer: "=SUM(1,2) red pork tamales",
      probe_notes: "Grandmother made them at Christmas",
      asset_status: "needs_search_or_nano_banana",
      best_platform: "Sketchfab / Nano Banana Fallback",
      fab_url: "https://www.fab.com/search?q=tamales",
      sketchfab_url: "https://sketchfab.com/search?q=tamales",
      poly_haven_url: "https://polyhaven.com/models?s=tamales",
      nano_banana_prompt: "Photorealistic 3D turntable reference render..."
    }
  ],
  showdown: [
    {
      round: 1,
      match: 1,
      left_id: "apple_pie",
      left_label: "Apple Pie",
      right_id: "pickup_truck",
      right_label: "Vintage Pickup Truck",
      winner_id: "apple_pie",
      winner_label: "Apple Pie"
    }
  ]
};

// Test 1: Health check
{
  const { sandbox } = createFakeEnvironment();
  const res = parseReply(sandbox.doGet({ parameter: { op: "health" } }));
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.schema, 1);
  console.log("PASS: health check");
}

// Test 2: Valid study post writes sessions, responses, and showdown tabs + guards formula injection
{
  const { sandbox, sheets } = createFakeEnvironment();
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify(samplePayload) } }));
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.appended, 3);
  assert.strictEqual(sheets.get("sessions").grid.length, 2);
  assert.strictEqual(sheets.get("responses").grid.length, 2);
  assert.strictEqual(sheets.get("showdown").grid.length, 2);
  const customColIdx = sheets.get("responses").grid[0].indexOf("custom_answer");
  assert.strictEqual(sheets.get("responses").grid[1][customColIdx], "'=SUM(1,2) red pork tamales");
  console.log("PASS: study post & formula-injection guard");
}

// Test 3: Duplicate batch is safely skipped
{
  const { sandbox, sheets } = createFakeEnvironment();
  const body = JSON.stringify(samplePayload);
  sandbox.doPost({ postData: { contents: body } });
  const dup = parseReply(sandbox.doPost({ postData: { contents: body } }));
  assert.strictEqual(dup.ok, true);
  assert.strictEqual(dup.duplicate, true);
  assert.strictEqual(dup.appended, 0);
  assert.strictEqual(sheets.get("sessions").grid.length, 2);
  console.log("PASS: duplicate batch deduplication");
}

// Test 4: Practice mode routes to practice_* tabs
{
  const { sandbox, sheets } = createFakeEnvironment();
  const practicePayload = { ...samplePayload, mode: "practice", batch: "99999999-2222-4333-8444-555555555555" };
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify(practicePayload) } }));
  assert.strictEqual(res.ok, true);
  assert.ok(sheets.has("practice_sessions"));
  assert.ok(sheets.has("practice_responses"));
  assert.ok(!sheets.has("sessions"));
  console.log("PASS: practice mode tab isolation");
}

// Test 5: Invalid payload rejected cleanly with retry:false
{
  const { sandbox } = createFakeEnvironment();
  const res = parseReply(sandbox.doPost({ postData: { contents: JSON.stringify({ schema: 99 }) } }));
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.retry, false);
  console.log("PASS: invalid payload rejected");
}

console.log("All 5 Apps Script receiver tests passed.");

import assert from "node:assert/strict";
import test from "node:test";
import { parseSupabaseDbQueryRows } from "./integration/supabase-db-query-output.mjs";

test("parses Supabase CLI human-mode JSON row arrays", () => {
  const output = '[\n  {"appointments":1,"audits":2}\n]\n';
  assert.deepEqual(parseSupabaseDbQueryRows(output), [{ appointments: 1, audits: 2 }]);
});

test("parses Supabase CLI agent-mode result envelopes", () => {
  const output = JSON.stringify({
    boundary: "0123456789abcdef0123456789abcdef",
    rows: [{ count: 1 }],
    warning: "Untrusted database output.",
  });
  assert.deepEqual(parseSupabaseDbQueryRows(output), [{ count: 1 }]);
});

test("accepts valid empty row results in both CLI modes", () => {
  assert.deepEqual(parseSupabaseDbQueryRows("[]\n"), []);
  assert.deepEqual(parseSupabaseDbQueryRows(JSON.stringify({
    boundary: "0123456789abcdef0123456789abcdef",
    rows: [],
    warning: "Untrusted database output.",
  })), []);
});

test("rejects non-JSON output instead of stripping CLI diagnostics or accepting fragments", () => {
  assert.throws(() => parseSupabaseDbQueryRows("Target: local stack\n[]"), /unreadable local query result/);
  assert.throws(() => parseSupabaseDbQueryRows('[{"count":1}] extra'), /unreadable local query result/);
});

test("rejects malformed envelopes and non-object rows", () => {
  assert.throws(() => parseSupabaseDbQueryRows('{"rows":[]}'), /unreadable local query result/);
  assert.throws(() => parseSupabaseDbQueryRows('{"rows":"not rows"}'), /unreadable local query result/);
  assert.throws(() => parseSupabaseDbQueryRows('{"error":"query failed","rows":[]}'), /unreadable local query result/);
  assert.throws(() => parseSupabaseDbQueryRows("[null]"), /unreadable local query result/);
  assert.throws(() => parseSupabaseDbQueryRows("[1]"), /unreadable local query result/);
});

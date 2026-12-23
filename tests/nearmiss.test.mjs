import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { rates, standing } from "../web/rates.js";
import { findApi, manifest, Session } from "../web/scorm.js";
import { crc32, zip } from "../web/zip.js";
import { CAUSES, plan } from "../web/content.js";
import { SCENES, scene } from "../web/scenes.js";

const lms = (store = {}) => { const calls = []; return { store, calls, LMSInitialize: () => "true", LMSFinish: () => (calls.push("finish"), "true"), LMSCommit: () => "true", LMSGetLastError: () => "0", LMSGetValue: (k) => store[k] ?? "", LMSSetValue: (k, v) => { assert.equal(typeof v, "string"); store[k] = v; return "true"; } }; };

test("rates use 200,000 hours and refuse impossible input", () => {
  assert.deepEqual(rates({ cases: 6, serious: 3, hours: 250000 }), { trir: 4.8, dart: 2.4 });
  assert.match(rates({ cases: 1, serious: 2, hours: 1000 }).error, /cannot be more/);
  assert.match(rates({ cases: 1, serious: 0, hours: 0 }).error, /hours/);
});
test("standing reads the percentiles the right way round", () => {
  const q = Array.from({ length: 19 }, (_, i) => i + 1);
  assert.equal(standing(0.5, q), "Safer than 95% of sites");
  assert.equal(standing(5.5, q), "Safer than about 75% of sites");
  assert.equal(standing(15.2, q), "Worse than about 75% of sites");
  assert.equal(standing(99, q), "Worse than 95% of sites");
});
test("a session records answers, score, time and pass", () => {
  let clock = 0;
  const api = lms(), s = new Session(api, () => clock);
  s.open(); s.answer("slip", 2, false); s.answer("lifting", 0, true); s.save({ slide: 2, picks: { slip: 2 } }); s.finish(80, 75); clock = 3_725_000; s.close();
  assert.equal(api.store["cmi.core.lesson_status"], "passed");
  assert.equal(api.store["cmi.core.score.raw"], "80");
  assert.equal(api.store["cmi.core.session_time"], "0001:02:05.00");
  assert.equal(api.store["cmi.interactions.0.student_response"], "c");
  assert.equal(api.store["cmi.interactions.1.result"], "correct");
  s.close();
  assert.equal(api.calls.filter((c) => c === "finish").length, 1);
});
test("a learner comes back to where they stopped, and a pass is never taken away", () => {
  const api = lms({ "cmi.suspend_data": '{"slide":3,"picks":{"slip":0}}', "cmi.core.lesson_status": "passed" }), s = new Session(api);
  assert.equal(s.open().slide, 3);
  s.finish(25, 75);
  assert.equal(api.store["cmi.core.lesson_status"], "passed");
});
test("the course runs without a learning platform", () => { const s = new Session(null); assert.deepEqual(s.open(), {}); s.answer("x", 0, true); s.finish(100, 75); s.close(); });
test("the API is found in a parent frame, and a blocked frame is not an error", () => {
  const api = lms(), top = { API: api }; top.parent = top;
  assert.equal(findApi({ parent: { parent: top } }), api);
  assert.equal(findApi({ get parent() { throw new Error("cross-origin"); }, opener: null }), null);
});
test("the archive has correct checksums and offsets", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const z = zip({ "a.txt": "hello", "b/é.txt": "world" }), v = new DataView(z.buffer), end = z.length - 22;
  assert.equal(v.getUint32(end, true), 0x06054b50);
  assert.equal(v.getUint16(end + 10, true), 2);
  assert.equal(v.getUint32(v.getUint32(end + 16, true), true), 0x02014b50);
});
test("every cause has two drawings, three steps and three answers", () => {
  assert.deepEqual(Object.keys(SCENES).sort(), Object.keys(CAUSES).sort());
  for (const [k, c] of Object.entries(CAUSES)) { assert.equal(c.steps.length, 3); assert.equal(c.options.length, 3); assert.notEqual(scene(k, 0), scene(k, 1)); assert.doesNotMatch(scene(k, 0.37), /NaN|undefined/); }
  assert.match(manifest("Safe & sound", ["index.html"], 75), /Safe &amp; sound/);
});
test("published totals add up", { skip: !existsSync("web/data.json") }, () => {
  const d = JSON.parse(readFileSync("web/data.json", "utf8"));
  for (const [name, x] of [["all", d.total], ...Object.entries(d.industries)]) {
    assert.equal(Object.values(x.causes).reduce((s, [n]) => s + n, 0), x.cases, name);
    assert.ok(x.rate.every((v, i) => !i || v >= x.rate[i - 1]), name);
    assert.equal(plan(name, x).slides.length, 4);
  }
  assert.ok(Object.values(d.industries).reduce((s, x) => s + x.cases, 0) <= d.total.cases);
});

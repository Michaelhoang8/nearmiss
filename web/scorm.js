// SCORM 1.2 session: finds the learning platform's API, reports progress, and works quietly without one.
export function findApi(win) {
  let w = win;
  for (let hops = 0; hops < 8 && w; hops++) { try { if (w.API) return w.API; if (w.parent === w) break; w = w.parent; } catch { break; } }
  try { return win.opener ? (win.opener.API ?? null) : null; } catch { return null; }
}
export class Session {
  constructor(api, now = () => Date.now()) { this.api = api; this.now = now; this.live = false; this.state = {}; this.answers = 0; }
  call(name, ...args) {
    const out = this.api?.[name]?.(...args), code = this.api?.LMSGetLastError?.();
    if (code && String(code) !== "0" && name !== "LMSGetValue") console.warn(`${name}(${args.join(", ")}) failed with SCORM error ${code}`);
    return out;
  }
  set(key, value) { if (this.live) this.call("LMSSetValue", key, String(value)); }
  open() {
    this.began = this.now();
    this.live = !!this.api && String(this.call("LMSInitialize", "")) === "true";
    if (!this.live) return this.state;
    const status = this.call("LMSGetValue", "cmi.core.lesson_status");
    this.done = status === "passed" || status === "completed";
    if (!status || status === "not attempted") this.set("cmi.core.lesson_status", "incomplete");
    this.answers = Number(this.call("LMSGetValue", "cmi.interactions._count")) || 0;
    try { this.state = JSON.parse(this.call("LMSGetValue", "cmi.suspend_data") || "{}"); } catch { this.state = {}; }
    this.call("LMSCommit", "");
    return this.state;
  }
  save(state) { this.state = state; this.set("cmi.core.lesson_location", state.slide); this.set("cmi.suspend_data", JSON.stringify(state)); if (this.live) this.call("LMSCommit", ""); }
  answer(id, choice, correct) {
    const k = `cmi.interactions.${this.answers++}`, letter = (n) => String.fromCharCode(97 + n);
    this.set(`${k}.id`, id); this.set(`${k}.type`, "choice"); this.set(`${k}.student_response`, letter(choice)); this.set(`${k}.correct_responses.0.pattern`, "a"); this.set(`${k}.result`, correct ? "correct" : "wrong");
  }
  /** A learner who has passed keeps the pass, even if a later try goes badly. */
  finish(score, pass) {
    this.set("cmi.core.score.min", 0); this.set("cmi.core.score.max", 100); this.set("cmi.core.score.raw", score);
    if (!this.done || score >= pass) this.set("cmi.core.lesson_status", score >= pass ? "passed" : "failed");
    if (score >= pass) this.done = true;
    if (this.live) this.call("LMSCommit", "");
  }
  close() {
    if (!this.live) return;
    const s = Math.floor((this.now() - this.began) / 1000), two = (n) => String(n).padStart(2, "0");
    this.set("cmi.core.session_time", `${String(Math.floor(s / 3600)).padStart(4, "0")}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}.00`);
    this.set("cmi.core.exit", this.done ? "" : "suspend");
    this.call("LMSCommit", ""); this.call("LMSFinish", "");
    this.live = false;
  }
}
const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export function manifest(title, files, pass) {
  const id = "nearmiss-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${id}" version="1.0" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
  <organizations default="org"><organization identifier="org"><title>${xml(title)}</title><item identifier="item" identifierref="course" isvisible="true"><title>${xml(title)}</title><adlcp:masteryscore>${pass}</adlcp:masteryscore></item></organization></organizations>
  <resources><resource identifier="course" type="webcontent" adlcp:scormtype="sco" href="index.html">${files.map((f) => `<file href="${xml(f)}"/>`).join("")}</resource></resources>
</manifest>`;
}

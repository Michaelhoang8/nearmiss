import { scene } from "./scenes.js";
import { CAUSES, plan } from "./content.js";
import { run, PASS } from "./course.js";
import { manifest, Session } from "./scorm.js";
import { zip } from "./zip.js";
import { rates, standing } from "./rates.js";

const $ = (s, el = document) => el.querySelector(s), n = (x) => Math.round(x).toLocaleString("en");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const data = await fetch("data.json").then((r) => r.json());
const ALL = "every industry", pick = $("#industry");
pick.innerHTML = [ALL, ...Object.keys(data.industries).sort()].map((k) => `<option value="${esc(k)}">${esc(k === ALL ? k : k[0].toLowerCase() + k.slice(1))}</option>`).join("");
const asked = decodeURIComponent(new URLSearchParams(location.search).get("in") ?? "");
pick.value = data.industries[asked] ? asked : "Warehousing and storage";
let stats, name, preview;
const save = (file, content, type) => { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([content], { type })), download: file }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

/* the card */
function panel(key, [cases, away]) {
  const b = document.createElement("button"), c = CAUSES[key];
  let t = 0, goal = 0, tick = 0;
  b.className = "panel"; b.type = "button";
  b.innerHTML = `<span></span><div><b>${n(cases)}</b><strong>${c.name}</strong><small></small></div>`;
  const draw = () => { $("span", b).innerHTML = scene(key, t * t * (3 - 2 * t)); };
  const say = () => { b.classList.toggle("safe", goal === 1); b.setAttribute("aria-pressed", goal === 1); $("small", b).textContent = goal ? c.right : c.wrong; };
  const step = () => { t += Math.sign(goal - t) * Math.min(0.045, Math.abs(goal - t)); draw(); if (t !== goal) tick = requestAnimationFrame(step); };
  b.onclick = () => { goal = 1 - goal; say(); cancelAnimationFrame(tick); if (calm) { t = goal; draw(); } else step(); };
  b.title = `${n(away)} days away from work`;
  draw(); say();
  return b;
}
function card() {
  name = pick.value; stats = name === ALL ? data.total : data.industries[name];
  const sorted = Object.entries(stats.causes).filter(([k]) => k !== "unsorted").sort((a, b) => b[1][0] - a[1][0]), [top, [cases]] = sorted[0];
  $("#lead").innerHTML = `Employers reported <strong>${n(stats.cases)} injuries</strong> in 2024${stats.deaths ? `, ${n(stats.deaths)} of them fatal,` : ""} costing <strong>${n(stats.days)} days</strong> of missed or lighter work. The biggest cause is ${CAUSES[top].name.toLowerCase()}, at ${Math.round((cases / stats.cases) * 100)}%. Tap a picture to see the safer way.`;
  $("#panels").replaceChildren(...sorted.map(([k, v]) => panel(k, v)));
  const most = Math.max(...stats.shift), peak = stats.shift.indexOf(most), sum = stats.shift.reduce((a, b) => a + b, 0), ord = (i) => i + 1 + (["st", "nd", "rd"][i] ?? "th");
  $("#shift").innerHTML = stats.shift.map((v, i) => `<div class="${i === peak ? "top" : ""}" title="${n(v)} injuries"><i style="height:${(v / most) * 86}%"></i>${ord(i)}</div>`).join("");
  $("#shift-note").innerHTML = `Injuries peak in the <strong>${ord(peak)} hour</strong>, and ${Math.round((stats.shift.slice(0, 4).reduce((a, b) => a + b, 0) / sum) * 100)}% happen in the first four. Later hours look safer partly because fewer people are still working.`;
  $("#course-title").textContent = `Your course for ${name === ALL ? "every industry" : name.toLowerCase()} is ready`;
  history.replaceState(null, "", (name === ALL ? location.pathname : `?in=${encodeURIComponent(name)}`) + location.hash);
  rate(); startPreview();
}
pick.onchange = card;

/* your rate */
function rate() {
  const f = Object.fromEntries([...new FormData($("#rate-form"))].map(([k, v]) => [k, +v])), out = $("#rate-out"), r = rates(f);
  if (r.error) { out.innerHTML = `<p>${r.error}</p>`; return; }
  const place = standing(r.trir, stats.rate), q = stats.rate, end = Math.max(q[18] * 1.05, Math.min(r.trir * 1.08, q[18] * 2)), x = (v) => Math.min(100, (v / end) * 100);
  out.innerHTML = `<p class="big">${r.trir.toFixed(1)}<small>injuries per 100 full-time workers (the total recordable rate). With days away or lighter duty: ${r.dart.toFixed(1)}.</small></p>
  <div class="line" role="img" aria-label="Your rate against ${n(stats.sites)} sites">${q.map((v, i) => `<u style="left:${x(v)}%;height:${i === 9 ? 62 : 14 + 34 * (1 - Math.abs(i - 9) / 9)}px;${i === 9 ? "background:var(--ink)" : ""}"></u>`).join("")}<s style="left:${x(q[9])}%">middle site, ${q[9].toFixed(1)}</s><em class="${x(r.trir) > 80 ? "flip" : ""}" style="left:${x(r.trir)}%"></em></div>
  <p><strong>${place}</strong> among ${n(stats.sites)} ${name === ALL ? "sites" : `${esc(name.toLowerCase())} sites`}. One more injury would move you to ${rates({ ...f, cases: f.cases + 1 }).trir.toFixed(1)}.</p><p>The comparison only includes larger sites that reported at least one injury. Sites with none are missing, so the true middle is lower.</p>`;
}
$("#rate-form").oninput = rate;

/* write it up */
const LEVELS = [["Remove it", "The hazard is gone"], ["Swap it", "Something safer replaces it"], ["Engineer it", "A guard, barrier or machine change"], ["Organise it", "Rules, signs, training, schedules"], ["Protective gear", "Gloves, boots, glasses"]];
$("#whys").innerHTML = [0, 1, 2, 3, 4].map((i) => `<label class="why" style="--n:${i}">${i ? "And why was that?" : "Why did it happen?"}<input name="why${i}"></label>`).join("");
const addFix = () => { const d = document.createElement("div"); d.className = "fix"; d.innerHTML = `<input aria-label="Fix" placeholder="Fix the leaking dock leveller"><select aria-label="Kind of fix">${LEVELS.map(([l], i) => `<option value="${i}"${i === 3 ? " selected" : ""}>${l}</option>`).join("")}</select><input aria-label="Owner" placeholder="Who, by when"><button type="button" aria-label="Remove this fix">×</button>`; $("button", d).onclick = () => { d.remove(); report(); }; $("#fixes").append(d); };
const fixes = () => [...document.querySelectorAll(".fix")].map((d) => ({ fix: d.children[0].value.trim(), level: +d.children[1].value, owner: d.children[2].value.trim() })).filter((f) => f.fix).sort((a, b) => a.level - b.level);
function report() {
  const f = Object.fromEntries(new FormData($("#report-form"))), whys = [0, 1, 2, 3, 4].map((i) => f[`why${i}`]?.trim()).filter(Boolean), list = fixes(), end = whys.at(-1) ?? "";
  const hint = !f.what?.trim() ? "" : /careless|not paying attention|human error|should have|lazy|clumsy|fault/i.test(end) ? "Your last answer blames a person. Ask why it was easy to get wrong."
    : whys.length < 3 ? "Ask why at least three times. The first answer is usually a symptom." : list.length && list.every((x) => x.level > 2) ? "Every fix here relies on people remembering. Look for one that removes, swaps or guards the hazard." : list.some((x) => !x.owner) ? "Give every fix an owner and a date." : list.length ? "" : "Add at least one fix.";
  $("#report-out").innerHTML = !f.what?.trim() ? `<h3>Incident report</h3><p>Fill in the form and the report writes itself here.</p>` : `<h3>Incident report</h3><p>${esc(f.what)}</p>${whys.length ? `<h4>Why it happened</h4><ol>${whys.map((w) => `<li>${esc(w)}</li>`).join("")}</ol>` : ""}${list.length ? `<h4>What changes, strongest first</h4><ul>${list.map((x) => `<li>${esc(x.fix)} <small>${LEVELS[x.level][0]}. ${LEVELS[x.level][1]}.${x.owner ? ` ${esc(x.owner)}` : ""}</small></li>`).join("")}</ul>` : ""}${hint ? `<p class="hint">${hint}</p>` : ""}`;
}
addFix(); $("#add-fix").onclick = addFix; $("#report-form").oninput = report; $("#print").onclick = () => print(); report();
// A leading = + - or @ would run as a formula when the file is opened in Excel.
const cell = (v) => `"${String(v).replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`;
$("#csv").onclick = () => save("corrective-actions.csv", "\ufeffFix,Kind,Owner and date\r\n" + fixes().map((f) => [f.fix, LEVELS[f.level][0], f.owner].map(cell).join(",")).join("\r\n"), "text/csv");

/* the course */
const course = () => plan(name === ALL ? "All industries" : name, stats);
function startPreview() {
  preview?.close();
  const wire = $("#wire"), store = {}, log = (t) => { const li = document.createElement("li"); li.innerHTML = t; wire.append(li); wire.scrollTop = wire.scrollHeight; };
  wire.replaceChildren();
  const api = { LMSInitialize: () => (log("Session <b>opened</b>"), "true"), LMSGetValue: (k) => store[k] ?? "", LMSCommit: () => "true", LMSGetLastError: () => "0", LMSFinish: () => "true",
    LMSSetValue: (k, v) => { store[k] = v; if (!/count|exit|location/.test(k)) log(`${esc(k.replace("cmi.", ""))} <b>${esc(v.length > 46 ? v.slice(0, 46) + "…" : v)}</b>`); return "true"; } };
  preview = run($("#preview"), course(), new Session(api));
}
$("#restart").onclick = startPreview;
$("#download").onclick = async () => {
  const c = course(), title = `Staying safe: ${c.industry}`, read = (f) => fetch(f).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b));
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link rel="stylesheet" href="course.css"><style>@font-face{font-family:"Atkinson Hyperlegible Next";src:url(atkinson.woff2) format("woff2");font-weight:200 800}body{margin:0}</style></head><body><main id="course"></main><script>window.COURSE=${JSON.stringify(c).replace(/</g, "\\u003c")}</script><script type="module">import{start}from"./course.js";start()</script></body></html>`;
  const files = { "index.html": page, "course.css": await read("course.css"), "course.js": await read("course.js"), "scenes.js": await read("scenes.js"), "scorm.js": await read("scorm.js"), "atkinson.woff2": await read("fonts/atkinson.woff2") };
  save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.zip`, zip({ "imsmanifest.xml": manifest(title, Object.keys(files), PASS), ...files }), "application/zip");
};
$("#method").textContent = `How the causes were found: reports arrive as free text with no cause code. A text model learned from ${n(data.test.trained)} severe injuries that officials had already coded, and got ${Math.round(data.test.accuracy * 100)}% right on ${n(data.test.tested)} later ones it had never seen. Everyday injuries are written up differently from severe ones, so treat the counts as good estimates. ${Math.round((1 - data.sorted) * 100)}% of reports were too vague to sort. Needle injuries were found by keyword.`;
card();

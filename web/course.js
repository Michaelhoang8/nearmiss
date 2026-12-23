import { scene } from "./scenes.js";
import { findApi, Session } from "./scorm.js";

export const PASS = 75;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n = (x) => x.toLocaleString("en");
const order = (seed) => [[0, 1, 2], [1, 0, 2], [1, 2, 0], [2, 0, 1]][seed % 4];

/** Runs a course inside `root`. The same code runs in the preview and in the downloaded package. */
export function run(root, course, session) {
  const last = course.slides.length + 1, state = { slide: 0, picks: {}, ...session.open() };
  state.slide = Math.min(Math.max(0, +state.slide || 0), last);
  const go = (to) => { state.slide = to; session.save(state); draw(true); };
  const score = () => Math.round((course.slides.filter((s) => state.picks[s.key] === 0).length / course.slides.length) * 100);
  function draw(focus) {
    const i = state.slide, s = course.slides[i - 1];
    root.innerHTML = `<div class="c-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${last}" aria-valuenow="${i}" aria-label="Progress"><i style="width:${(i / last) * 100}%"></i></div>` + (i === 0 ? `<div class="c-in"><h2 tabindex="-1">Four ways people get hurt in ${esc(course.industry.toLowerCase())}</h2><p>In 2024, US employers in this industry reported ${n(course.cases)} injuries. Most fall into a few patterns, and each has a simple fix. This takes about five minutes.</p><div class="c-row">${course.slides.map((x) => `<figure>${scene(x.key, 0)}<figcaption>${esc(x.short)}</figcaption></figure>`).join("")}</div><button class="c-go">Start</button></div>`
      : i === last ? end() : `<div class="c-in"><h2 tabindex="-1">${esc(s.name)}</h2><p>${n(s.cases)} injuries, about ${Math.max(1, Math.round(s.share * 100))} in every 100 reported.</p><div class="c-pair"><figure class="no">${scene(s.key, 0)}<figcaption>${esc(s.wrong)}</figcaption></figure><figure class="yes">${scene(s.key, 1)}<figcaption>${esc(s.right)}</figcaption></figure></div><ol>${s.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol><fieldset><legend>${esc(s.ask)}</legend>${order(i).map((k) => `<button class="c-pick" data-k="${k}">${esc(s.options[k])}</button>`).join("")}</fieldset><p class="c-why" role="status"></p><button class="c-go" hidden>${i === last - 1 ? "See your result" : "Next"}</button></div>`);
    if (focus) root.querySelector("h2")?.focus({ preventScroll: true });
    root.scrollTop = 0;
    const next = root.querySelector(".c-go"), mark = () => {
      const pick = state.picks[s.key];
      root.querySelectorAll(".c-pick").forEach((b) => { b.disabled = true; if (+b.dataset.k === 0) b.classList.add("good"); else if (+b.dataset.k === pick) b.classList.add("bad"); });
      root.querySelector(".c-why").innerHTML = `<b>${pick === 0 ? "Right." : "Not quite."}</b> ${esc(s.why)}`; next.hidden = false;
    };
    if (s && state.picks[s.key] !== undefined) mark();
    root.querySelectorAll(".c-pick").forEach((b) => (b.onclick = () => { state.picks[s.key] = +b.dataset.k; session.answer(s.key, +b.dataset.k, b.dataset.k === "0"); session.save(state); mark(); next.focus(); }));
    if (next) next.onclick = () => { if (i === last) { state.picks = {}; return go(0); } if (i === last - 1) session.finish(score(), PASS); go(i + 1); };
  }
  const end = () => { const got = score(); return `<div class="c-in"><h2 tabindex="-1">${got >= PASS ? "You passed" : "Have another go"} with ${got}%</h2><p>${got >= PASS ? "Pick one thing from today and do it on your next shift." : `You need ${PASS}%. Look again at the pictures, then retry the questions.`}</p><div class="c-row">${course.slides.map((x) => `<figure class="${state.picks[x.key] === 0 ? "yes" : "no"}">${scene(x.key, 1)}<figcaption>${esc(x.short)}</figcaption></figure>`).join("")}</div><button class="c-go">Start again</button></div>`; };
  draw();
  return { state, close: () => session.close() };
}
export function start() {
  const session = new Session(findApi(window));
  const app = run(document.getElementById("course"), window.COURSE, session);
  addEventListener("pagehide", () => app.close());
}

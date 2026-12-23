// Safety-card drawings. Everyone is the same neutral blue on purpose. Each scene has two poses, and `t` slides between them: 0 is how people get hurt, 1 is the safer way.
// A pose lists joints as x, y: head, neck, hip, left elbow, left hand, right elbow, right hand, left knee, left foot, right knee, right foot.
const mix = (a, b, t) => a + (b - a) * t;
const blend = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const J = ["head", "neck", "hip", "le", "lh", "re", "rh", "lk", "lf", "rk", "rf"];
const at = (p, j) => { const i = J.indexOf(j) * 2; return [p[i], p[i + 1]]; };
const seg = (a, b, c) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}${c ? `L${c[0].toFixed(1)} ${c[1].toFixed(1)}` : ""}`;

function person(p, { vest = "#ff8a1f", skin = "#5d7a92", legs = "#29527a", hat = true } = {}) {
  const g = (j) => at(p, j), [hx, hy] = g("head"), n = g("neck"), h = g("hip"), dx = h[0] - n[0], dy = h[1] - n[1], sh = [n[0] + dx * 0.1, n[1] + dy * 0.1];
  const band = (k) => { const l = Math.hypot(dx, dy) || 1, c = [n[0] + dx * k, n[1] + dy * k], w = 9.5; return `M${(c[0] - (dy / l) * w).toFixed(1)} ${(c[1] + (dx / l) * w).toFixed(1)}L${(c[0] + (dy / l) * w).toFixed(1)} ${(c[1] - (dx / l) * w).toFixed(1)}`; };
  const tilt = (Math.atan2(n[1] - hy, n[0] - hx) * 180) / Math.PI - 90;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${seg(h, g("rk"), g("rf"))}" stroke="#1f4164" stroke-width="13"/><path d="${seg(sh, g("re"), g("rh"))}" stroke="${skin}" stroke-width="9" opacity=".85"/>
  <path d="${seg(h, g("lk"), g("lf"))}" stroke="${legs}" stroke-width="13"/><path d="${seg(n, h)}" stroke="${vest}" stroke-width="21"/><path d="${band(0.45)}${band(0.8)}" stroke="#fff6d8" stroke-width="3.4" stroke-linecap="butt"/>
  <path d="${seg(sh, g("le"), g("lh"))}" stroke="${skin}" stroke-width="9"/></g><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="10.5" fill="${skin}"/>${hat ? `<path transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)}) rotate(${tilt.toFixed(0)})" d="M-13-2.500H14.500V-5.500H11A11 11 0 0 0-11-5.500H-13Z" fill="#ffd02e"/>` : ""}`;
}
const floor = `<rect x="0" y="148" width="240" height="22" fill="#b9cddb"/>`;
const fade = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

export const SCENES = {
  lifting(t) {
    const p = blend([91, 78, 88, 92, 60, 88, 108, 108, 116, 124, 104, 106, 112, 122, 64, 118, 62, 147, 58, 118, 54, 147], [84, 50, 84, 66, 76, 104, 98, 82, 116, 88, 100, 86, 114, 92, 98, 118, 88, 147, 70, 124, 62, 147], t);
    const x = mix(114, 104, t), y = mix(120, 74, t);
    return floor + `<rect x="168" y="70" width="52" height="78" fill="#8fb0c6"/><path d="M168 96H220M168 122H220" stroke="#6f93ab" stroke-width="3"/>` + person(p) + `<g transform="translate(${x} ${y})"><rect width="34" height="28" fill="#d9a45b"/><path d="M12 0H22V28H12Z" fill="#c08a42"/></g><path d="${seg(at(p, "le"), at(p, "lh"))}" stroke="#5d7a92" stroke-width="9" stroke-linecap="round"/>`;
  },
  slip(t) {
    const p = blend([74, 74, 80, 88, 100, 112, 62, 100, 50, 80, 96, 84, 112, 66, 126, 106, 152, 98, 118, 128, 146, 140], [96, 48, 96, 64, 96, 104, 112, 82, 132, 90, 88, 84, 104, 98, 100, 124, 102, 147, 90, 124, 86, 147], t);
    const w = mix(46, 10, t);
    return floor + `<ellipse cx="156" cy="152" rx="${w}" ry="${w / 7}" fill="#5bb4e5"/>` + (t > 0.05 ? `<path d="M${at(p, "lh")} L${mix(140, 158, t)} 146" stroke="#8a6b45" stroke-width="4" opacity="${fade(t, 0.3, 0.8)}"/><path d="M148 142h22l4 9h-30z" fill="#e8eef2" opacity="${fade(t, 0.3, 0.8)}"/>` : "") + `<g opacity="${fade(t, 0.4, 1)}"><path d="M200 108l16 40h-32z" fill="#ffd02e"/><path d="M200 122v12M200 139v2" stroke="#16324f" stroke-width="4" stroke-linecap="round"/></g>` + person(p, { hat: false });
  },
  contact(t) {
    const p = blend([88, 56, 88, 72, 76, 110, 108, 88, 138, 98, 100, 92, 122, 100, 84, 128, 82, 147, 70, 128, 66, 147], [76, 48, 76, 64, 74, 106, 92, 74, 112, 60, 66, 84, 62, 104, 82, 126, 84, 147, 68, 126, 66, 147], t);
    const teeth = Array.from({ length: 10 }, (_, i) => `<rect x="-4" y="-31" width="8" height="10" transform="rotate(${i * 36 + (1 - t) * 40})"/>`).join("");
    return floor + `<rect x="132" y="104" width="96" height="44" fill="#6f93ab"/><rect x="118" y="96" width="118" height="10" rx="5" fill="#46687f"/><g transform="translate(164 88)" fill="#46687f"><circle r="25"/>${teeth}<circle r="9" fill="#e3edf4"/></g>
    <g opacity="${1 - fade(t, 0, 0.5)}" stroke="#e23b32" stroke-width="4" fill="none" stroke-linecap="round"><path d="M136 62A38 38 0 0 1 176 50"/><path d="M178 42l1 9-9 3"/></g><g opacity="${fade(t, 0.4, 1)}"><rect x="112" y="34" width="26" height="36" rx="3" fill="#fff" stroke="#46687f" stroke-width="3"/><path d="M125 62V46" stroke="#46687f" stroke-width="6"/><path d="M118 66v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#e23b32" stroke-width="3.500"/><rect x="115" y="65" width="20" height="15" rx="2" fill="#e23b32"/></g>` + person(p);
  },
  height(t) {
    const foot = mix(118, 92, t), slope = [foot, 148, 158, 26], on = (k, d = 0) => [mix(slope[0], slope[2], k) + d, mix(slope[1], slope[3], k)];
    const a = on(0.3), b = on(0.44), hip = on(0.56, mix(-26, -9, t)), neck = on(0.86, mix(-50, -12, t)), head = [neck[0] - mix(8, -1, t), neck[1] - 15], hand = t > 0.5 ? on(0.98) : [neck[0] - 40, neck[1] - 6], h2 = on(0.74), h1 = [mix(neck[0] - 40, on(0.98)[0], t), mix(neck[1] - 6, on(0.98)[1], t)];
    const p = [...head, ...neck, ...hip, mix(neck[0] - 20, neck[0] + 12, t), neck[1] + mix(2, 10, t), ...h1, neck[0] + 14, neck[1] + 20, ...h2, ...on(0.42, -14), ...a, ...on(0.55, -6), ...b];
    const rungs = Array.from({ length: 9 }, (_, i) => { const c = on(i / 9 + 0.05); return `M${c[0] - 5} ${c[1] - 2}L${c[0] + 9} ${c[1] + 3}`; }).join("");
    return floor + `<rect x="162" y="18" width="78" height="130" fill="#d5e2ea"/><rect x="180" y="40" width="26" height="32" fill="#8fb0c6"/><path d="M${slope[0] - 5} 148L${slope[2] - 5} ${slope[3]}M${slope[0] + 9} 150L${slope[2] + 9} ${slope[3] + 2}${rungs}" stroke="#8a6b45" stroke-width="4" stroke-linecap="round"/><g opacity="${1 - fade(t, 0, 0.5)}"><rect x="${h1[0] - 16}" y="${h1[1] - 14}" width="14" height="14" fill="#5bb4e5"/></g><path d="M${foot} 158H158" stroke="#e23b32" stroke-width="2.500" opacity="${fade(t, 0.6, 1)}"/>` + person(p);
  },
  vehicle(t) {
    const x = mix(0, 26, t), p = blend([64, 46, 64, 62, 64, 102, 50, 80, 58, 96, 78, 80, 72, 96, 60, 124, 56, 147, 70, 124, 74, 147], [36, 46, 36, 62, 36, 102, 54, 68, 58, 46, 24, 82, 22, 100, 32, 124, 28, 147, 42, 124, 46, 147], t);
    return floor + `<path d="M0 150H64" stroke="#36a269" stroke-width="7" opacity="${fade(t, 0.3, 1)}"/><g transform="translate(${x} 0)"><path d="M116 60h44l10 44h-54z" fill="none" stroke="#46687f" stroke-width="6"/><path d="M94 100h86v34H94z" fill="#ffb300"/><path d="M94 100h22v34H94z" fill="#e09400"/><path d="M186 40V142M186 138h34" stroke="#46687f" stroke-width="7"/><rect x="192" y="96" width="30" height="38" fill="#d9a45b"/><circle cx="112" cy="138" r="12" fill="#16324f"/><circle cx="166" cy="138" r="12" fill="#16324f"/><circle cx="140" cy="76" r="9" fill="#5d7a92"/><path d="M140 86v18" stroke="#29527a" stroke-width="15"/></g><g opacity="${1 - fade(t, 0, 0.5)}" stroke="#e23b32" stroke-width="5" fill="none" stroke-linecap="round"><path d="M114 84H84M92 76l-9 8 9 8"/></g>` + person(p);
  },
  exposure(t) {
    const p = blend([98, 66, 94, 80, 82, 112, 110, 98, 118, 114, 82, 98, 88, 116, 92, 128, 86, 147, 76, 130, 68, 147], [78, 58, 78, 74, 74, 112, 96, 86, 92, 66, 62, 92, 66, 110, 100, 114, 100, 147, 94, 116, 90, 147], t);
    return `<rect width="240" height="170" fill="#ffe9b8" opacity="${0.75 - t * 0.55}"/>` + floor + `<g transform="translate(198 34)" fill="#ffb300"><circle r="17"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-2.500" y="-30" width="5" height="9" rx="2" transform="rotate(${i * 45})"/>`).join("")}</g><g opacity="${fade(t, 0.2, 0.9)}"><path d="M20 44Q80 4 140 44Z" fill="#2b7fc0"/><path d="M134 44V148" stroke="#46687f" stroke-width="5"/><rect x="56" y="118" width="36" height="30" fill="#8fb0c6"/></g><g fill="#5bb4e5" opacity="${1 - fade(t, 0, 0.5)}"><path d="M116 58q5 8 0 11q-5-3 0-11M84 46q5 8 0 11q-5-3 0-11M122 78q5 8 0 11q-5-3 0-11"/></g>` + person(p) + `<path transform="translate(${at(p, "lh")})" d="M-5-13h12l-2 16h-8z" fill="#fff" stroke="#2b7fc0" stroke-width="2.500" opacity="${fade(t, 0.4, 0.9)}"/>`;
  },
  people(t) {
    const p = blend([54, 56, 54, 72, 50, 110, 68, 84, 60, 66, 40, 86, 44, 70, 54, 128, 56, 147, 42, 128, 38, 147], [62, 46, 62, 62, 62, 104, 80, 82, 94, 74, 48, 82, 76, 88, 66, 126, 70, 147, 56, 126, 52, 147], t);
    const q = blend([98, 46, 100, 62, 112, 104, 86, 60, 72, 48, 92, 80, 78, 78, 104, 126, 92, 147, 122, 126, 128, 147], [172, 48, 172, 64, 172, 106, 162, 86, 158, 104, 184, 86, 186, 104, 168, 128, 166, 147, 178, 128, 182, 147], t);
    return floor + `<rect x="4" y="34" width="${mix(18, 34, t)}" height="114" fill="${t > 0.5 ? "#36a269" : "#8fb0c6"}"/><g opacity="${fade(t, 0.5, 1)}"><path d="M44 24H8M16 16L7 24l9 8" stroke="#36a269" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M92 158H150" stroke="#36a269" stroke-width="4" stroke-dasharray="7 7"/></g><g opacity="${1 - fade(t, 0, 0.5)}" stroke="#e23b32" stroke-width="4" stroke-linecap="round"><path d="M112 26l5-11M124 34l11-6M98 24l-2-11"/></g>` + person(q, { vest: "#8b7bb8", legs: "#4a4466", hat: false }) + person(p, { hat: false });
  },
  needles(t) {
    const x = mix(128, 150, t), y = mix(76, 62, t), turn = mix(0, 90, t);
    const arm = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    return `<rect y="128" width="240" height="42" fill="#b9cddb"/><g opacity="${mix(0.25, 1, t)}"><path d="M126 92h52l-6 62h-40z" fill="#e23b32"/><rect x="122" y="84" width="60" height="11" rx="3" fill="#b32a22"/><path d="M152 106l9 16h-18z" fill="#fff"/></g>` + arm(`M-10 ${mix(120, 96, t)}L${mix(52, 70, t)} ${mix(92, 60, t)}L${x - mix(40, 22, t)} ${y - 4 * t}`, "#7fc6d6") + `<circle cx="${x - mix(32, 13, t)}" cy="${y - 4 * t}" r="14" fill="#7fc6d6"/><g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-30" y="-6" width="44" height="12" rx="2" fill="#fff" stroke="#16324f" stroke-width="2"/><path d="M14 0H40" stroke="#16324f" stroke-width="2.500"/><path d="M-30 0h-11M-41-7V7" stroke="#16324f" stroke-width="3"/></g><g opacity="${1 - fade(t, 0.1, 0.6)}">` + arm("M250 116L206 92L184 80", "#7fc6d6") + `<rect x="160" y="71" width="22" height="10" rx="4" fill="#ffb300"/><path d="M168 58l5-13M180 60l10-9M157 56l-5-11" stroke="#e23b32" stroke-width="4" stroke-linecap="round"/></g>`;
  },
};
export const scene = (name, t) => `<svg viewBox="0 0 240 170" role="img" aria-label="${t < 0.5 ? "How it goes wrong" : "The safer way"}"><rect width="240" height="170" fill="#e3edf4"/>${SCENES[name](t)}</svg>`;

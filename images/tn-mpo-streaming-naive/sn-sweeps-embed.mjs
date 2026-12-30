// html-embed animation of the two sweeps of the streaming naive method on 4 sites.
// Two registered custom properties hold the step number: --k drives what is being
// said (caption, focus frame, sweep tabs) and --t the network itself. --t follows
// --k after a pause, so a step is first announced on its operands and then done.
// Each element carries the steps [--a, --b] in which it exists, and its opacity is
// computed from --k or --t. Autoplay animates both; the step radios set them.
// Lines are an SVG stretched horizontally (non-scaling strokes); boxes are HTML
// placed in %, so the MathML labels keep their size on narrow screens.
// usage: node images/tn-mpo-streaming-naive/sn-sweeps-embed.mjs > images/tn-mpo-streaming-naive/sn-sweeps.embed.html
import temml from "temml";

const m = (tex) => temml.renderToString(tex);

const L = 4;
// Steps: 0 start, 2s-1 contract site s, 2s QR of site s, then the way back.
const FORWARD_END = 2 * L - 1;
const BACK_END = 4 * L - 3;
const LAST = BACK_END + 1; // finished state, no operation
const usStep = (s) => 4 * L - 2 - 2 * s; // SVD whose U S sits on bond s

const WIDTH = 400; // SVG units, stretched to the container
const EDGE = 32; // center of the first and last box; leaves room for the box on phones
const x = (s) => +(EDGE + ((s - 1) * (WIDTH - 2 * EDGE)) / (L - 1)).toFixed(1);
const mid = (s) => (x(s) + x(s + 1)) / 2; // middle of bond s
const [TOP, YW, YC, YA] = [4, 58, 98, 138];
const HEIGHT = 184;
const pos = (cx) => `${+((100 * cx) / WIDTH).toFixed(2)}%`;

const span = (a, b) => `style="--a:${a};--b:${b}"`;
const lines = [];
const boxes = [];
const focus = [];
const captions = [];
const line = (x1, y1, x2, y2, a, b, cls = "") =>
  lines.push(
    `<path ${cls ? `class="${cls}" ` : ""}d="M${x1} ${y1}L${x2} ${y2}" ${span(a, b)}/>`,
  );
const box = (cx, cy, tex, a, b, cls = "") =>
  boxes.push(
    `<div class="b ${cls}" style="left:${pos(cx)};top:${cy}px;--a:${a};--b:${b}">${m(tex)}</div>`,
  );
// One step: a frame from x1 to x2 around operands and result, its label, a caption.
const isSite = (cx) => [...Array(L).keys()].some((i) => x(i + 1) === cx);
const margin = (cx) => (isSite(cx) ? 25 : 18); // boxes on bonds are narrower
const step = (k, x1, x2, op, title, detail) => {
  focus.push(
    `<div class="f" style="left:calc(${pos(x1)} - ${margin(x1)}px);right:calc(${pos(WIDTH - x2)} - ${margin(x2)}px);--a:${k};--b:${k}"><b>${op}</b></div>`,
  );
  captions[k] = [title, detail];
};

const chi = m("D'_\\text{MPS}");
for (let s = 1; s <= L; s++) {
  const [W, A, C, Q, M] = ["W", "A", "C", "Q", "M"].map((t) => `${t}^{[${s}]}`);
  const raw = 2 * s - 2; // last step in which W and A of site s are untouched
  line(x(s), TOP, x(s), YA, 0, raw);
  line(x(s), TOP, x(s), YC, raw + 1, LAST);
  box(x(s), YW, W, 0, raw);
  box(x(s), YA, A, 0, raw);
  box(x(s), YC, C, raw + 1, raw + 1, "c");
  step(
    raw + 1,
    s === 1 ? x(s) : mid(s - 1),
    x(s),
    "縮約",
    `サイト${s}の積を作る`,
    s === 1
      ? `${m(W)} と ${m(A)} を縮約して ${m(C)} にする`
      : `持ち越した ${m(`R_${s - 1}`)} も縮約して ${m(C)} にする`,
  );
  if (s < L) {
    const us = usStep(s);
    box(x(s), YC, Q, 2 * s, us);
    box(mid(s), YC, `R_${s}`, 2 * s, 2 * s, "c n");
    box(mid(s), YC, "US", us, us, "c n");
    if (s > 1) box(x(s), YC, C, us + 1, us + 1, "c");
    step(
      2 * s,
      x(s),
      mid(s),
      "QR",
      `サイト${s}をQR分解する`,
      `${m(Q)} を残し、${m(`R_${s}`)} を右へ持ち越す`,
    );
    step(
      us,
      mid(s),
      x(s + 1),
      "SVD",
      `サイト${s + 1}をSVDで切り捨てる`,
      `特異値を ${chi} 個まで残し、${m("US")} を左へ渡す`,
    );
    step(
      us + 1,
      x(s),
      mid(s),
      "縮約",
      `サイト${s}に ${m("US")} を掛ける`,
      s === 1 ? "直交中心が左端に着く" : `直交中心がサイト${s}に移る`,
    );

    line(x(s), YW, x(s + 1), YW, 0, raw);
    line(x(s), YA, x(s + 1), YA, 0, raw);
    line(x(s), YC, x(s + 1), YW, raw + 1, raw + 1);
    line(x(s), YC, x(s + 1), YA, raw + 1, raw + 1);
    line(x(s), YC, mid(s), YC, 2 * s, us, "fat");
    line(mid(s), YC, x(s + 1), YW, 2 * s, 2 * s);
    line(mid(s), YC, x(s + 1), YA, 2 * s, 2 * s);
    line(mid(s), YC, x(s + 1), YC, 2 * s + 1, us - 1, "fat");
    line(mid(s), YC, x(s + 1), YC, us, LAST);
    line(x(s), YC, mid(s), YC, us + 1, LAST);
  }
  box(x(s), YC, M, s === 1 ? BACK_END : usStep(s - 1), LAST, "d");
}
captions[0] = ["はじめの状態", "MPOとMPSがあるだけで、積はまだ作っていない"];
captions[LAST] = ["完成", `すべてのボンドが ${chi} 以下になった`];

const steps = [...captions.keys()];
const radio = (id, label, checked = "") =>
  `<input class="sr" type="radio" name="sn" id="${id}" aria-label="${label}"${checked}>`;
const hits = steps
  .map(
    (i) =>
      `<div class="h" style="--i:${i}"><label for="p${Math.max(i - 1, 0)}"></label><label class="pause" for="p${i}"></label><label for="p${Math.min(i + 1, LAST)}"></label></div>`,
  )
  .join("\n");
const tab = (text, a, b) =>
  `<div>${text}<span aria-hidden="true" ${span(a, b)}>${text}</span></div>`;

// Autoplay timing in seconds, per step.
const START = 2; // hold of the initial state
const STEP = 3.2;
const ANNOUNCE = 0.25; // caption and focus frame fade in
const ACT = 1.1; // the network starts to change
const DONE = 1.7; // the network has changed; hold until STEP
const TOTAL = START + STEP * LAST + 2;
const pct = (sec) => `${+((100 * sec) / TOTAL).toFixed(2)}%`;
const keyframes = (name, prop, from, to) =>
  `@keyframes ${name}{0%{${prop}:0}${steps
    .slice(1)
    .map((i) => {
      const at = START + STEP * (i - 1);
      return `${pct(at + from)}{${prop}:${i - 1}}${pct(at + to)}{${prop}:${i}}`;
    })
    .join("")}100%{${prop}:${LAST}}}`;

const html = `<div class="sn">
${radio("auto", "自動再生", " checked")}${steps.map((i) => radio(`p${i}`, `手順 ${i} / ${LAST}`)).join("")}
<div class="st">
<div class="tabs">${tab("行き（近似なし）→", 1, FORWARD_END)}${tab("←帰り（切り捨て）", FORWARD_END + 1, BACK_END)}</div>
<div class="net" role="img" aria-label="4サイトのテンソルネットワーク図。行きは左から右へ、WとAを縮約しQR分解して太いボンドで繋がったQを残す。帰りは右から左へ、SVDで切り捨てて細いボンドで繋がったMにする。">
<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
${lines.join("\n")}
</svg>
${boxes.join("\n")}
${focus.join("\n")}
</div>
<div class="cap">
${captions.map(([t, d], i) => `<p ${span(i, i)}><b>${t}</b>${d}</p>`).join("\n")}
</div>
<div class="nav"><span>◀ 前へ</span><span><i class="on">停止</i><i class="off">▶ 自動再生</i></span><span>次へ ▶</span>
${hits}
<label class="play" for="auto"></label></div>
<div class="leg"><span><u class="fat"></u>最大 ${m("D_\\text{MPS} D_\\text{MPO}")} のボンド</span><span><u></u>元の ${m("W, A")} のボンド、または切り捨て後のボンド</span></div>
</div>
</div>
<style>
@property --t{syntax:"<number>";inherits:true;initial-value:0}
@property --k{syntax:"<number>";inherits:true;initial-value:0}
:root{--fg:#1f2328;--bg:#fff;--c:#d5f0ef;--d:#ffe3cc;--sub:#59636e;--hi:#0969da;--on:#fff}
[data-theme="dark"]{--fg:#e6edf3;--bg:#0d1117;--c:#124a4b;--d:#6b3a12;--sub:#9198a1;--hi:#58a6ff;--on:#0d1117}
.sn{position:relative;background:var(--bg);color:var(--fg);font:14px/1.6 sans-serif;padding:10px 8px;overflow:hidden}
.sr{position:absolute;opacity:0;pointer-events:none}
.st{--t:0;--k:0;max-width:600px;margin:auto;transition:--k .25s linear,--t .6s linear .7s}
#auto:checked~.st{animation:snk ${TOTAL}s linear infinite,snt ${TOTAL}s linear infinite}
${steps.map((i) => `#p${i}:checked~.st{--t:${i};--k:${i}}`).join("")}
${keyframes("snk", "--k", 0, ANNOUNCE)}
${keyframes("snt", "--t", ACT, DONE)}
.tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:400px;margin:0 auto 10px;text-align:center;font-weight:bold}
.tabs div{position:relative;border:1.5px solid var(--sub);border-radius:16px;padding:3px 0;color:var(--sub)}
.tabs span{position:absolute;inset:-1.5px;border:1.5px solid var(--hi);border-radius:16px;padding:3px 0;background:var(--hi);color:var(--on)}
.net{position:relative;height:${HEIGHT}px}
svg{position:absolute;inset:0;width:100%;height:100%}
path{stroke:var(--fg);stroke-width:1.5px;fill:none;vector-effect:non-scaling-stroke}
path.fat{stroke-width:6px}
path,.b{opacity:clamp(0,min(var(--t) - var(--a) + 1,var(--b) + 1 - var(--t)),1)}
.f,.cap p,.tabs span{opacity:clamp(0,min(var(--k) - var(--a) + 1,var(--b) + 1 - var(--k)),1)}
.b{position:absolute;transform:translate(-50%,-50%);box-sizing:border-box;min-width:42px;height:32px;padding:0 4px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--fg);background:var(--bg)}
.b.n{min-width:30px;padding:0 2px}
.b.c{background:var(--c)}
.b.d{background:var(--d)}
.f{position:absolute;top:36px;height:124px;box-sizing:border-box;border:2px dashed var(--hi);border-radius:6px}
.f b{position:absolute;left:50%;top:100%;transform:translate(-50%,-2px);padding:0 10px;border-radius:0 0 6px 6px;background:var(--hi);color:var(--on);white-space:nowrap}
math{font-size:16px}
.cap{position:relative;height:74px;margin-top:8px}
.cap p{position:absolute;inset:0;margin:0;text-align:center}
.cap b{display:block;font-size:18px;line-height:1.5}
.cap b math{font-size:19px}
.nav{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:360px;margin:6px auto;overflow:hidden}
.nav span{border:1px solid var(--sub);border-radius:4px;padding:5px 0;text-align:center}
.nav i{font-style:normal}
.h{position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;transform:translateX(calc(max(0,max(var(--i) - var(--k),var(--k) - var(--i)) - .5)*99999px))}
.nav label{cursor:pointer}
.play{position:absolute;left:34%;width:32%;top:0;bottom:0}
.off,#auto:checked~.st .play{display:none}
.sr:not(#auto):checked~.st .on{display:none}
.sr:not(#auto):checked~.st .off{display:inline}
.sr:focus-visible~.st .nav{outline:2px solid var(--hi);outline-offset:2px}
.leg{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 20px;color:var(--sub);font-size:13px}
.leg math{font-size:14px}
.leg u{display:inline-block;width:24px;height:1.5px;margin-right:6px;vertical-align:middle;background:var(--fg)}
.leg u.fat{height:6px}
@media (prefers-reduced-motion:reduce){
#auto:checked~.st{animation:none}
.st{transition:none}
.nav>span:nth-child(2),.pause{visibility:hidden}
.play{display:none}
}
</style>`;
process.stdout.write(html);

---
title: "KAK分解入門"
emoji: "🦀"
type: "tech" # tech: 技術記事/ idea: アイデア
topics: ["量子コンピュータ"]
published: false
register: joutai
---

<!-- textlint-disable ja-technical-writing/no-mix-dearu-desumasu -->

:::message
この記事は [量子コンピューター Advent Calendar 2026](https://qiita.com/advent-calendar/2026/quantum) n日目の記事です。

<!-- textlint-enable ja-technical-writing/no-mix-dearu-desumasu -->

:::

## はじめに

任意の$n$量子ビットユニタリゲートは、1量子ビットゲートとCNOTの組み合わせで表せる[^barenco1995]が、表現に必要なCNOT数については一般には知られていない。2量子ビットゲートでは、必要なCNOT数は3以下であることが示されている[^vatan2004]。

**KAK（Weyl）分解**は、2量子ビットゲートから局所演算を切り出し、残る非局所部分を3つのパラメータで表す。KAK分解を用いると2量子ビットゲートを同値類に分割でき、対応する同値類から必要なCNOT数がわかる。

本記事ではKAK分解を解説し、CNOT最適性について述べた後、KAK分解のアルゴリズムと実装方法について解説する。

[^barenco1995]: A. Barenco et al., "Elementary gates for quantum computation", [Phys. Rev. A **52**, 3457 (1995)](https://doi.org/10.1103/PhysRevA.52.3457), [arXiv:quant-ph/9503016](https://arxiv.org/abs/quant-ph/9503016).

[^vatan2004]: F. Vatan and C. Williams, "Optimal quantum circuits for general two-qubit gates", [Phys. Rev. A **69**, 032315 (2004)](https://doi.org/10.1103/PhysRevA.69.032315), [arXiv:quant-ph/0308006](https://arxiv.org/abs/quant-ph/0308006).

## KAK（Weyl）分解

### 定義

任意の2量子ビットユニタリゲート$U \in SU(4)$は以下のように分解できる:

$$
U = \mathrm{e}^{\mathrm{i}\phi}\,K_1 K_2\,\exp\!\left(\mathrm{i}\,\sum_{\alpha=x,y,z}c_\alpha\,\sigma_{1\alpha}\sigma_{2\alpha}\right)K'_1 K'_2.
$$

図で書くと以下のようになる。

```html-embed
<div class="kak" role="img" aria-label="KAK分解の回路図: 大域位相 e^{iφ} を除いて、量子ビット1と2にそれぞれ1量子ビットゲート K'1, K'2 を作用させ、次に2量子ビットにまたがる exp(i Σ c_α σ1α σ2α)、最後に K1, K2 を作用させる">
<div class="pre"><math><mrow><mi>U</mi><mspace width="0.2778em"></mspace><mo>=</mo><mspace width="0.2778em"></mspace></mrow><mrow><msup><mrow><mi mathvariant="normal">e</mi></mrow><mrow><mrow><mi mathvariant="normal">i</mi></mrow><mi>ϕ</mi></mrow></msup><mspace width="0.2778em"></mspace><mo>⋅</mo></mrow></math></div>
<div class="grid">
<div class="lab r1"><math><mn>1</mn></math></div><div class="lab r2"><math><mn>2</mn></math></div>
<div class="wire r1"></div><div class="wire r2"></div>
<div class="g r1 c3"><math><msubsup><mi>K</mi><mn>1</mn><mo lspace="0em" rspace="0em" class="tml-prime">′</mo></msubsup></math></div><div class="g r2 c3"><math><msubsup><mi>K</mi><mn>2</mn><mo lspace="0em" rspace="0em" class="tml-prime">′</mo></msubsup></math></div>
<div class="g big"><math><mrow><mrow><mi>exp</mi><mo>⁡</mo></mrow><mo fence="true" symmetric="true" minsize="1.2em" maxsize="1.2em">(</mo><mrow><mi mathvariant="normal">i</mi></mrow><msub><mo>∑</mo><mi>α</mi></msub><msub><mi>c</mi><mi>α</mi></msub><msub><mi>σ</mi><mrow><mn>1</mn><mi>α</mi></mrow></msub><msub><mi>σ</mi><mrow><mn>2</mn><mi>α</mi></mrow></msub><mo fence="true" symmetric="true" minsize="1.2em" maxsize="1.2em">)</mo></mrow></math></div>
<div class="g r1 c7"><math><msub><mi>K</mi><mn>1</mn></msub></math></div><div class="g r2 c7"><math><msub><mi>K</mi><mn>2</mn></msub></math></div>
</div>
</div>
<style>
:root{--fg:#1f2328;--bg:#ffffff}
[data-theme="dark"]{--fg:#e6edf3;--bg:#0d1117}
.kak{background:var(--bg);color:var(--fg);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 12px;padding:12px 8px}
math{font-size:18px}
.grid{display:grid;grid-template-columns:auto minmax(10px,28px) auto minmax(10px,40px) auto minmax(10px,40px) auto minmax(10px,28px);grid-template-rows:56px 56px;align-items:center}
.r1{grid-row:1}.r2{grid-row:2}
.lab{grid-column:1;padding-right:6px}
.wire{grid-column:2/-1;height:0;border-top:2px solid var(--fg)}
.g{position:relative;z-index:1;background:var(--bg);border:2px solid var(--fg);padding:4px 8px;justify-self:center}
.c3{grid-column:3}.c7{grid-column:7}
.big{grid-column:5;grid-row:1/3;align-self:stretch;margin:4px 0;display:flex;align-items:center;padding:0 12px}
</style>
```

ここで

- $K_1, K_2, K'_1, K'_2 \in SU(2)$: 1量子ビットゲート（**局所**演算）。下付き添字$1, 2$はサイト（量子ビット）を、プライムの有無は局所層の出順（$K_i$が左側＝先に書く層、$K'_i$が右側の層）を表す
- $c_x, c_y, c_z \in \mathbb{R}$: 正準（Weyl）パラメータ（**非局所**演算を特徴づける）
- $\phi \in \mathbb{R}$: グローバル位相
- $\sigma_{i\alpha}$（$i = 1, 2$, $\alpha = x, y, z$）は量子ビット$i$に作用するパウリ演算子（他方には恒等演算）。すなわち$\sigma_{1\alpha} = \sigma_\alpha \otimes I$, $\sigma_{2\alpha} = I \otimes \sigma_\alpha$であり、$\sigma_{1\alpha}\sigma_{2\alpha} = \sigma_\alpha \otimes \sigma_\alpha$は2量子ビットのパウリテンソル積。以降この量子多体系記法を採り、異なるサイトに作用する演算子の積は暗黙のテンソル積とみなす（例: $K_1 K_2 = K_1 \otimes K_2$）。冗長な$\otimes I$表示も避ける

$SU(4)$は15次元リー群で、KAK分解は12パラメータの局所演算と3パラメータの非局所演算に分離する。**3パラメータ$(c_x, c_y, c_z)$が2量子ビットゲートの非局所的性質を完全に特徴づける**ことが本記事のひとつの主題である。

### 局所同値とWeyl chamber

$U, V \in SU(4)$が**局所演算を除いて同値**であるとは、$U(2)$の元$R_1, R_2, S_1, S_2$が存在して

$$
U = (R_1 \otimes R_2)\, V\, (S_1 \otimes S_2)
$$

と書けることである。この関係で互いに同値なゲートの集合を**局所同値類**（local equivalence class）と呼ぶ[^zhang2003]。各同値類を特徴づける正準パラメータ$(c_x, c_y, c_z)$を**クラスベクトル**と呼ぶ。

[^zhang2003]: J. Zhang et al., "Geometric theory of nonlocal two-qubit operations", [Phys. Rev. A **67**, 042313 (2003)](https://doi.org/10.1103/PhysRevA.67.042313), [arXiv:quant-ph/0209120](https://arxiv.org/abs/quant-ph/0209120). III A節。

正準パラメータには冗長性があり、3種類の**クラス保存変換**が存在する:

1. **シフト**: 任意の成分に$\pm \pi/2$を加算。例えば$c_x \to c_x + \pi/2$は

$$
\mathrm{e}^{\mathrm{i}[(c_x + \pi/2)\sigma_{1x}\sigma_{2x} + c_y\sigma_{1y}\sigma_{2y} + c_z\sigma_{1z}\sigma_{2z}]} = \underbrace{\mathrm{i}\,\sigma_{1x}\sigma_{2x}}_{\text{局所的}} \cdot \mathrm{e}^{\mathrm{i}(c_x\sigma_{1x}\sigma_{2x} + c_y\sigma_{1y}\sigma_{2y} + c_z\sigma_{1z}\sigma_{2z})}
$$

のように同値類を保つ。

1. **反転**: 2成分の符号を同時に反転。例えば$(c_x, c_y, c_z) \to (-c_x, -c_y, c_z)$は

$$
\sigma_{1z}\, \mathrm{e}^{\mathrm{i}\,\vec{c}\cdot\vec{\Sigma}}\, \sigma_{1z} = \mathrm{e}^{\mathrm{i}(-c_x, -c_y, c_z)\cdot\vec{\Sigma}}
$$

で実現される。$\vec{\Sigma} = (\sigma_{1x}\sigma_{2x}, \sigma_{1y}\sigma_{2y}, \sigma_{1z}\sigma_{2z})$とした。

1. **交換**: 2成分を入れ替え（Hadamard系のCliffordによる軸交換）。

これらにより、任意のクラスベクトルは以下の**正準領域**（Weyl chamber）に帰着できる:

$$
\frac{\pi}{2} > c_x \ge c_y \ge c_z \ge 0,\qquad c_x + c_y \le \frac{\pi}{2}
$$

これは3次元空間中の**四面体** $OA_1A_2A_3$として視覚化できる。頂点と代表的な点は:

- $O = (0, 0, 0)$: 恒等演算$I$
- $A_1 = (\pi/2, 0, 0)$: 局所演算と同値（$\sigma_{1x}\sigma_{2x}$の半周期）
- $A_2 = (\pi/4, \pi/4, 0)$: iSWAP
- $A_3 = (\pi/4, \pi/4, \pi/4)$: SWAP
- $B = (\pi/4, 0, 0)$: CNOT（辺$OA_1$の中点）
- $(\pi/8, 0, 0)$: $\sqrt{\mathrm{CNOT}}$

```html-embed
<div class="wc"><input class="sr" type="radio" name="v" id="v-obl" checked><input class="sr" type="radio" name="v" id="v-top"><input class="sr" type="radio" name="v" id="v-front"><input class="sr" type="radio" name="h" id="h-all" checked><input class="sr" type="radio" name="h" id="h0"><input class="sr" type="radio" name="h" id="h1"><input class="sr" type="radio" name="h" id="h2"><input class="sr" type="radio" name="h" id="h3"><div class="wrap"><div class="col"><div class="bar"><label for="v-obl">斜めから</label><label for="v-top">真上から（<math><msub><mi>c</mi><mi>z</mi></msub></math>軸方向）</label><label for="v-front">正面から（<math><msub><mi>c</mi><mi>y</mi></msub></math>軸方向）</label></div><div class="scene" role="img" aria-label="Weyl chamber の立体図。c_x を右、c_y を奥、c_z を上にとった座標に四面体 O A1 A2 A3 を描いている。手前の辺 O A1 上に √CNOT (π/8,0,0) と B = CNOT (π/4,0,0) があり、A2 = iSWAP (π/4,π/4,0) は B の真奥の底面上、A3 = SWAP (π/4,π/4,π/4) は A2 の真上にある。底面 c_z = 0 は 2 CNOT、それより上は 3 CNOT の領域。"><div class="zoom"><div class="obj">
<i class="f k2" style="width:259.181px;height:129.591px;clip-path:polygon(0px 0px,259.181px 0px,129.591px 129.591px);transform:matrix3d(1,0,0,0,0,0,-1,0,0,1,0,0,-129.591,32.398,64.795,1)"></i>
<i class="f k3" style="width:259.181px;height:183.269px;clip-path:polygon(0px 0px,259.181px 0px,129.591px 183.269px);transform:matrix3d(1,0,0,0,0,-0.707,-0.707,0,0,0.707,-0.707,0,-129.591,32.398,64.795,1)"></i>
<i class="f k3" style="width:183.269px;height:129.591px;clip-path:polygon(0px 0px,183.269px 0px,183.269px 129.591px);transform:matrix3d(0.707,0,-0.707,0,0,-1,0,0,-0.707,0,-0.707,0,-129.591,32.398,64.795,1)"></i>
<i class="f k3" style="width:183.269px;height:129.591px;clip-path:polygon(0px 0px,183.269px 0px,183.269px 129.591px);transform:matrix3d(-0.707,0,-0.707,0,0,-1,0,0,-0.707,0,0.707,0,129.591,32.398,64.795,1)"></i>
<i class="e" style="width:259.181px;height:2px;transform:matrix3d(1,0,0,0,0,0,1,0,0,-1,0,0,-129.591,32.398,63.795,1)"></i><i class="e" style="width:259.181px;height:2px;transform:matrix3d(1,0,0,0,0,-1,0,0,0,0,-1,0,-129.591,33.398,64.795,1)"></i>
<i class="e" style="width:183.269px;height:2px;transform:matrix3d(0.707,0,-0.707,0,0.707,0,0.707,0,0,-1,0,0,-130.298,32.398,64.088,1)"></i><i class="e" style="width:183.269px;height:2px;transform:matrix3d(0.707,0,-0.707,0,0,-1,0,0,-0.707,0,-0.707,0,-129.591,33.398,64.795,1)"></i>
<i class="e" style="width:224.458px;height:2px;transform:matrix3d(0.577,-0.577,-0.577,0,0.707,0,0.707,0,-0.408,-0.816,0.408,0,-130.298,32.398,64.088,1)"></i><i class="e" style="width:224.458px;height:2px;transform:matrix3d(0.577,-0.577,-0.577,0,-0.408,-0.816,0.408,0,-0.707,0,-0.707,0,-129.182,33.214,64.387,1)"></i>
<i class="e" style="width:183.269px;height:2px;transform:matrix3d(-0.707,0,-0.707,0,0.707,0,-0.707,0,0,-1,0,0,128.884,32.398,65.502,1)"></i><i class="e" style="width:183.269px;height:2px;transform:matrix3d(-0.707,0,-0.707,0,0,-1,0,0,-0.707,0,0.707,0,129.591,33.398,64.795,1)"></i>
<i class="e" style="width:224.458px;height:2px;transform:matrix3d(-0.577,-0.577,-0.577,0,0.707,0,-0.707,0,0.408,-0.816,0.408,0,128.884,32.398,65.502,1)"></i><i class="e" style="width:224.458px;height:2px;transform:matrix3d(-0.577,-0.577,-0.577,0,0.408,-0.816,0.408,0,-0.707,0,0.707,0,129.182,33.214,64.387,1)"></i>
<i class="e" style="width:129.591px;height:2px;transform:matrix3d(0,-1,0,0,0,0,1,0,-1,0,0,0,0,32.398,-65.795,1)"></i><i class="e" style="width:129.591px;height:2px;transform:matrix3d(0,-1,0,0,-1,0,0,0,0,0,-1,0,1,32.398,-64.795,1)"></i>
<i class="ax" style="width:39.6px;height:1.5px;transform:matrix3d(1,0,0,0,0,0,1,0,0,-1,0,0,129.591,32.398,64.045,1)"></i><i class="ax" style="width:39.6px;height:1.5px;transform:matrix3d(1,0,0,0,0,-1,0,0,0,0,-1,0,129.591,33.148,64.795,1)"></i>
<i class="ax" style="width:169.191px;height:1.5px;transform:matrix3d(0,0,-1,0,1,0,0,0,0,-1,0,0,-130.341,32.398,64.795,1)"></i><i class="ax" style="width:169.191px;height:1.5px;transform:matrix3d(0,0,-1,0,0,-1,0,0,-1,0,0,0,-129.591,33.148,64.795,1)"></i>
<i class="ax" style="width:169.191px;height:1.5px;transform:matrix3d(0,-1,0,0,0,0,1,0,-1,0,0,0,-129.591,32.398,64.045,1)"></i><i class="ax" style="width:169.191px;height:1.5px;transform:matrix3d(0,-1,0,0,-1,0,0,0,0,0,-1,0,-128.841,32.398,64.795,1)"></i>
<i class="gd" style="width:129.591px;height:1.5px;transform:matrix3d(0,0,1,0,-1,0,0,0,0,-1,0,0,0.75,32.398,-64.795,1)"></i><i class="gd" style="width:129.591px;height:1.5px;transform:matrix3d(0,0,1,0,0,-1,0,0,1,0,0,0,0,33.148,-64.795,1)"></i>
<div class="pt" style="transform:translate3d(-129.591px,32.398px,64.795px)"><div class="bb"><div class="z"><i class="dot k0"></i><span class="lb l k0"><math><mi>O</mi></math><small>（<math><mi>I</mi></math>）</small></span></div></div></div>
<div class="pt" style="transform:translate3d(129.591px,32.398px,64.795px)"><div class="bb"><div class="z"><i class="dot k0 ho"></i><span class="lb tr k0"><math><msub><mi>A</mi><mn>1</mn></msub></math><small>（<math><mrow><mo>≡</mo><mi>O</mi></mrow></math>）</small></span></div></div></div>
<div class="pt" style="transform:translate3d(-64.795px,32.398px,64.795px)"><div class="bb"><div class="z"><i class="dot k2"></i><span class="lb bl k2"><math><msqrt><mpadded lspace="0"><mi>CNOT</mi></mpadded></msqrt></math></span></div></div></div>
<div class="pt" style="transform:translate3d(0px,32.398px,64.795px)"><div class="bb"><div class="z"><i class="dot k1"></i><span class="lb b k1"><math><mi>B</mi></math><small>（CNOT）</small></span></div></div></div>
<div class="pt" style="transform:translate3d(0px,32.398px,-64.795px)"><div class="bb"><div class="z"><i class="dot k2"></i><span class="lb r k2"><math><msub><mi>A</mi><mn>2</mn></msub></math><small>（iSWAP）</small></span></div></div></div>
<div class="pt" style="transform:translate3d(0px,-97.193px,-64.795px)"><div class="bb"><div class="z"><i class="dot k3"></i><span class="lb t k3"><math><msub><mi>A</mi><mn>3</mn></msub></math><small>（SWAP）</small></span></div></div></div>
<div class="pt" style="transform:translate3d(169.191px,32.398px,64.795px)"><div class="bb"><div class="z"><span class="lb b kx"><math><msub><mi>c</mi><mi>x</mi></msub></math></span></div></div></div>
<div class="pt" style="transform:translate3d(-129.591px,32.398px,-104.395px)"><div class="bb"><div class="z"><span class="lb tl kx ky"><math><msub><mi>c</mi><mi>y</mi></msub></math></span></div></div></div>
<div class="pt" style="transform:translate3d(-129.591px,-136.793px,64.795px)"><div class="bb"><div class="z"><span class="lb tr kx kz"><math><msub><mi>c</mi><mi>z</mi></msub></math></span></div></div></div>
</div></div></div></div><div class="leg"><p class="hint">クリックで対応領域だけ表示</p><label class="row all" for="h-all">すべて表示</label><label class="row" for="h0"><span class="sw s0"></span><b>0 CNOT</b><span class="tx">点<math><mrow><mi>O</mi><mo>=</mo><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mn>0,0,0</mn><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math>：恒等<math><mi>I</mi></math>。<math><mrow><msub><mi>A</mi><mn>1</mn></msub><mo>=</mo><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>π</mi><mi>/</mi><mn>2,0,0</mn><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math>も同じ類</span></label><label class="row" for="h1"><span class="sw s1"></span><b>1 CNOT</b><span class="tx">点<math><mrow><mi>B</mi><mo>=</mo><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>π</mi><mi>/</mi><mn>4,0,0</mn><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math>：CNOT。この1点だけ</span></label><label class="row" for="h2"><span class="sw s2"></span><b>2 CNOT</b><span class="tx">底面<math><mrow><msub><mi>c</mi><mi>z</mi></msub><mo>=</mo><mn>0</mn></mrow></math>（上の点を除く）。<math><mrow><msqrt><mpadded lspace="0"><mi>CNOT</mi></mpadded></msqrt><mo>=</mo><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>π</mi><mi>/</mi><mn>8,0,0</mn><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math>、<math><mrow><msub><mi>A</mi><mn>2</mn></msub><mo>=</mo><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>π</mi><mi>/</mi><mn>4</mn><mo separator="true">,</mo><mi>π</mi><mi>/</mi><mn>4,0</mn><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math>：iSWAP</span></label><label class="row" for="h3"><span class="sw s3"></span><b>3 CNOT</b><span class="tx"><math><mrow><msub><mi>c</mi><mi>z</mi></msub><mo>&gt;</mo><mn>0</mn></mrow></math>の内部と側面。<math><mrow><msub><mi>A</mi><mn>3</mn></msub><mo>=</mo><mrow><mo fence="true" form="prefix" stretchy="false">(</mo><mi>π</mi><mi>/</mi><mn>4</mn><mo separator="true">,</mo><mi>π</mi><mi>/</mi><mn>4</mn><mo separator="true">,</mo><mi>π</mi><mi>/</mi><mn>4</mn><mo fence="true" form="postfix" stretchy="false">)</mo></mrow></mrow></math>：SWAP</span></label></div></div></div>
<style>:root{--fg:#1f2328;--mu:#6e7781;--bg:#ffffff;--hl:#eef2f6;--c0:#2f9e44;--c1:#d6336c;--c2:#1c7ed6;--c3:#e8590c}
[data-theme="dark"]{--fg:#e6edf3;--mu:#8b949e;--bg:#0d1117;--hl:#1f2630;--c0:#69db7c;--c1:#f783ac;--c2:#74c0fc;--c3:#ffa94d}
*{box-sizing:border-box}
.wc{background:var(--bg);color:var(--fg);font:14px/1.45 system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;padding:6px}
.sr{position:absolute;opacity:0;pointer-events:none}
.wrap{display:flex;align-items:center;gap:6px}
.scene{position:relative;flex:0 0 430px;height:330px;perspective:1400px;overflow:hidden}
.zoom{position:absolute;left:52%;top:54%;transform-style:preserve-3d}
.obj{transform-style:preserve-3d;transform:rotateX(-24deg) rotateY(-32deg)}
.obj i,.pt{position:absolute;left:0;top:0;display:block;transform-origin:0 0}
.pt,.bb,.z{transform-style:preserve-3d}
.bb{transform:rotateY(32deg) rotateX(24deg)}
.f{opacity:.22;transition:opacity .3s}
.f.k2{background:var(--c2)}
.f.k3{background:var(--c3);opacity:.07}
.e{background:var(--fg);opacity:.7}
.ax{background:repeating-linear-gradient(90deg,var(--mu) 0 5px,transparent 5px 9px)}
.gd{background:repeating-linear-gradient(90deg,var(--mu) 0 3px,transparent 3px 6px);opacity:.8}
.dot{position:absolute;width:10px;height:10px;border-radius:50%;transform:translate(-50%,-50%) translateZ(2px);transition:opacity .3s}
.dot.k0{background:var(--c0)}.dot.k1{background:var(--c1)}.dot.k2{background:var(--c2)}.dot.k3{background:var(--c3)}
.dot.ho{background:var(--bg);border:2px solid var(--c0)}
.lb{position:absolute;white-space:nowrap;font-size:13px;transition:opacity .3s}
.lb.r{transform:translate(9px,-50%) translateZ(24px)}
.lb.l{transform:translate(calc(-100% - 9px),-50%) translateZ(24px)}
.lb.t{transform:translate(-50%,calc(-100% - 7px)) translateZ(24px)}
.lb.b{transform:translate(-50%,7px) translateZ(24px)}
.lb.tr{transform:translate(7px,calc(-100% - 3px)) translateZ(24px)}
.lb.bl{transform:translate(calc(-100% + 4px),6px) translateZ(24px)}
.lb.tl{transform:translate(calc(-100% - 6px),calc(-100% - 14px)) translateZ(24px)}
.lb.kx{background:var(--bg);padding:0 3px;border-radius:4px}
.lb small{font-size:11.5px;color:var(--mu)}
math{font-size:15px}
.lb small math{font-size:13px}
.leg{flex:1 1 auto;display:flex;flex-direction:column;gap:3px;font-size:12.5px}
.leg math{font-size:13px}
.row{display:grid;grid-template-columns:14px auto;column-gap:6px;padding:4px 6px;border-radius:6px}
.row b{font-weight:600}
.row .tx{grid-column:2;color:var(--fg)}
.sw{width:12px;height:12px;border-radius:3px;align-self:center}
.s0{background:var(--c0)}.s1{background:var(--c1)}.s2{background:var(--c2)}.s3{background:var(--c3)}
.hint{margin:0 0 2px;color:var(--mu);font-size:11.5px}
@media (max-width:640px){
  .wrap{flex-direction:column;align-items:stretch;gap:2px}
  .scene{flex:0 0 auto;width:100%;height:240px}
  .zoom{left:46%;transform:scale(0.66)}
  .z{transform:scale(1.515)}
  .leg{font-size:11.5px;gap:1px}
  .leg math{font-size:12px}
  .row{padding:2px 6px}
}
.bar{display:flex;gap:4px;flex-wrap:wrap;font-size:12.5px;margin:0 0 2px}
.bar label{cursor:pointer;padding:2px 10px;border:1px solid var(--mu);border-radius:999px;color:var(--mu)}
#v-obl:checked~.wrap label[for="v-obl"],#v-top:checked~.wrap label[for="v-top"],#v-front:checked~.wrap label[for="v-front"]{background:var(--hl);color:var(--fg);border-color:var(--fg)}
#v-obl:focus-visible~.wrap label[for="v-obl"],#v-top:focus-visible~.wrap label[for="v-top"],#v-front:focus-visible~.wrap label[for="v-front"]{outline:2px solid var(--c2)}
.obj,.bb{transition:transform .9s ease-in-out}
#v-obl:checked~.wrap .obj{transform:rotateX(-24deg) rotateY(-32deg)}
#v-obl:checked~.wrap .bb{transform:rotateY(32deg) rotateX(24deg)}
#v-top:checked~.wrap .obj{transform:rotateX(-90deg) rotateY(0deg)}
#v-top:checked~.wrap .bb{transform:rotateY(0deg) rotateX(90deg)}
#v-front:checked~.wrap .obj{transform:rotateX(-4deg) rotateY(-6deg)}
#v-front:checked~.wrap .bb{transform:rotateY(6deg) rotateX(4deg)}
#v-top:checked~.wrap .lb.kz,#v-front:checked~.wrap .lb.ky{opacity:0}
.col{display:flex;flex-direction:column;flex:0 0 430px}
.col .scene{flex:none;width:430px}
@media (max-width:640px){.col{flex:0 0 auto}.col .scene{width:100%}}
@media (prefers-reduced-motion:reduce){.obj,.bb{transition:none}}
label.row{cursor:pointer}
label.row.all{display:block;color:var(--mu);padding:2px 6px}
#h-all:checked~.wrap label[for="h-all"],#h0:checked~.wrap label[for="h0"],#h1:checked~.wrap label[for="h1"],#h2:checked~.wrap label[for="h2"],#h3:checked~.wrap label[for="h3"]{background:var(--hl);outline:1px solid var(--mu)}
#h-all:focus-visible~.wrap label[for="h-all"],#h0:focus-visible~.wrap label[for="h0"],#h1:focus-visible~.wrap label[for="h1"],#h2:focus-visible~.wrap label[for="h2"],#h3:focus-visible~.wrap label[for="h3"]{outline:2px solid var(--c2)}
#h0:checked~.wrap .scene :is(.dot,.lb,.f):not(.k0,.kx){opacity:.12}
#h1:checked~.wrap .scene :is(.dot,.lb,.f):not(.k1,.kx){opacity:.12}
#h2:checked~.wrap .scene :is(.dot,.lb,.f):not(.k2,.kx){opacity:.12}
#h3:checked~.wrap .scene :is(.dot,.lb,.f):not(.k3,.kx){opacity:.12}
#h0:checked~.wrap .scene .f.k3,#h1:checked~.wrap .scene .f.k3,#h2:checked~.wrap .scene .f.k3{opacity:.03}
#h2:checked~.wrap .f.k2{opacity:.45}
#h3:checked~.wrap .f.k3{opacity:.28}
@media (max-width:640px){
  .scene{height:225px}
  .hint{margin:0}
  .row{padding:1px 6px}
  label.row.all{padding:1px 6px}
}
</style>
```

図では$c_x$を$\pi/2$まで許すWeyl chamberを使った。以降のCNOT数の判定と正準化には、同じ局所同値類を表す別の規約を使う。

$$
\frac{\pi}{4} \ge c_x \ge c_y \ge |c_z|,\qquad c_x = \frac{\pi}{4}\ \text{なら}\ c_z \ge 0
$$

:::message
積状態からエンタングルメントを生成するには非局所ゲートが必要だが、すべての非局所ゲートがエンタングルメントを生成できるわけではない。例えば、SWAPは非局所ゲートだが、任意の積状態$|a\rangle|b\rangle$を積状態$|b\rangle|a\rangle$へ写す。
:::

### 代表的なゲート

#### CNOT

$$
\mathrm{CNOT} = |0\rangle\langle 0| \otimes I + |1\rangle\langle 1| \otimes \sigma_x
$$

$\mathrm{CNOT}=\exp(\mathrm{i}\pi(I-\sigma_{1z})(I-\sigma_{2x})/4)$を展開すると、局所演算を除いて$\exp(\mathrm{i}(\pi/4)\sigma_{1z}\sigma_{2x})$となる。量子ビット1の軸をHadamardで$z$から$x$に変えると、正準クラスベクトルは

$$
(c_x, c_y, c_z) = \left(\frac{\pi}{4}, 0, 0\right)
$$

Weyl chamberでは辺$OA_1$の中点$B$に位置する。

#### SWAP

$\sigma_{1x}\sigma_{2x}, \sigma_{1y}\sigma_{2y}, \sigma_{1z}\sigma_{2z}$の積関係を用いると

$$
\mathrm{SWAP} = \mathrm{e}^{-\mathrm{i}\pi/4}\,\exp\!\left(\mathrm{i}\,\frac{\pi}{4}(\sigma_{1x}\sigma_{2x} + \sigma_{1y}\sigma_{2y} + \sigma_{1z}\sigma_{2z})\right)
$$

正準クラスベクトルは$(\pi/4, \pi/4, \pi/4)$、Weyl chamberの頂点$A_3$。$\det(\mathrm{SWAP}) = -1$なのでSWAP自身は$SU(4)$には属さないが、$\mathrm{e}^{\mathrm{i}\pi/4}\mathrm{SWAP} \in SU(4)$である。

#### $\sqrt{\mathrm{CNOT}}$

CNOTの指数表示で角度を半分に取ると、$\sqrt{\mathrm{CNOT}} \sim \mathrm{e}^{\mathrm{i}(\pi/8)\sigma_{1x}\sigma_{2x}}$を得る。正準クラスベクトルは$(\pi/8, 0, 0)$で、図では線分$OB$の中点にあたる。

## 局所同値類と最小CNOT数

局所演算で同値なゲートは、同じ最小CNOT数を持つ。片方の回路の前後に1量子ビットゲートを足せば、CNOTを増やさずにもう片方の回路を作れるためである。上の正準領域では、非局所部分のパラメータから次のように判定できる[^shende2004]。

| 正準パラメータ                  | 代表例                        | 最小CNOT数 |
| ------------------------------- | ----------------------------- | ---------- |
| $c_x = c_y = c_z = 0$           | 恒等演算                      | 0          |
| $(c_x, c_y, c_z) = (\pi/4,0,0)$ | CNOT                          | 1          |
| $c_z = 0$（上の2点を除く）      | $\sqrt{\mathrm{CNOT}}$、iSWAP | 2          |
| $c_z \ne 0$                     | SWAP                          | 3          |

[^shende2004]: V. V. Shende, S. S. Bullock and I. L. Markov, "Recognizing small-circuit structure in two-qubit operators", [Phys. Rev. A **70**, 012310 (2004)](https://doi.org/10.1103/PhysRevA.70.012310), [arXiv:quant-ph/0308045](https://arxiv.org/abs/quant-ph/0308045).

### CNOTが2個以下で足りる条件

CNOTを使わなければ回路は局所演算であり、原点に対応する。CNOTが1個なら、その前後にあるのは局所演算だけなので、CNOTと同じ点に属する。

CNOTが2個なら、各CNOTを標的側のHadamardで$\mathrm{CZ}$に置き換えられる。2つの$\mathrm{CZ}$の間にある1量子ビットゲートを$R_z R_y R_z$に分解し、$\mathrm{CZ}$と可換な$R_z$を外側の局所演算へ移す。中央には次の回路が残る。

$$
\begin{aligned}
V(a,b)
&=\mathrm{CZ}\,R_{1y}(a) R_{2y}(b)\,\mathrm{CZ}\\
&=\exp\!\left(\frac{\mathrm{i}}{2}
      (a\,\sigma_{1y}\sigma_{2z}+b\,\sigma_{1z}\sigma_{2y})\right).
\end{aligned}
$$

ここでは$R_{j\alpha}(\theta)=\exp(\mathrm{i}\theta\sigma_{j\alpha}/2)$とした。最後の等式は$\mathrm{CZ}$によるパウリ演算子の共役から得られる。各量子ビットの軸を局所演算で選び直すと、2つの項は$XX$と$YY$になる。正準化してもゼロ成分を最後に置けるため、2 CNOTで実現できるクラスは$c_z=0$に限られる。逆に、$c_z=0$の正準ユニタリは$a=2c_x$、$b=2c_y$として同じ回路から作れる。

### 3個のCNOTで任意のゲートを作る

KAK分解の左右の局所ゲートはCNOTを必要としない。したがって、中央の正準ユニタリ

$$
U_d(c_x,c_y,c_z)
= \exp\!\left(\mathrm{i}(c_x\sigma_{1x}\sigma_{2x}
+ c_y\sigma_{1y}\sigma_{2y}+c_z\sigma_{1z}\sigma_{2z})\right)
$$

を3 CNOTで構成できれば、任意の2量子ビットゲートにも3 CNOTで十分である。以下では、その具体的な回路を与え、行列として$U_d$に一致することを確認する[^vatan2004]。

回転ゲート$R_{j\alpha}(\theta)$の下付き添字$j$は量子ビット、$\alpha$は回転軸を表す。1量子ビット上の行列表現は

$$
R_y(\theta)=\begin{pmatrix}
\cos(\theta/2)&\sin(\theta/2)\\
-\sin(\theta/2)&\cos(\theta/2)
\end{pmatrix},\qquad
R_z(\theta)=\begin{pmatrix}
\mathrm{e}^{\mathrm{i}\theta/2}&0\\
0&\mathrm{e}^{-\mathrm{i}\theta/2}
\end{pmatrix}
$$

である。$C_{12}$は量子ビット1を制御、2を標的とするCNOT、$C_{21}$は逆向きのCNOTとする。計算基底への作用は$C_{12}|a,b\rangle=|a,a\oplus b\rangle$、$C_{21}|a,b\rangle=|a\oplus b,b\rangle$である。

この記法で、次の3 CNOT回路を構成する（**右端から順に作用**する）:

$$
\begin{aligned}
Q(c_x,c_y,c_z)
={}&
R_{1z}\!\left(-\frac{\pi}{2}\right)
\underbrace{C_{21}}_{\text{3個目}}\,
R_{2y}\!\left(2c_y-\frac{\pi}{2}\right)\\
&\quad\cdot\underbrace{C_{12}}_{\text{2個目}}\,
R_{1z}\!\left(2c_z-\frac{\pi}{2}\right)
R_{2y}\!\left(\frac{\pi}{2}-2c_x\right)
\underbrace{C_{21}}_{\text{1個目}}\,
R_{2z}\!\left(\frac{\pi}{2}\right).
\end{aligned}
$$

まず、$U_d$の作用を偶パリティ部分空間$(|00\rangle,|11\rangle)$と奇パリティ部分空間$(|01\rangle,|10\rangle)$に分けて考える。$\sigma_{1x}\sigma_{2x}$はどちらの部分空間でも2状態を交換する。$\sigma_{1y}\sigma_{2y}$は偶パリティでは交換に負符号、奇パリティでは正符号を付ける。$\sigma_{1z}\sigma_{2z}$はそれぞれ$+I$、$-I$として作用する。したがって、基底を$(|00\rangle,|11\rangle,|01\rangle,|10\rangle)$の順に並べると

$$
U_d=\begin{pmatrix}B_+&0\\0&B_-\end{pmatrix},\qquad
B_\pm=\mathrm{e}^{\pm\mathrm{i}c_z}
\begin{pmatrix}
\cos(c_x\mp c_y)&\mathrm{i}\sin(c_x\mp c_y)\\
\mathrm{i}\sin(c_x\mp c_y)&\cos(c_x\mp c_y)
\end{pmatrix}.
$$

一方、$Q$に回転の行列表現とCNOTの作用を代入して掛け合わせると、同じ基底順で

$$
Q=\mathrm{e}^{-\mathrm{i}\pi/4}
\begin{pmatrix}B_+&0\\0&B_-\end{pmatrix}
\quad\Longrightarrow\quad
U_d=\mathrm{e}^{\mathrm{i}\pi/4}Q
$$

を得る。これで任意の実数$(c_x,c_y,c_z)$について、**3 CNOTと1量子ビット回転で$U_d$を実現できる**ことが分かる。位相$\mathrm{e}^{\mathrm{i}\pi/4}$は省略できるグローバル位相だが、行列としての等式には必要である。

最後に、両端の固定$R_z$回転をKAK分解の局所ゲートに吸収する。4個の局所$SU(2)$ゲートをそれぞれ3個の$R_y,R_z$によるEuler回転に分解すると12個、中央に残る可変回転が3個なので、グローバル位相を除いて**最大3 CNOT + 15個の1量子ビット回転ゲート**で実現できる。一般の$U\in U(4)$についても、$SU(4)$に正規化する際のグローバル位相を除けば同じ上限が成り立つ。

SWAPの正準パラメータは$c_z=\pi/4$なので、実現には少なくとも3個のCNOTが必要である。上の回路構成は3個で十分であることを示しており、この上限は最悪の場合に達成される。

:::details エンタングリングパワーによるSWAPの下限の別証明
SWAPに必要なCNOT数の下限は、積状態から生成されるエンタングルメントの平均、**エンタングリングパワー** $\mathrm{EP}(U)$からも導ける。

**出力状態のエンタングルメントを測る**

正規化された2量子ビット純粋状態を

$$
|\Psi\rangle=a|00\rangle+b|01\rangle+c|10\rangle+d|11\rangle,
\qquad T=\begin{pmatrix}a&b\\c&d\end{pmatrix}
$$

と書く。量子ビット2を部分トレースして得られる、量子ビット1の縮約密度行列は

$$
\rho_1=\operatorname{tr}_2(|\Psi\rangle\langle\Psi|),\qquad
(\rho_1)_{ii'}=\sum_{j=0}^1 T_{ij}T_{i'j}^*,
\qquad \rho_1=TT^\dagger
$$

である。エンタングルメント測度として、この縮約密度行列の**線形エントロピー**

$$
E(|\Psi\rangle)=1-\operatorname{tr}(\rho_1^2)
$$

を用いる。2×2行列の恒等式$\operatorname{tr}(\rho_1^2)=(\operatorname{tr}\rho_1)^2-2\det\rho_1$と$\operatorname{tr}\rho_1=1$から、

$$
\boxed{E(|\Psi\rangle)=2\det\rho_1=2|\det T|^2=2|ad-bc|^2}
$$

となる。つまり、出力の4つの振幅から2×2行列の行列式を計算するだけでよい。積状態では$T$のランクが1なので$E=0$。Bell状態$(|00\rangle+|11\rangle)/\sqrt2$では$\rho_1=I/2$となり、$E=1/2$である。この正規化では$0\le E\le1/2$で、$E=0$となる純粋状態は積状態に限られる。

**入力をどう平均するか**

各入力量子ビットを独立にBloch球面上の一様分布から選ぶ。具体的には

$$
|\psi(\theta,\varphi)\rangle
=\cos\frac{\theta}{2}|0\rangle
+\mathrm{e}^{\mathrm{i}\varphi}\sin\frac{\theta}{2}|1\rangle,
\qquad \mathrm{d}\mu=\frac{\sin\theta\,\mathrm{d}\theta\,\mathrm{d}\varphi}{4\pi},
\quad 0\le\theta\le\pi,\quad 0\le\varphi<2\pi
$$

として、

$$
\mathrm{EP}(U)=\int \mathrm{d}\mu(\psi_1)\,\mathrm{d}\mu(\psi_2)\,
E\!\left(U|\psi_1\rangle|\psi_2\rangle\right)
$$

と定義する。$\sin\theta$の重みが必要であり、$\theta,\varphi$をそれぞれ一様に選ぶ分布とは異なる。

EPの具体的な値は、この入力分布と測度の正規化に依存する。例えば計算基底4状態だけの平均では、CNOTも積状態しか出力しないため平均は0になる。また、測度を$2E$に変更すればEPも2倍になる。以下では一貫して、球面一様分布と$E=1-\operatorname{tr}(\rho_1^2)$を使う。

**球面積分を36個の入力で厳密に計算する**

Pauli各軸の固有状態からなる6状態

$$
\mathcal S=\left\{
|0\rangle,\ |1\rangle,\
\frac{|0\rangle+|1\rangle}{\sqrt2},\
\frac{|0\rangle-|1\rangle}{\sqrt2},\
\frac{|0\rangle+\mathrm{i}|1\rangle}{\sqrt2},\
\frac{|0\rangle-\mathrm{i}|1\rangle}{\sqrt2}
\right\}
$$

を使うと、任意の2量子ビットユニタリについて

$$
\boxed{\mathrm{EP}(U)=\frac1{36}\sum_{s,t\in\mathcal S}
E(U|s\rangle|t\rangle)
=\frac1{36}\sum_{s,t\in\mathcal S}2|\det T_{U|s\rangle|t\rangle}|^2}
$$

が成り立つ。$T_{U|s\rangle|t\rangle}$は、出力の振幅を上で定義した2×2行列に並べたもの。この有限平均は**近似ではなく厳密**である。

理由は、平均に必要なモーメントが2次までに限られることにある。各入力密度行列をBlochベクトル$\boldsymbol n,\boldsymbol m$で書くと、積状態は

$$
\rho_{\mathrm{in}}=
\frac{I+\boldsymbol n\cdot\boldsymbol\sigma}{2}
\otimes\frac{I+\boldsymbol m\cdot\boldsymbol\sigma}{2}
$$

となる。$U$による共役と部分トレースは線形なので、出力の$\rho_1$は$\boldsymbol n,\boldsymbol m$のそれぞれについて高々1次である。したがって$\operatorname{tr}(\rho_1^2)$はそれぞれについて高々2次であり、平均には

$$
\langle n_i\rangle=0,\qquad
\langle n_i n_j\rangle=\frac{\delta_{ij}}3
$$

と$\boldsymbol m$についての同じ関係だけが必要になる。球面一様分布では回転対称性と$|\boldsymbol n|^2=1$からこの関係を得る。一方、6方向$\pm x,\pm y,\pm z$を等確率で選んでも同じ関係が成り立つ。両量子ビットを独立に選ぶため、36入力の平均が球面積分に一致する。

**CNOTとSWAPで計算する**

CNOTの36入力を数えると、次のようになる。制御側を量子ビット1、標的側を量子ビット2とする。

| 制御側の入力             | 標的側の入力             | 組合せ数 | 出力の$E$ |
| ------------------------ | ------------------------ | -------- | --------- |
| $X,Y$の固有状態（4状態） | $Y,Z$の固有状態（4状態） | 16       | $1/2$     |
| $Z$の固有状態（2状態）   | 任意の6状態              | 12       | 0         |
| $X,Y$の固有状態（4状態） | $X$の固有状態（2状態）   | 8        | 0         |

例えば$|+\rangle|0\rangle$はBell状態になる。より一般には、制御側が$X,Y$の固有状態なら$|0\rangle,|1\rangle$の振幅の絶対値が等しい。標的側を$Y,Z$の固有状態$|t\rangle$にすると、$|t\rangle$と$X|t\rangle$が直交するので、出力は最大エンタングル状態になる。制御側が$Z$の固有状態の場合や、標的側が$X$の固有状態の場合は積状態のままである。

よって

$$
\mathrm{EP}(\mathrm{CNOT})=\frac{16\times(1/2)+20\times0}{36}=\frac29.
$$

SWAPは任意の積状態を積状態に写すので$\mathrm{EP}(\mathrm{SWAP})=0$である。同じ理由で局所ゲートも$\mathrm{EP}(A\otimes B)=0$となる。

**局所ゲートを付けてもEPは変わらない**

出力側に$A\otimes B$を作用させると、縮約密度行列は$\rho_1\mapsto A\rho_1A^\dagger$となる。純度$\operatorname{tr}(\rho_1^2)$が変わらないため、各入力について$E$は不変である。

入力側の局所ゲートはBloch球を回転する。一様分布は回転で変わらないので、積分の変数変換により平均も不変となる。したがって

$$
\mathrm{EP}((A\otimes B)U)=\mathrm{EP}(U(A\otimes B))=\mathrm{EP}(U).
$$

入力側の不変性には、平均する分布の選択が効いている。任意の入力分布で成り立つ性質ではない。

**2 CNOT以下ではSWAPを作れない**

背理法で、SWAPが2 CNOT以下で実現できると仮定する。

**0 CNOTの場合**: 回路全体が局所ゲートになる。しかしSWAPは$A\otimes B$と書けない。実際、入力の量子ビット1を固定して量子ビット2だけ変えたとき、局所ゲートによる量子ビット1の出力は変わらないが、SWAPによる出力は変わる。

**1 CNOTの場合**: $\mathrm{SWAP}=(A_1\otimes A_2)\,\mathrm{CNOT}\,(A_3\otimes A_4)$とすると、局所不変性より$\mathrm{EP}(\mathrm{SWAP})=2/9$となり、$\mathrm{EP}(\mathrm{SWAP})=0$に矛盾する。

**2 CNOTの場合**: CNOTは標的側のHadamardでCZに変換できる。間にある局所ゲートを$R_zR_yR_z$に分解し、$R_z$がCZと可換であることを使って両端へ移す。局所ゲートを除いた中央部分は

$$
V(a,b)=\mathrm{CZ}\,R_{1y}(a)R_{2y}(b)\,\mathrm{CZ}
$$

の形になる。36入力の出力振幅から$2|\det T|^2$を平均すると、

$$
\begin{aligned}
\mathrm{EP}(V(a,b))
&=\frac1{18}(3-\cos2a-\cos2b-\cos2a\cos2b)\\
&=\frac29(1-\cos^2a\cos^2b)
\end{aligned}
$$

を得る。

$\mathrm{EP}(V(a,b))=\mathrm{EP}(\mathrm{SWAP})=0$には$\cos^2a=\cos^2b=1$が必要なので、$a,b\in\pi\mathbb Z$となる。このとき各$R_y$は位相を除いて$I$または$\sigma_y$である。さらに

$$
\mathrm{CZ}\,\sigma_{1y}\,\mathrm{CZ}=\sigma_{1y}\sigma_{2z},\qquad
\mathrm{CZ}\,\sigma_{2y}\,\mathrm{CZ}=\sigma_{1z}\sigma_{2y}
$$

より、$V(a,b)$はどの場合も局所ゲートに退化する。両端の局所ゲートを戻しても局所ゲートなので、SWAPとは一致せず矛盾する。$\square$
:::

## KAK分解の計算手順

入力は$4\times4$のユニタリ行列$U_0$である。まず$U=U_0/\det(U_0)^{1/4}$として、グローバル位相を分けて$U\in SU(4)$にする。次にmagic基底へ移り、実対称行列の同時対角化から非局所部分を求める。最後に、左右の局所演算を復元して正準領域に移す。

### Magic基底

Magic基底[^magic-conv]は、Bell状態に位相を掛けて作る直交基底である。基底ベクトルを列に並べたユニタリ行列を$\mathcal{B}$とする。

$$
\mathcal{B} = \frac{1}{\sqrt{2}} \begin{pmatrix}
1 & \mathrm{i} & 0 & 0 \\
0 & 0 & \mathrm{i} & 1 \\
0 & 0 & \mathrm{i} & -1 \\
1 & -\mathrm{i} & 0 & 0
\end{pmatrix}
$$

この行列の各列はBell状態の変種（最大エンタングル状態）であり、

$$
|\Phi_0\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}},\quad |\Phi_1\rangle = \mathrm{i}\,\frac{|00\rangle - |11\rangle}{\sqrt{2}}
$$

$$
|\Phi_2\rangle = \mathrm{i}\,\frac{|01\rangle + |10\rangle}{\sqrt{2}},\quad |\Phi_3\rangle = \frac{|01\rangle - |10\rangle}{\sqrt{2}}
$$

[^magic-conv]: 文献によって列の順序や$\mathcal{B} U \mathcal{B}^\dagger$ vs $\mathcal{B}^\dagger U \mathcal{B}$の両方が異なる。本記事ではQiskitの規約$M = \mathcal{B}^\dagger U \mathcal{B}$を採用する。

この基底では、1量子ビットゲートのテンソル積が実直交行列になる。

$$
A, C \in SU(2) \;\Longrightarrow\; \mathcal{B}^\dagger (A \otimes C)\, \mathcal{B} \in SO(4)
$$

逆に、$O \in SO(4)$ならば$\mathcal{B}\, O\, \mathcal{B}^\dagger$は1量子ビットゲートのテンソル積である。この対応は2対1準同型$\Phi: SU(2) \times SU(2) \to SO(4)$で、$(A, C)$と$(-A, -C)$が同じ$SO(4)$の元に写る。

KAK分解をmagic基底で表すと、中央の非局所部分も対角行列になる。

$$
M = \mathcal{B}^\dagger U \mathcal{B} = K_m \cdot D \cdot K'_m
$$

ここで$K_m, K'_m \in SO(4)$、$D = \mathrm{diag}(\mathrm{e}^{\mathrm{i}d_0}, \mathrm{e}^{\mathrm{i}d_1}, \mathrm{e}^{\mathrm{i}d_2}, \mathrm{e}^{\mathrm{i}d_3})$。

### 対称ユニタリ行列の実部と虚部を同時対角化する

$M=\mathcal{B}^\dagger U\mathcal{B}$から$N=M^\mathrm{T}M$を作る。$\mathrm{T}$は共役を取らない転置である。$K_m^\mathrm{T} K_m=I$なので、左側の局所演算が消える。

$$
N={K'_m}^\mathrm{T} D^2 K'_m
$$

$N$は対称かつユニタリである。実部と虚部を$N=A+\mathrm{i}B$と書くと、$A$と$B$は実対称であり、

$$
N^\dagger N=A^2+B^2+\mathrm{i}[A,B]=I
$$

の虚部から$[A,B]=0$が分かる。したがって$A$と$B$を同時に対角化する実直交行列$V$が存在する。必要に応じて列を1つ反転すれば$V\in SO(4)$にできる。$V^\mathrm{T}NV=D^2$とおけば、右側の局所演算の候補は$K'_m=V^\mathrm{T}$である。

### 固有位相からWeylパラメータを求める

$D^2$の各固有値の偏角を半分にして$d_k$を得る。平方根には符号の自由度があり、$\det(D^2)=1$から$\det D$は$\pm 1$となる。$\det D=-1$なら1つの$d_k$に$\pi$を足して$\det D=1$にする。最後に、位相因子を保ったまま1つの$d_k$を$2\pi$の整数倍だけ動かし、$\sum_k d_k=0$とする。

各位相$d_k$には、$XX$、$YY$、$ZZ$の対応する固有値が符号として現れる。

$$
\begin{aligned}
d_0 &= c_x - c_y + c_z, & d_1 &= -c_x + c_y + c_z, \\
d_2 &= c_x + c_y - c_z, & d_3 &= -c_x - c_y - c_z
\end{aligned}
$$

この符号の組は、magic基底の列の順序で決まる[^slot-fix]。逆に、$d_k$の組からWeylパラメータを求められる。

$$
c_x = \frac{d_0 + d_2}{2},\quad c_y = \frac{d_1 + d_2}{2},\quad c_z = \frac{d_0 + d_1}{2}
$$

[^slot-fix]: 複数の文献規約が混在する領域なので、$\mathcal{B}^\dagger \sigma_{1x}\sigma_{2x} \mathcal{B}$等を自分で対角化して整合性を確認するのが安全。

### 局所演算を復元し、Weyl chamberに移す

$M=K_mDV^\mathrm{T}$から、左の局所演算は$K_m=MVD^{-1}$となる。この行列はユニタリで$K_m^\mathrm{T}K_m=I$も満たすため、実直交行列である。$\det M=\det V=\det D=1$なので、$K_m\in SO(4)$となる。左右の局所演算を計算基底へ戻す。

$$
K' = \mathcal{B}\, V^\mathrm{T}\, \mathcal{B}^\dagger,\qquad K = \mathcal{B}\, (M V D^{-1})\, \mathcal{B}^\dagger
$$

$K$と$K'$はそれぞれ$A\otimes C$の形に分解できる。実装例では、4×4行列のうち絶対値が最大の要素を含む2×2ブロックを使って片方の因子を復元し、残りの因子を各ブロックとの比例関係から求める。

前半で示した正準領域に収めるため、シフト、反転、交換を次の順で適用する[^cirq]。

1. 各成分を$(-\pi/4, \pi/4]$に収める
2. $|c_x| \ge |c_y| \ge |c_z|$になるよう成分を交換する
3. $c_x < 0$なら$c_x$と$c_z$の符号を反転する
4. $c_y < 0$なら$c_y$と$c_z$の符号を反転する
5. $c_z$を$(-\pi/4,\pi/4]$に収める
6. $c_x=\pi/4$かつ$c_z<0$なら、$c_x$のシフトと$c_x,c_z$の符号反転で$c_z\ge 0$にする

各操作で対応するCliffordを左右の2×2因子に左乗・右乗することで$U = K \cdot \exp(\mathrm{i}\,\vec{c}\cdot\vec{\Sigma}) \cdot K'$がグローバル位相を除いて不変に保たれる。

[^cirq]: `cirq-core/cirq/linalg/decompositions.py`, [Cirq](https://github.com/quantumlib/Cirq), Apache-2.0.

### 縮退点での数値計算

同時対角化には、$H_1=A+B$の固有空間を求め、それぞれの固有空間の中で$H_2=A-B$を対角化する方法がある。和と差の両方が対角になれば、$A$と$B$も同じ基底で対角になる。

:::details 近接固有値をまとめて扱う実装
$A$と$B$が可換であることから、実係数$a, b$のどの組についても$aA + bB$の固有ベクトルは、固有値が単純である限り$A$と$B$の共通固有ベクトルになる。どの$(a, b)$を選ぶかには自由度があり、本記事は$(a, b) = (1, 1)$を取る。すなわち

$$
H_1 = \mathrm{Re}(N) + \mathrm{Im}(N) = \frac{(1-\mathrm{i})N + (1+\mathrm{i})N^\dagger}{2}
$$

は実対称行列で、固有値は$\sqrt{2}\sin(2d_k+\pi/4)$となる。

CNOTでは$\mathrm{Re}(N)=0$になるため、実部だけでは全固有値が縮退する。虚部を混ぜた$H_1$を使うと、この縮退を避けられる。

$H_1$の`eigh`で得た固有ベクトル行列$V_\mathrm{tmp}$には、$H_1$の縮退固有空間内で**自由度が残る**。これを解消するため、もう1つの実対称行列

$$
H_2 = \mathrm{Re}(N) - \mathrm{Im}(N)
$$

を導入する。$H_2$の固有値は$\sqrt{2}\cos(2d_k+\pi/4)$である。

2回目の対角化は$H_1$の縮退固有空間の中で行う。$H_2$全体の対角化では、$H_1$の異なる固有空間の間で固有ベクトルが混ざりうる。その結果、同時対角化が崩れる[^cluster-bug]。

**固有値クラスタ**とは、$H_1$の固有値を昇順に並べた$\lambda_1 \le \cdots \le \lambda_4$を、隣接する組が

$$
|\lambda_{k+1} - \lambda_k| < \max\!\left(\tau_\mathrm{rel}\,\max(|\lambda_k|, |\lambda_{k+1}|),\ \tau_\mathrm{abs}\right)
$$

を満たす限り繋いでできる極大な連続部分列である（$\tau_\mathrm{rel} = 10^{-4}$、$\tau_\mathrm{abs} = 10^{-12}$）。固有値が0に近づくと、相対しきい値も小さくなる。絶対しきい値$\tau_\mathrm{abs}$はこの場合の下限を与える。

クラスタ単位で扱う理由は摂動の効き方にある。クラスタ$\mathcal{C}$と残りの固有値の分離を$\delta = \min_{\lambda \in \mathcal{C},\, \mu \notin \mathcal{C}}|\lambda - \mu|$とすると、Davis–Kahanの$\sin\Theta$定理により、摂動$E$に対する不変部分空間のずれは$\|\sin\Theta\| \lesssim \|E\|/\delta$で抑えられる。クラスタ内部の個々の固有ベクトルは内部ギャップが0に近づくと定まらないが、クラスタ全体が張る部分空間は外側の分離$\delta$でしか劣化しない。2段目の`eigh`をこの部分空間の内側に閉じ込めるのはそのためである。

$V_\mathrm{tmp}$の列を$H_1$の固有値クラスタに分け、クラスタごとに$V_g^\mathrm{T} H_2 V_g$を対角化する。各クラスタの回転$R_g$をブロック対角に並べた行列を$R$とすると、最終的な固有ベクトル行列は

$$
V = V_\mathrm{tmp} R
$$

となる。

[^cluster-bug]: 当初の実装では、$(c_x,c_y,c_z)=(\pi/8,\pi/8,c)$に現れる$H_1$の3重縮退点で、再構成のFrobeniusノルム誤差が$O(1)$になった。しきい値$\tau_\mathrm{rel}, \tau_\mathrm{abs}$は、固有値の間隔が狭いときに固有ベクトルの精度が下がることを考慮している。

各列の絶対値が最大の成分を正にして符号をそろえる。必要に応じて列を1つ反転し、$\det V=1$にする。

SWAPをmagic基底で表すと$M$が対角になり、$N$の固有値はすべて同じになる。このように$M$が対角なら、$V=I$として$M$の対角成分から直接位相を読める。実装例では、非対角成分の絶対値がすべて$10^{-10}$未満ならこの経路を使う。
:::

:::details Qiskitの実装
Qiskitも$A$と$B$の線形結合を使う。初回は固定の係数で対角化し、復元誤差が許容範囲を超えた場合は、固定シードの乱数で係数を選び直す[^qiskit-rs]。

`Specialization`は標準の分解を得た後の処理である。指定の忠実度を満たす範囲で、恒等演算やSWAPなどの高対称なクラスに近い結果を、そのクラスの分解に置き換える。
:::

[^qiskit-rs]: Qiskitの[Weyl分解のRust実装](https://github.com/Qiskit/qiskit/blob/main/crates/synthesis/src/two_qubit_decompose/weyl_decomposition.rs)。

分解の実装は[サンプルプログラム](https://github.com/ultimatile/Zenn/tree/main/programs/intro-kak-decomposition)に置いた。

## おわりに

KAK分解は2量子ビットゲートを「3パラメータの非局所部分」と「12パラメータの局所部分」に分離し、CNOT数の上限・下限を体系的に議論する基盤を与える。Cartan分解という抽象的な数学的構造が、量子回路コンパイルという具体的な工学問題に直結している好例といえる。

行列から回路を作るには、magic基底で得た正準パラメータから必要なCNOT数を判定し、そのクラスに対応する回路の前後に復元した局所演算を加える。

## 文献案内

- S. S. Bullock and I. L. Markov, "Arbitrary two-qubit computation in 23 elementary gates", [Phys. Rev. A **68**, 012318 (2003)](https://doi.org/10.1103/PhysRevA.68.012318), [arXiv:quant-ph/0211002](https://arxiv.org/abs/quant-ph/0211002). 任意の2量子ビット演算を高々23個の基本ゲート（うちCNOTは高々4個）で構成できることを、KAK分解を用いて示した論文。
- R. R. Tucci, "An Introduction to Cartan's KAK Decomposition for QC Programmers", [arXiv:quant-ph/0507171](https://arxiv.org/abs/quant-ph/0507171) (2005). 2量子ビット演算のKAK分解を、線形代数だけを使って構成的に証明する解説。
- N. Khaneja, R. Brockett and S. J. Glaser, "Time optimal control in spin systems", [Phys. Rev. A **63**, 032308 (2001)](https://doi.org/10.1103/PhysRevA.63.032308), [arXiv:quant-ph/0006114](https://arxiv.org/abs/quant-ph/0006114). NMR分光のパルス系列設計を、ユニタリ演算子の時間最適制御として扱った論文。
- Qiskit [`TwoQubitWeylDecomposition`](https://quantum.cloud.ibm.com/docs/en/api/qiskit/qiskit.synthesis.TwoQubitWeylDecomposition).
- Cirq `kak_canonicalize_vector`実装. `cirq-core/cirq/linalg/decompositions.py`, [Cirq](https://github.com/quantumlib/Cirq) (Apache-2.0).

---
title: "MPO-MPS積を計算する素朴法と、そのストリーミング化"
emoji: "🌊"
type: "tech" # tech: 技術記事/ idea: アイデア
topics: ["tensornetwork", "matrixproductstate","tensortrain"]
published: false
---

## はじめに

本記事は[MPO-MPS積の圧縮：3手法の比較と選び方](https://zenn.dev/ultimatile/articles/tn-mpo-mps-comparison)（以下、入口記事）の続きで、記号と問題設定はそちらを前提とします。扱うのは、ターゲット $\ket{\varphi} = \hat{W}\ket{\psi}$（ボンド次元 $D_\text{MPS} D_\text{MPO}$）をボンド次元 $D'_\text{MPS}$ のMPSに圧縮する問題です。

入口記事の3手法（ジップアップ法・密度行列法・変分フィッティング法）は、どれも「全部繋いでから圧縮する」素朴法の重さを避けるための工夫でした。本記事では、その素朴法のほうを解説します。素朴法は遅い代わりに近似の入る場所が最後の切り捨てだけなので、結果の意味がはっきりしていて、他の手法を検証するときの基準になります。[ITensorMPS.jl](https://github.com/ITensor/ITensorMPS.jl)でも `"naive"` という名前で選べます。

具体的な題材は、テンソルネットワークライブラリ[Ariadnetor](https://github.com/ultimatile/ariadnetor)が既定の手法として使っている `StreamingNaive` です。素朴法は「積を作る」「標準形にする」「切り捨てる」の3段階から成りますが、`StreamingNaive` は最初の2つを1回の掃引にまとめて、流しながら実行します。次の3点を順に見ていきます。

- 行きの掃引と帰りの掃引で、それぞれ何をしているのか
- ストリーミング化で何が減り、何が減らないのか
- オプションの `forward_cap` を付けると、何が近似になるのか

## 準備：切り捨ての前に標準形が要る理由

素朴法の材料は、MPOとMPSをサイトごとに縮約したテンソルです。

$$
B^{[s]}_{(l, b), \sigma_s', (r, b')} = \sum_{\sigma_s} W^{[s]}_{b, \sigma_s', \sigma_s, b'} A^{[s]}_{l, \sigma_s, r}
$$

これを並べた $B^{[1]} \cdots B^{[L]}$ は、近似なしで $\ket{\varphi}$ を表すMPSです。残る仕事はボンドを $D'_\text{MPS}$ に減らすことですが、$B^{[s]}$ をその場でSVDして小さい特異値を捨ててはいけません。

理由は、1サイトのテンソルの特異値が、状態全体での重要度を表していないからです。カット $s$ で状態を左右に分けて $\ket{\varphi} = \sum_\alpha \ket{L_\alpha} \ket{R_\alpha}$ と書いたとき、$\ket{L_\alpha}$ と $\ket{R_\alpha}$ が正規直交でなければ、テンソルの成分が小さくても、掛かる相手のノルムが大きくて全体には効く、ということが起こります。両側が正規直交なら相手のノルムはすべて1です。中心のテンソルの特異値は $\ket{\varphi}$ のSchmidt係数に一致し、小さい順に捨てるのが2-ノルムで最適になります。

$A^{[s]}$ が標準形でも、$W^{[s]}$ を掛けた $B^{[s]}$ は一般に標準形ではなくなります。したがって素朴法は次の3段階になります。

1. すべてのサイトで $B^{[s]}$ を作る。
2. QR分解の掃引で標準形にする（近似なし）。
3. 逆向きのSVD掃引で $D'_\text{MPS}$ まで切り捨てる（ここだけが近似）。

テンソルトレインの分野でTT-roundingと呼ばれる手続き[^oseledets2011]が2と3に当たります。

## アイデア：積の構成とQR掃引を1回の掃引にまとめる

段階2のQR掃引は左端から順に進み、サイト $s$ の処理に必要なのは、左から持ち越した $R$ と $B^{[s]}$ だけです。右側の $B^{[s+1]}, B^{[s+2]}, \ldots$ はまだ使いません。そこで、$B^{[s]}$ を全サイトぶん先に作るのをやめて、掃引がそのサイトに来た時点で作ります。これが `StreamingNaive` の「ストリーミング」です。

4サイトの場合に、行きと帰りの掃引でテンソルがどう変わるかを示します。破線の枠が、その手順で操作している場所です。中央のボタンで止めると、1手順ずつ進めたり戻したりできます。

```html-embed
<div class="sn">
<input class="sr" type="radio" name="sn" id="auto" aria-label="自動再生" checked><input class="sr" type="radio" name="sn" id="p0" aria-label="手順 0 / 14"><input class="sr" type="radio" name="sn" id="p1" aria-label="手順 1 / 14"><input class="sr" type="radio" name="sn" id="p2" aria-label="手順 2 / 14"><input class="sr" type="radio" name="sn" id="p3" aria-label="手順 3 / 14"><input class="sr" type="radio" name="sn" id="p4" aria-label="手順 4 / 14"><input class="sr" type="radio" name="sn" id="p5" aria-label="手順 5 / 14"><input class="sr" type="radio" name="sn" id="p6" aria-label="手順 6 / 14"><input class="sr" type="radio" name="sn" id="p7" aria-label="手順 7 / 14"><input class="sr" type="radio" name="sn" id="p8" aria-label="手順 8 / 14"><input class="sr" type="radio" name="sn" id="p9" aria-label="手順 9 / 14"><input class="sr" type="radio" name="sn" id="p10" aria-label="手順 10 / 14"><input class="sr" type="radio" name="sn" id="p11" aria-label="手順 11 / 14"><input class="sr" type="radio" name="sn" id="p12" aria-label="手順 12 / 14"><input class="sr" type="radio" name="sn" id="p13" aria-label="手順 13 / 14"><input class="sr" type="radio" name="sn" id="p14" aria-label="手順 14 / 14">
<div class="st">
<div class="tabs"><div>行き（近似なし）→<span aria-hidden="true" style="--a:1;--b:7">行き（近似なし）→</span></div><div>←帰り（切り捨て）<span aria-hidden="true" style="--a:8;--b:13">←帰り（切り捨て）</span></div></div>
<div class="net" role="img" aria-label="4サイトのテンソルネットワーク図。行きは左から右へ、WとAを縮約しQR分解して太いボンドで繋がったQを残す。帰りは右から左へ、SVDで切り捨てて細いボンドで繋がったMにする。">
<svg viewBox="0 0 400 184" preserveAspectRatio="none" aria-hidden="true">
<path d="M32 4L32 138" style="--a:0;--b:0"/>
<path d="M32 4L32 98" style="--a:1;--b:14"/>
<path d="M32 58L144 58" style="--a:0;--b:0"/>
<path d="M32 138L144 138" style="--a:0;--b:0"/>
<path d="M32 98L144 58" style="--a:1;--b:1"/>
<path d="M32 98L144 138" style="--a:1;--b:1"/>
<path class="fat" d="M32 98L88 98" style="--a:2;--b:12"/>
<path d="M88 98L144 58" style="--a:2;--b:2"/>
<path d="M88 98L144 138" style="--a:2;--b:2"/>
<path class="fat" d="M88 98L144 98" style="--a:3;--b:11"/>
<path d="M88 98L144 98" style="--a:12;--b:14"/>
<path d="M32 98L88 98" style="--a:13;--b:14"/>
<path d="M144 4L144 138" style="--a:0;--b:2"/>
<path d="M144 4L144 98" style="--a:3;--b:14"/>
<path d="M144 58L256 58" style="--a:0;--b:2"/>
<path d="M144 138L256 138" style="--a:0;--b:2"/>
<path d="M144 98L256 58" style="--a:3;--b:3"/>
<path d="M144 98L256 138" style="--a:3;--b:3"/>
<path class="fat" d="M144 98L200 98" style="--a:4;--b:10"/>
<path d="M200 98L256 58" style="--a:4;--b:4"/>
<path d="M200 98L256 138" style="--a:4;--b:4"/>
<path class="fat" d="M200 98L256 98" style="--a:5;--b:9"/>
<path d="M200 98L256 98" style="--a:10;--b:14"/>
<path d="M144 98L200 98" style="--a:11;--b:14"/>
<path d="M256 4L256 138" style="--a:0;--b:4"/>
<path d="M256 4L256 98" style="--a:5;--b:14"/>
<path d="M256 58L368 58" style="--a:0;--b:4"/>
<path d="M256 138L368 138" style="--a:0;--b:4"/>
<path d="M256 98L368 58" style="--a:5;--b:5"/>
<path d="M256 98L368 138" style="--a:5;--b:5"/>
<path class="fat" d="M256 98L312 98" style="--a:6;--b:8"/>
<path d="M312 98L368 58" style="--a:6;--b:6"/>
<path d="M312 98L368 138" style="--a:6;--b:6"/>
<path class="fat" d="M312 98L368 98" style="--a:7;--b:7"/>
<path d="M312 98L368 98" style="--a:8;--b:14"/>
<path d="M256 98L312 98" style="--a:9;--b:14"/>
<path d="M368 4L368 138" style="--a:0;--b:6"/>
<path d="M368 4L368 98" style="--a:7;--b:14"/>
</svg>
<div class="b " style="left:8%;top:58px;--a:0;--b:0"><math><msup><mi>W</mi><mrow><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:8%;top:138px;--a:0;--b:0"><math><msup><mi>A</mi><mrow class="tml-lrg-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c" style="left:8%;top:98px;--a:1;--b:1"><math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:8%;top:98px;--a:2;--b:12"><math><msup><mi>Q</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c n" style="left:22%;top:98px;--a:2;--b:2"><math><msub><mi>R</mi><mn>1</mn></msub></math></div>
<div class="b c n" style="left:22%;top:98px;--a:12;--b:12"><math><mrow><mi>U</mi><mi>S</mi></mrow></math></div>
<div class="b d" style="left:8%;top:98px;--a:13;--b:14"><math><msup><mi>M</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:36%;top:58px;--a:0;--b:2"><math><msup><mi>W</mi><mrow><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:36%;top:138px;--a:0;--b:2"><math><msup><mi>A</mi><mrow class="tml-lrg-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c" style="left:36%;top:98px;--a:3;--b:3"><math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:36%;top:98px;--a:4;--b:10"><math><msup><mi>Q</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c n" style="left:50%;top:98px;--a:4;--b:4"><math><msub><mi>R</mi><mn>2</mn></msub></math></div>
<div class="b c n" style="left:50%;top:98px;--a:10;--b:10"><math><mrow><mi>U</mi><mi>S</mi></mrow></math></div>
<div class="b c" style="left:36%;top:98px;--a:11;--b:11"><math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b d" style="left:36%;top:98px;--a:12;--b:14"><math><msup><mi>M</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:64%;top:58px;--a:0;--b:4"><math><msup><mi>W</mi><mrow><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:64%;top:138px;--a:0;--b:4"><math><msup><mi>A</mi><mrow class="tml-lrg-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c" style="left:64%;top:98px;--a:5;--b:5"><math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:64%;top:98px;--a:6;--b:8"><math><msup><mi>Q</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c n" style="left:78%;top:98px;--a:6;--b:6"><math><msub><mi>R</mi><mn>3</mn></msub></math></div>
<div class="b c n" style="left:78%;top:98px;--a:8;--b:8"><math><mrow><mi>U</mi><mi>S</mi></mrow></math></div>
<div class="b c" style="left:64%;top:98px;--a:9;--b:9"><math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b d" style="left:64%;top:98px;--a:10;--b:14"><math><msup><mi>M</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:92%;top:58px;--a:0;--b:6"><math><msup><mi>W</mi><mrow><mo fence="true" form="prefix" stretchy="false">[</mo><mn>4</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b " style="left:92%;top:138px;--a:0;--b:6"><math><msup><mi>A</mi><mrow class="tml-lrg-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>4</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b c" style="left:92%;top:98px;--a:7;--b:7"><math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>4</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="b d" style="left:92%;top:98px;--a:8;--b:14"><math><msup><mi>M</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>4</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math></div>
<div class="f" style="left:calc(8% - 25px);right:calc(92% - 25px);--a:1;--b:1"><b>縮約</b></div>
<div class="f" style="left:calc(8% - 25px);right:calc(78% - 18px);--a:2;--b:2"><b>QR</b></div>
<div class="f" style="left:calc(22% - 18px);right:calc(64% - 25px);--a:12;--b:12"><b>SVD</b></div>
<div class="f" style="left:calc(8% - 25px);right:calc(78% - 18px);--a:13;--b:13"><b>縮約</b></div>
<div class="f" style="left:calc(22% - 18px);right:calc(64% - 25px);--a:3;--b:3"><b>縮約</b></div>
<div class="f" style="left:calc(36% - 25px);right:calc(50% - 18px);--a:4;--b:4"><b>QR</b></div>
<div class="f" style="left:calc(50% - 18px);right:calc(36% - 25px);--a:10;--b:10"><b>SVD</b></div>
<div class="f" style="left:calc(36% - 25px);right:calc(50% - 18px);--a:11;--b:11"><b>縮約</b></div>
<div class="f" style="left:calc(50% - 18px);right:calc(36% - 25px);--a:5;--b:5"><b>縮約</b></div>
<div class="f" style="left:calc(64% - 25px);right:calc(22% - 18px);--a:6;--b:6"><b>QR</b></div>
<div class="f" style="left:calc(78% - 18px);right:calc(8% - 25px);--a:8;--b:8"><b>SVD</b></div>
<div class="f" style="left:calc(64% - 25px);right:calc(22% - 18px);--a:9;--b:9"><b>縮約</b></div>
<div class="f" style="left:calc(78% - 18px);right:calc(8% - 25px);--a:7;--b:7"><b>縮約</b></div>
</div>
<div class="cap">
<p style="--a:0;--b:0"><b>はじめの状態</b>MPOとMPSがあるだけで、積はまだ作っていない</p>
<p style="--a:1;--b:1"><b>サイト1の積を作る</b><math><msup><mi>W</mi><mrow><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> と <math><msup><mi>A</mi><mrow class="tml-lrg-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> を縮約して <math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> にする</p>
<p style="--a:2;--b:2"><b>サイト1をQR分解する</b><math><msup><mi>Q</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>1</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> を残し、<math><msub><mi>R</mi><mn>1</mn></msub></math> を右へ持ち越す</p>
<p style="--a:3;--b:3"><b>サイト2の積を作る</b>持ち越した <math><msub><mi>R</mi><mn>1</mn></msub></math> も縮約して <math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> にする</p>
<p style="--a:4;--b:4"><b>サイト2をQR分解する</b><math><msup><mi>Q</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>2</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> を残し、<math><msub><mi>R</mi><mn>2</mn></msub></math> を右へ持ち越す</p>
<p style="--a:5;--b:5"><b>サイト3の積を作る</b>持ち越した <math><msub><mi>R</mi><mn>2</mn></msub></math> も縮約して <math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> にする</p>
<p style="--a:6;--b:6"><b>サイト3をQR分解する</b><math><msup><mi>Q</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>3</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> を残し、<math><msub><mi>R</mi><mn>3</mn></msub></math> を右へ持ち越す</p>
<p style="--a:7;--b:7"><b>サイト4の積を作る</b>持ち越した <math><msub><mi>R</mi><mn>3</mn></msub></math> も縮約して <math><msup><mi>C</mi><mrow class="tml-med-pad"><mo fence="true" form="prefix" stretchy="false">[</mo><mn>4</mn><mo fence="true" form="postfix" stretchy="false">]</mo></mrow></msup></math> にする</p>
<p style="--a:8;--b:8"><b>サイト4をSVDで切り捨てる</b>特異値を <math><msubsup><mi>D</mi><mtext>MPS</mtext><mo lspace="0em" rspace="0em" class="tml-prime tml-sml-pad">′</mo></msubsup></math> 個まで残し、<math><mrow><mi>U</mi><mi>S</mi></mrow></math> を左へ渡す</p>
<p style="--a:9;--b:9"><b>サイト3に <math><mrow><mi>U</mi><mi>S</mi></mrow></math> を掛ける</b>直交中心がサイト3に移る</p>
<p style="--a:10;--b:10"><b>サイト3をSVDで切り捨てる</b>特異値を <math><msubsup><mi>D</mi><mtext>MPS</mtext><mo lspace="0em" rspace="0em" class="tml-prime tml-sml-pad">′</mo></msubsup></math> 個まで残し、<math><mrow><mi>U</mi><mi>S</mi></mrow></math> を左へ渡す</p>
<p style="--a:11;--b:11"><b>サイト2に <math><mrow><mi>U</mi><mi>S</mi></mrow></math> を掛ける</b>直交中心がサイト2に移る</p>
<p style="--a:12;--b:12"><b>サイト2をSVDで切り捨てる</b>特異値を <math><msubsup><mi>D</mi><mtext>MPS</mtext><mo lspace="0em" rspace="0em" class="tml-prime tml-sml-pad">′</mo></msubsup></math> 個まで残し、<math><mrow><mi>U</mi><mi>S</mi></mrow></math> を左へ渡す</p>
<p style="--a:13;--b:13"><b>サイト1に <math><mrow><mi>U</mi><mi>S</mi></mrow></math> を掛ける</b>直交中心が左端に着く</p>
<p style="--a:14;--b:14"><b>完成</b>すべてのボンドが <math><msubsup><mi>D</mi><mtext>MPS</mtext><mo lspace="0em" rspace="0em" class="tml-prime tml-sml-pad">′</mo></msubsup></math> 以下になった</p>
</div>
<div class="nav"><span>◀ 前へ</span><span><i class="on">停止</i><i class="off">▶ 自動再生</i></span><span>次へ ▶</span>
<div class="h" style="--i:0"><label for="p0"></label><label class="pause" for="p0"></label><label for="p1"></label></div>
<div class="h" style="--i:1"><label for="p0"></label><label class="pause" for="p1"></label><label for="p2"></label></div>
<div class="h" style="--i:2"><label for="p1"></label><label class="pause" for="p2"></label><label for="p3"></label></div>
<div class="h" style="--i:3"><label for="p2"></label><label class="pause" for="p3"></label><label for="p4"></label></div>
<div class="h" style="--i:4"><label for="p3"></label><label class="pause" for="p4"></label><label for="p5"></label></div>
<div class="h" style="--i:5"><label for="p4"></label><label class="pause" for="p5"></label><label for="p6"></label></div>
<div class="h" style="--i:6"><label for="p5"></label><label class="pause" for="p6"></label><label for="p7"></label></div>
<div class="h" style="--i:7"><label for="p6"></label><label class="pause" for="p7"></label><label for="p8"></label></div>
<div class="h" style="--i:8"><label for="p7"></label><label class="pause" for="p8"></label><label for="p9"></label></div>
<div class="h" style="--i:9"><label for="p8"></label><label class="pause" for="p9"></label><label for="p10"></label></div>
<div class="h" style="--i:10"><label for="p9"></label><label class="pause" for="p10"></label><label for="p11"></label></div>
<div class="h" style="--i:11"><label for="p10"></label><label class="pause" for="p11"></label><label for="p12"></label></div>
<div class="h" style="--i:12"><label for="p11"></label><label class="pause" for="p12"></label><label for="p13"></label></div>
<div class="h" style="--i:13"><label for="p12"></label><label class="pause" for="p13"></label><label for="p14"></label></div>
<div class="h" style="--i:14"><label for="p13"></label><label class="pause" for="p14"></label><label for="p14"></label></div>
<label class="play" for="auto"></label></div>
<div class="leg"><span><u class="fat"></u>最大 <math><mrow><msub><mi>D</mi><mtext>MPS</mtext></msub><msub><mi>D</mi><mtext>MPO</mtext></msub></mrow></math> のボンド</span><span><u></u>元の <math><mrow><mi>W</mi><mo separator="true">,</mo><mi>A</mi></mrow></math> のボンド、または切り捨て後のボンド</span></div>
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
#auto:checked~.st{animation:snk 48.800000000000004s linear infinite,snt 48.800000000000004s linear infinite}
#p0:checked~.st{--t:0;--k:0}#p1:checked~.st{--t:1;--k:1}#p2:checked~.st{--t:2;--k:2}#p3:checked~.st{--t:3;--k:3}#p4:checked~.st{--t:4;--k:4}#p5:checked~.st{--t:5;--k:5}#p6:checked~.st{--t:6;--k:6}#p7:checked~.st{--t:7;--k:7}#p8:checked~.st{--t:8;--k:8}#p9:checked~.st{--t:9;--k:9}#p10:checked~.st{--t:10;--k:10}#p11:checked~.st{--t:11;--k:11}#p12:checked~.st{--t:12;--k:12}#p13:checked~.st{--t:13;--k:13}#p14:checked~.st{--t:14;--k:14}
@keyframes snk{0%{--k:0}4.1%{--k:0}4.61%{--k:1}10.66%{--k:1}11.17%{--k:2}17.21%{--k:2}17.73%{--k:3}23.77%{--k:3}24.28%{--k:4}30.33%{--k:4}30.84%{--k:5}36.89%{--k:5}37.4%{--k:6}43.44%{--k:6}43.95%{--k:7}50%{--k:7}50.51%{--k:8}56.56%{--k:8}57.07%{--k:9}63.11%{--k:9}63.63%{--k:10}69.67%{--k:10}70.18%{--k:11}76.23%{--k:11}76.74%{--k:12}82.79%{--k:12}83.3%{--k:13}89.34%{--k:13}89.86%{--k:14}100%{--k:14}}
@keyframes snt{0%{--t:0}6.35%{--t:0}7.58%{--t:1}12.91%{--t:1}14.14%{--t:2}19.47%{--t:2}20.7%{--t:3}26.02%{--t:3}27.25%{--t:4}32.58%{--t:4}33.81%{--t:5}39.14%{--t:5}40.37%{--t:6}45.7%{--t:6}46.93%{--t:7}52.25%{--t:7}53.48%{--t:8}58.81%{--t:8}60.04%{--t:9}65.37%{--t:9}66.6%{--t:10}71.93%{--t:10}73.16%{--t:11}78.48%{--t:11}79.71%{--t:12}85.04%{--t:12}86.27%{--t:13}91.6%{--t:13}92.83%{--t:14}100%{--t:14}}
.tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:400px;margin:0 auto 10px;text-align:center;font-weight:bold}
.tabs div{position:relative;border:1.5px solid var(--sub);border-radius:16px;padding:3px 0;color:var(--sub)}
.tabs span{position:absolute;inset:-1.5px;border:1.5px solid var(--hi);border-radius:16px;padding:3px 0;background:var(--hi);color:var(--on)}
.net{position:relative;height:184px}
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
</style>
```

行きの途中の状態は、[ジップアップ法](https://zenn.dev/ultimatile/articles/tn-mps-zipup)の途中経過とほとんど同じ形をしています。違いは左側のボンドの太さです。ジップアップ法は進みながらSVDで切り捨てるので左側が細くなり、`StreamingNaive` はQRで進むので太いまま残ります。切り捨ては、右端に着いて標準形が完成してから、帰り道でまとめて行います。

## アルゴリズム詳細

### 行きの掃引（左→右、QR）

$R_0 = 1$ から始めて、$s = 1, \ldots, L-1$ で次を繰り返します。

**Step 1（縮約）**: $B^{[s]}$ を作り、持ち越し $R_{s-1}$ を左から掛けます。

$$
C^{[s]}_{k_{s-1}, \sigma_s', (r, b')} = \sum_{(l, b)} (R_{s-1})_{k_{s-1}, (l, b)} \, B^{[s]}_{(l, b), \sigma_s', (r, b')}
$$

**Step 2（QR）**: 左ボンドと物理脚をまとめて行列とみなし、QR分解します。

$$
C^{[s]}_{(k_{s-1}, \sigma_s'), (r, b')} = \sum_{k_s} Q^{[s]}_{(k_{s-1}, \sigma_s'), k_s} (R_s)_{k_s, (r, b')}
$$

$Q^{[s]}$ をサイト $s$ のテンソルとして確定し、$R_s$ を次のサイトへ持ち越します。

最後のサイトでは分解せず、$C^{[L]} = R_{L-1} B^{[L]}$ をそのまま置きます。QR分解は何も捨てないので、$Q^{[1]} \cdots Q^{[L-1]} C^{[L]}$ は $\ket{\varphi}$ と厳密に等しい状態です。変わったのはゲージだけで、$Q^{[1]}, \ldots, Q^{[L-1]}$ が左標準形になり、直交中心が右端に来ています。

### 帰りの掃引（右→左、SVD）

今度は右端から $s = L, \ldots, 2$ の順に、中心のテンソルを左ボンドと残りの脚に分けてSVDします。

$$
C^{[s]}_{k_{s-1}, (\sigma_s', m_s)} \approx \sum_{m_{s-1} \le D'_\text{MPS}} U_{k_{s-1}, m_{s-1}} \, S_{m_{s-1}} \, V^\dagger_{m_{s-1}, (\sigma_s', m_s)}
$$

$V^\dagger$ を新しいサイトテンソル $M^{[s]}$ とし、$US$ を左隣の $Q^{[s-1]}$ に掛けて新しい中心 $C^{[s-1]}$ にします。このとき左側の $Q$ は左標準形、右側の $M$ は右標準形なので、$S$ は、それまでの切り捨てを済ませた状態のSchmidt係数そのものです。準備で述べた条件が、すべてのカットで満たされています。

### NumPyでの実装

行きと帰りを書くと次のようになります。

```python
import numpy as np


def local_product(w, a):
    """w: (b, d_out, d_in, b'), a: (l, d_in, r) -> (b*l, d_out, b'*r)"""
    t = np.einsum("bpqc,lqr->blpcr", w, a)
    b, l, p, c, r = t.shape
    return t.reshape(b * l, p, c * r)


def streaming_naive(mpo, mps, chi):
    n = len(mps)
    sites = []
    carry = np.eye(1)

    # 行き: 積を作りながらQRで左標準形にする（近似なし）
    for s in range(n):
        c = np.tensordot(carry, local_product(mpo[s], mps[s]), axes=1)
        if s == n - 1:
            sites.append(c)
            break
        k, d, r = c.shape
        q, carry = np.linalg.qr(c.reshape(k * d, r))
        sites.append(q.reshape(k, d, -1))

    # 帰り: 直交中心を左へ運びながらSVDで切り捨てる
    for s in range(n - 1, 0, -1):
        k, d, m = sites[s].shape
        u, sv, vh = np.linalg.svd(sites[s].reshape(k, d * m), full_matrices=False)
        sites[s] = vh[:chi].reshape(-1, d, m)
        sites[s - 1] = np.tensordot(sites[s - 1], u[:, :chi] * sv[:chi], axes=1)
    return sites
```

出力は、直交中心が左端にある右標準形のMPSです。

## ストリーミング化で減るもの、減らないもの

行きの掃引で残るボンド次元 $k_s$ は、QR分解する行列の行数と列数の小さいほうです。

$$
k_s = \min(k_{s-1} d,\; D_\text{MPS} D_\text{MPO})
$$

$k_0 = 1$ から始まるので、左端の近くでは $d, d^2, d^3, \ldots$ と小さい値から増えます。しかし増え方は指数的で、$\log_d (D_\text{MPS} D_\text{MPO})$ サイトほど進めば $D_\text{MPS} D_\text{MPO}$ に届きます。その先のボンドは、先に全部作る素朴法と同じ太さです。

$D_\text{MPS} = 64$、$D_\text{MPO} = 5$、$d = 2$ で、行きの掃引のあとに残るテンソルの要素数の合計を、$B^{[s]}$ を全サイトぶん並べた場合と比べると次のようになります。入力MPSのボンド次元は、開放端のMPSで必要になる値 $\min(64, 2^s, 2^{L-s})$ としました。

| サイト数 $L$ | 要素数の比（行きの掃引後 / $B^{[s]}$ 全部） |
|---|---|
| 10 | 0.19 |
| 20 | 0.74 |
| 40 | 0.92 |
| 100 | 0.97 |

短い鎖では大きく減り、長い鎖ではほとんど減りません。利得は、$B^{[s]}$ の列を別に持たずに済むことと、左端の近くの行列が小さくなることです。計算量とメモリのオーダーは素朴法のままです。

- **行きのQR**: $(D_\text{MPS} D_\text{MPO} d) \times (D_\text{MPS} D_\text{MPO})$ 行列が対象で、サイトあたり $O(D_\text{MPS}^3 D_\text{MPO}^3 d)$。ここが全体を支配する。
- **帰りのSVD**: 右ボンドが切り捨て済みなので $(D_\text{MPS} D_\text{MPO}) \times (d D'_\text{MPS})$ 行列で済み、行きより軽い。
- **メモリ**: 行きの終了時点で $O(L D_\text{MPS}^2 D_\text{MPO}^2 d)$。

ジップアップ法では、太いボンドは掃引中のサイトの局所テンソルにだけ現れ、切り捨てを済ませた左側には残りません。`StreamingNaive` は、太いボンドを鎖の全長にわたって一度持ちます。オーダーを下げるには、次の `forward_cap` で行きのボンドに上限を付ける必要があります。

## 行きのボンドに上限を付ける `forward_cap`

`forward_cap` に整数 $c$ を渡すと、行きの掃引で $k_s$ が $c D'_\text{MPS}$ を超えるサイトだけ、QRの代わりに $c D'_\text{MPS}$ 個までの切り捨てSVDを使います。$U$ を $Q^{[s]}$ の位置に置き、$S V^\dagger$ を持ち越します。行きのボンドが $K = c D'_\text{MPS}$ 以下に収まるので、行きのSVDは $(K d) \times (D_\text{MPS} D_\text{MPO})$ 行列が対象になり、コストは $K d \le D_\text{MPS} D_\text{MPO}$ のとき $O(K^2 d^2 D_\text{MPS} D_\text{MPO})$ に下がります。

代わりに、行きの切り捨ては最適ではなくなります。サイト $s$ で切り捨てるとき、左側の $Q$ は左標準形ですが、右側に残っている $B^{[s+1]} \cdots B^{[L]}$ は標準形ではありません。準備で避けたはずの「片側が正規直交でない切り捨て」を、行きに限って許すことになります。

正規直交からどれだけずれるかは、入力MPSのゲージで変わります。入力が右標準形なら、右側の $A^{[s+1]} \cdots A^{[L]}$ は正規直交で、ずれの原因は $W$ を掛けたことだけです。入力が左標準形だと直交中心は右端にあり、$\ket{\psi}$ のSchmidt係数の大小は、まだ処理していない右側のテンソルに入ったままです。サイト $s$ のSVDにはその大小が見えないので、重要な方向を捨てることがあります。

このため、`forward_cap` を付けた結果は入力MPSのゲージに依存します。同じ $\ket{\psi}$ を右標準形で渡した場合と左標準形で渡した場合の誤差を、密度行列法の誤差との比で示します。

| 行きの上限 | 入力が右標準形 | 入力が左標準形 |
|---|---|---|
| なし（QRのみ） | 1.00 | 1.00 |
| $c = 4$ | 1.00 | 1.00 |
| $c = 2$ | 1.04 | 14.3 |
| $c = 1$ | 4.38 | 30.7 |

条件は、反強磁性Heisenberg鎖（$L = 40$、開放端）のHamiltonianを、Néel状態から時間発展させた $D_\text{MPS} = 32$ のMPSに作用させ、$D'_\text{MPS} = 24$ に圧縮したものです。密度行列法の相対誤差は $2.4 \times 10^{-2}$ でした。

表からは次のことが読み取れます。

- 上限なしでは、入力のゲージによらず密度行列法と同じ誤差になる。行きが厳密なので、入力のゲージは結果に残らない。
- 上限を付けると、左標準形の入力で誤差が大きく悪化しうる。
- 右標準形の入力で $c = 1$ とした場合は、行きの処理がジップアップ法（1掃引で $D'_\text{MPS}$ に切り捨てる版）と同じになり、帰りで切るものが残らない。同じ条件でジップアップ法を実行した誤差の比も4.38だった。

`forward_cap` は、素朴法（上限なし）とジップアップ法（$c = 1$）の間を調整するつまみと見なせます。ただしジップアップ法と違って、`StreamingNaive` は入力を右標準形に直しません。上限を付けるなら、呼び出す側であらかじめ右標準形へ変換しておくのが安全です。十分な $c$ の値は問題に依存するので、上の表の $c = 4$ がいつも十分とは限りません。

## 精度

以下は `forward_cap` を付けない場合の話です。

帰りの掃引の切り捨ては、いずれも状態への直交射影です。あとの射影は前の射影で残した空間の中で行われるので、各ステップで捨てる成分は互いに直交し、誤差は捨てた特異値の二乗和にちょうど等しくなります。

$$
\| \ket{\varphi} - \ket{\tilde{\varphi}} \|^2 = \sum_{s=1}^{L-1} \epsilon_s, \qquad \epsilon_s = \sum_{i > D'_\text{MPS}} (S^{(s)}_i)^2
$$

さらに、射影で特異値が増えることはないので、$\epsilon_s$ は $\ket{\varphi}$ をカット $s$ だけで最適に切ったときの誤差を超えません。ボンド次元 $D'_\text{MPS}$ のどんなMPSも、各カットの最適な切り捨てより誤差を小さくはできないので、最良のMPSとの比較で次の保証が得られます[^oseledets2011]。

$$
\| \ket{\varphi} - \ket{\tilde{\varphi}} \| \le \sqrt{L-1} \, \min_{\text{bond} \le D'_\text{MPS}} \| \ket{\varphi} - \ket{\chi} \|
$$

1掃引で左右どちらかから確定していく貪欲法なので、変分最適ではありません。この点は[密度行列法](https://zenn.dev/ultimatile/articles/tn-mpo-density-matrix)と同じです。両者は、ターゲットの厳密なSchmidt分解で順に切るという同じ操作を、係数行列のSVDで行うか、密度行列 $\rho$ の対角化で行うかの違いで、掃引の向きを揃えれば丸め誤差を除いて同じ結果になります。

違いが出るのは小さい特異値です。$\rho$ の固有値は特異値の二乗なので、最大の特異値に対する比が $\sqrt{\varepsilon_\text{mach}} \sim 10^{-8}$ 程度を下回る特異値は、倍精度では $\rho$ の丸め誤差に埋もれていきます。素朴法は $\rho$ を作らないので、この下限がありません。Schmidt係数が1桁ずつ減っていく20サイトの状態に恒等演算子のMPOを掛けて圧縮すると、相対誤差は次のようになりました。

| $D'_\text{MPS}$ | 素朴法 | 密度行列法 |
|---|---|---|
| 6 | $1.0 \times 10^{-6}$ | $1.0 \times 10^{-6}$ |
| 8 | $1.0 \times 10^{-8}$ | $1.0 \times 10^{-8}$ |
| 10 | $1.0 \times 10^{-10}$ | $1.9 \times 10^{-9}$ |
| 12 | $1.0 \times 10^{-12}$ | $1.7 \times 10^{-9}$ |

## Ariadnetorの実装との対応

本体は[`apply/mod.rs`](https://github.com/ultimatile/ariadnetor/blob/main/crates/ariadnetor-mps/src/apply/mod.rs)の `apply_streaming_naive_dense` です。本記事の記号とは次のように対応します。

| コード | 本記事 |
|---|---|
| `local_product_dense` の戻り値 | $B^{[s]}$ |
| `carry` | $R_{s-1}$（QRの $R$、または $S V^\dagger$） |
| `carry` を掛けたあとの `p` | $C^{[s]}$ |
| `tensors` に積まれるもの | $Q^{[1]}, \ldots, Q^{[L-1]}, C^{[L]}$ |
| `chi_max_forward` | 行きの上限 $c D'_\text{MPS}$ |
| `finish_dense` | 帰りの掃引 |

コードを読むときに引っかかりやすい点が3つあります。

- `params` が `None` なら帰りの掃引をしない。行きの結果がそのまま返り、近似なしの $\hat{W}\ket{\psi}$ になる。
- `forward_cap` は `chi_max` とセットで効く。上限が `chi_max` の倍数で決まるので、`chi_max` を指定せず打ち切り誤差だけを指定した場合、行きは常にQRになる。
- 帰りの掃引は、前節までの説明より回数が多い。`finish_dense` は、直交中心を指定位置（既定は左端）へ移す掃引をしてから、汎用の `truncate_dense` を呼ぶ。`truncate_dense` は、既定では左端から右端へ切り捨て掃引をかけ、同じ上限のまま左端へ戻る。`chi_max` だけを指定した場合、切り捨ては最初の右向きの掃引で済み、戻りでは何も捨てない。したがって、向きが左右反転するだけで、前節の誤差の評価はそのまま成り立つ。

## 使いどころ

- **他の手法の検証**: 圧縮誤差以外の近似が入らないので、ジップアップ法や変分フィッティング法の結果を比べる基準になる。
- **$D_\text{MPO}$ が小さい計算**: 重さは $D_\text{MPO}^3$ で効くので、$D_\text{MPO}$ が小さければ負担も小さい。入力を標準形に直す前処理や、初期値の用意も要らない。
- **小さいSchmidt係数まで残したい計算**: 密度行列法の下限より高い精度が要るとき。

逆に、$D_\text{MPO}$ が大きい計算には向きません。まず[ジップアップ法](https://zenn.dev/ultimatile/articles/tn-mps-zipup)や[密度行列法](https://zenn.dev/ultimatile/articles/tn-mpo-density-matrix)を検討し、精度が足りなければ[変分フィッティング法](https://zenn.dev/ultimatile/articles/tn-mpo-variational-fitting)で仕上げるのがよいでしょう。

## まとめ

1. **問題**: $\hat{W}\ket{\psi}$ をボンド次元 $D'_\text{MPS}$ のMPSで近似したい。素朴法は、積を厳密に作ってから標準形にして切り捨てる。
2. **行きの掃引**: 左から右へ、$B^{[s]}$ を作る、持ち越しを掛ける、QR分解する、を繰り返す。近似は入らず、右端に着くと左標準形になっている。
3. **帰りの掃引**: 右から左へSVDで切り捨てる。左右が正規直交なので、特異値がSchmidt係数に一致する。
4. **ストリーミング化の効果**: 積の構成とQR掃引を1回にまとめ、中間の $B^{[s]}$ の列を持たない。鎖の中央のボンドの太さは変わらず、オーダーは素朴法と同じ。
5. **`forward_cap`**: 行きのボンドに上限を付けて軽くする。行きの切り捨ては最適でなくなり、入力のゲージに依存する。
6. **精度**: 上限なしなら最良のMPSの $\sqrt{L-1}$ 倍以内。密度行列法と同じ切り捨てを、特異値を二乗せずに行う。

[^oseledets2011]: I. V. Oseledets, "Tensor-Train Decomposition", [SIAM J. Sci. Comput. **33**, 2295 (2011)](https://doi.org/10.1137/090752286).

---
title: "Newton-Schulz法によるユニタリProcrustes問題の反復解法"
emoji: "🦀"
type: "tech" # tech: 技術記事 / idea: アイデア
topics: ["線形代数", "深層学習"]
published: false
register: joutai
---

## はじめに

[前回の記事](https://zenn.dev/ultimatile/articles/unitary-procrustes)では、ユニタリProcrustes問題の（特殊形の）解が特異値分解で得られることを示した。これは直接法に分類される^[厳密には特異値分解に反復解法を使用すると反復法となる。]。今回は、同じ解を行列積だけからなる反復で近似するNewton-Schulz法を紹介する。後で見るように計算量のオーダー自体は特異値分解と変わらないが、計算が行列積に集約されるためGPUなどの並列計算機で高速に回せ、低精度で十分な場面では少数回の反復で済む。この性質から、Newton-Schulz法は深層学習のオプティマイザ [Muon](https://kellerjordan.github.io/posts/muon/) の中核となる演算として使われている。

## ユニタリProcrustes問題の定式化

前回の記事で示したように、与えられた $B \in \mathbb{C}^{n\times n}$ に対してFrobeniusノルムで最も近いユニタリ行列は

$$
A_\mathrm{opt} = \argmin_{\{A \mid A^\dagger A = AA^\dagger = I_n\}} \|A - B\|_\mathrm{F}^2 = UV^\dagger
$$

で与えられる[^standard]。ただし $B = U\Sigma V^\dagger$ は $B$ の特異値分解とする。本記事では $B$ は正則、すなわちすべての特異値が正であると仮定する。特異な $B$ ではユニタリ極因子が一意に定まらず、後述の反復でもゼロ特異値が動かないためである（収束性の節で触れる）。

この $UV^\dagger$ は $B$ の[極分解](https://en.wikipedia.org/wiki/Polar_decomposition)におけるユニタリ因子である。実際 $B = U\Sigma V^\dagger = (UV^\dagger)(V\Sigma V^\dagger)$ と分けると、$Q := UV^\dagger$ はユニタリ、$H := V\Sigma V^\dagger$ はHermite半正定値となり、$B = QH$ はまさに極分解である。したがってユニタリProcrustes問題を解くことは、$B$ のユニタリ極因子 $Q$ を求めることと等価である。

ここで $Q = UV^\dagger$ の見方を一つ与えておく。$UV^\dagger = U I_n V^\dagger$ は、$B = U\Sigma V^\dagger$ の特異値（$\Sigma$ の対角成分）をすべて $1$ に置き換え、特異ベクトル $U, V$ はそのまま残した行列である。この特徴づけは後の収束性解析で使う。以下では、特異値分解を陽に計算せず $Q$ へ至る反復を、直交性からのずれの最小化として導く。

## 行列値函数の勾配

次節ではNewton-Schulz反復を、ある実数値の目的函数の勾配降下として導く。その準備として、ここでは行列を変数とする実数値函数の勾配を定義し、勾配を行列のまま式変形して求めてよいことを正当化しておく。

実数値函数 $f\colon\mathbb{C}^{m\times n}\to\mathbb{R}$ を考え、$X$ を $X+\mathrm{d}X$ と動かしたときの1次の変化 $\mathrm{d}f$ が

$$
\mathrm{d}f=\langle\nabla f,\mathrm{d}X\rangle_{\mathbb{R}},\qquad
\langle A,B\rangle_{\mathbb{R}}\coloneqq\operatorname{Re}\langle A,B\rangle=\operatorname{Re}\operatorname{tr}(A^\dagger B)
$$

を満たす行列 $\nabla f$ を、$f$ の点 $X$ での勾配と定義する。$\langle\cdot,\cdot\rangle_{\mathbb{R}}$ はFrobenius内積 $\langle A,B\rangle=\operatorname{tr}(A^\dagger B)$ の実部であり、$\mathbb{C}^{m\times n}$ を実 $2mn$ 次元空間とみなしたときのEuclid内積に一致する。$f$ が実数値で $\mathrm{d}f$ も実数なので、内積も実部を取った実内積を用いる。$\langle\cdot,\cdot\rangle_{\mathbb{R}}$ は非退化なので、この条件を任意の $\mathrm{d}X$ について満たす行列は高々一つであり、勾配は一意に定まる。

成分で書けば、この勾配はWirtinger微分で表せる。行列 $X$ の各成分を $X_{ij}=a_{ij}+\mathrm{i}b_{ij}$（$a_{ij},b_{ij}\in\mathbb{R}$）と分け、$f$ を $2mn$ 個の実変数の函数とみなして全微分を取ると、[以前の記事](https://zenn.dev/ultimatile/articles/imaginary-time-evolution-and-steepest-descent#%E5%AE%9F%E5%80%A4%E5%87%BD%E6%95%B0%E3%81%AE%E6%9C%80%E6%80%A5%E9%99%8D%E4%B8%8B%E6%96%B9%E5%90%91%E3%81%AF%E3%81%AB%E9%96%A2%E3%81%99%E3%82%8B%E5%8B%BE%E9%85%8D%E3%81%A0%E3%81%91%E3%81%A7%E6%9B%B8%E3%81%91%E3%82%8B)のベクトルの場合と同じ計算により

$$
\mathrm{d}f=\sum_{i=1}^{m}\sum_{j=1}^{n}2\operatorname{Re}\left(\frac{\partial f}{\partial X_{ij}}\mathrm{d}X_{ij}\right)=\operatorname{Re}\operatorname{tr}\!\left(\left(2\frac{\partial f}{\partial X^*}\right)^{\!\dagger}\mathrm{d}X\right)
$$

が得られる。ここで $\partial/\partial X_{ij}^*\coloneqq\frac{1}{2}(\partial/\partial a_{ij}+\mathrm{i}\,\partial/\partial b_{ij})$ はWirtinger微分であり、$(\partial f/\partial X^*)_{ij}=\partial f/\partial X_{ij}^*$ である。したがって勾配は

$$
\nabla f=2\frac{\partial f}{\partial X^*}
$$

と具体的に書ける。

この一意性より、成分ごとのWirtinger微分を経由しなくても、$\mathrm{d}f$ を行列のまま式変形して $\operatorname{Re}\operatorname{tr}(G^\dagger \mathrm{d}X)$ の形に整理し $G$ を読み取れば、それが勾配 $\nabla f$ である。次節ではこの方法で勾配を求める。

## Newton-Schulz法

$Q$ は $Q^\dagger Q = I_n$ を満たすユニタリ行列であった。そこで、$B$ から出発して直交性 $X^\dagger X = I_n$ からのずれを縮める方向に $X$ を動かすことを考える。ずれを測る目的函数

$$
f(X) = \frac{1}{4}\left\|X^\dagger X - I_n\right\|_\mathrm{F}^2
$$

を最小化する勾配降下から、Newton-Schulz反復が導かれる。

前準備の方法で、この $f$ の勾配を行列のまま式変形して求める。$X^\dagger X - I_n$ はHermiteなので $f(X) = \frac{1}{4}\operatorname{tr}\!\big((X^\dagger X - I_n)^2\big)$ である。$M := X^\dagger X - I_n$ とおくと $\mathrm{d}M = (\mathrm{d}X)^\dagger X + X^\dagger \mathrm{d}X$ なので、

$$
\mathrm{d}f = \frac{1}{2}\operatorname{tr}(M\,\mathrm{d}M) = \operatorname{Re}\operatorname{tr}\!\big((XM)^\dagger \mathrm{d}X\big)
$$

となる。2つ目の等号は、$M$ がHermiteであることから現れる2項が複素共役となり、その和が実部に等しくなるためである。$\mathrm{d}f = \langle XM, \mathrm{d}X\rangle_{\mathbb{R}}$ と読めば、勾配の一意性より $\nabla f = XM = X(X^\dagger X - I_n)$ である。

勾配降下のステップは、ステップ幅 $\eta$ を用いて

$$
X_{k+1} = X_k - \eta\,X_k(X_k^\dagger X_k - I_n) = X_k + \eta\,X_k(I_n - X_k^\dagger X_k)
$$

と書ける。ここで $\eta = \dfrac{1}{2}$ ととると

$$
X_{k+1} = \frac{1}{2}X_k\left(3 I_n - X_k^\dagger X_k\right), \qquad X_0 = \frac{B}{\alpha}
$$

が得られる。これがNewton-Schulz反復である。$\alpha$ は後述の収束条件を満たすように選ぶスケーリング定数で、$X_0$ を $B$ に比例させて初期値の特異ベクトルを $B$ と揃える。この反復は逆行列も特異値分解も含まず、行列積のみで計算できる[^higham2008]。$\eta = \frac{1}{2}$ という値は単なる一例でなく、収束性の節で見るように2次収束を与える特別な選択である。

なお目的函数を $\|XX^\dagger - I_n\|_\mathrm{F}^2$ の側にとると左乗法形 $\frac{1}{2}(3 I_n - X_kX_k^\dagger)X_k$ が出るが、$X(3 I_n - X^\dagger X) = (3 I_n - XX^\dagger)X$ なので正方行列では一致する。

1反復の計算量は、$X_k^\dagger X_k$ と $X_k(3 I_n - X_k^\dagger X_k)$ の2回の行列積からなり $O(n^3)$、$T$ 反復で $O(T n^3)$ である。特異値分解も $O(n^3)$ なのでオーダーは下がらない。Newton-Schulz法の利点はオーダーの低減ではなく、計算が行列積へ集約され並列計算機で高速に回せる点である。

この反復が特異ベクトルを保存することを確認する。

::: details 特異ベクトルが保存されることの確認

$X_k$ の特異値分解を $X_k = U\Sigma_k V^\dagger$ とおく。$X_k^\dagger X_k = V\Sigma_k^2 V^\dagger$ なので、

$$
X_{k+1} = \frac{1}{2}U\Sigma_k V^\dagger \cdot V\left(3 I_n - \Sigma_k^2\right)V^\dagger = U\left[\frac{1}{2}\Sigma_k\left(3 I_n - \Sigma_k^2\right)\right]V^\dagger
$$

となる。$U, V$ は $k$ に依らず一定で、各特異値 $\sigma$ だけが

$$
g(\sigma) = \frac{1}{2}\sigma\left(3 - \sigma^2\right)
$$

に従って更新される。反復が $X_k$ の奇数次のべき（$X_k$ と $X_k X_k^\dagger X_k$）のみで書ける、すなわち $g$ が奇函数であることがこの特異ベクトル保存の理由である。

:::

したがって反復全体は、各特異値に対するスカラー写像 $\sigma_{k+1} = g(\sigma_k)$ に帰着する。$\sigma = 1$ はこの写像の不動点であり（$g(1) = \frac{1}{2}\cdot 1\cdot(3-1) = 1$）、すべての特異値が $1$ に収束すれば

$$
X_k \to U I_n V^\dagger = UV^\dagger = A_\mathrm{opt}
$$

となる。

## 収束性とスケーリング

不動点 $\sigma = 1$ の近傍での収束の速さは $g'(\sigma) = \frac{3}{2}(1 - \sigma^2)$ からわかる。$g'(1) = 0$ なので $\sigma = 1$ は2次収束の不動点である。実際 $\epsilon_k := \sigma_k - 1$ とおいて展開すると、

$$
\sigma_{k+1} - 1 = -\frac{1}{2}\epsilon_k^2(\sigma_k + 2)
$$

が成り立ち^[$g(1+\epsilon) = \frac{3}{2}(1+\epsilon) - \frac{1}{2}(1+\epsilon)^3 = 1 - \frac{3}{2}\epsilon^2 - \frac{1}{2}\epsilon^3 = 1 - \frac{1}{2}\epsilon^2(3+\epsilon)$ であり、$3+\epsilon = \sigma_k + 2$ である。]、誤差が各ステップで2乗されていくため収束は速い。

この2次収束は、前節でステップ幅を $\eta = \frac{1}{2}$ にとったことの帰結である。一般の $\eta$ では各特異値の写像は $g_\eta(\sigma) = \sigma + \eta\,\sigma(1 - \sigma^2)$ となり、不動点 $\sigma = 1$ での微分は $g_\eta'(1) = 1 - 2\eta$ である。これが $0$ になって2次収束するのは $\eta = \frac{1}{2}$ のときに限り、$0 < \eta < \frac{1}{2}$ なら $g_\eta'(1) \in (0, 1)$ で1次収束にとどまる（$\frac{1}{2} < \eta < 1$ でも $|g_\eta'(1)| < 1$ なので、局所的には符号を交互に振りながら1次収束する）。直交化欠損の勾配降下という見方とNewton法由来の2次収束は、この $\eta = \frac{1}{2}$ で結びつく。本文の $g$ はまさに $g_{1/2}$ である。

一方で、初期の特異値が $1$ から離れすぎていると収束しない。収束する初期値の範囲は次の通りである。

::: details 収束域が $(0, \sqrt{3})$ であることの確認

$g(\sigma) = \frac{1}{2}\sigma(3 - \sigma^2)$ は $\sigma \in (0, \sqrt{3})$ で正、$\sigma = \sqrt{3}$ で $0$、$\sigma > \sqrt{3}$ で負である。$(0, \sqrt{3})$ 上での最大値は $\sigma = 1$ における $g(1) = 1$ なので、$g$ は $(0, \sqrt{3})$ を $(0, 1]$ に写す。さらに $(0, 1]$ 上では

$$
g(\sigma) - \sigma = \frac{1}{2}\sigma(1 - \sigma^2) \geq 0
$$

であり、$g$ は単調増加で上限 $1$ に向かうため、$\sigma = 1$ に収束する。逆に初期値が $\sqrt{3}$ を超えると $g(\sigma) < 0$ となって符号が反転し、$1$ へは収束しない。$g$ は奇函数なので $-1$ も不動点であり、符号反転後に $-1$ 側へ収束する場合もあれば、初期値によっては振動・発散する場合もある。$-1$ に収束した成分は符号の反転した極因子を与えるため、いずれにせよ目的の $UV^\dagger$ は得られない。

:::

よって反復が収束するのは、$X_0 = B/\alpha$ のすべての特異値が $(0, \sqrt{3})$ に入る場合である。最大特異値について $\sigma_{\max}(B)/\alpha < \sqrt{3}$、すなわち $\alpha > \sigma_{\max}(B)/\sqrt{3}$ であればよい。最大特異値そのもの（$=\|B\|_2$）を求めると結局特異値分解が要るので、実用上は安価に計算できる $\alpha = \|B\|_\mathrm{F}$ を使う。$\|B\|_\mathrm{F} = \sqrt{\sum_i \sigma_i^2} \geq \sigma_{\max}(B)$ より $X_0$ の最大特異値は $1$ 以下となり、収束域 $(0, \sqrt{3})$ へ確実に収まる。

なお最小特異値が $0$（$B$ が特異）の場合、その特異値は $g(0) = 0$ のまま動かず $1$ に到達しない。これは極分解のユニタリ因子が一意に定まらない状況を表す。冒頭で $B$ を正則と仮定したのはこのためである。

## 正確に計算するなら

正確な解が必要なら、素のNewton-Schulzより、極分解を頑健に計算する反復を使うほうがよい。NVIDIAの [cuSOLVER](https://docs.nvidia.com/cuda/cusolver/) には極分解を経由するSVDルーチン `cusolverDnXgesvdp` があり、極分解 $B = QH$ を求めてから $H$ をHermite固有値分解してSVDを組み立てる。ドキュメントによれば、QR分解ベースの `gesvd` より大幅に速いとされる。

ここで使われる反復は本記事の素のNewton-Schulzではなく、QDWH（QRベースの動的重み付きHalley反復）である[^nakatsukasa2010][^nakatsukasa2013]。QDWHは3次収束で高々約6反復、悪条件やランク落ちにも頑健で、$\sigma \approx 0$ 付近でも摂動を入れて対処する。素のNewton-Schulzは $\sigma \approx 0$ で収束が鈍く、スケーリングを誤ると発散する（収束域 $(0, \sqrt{3})$）ため、正確なSVD計算にはこうした頑健な反復が用いられる。

## Muonにおける近似直交化

素のNewton-Schulzが活きるのは、正確さより速さが優先される低精度の直交化である。深層学習のオプティマイザ [Muon](https://kellerjordan.github.io/posts/muon/)（MomentUm Orthogonalized by Newton-Schulz）は、行列パラメータの勾配モメンタム $M$ を直交化してから更新する。ここでの直交化は $M$ に最も近い（半）直交行列を求める操作で、$M$ が正方なら本記事のユニタリProcrustes問題（実行列なら直交Procrustes問題）そのものである。$M$ が矩形の場合は $O^\top O = I$ または $OO^\top = I$ を満たす半直交行列への最近接問題となるが、以下の議論は同様に成り立つ。Muonはこの直交化を、特異値分解ではなくNewton-Schulz反復で近似する。

ただしMuonが使うのは本記事の3次反復ではなく、係数を調整した5次の変種である（$M$ は実行列なので随伴 $\dagger$ は転置 $\top$ になる）。

$$
X_{k+1} = a X_k + b\,(X_k X_k^\top)X_k + c\,(X_k X_k^\top)^2 X_k, \qquad (a, b, c) = (3.4445,\ -4.7750,\ 2.0315)
$$

特異値へのスカラー写像は $\phi(x) = ax + bx^3 + cx^5$ である[^muon]。これも $X_k$ の奇数次多項式なので、本記事と同じく特異ベクトルを保存し、特異値だけに $\phi$ が作用する。違いは係数の振り方にある。

- 本記事の3次 $\phi(x) = \frac{3}{2}x - \frac{1}{2}x^3$ は $\phi(1) = 1$、$\phi'(1) = 0$ で、特異値を $1$ へ2次収束させる正確志向の選択である。
- Muonの5次は初項の傾きを $a = 3.4445$ と大きくとり、小さい特異値を一気に $1$ 付近へ持ち上げる。代わりに $\phi(1) = 0.701$ で $1$ すら不動点でなく、約5反復で特異値を $[0.7, 1.3]$ 程度の帯へ押し込めば十分という割り切りになっている。

この係数の決め方も、Jordanのブログでは極限 $\lim_{N\to\infty}\phi^N(x)$ が $[0.7, 1.3]$ に入るという制約のもとで $a$ を最大化する、として与えている。$\varepsilon \approx 0.3$ までの不正確さは損失曲線を悪化させない、という観察が根拠である。$a$ が大きいほど小さい特異値が速く持ち上がるので、少数反復で済む。

正確さを捨てて少数ステップを取れるのは、勾配の前処理という用途では極因子を正確に求める必要がないからである。低精度で回せて、行列積だけなので学習ループ内で微分可能なまま高速に実行できることのほうが優先される。

## まとめ

ユニタリProcrustes問題の解 $A_\mathrm{opt} = UV^\dagger$ は $B$ のユニタリ極因子であり、$B$ が正則なら、特異値分解を陽に計算せずとも、行列積のみからなるNewton-Schulz反復

$$
X_{k+1} = \frac{1}{2}X_k\left(3 I_n - X_k^\dagger X_k\right), \qquad X_0 = \frac{B}{\|B\|_\mathrm{F}}
$$

で求められる。この反復は $B$ の特異値を $1$ へ2次収束で近づけ、$X_k \to A_\mathrm{opt}$ となる。計算量のオーダーは特異値分解と同じ $O(n^3)$ で、利点はオーダーの低減ではなく計算が行列積へ集約される点にある。正確な極分解やSVDが必要なら、頑健なQDWHを使う cuSOLVER `gesvdp` のような実装が適し、素のNewton-Schulzが活きるのは、低精度で十分かつ微分可能性や少数反復が効く、Muonのような直交化である。

## 余談: 直交化の精度と学習

最後に与太話を一つ。X上で、Muonの直交化をNewton-SchulzよりさらにSVDに近い精度で行うと、かえって検証損失が悪化したという観察が報告されている。直交化に乗るノイズがむしろ学習に効いているのではないか、という見立てである。なお高精度な直交化反復を提案する Polar Expressの論文[^amsel2025]自体は、Muonへの適用で検証損失が改善したと報告しており、この観察は個別のX投稿での報告であって同論文の主張とは別のものである。

個人の観察で裏付けのある結果ではない。ただ、$\varepsilon \approx 0.3$ までの不正確さは損失を悪化させないというJordanのブログの観察とは整合的で、それを「不正確さは無害」から「不正確さはむしろ有益」へ一歩進めた格好になっている。なぜ荒い直交化で足りるどころか有利になりうるのか、と考えると興味深い。

@[tweet](https://x.com/Creative_Math_/status/2067406111485854079)

[^standard]: 本来のユニタリProcrustes問題は、与えられた $B, C$ に対して $\|AB - C\|_\mathrm{F}$ をユニタリ行列 $A$ の範囲で最小化する標準形として述べられる。この標準形も解き方は同じである。$\|AB - C\|_\mathrm{F}^2$ のうち $A$ に依存するのは $-2\operatorname{Re}\operatorname{tr}(C^\dagger AB)$ の項だけなので、$CB^\dagger$ の特異値分解 $CB^\dagger = W\Sigma Z^\dagger$ を用いて $A_\mathrm{opt} = WZ^\dagger$、すなわち $CB^\dagger$ のユニタリ極因子が解となる。本記事が扱うのは $B$ を $I_n$、$C$ を本文の $B$ と読み替えた特殊形で、このとき $CB^\dagger$ は本文の $B$ そのものになる。

[^nakatsukasa2010]: Y. Nakatsukasa, Z. Bai and F. Gygi, "Optimizing Halley's Iteration for Computing the Matrix Polar Decomposition", [SIAM J. Matrix Anal. Appl. **31**, 2700 (2010)](https://doi.org/10.1137/090774999). QDWHの構成。

[^nakatsukasa2013]: Y. Nakatsukasa and N. J. Higham, "Stable and Efficient Spectral Divide and Conquer Algorithms for the Symmetric Eigenvalue Decomposition and the SVD", [SIAM J. Sci. Comput. **35**, A1325 (2013)](https://doi.org/10.1137/120876605). QDWHによるSVD・固有値分解の構成。

[^muon]: 係数と「$1$ へ厳密に収束させず帯に収める」設計の根拠は [Keller Jordan のブログ記事](https://kellerjordan.github.io/posts/muon/)を参照。

[^higham2008]: N. J. Higham, [_Functions of Matrices: Theory and Computation_](https://doi.org/10.1137/1.9780898717778) (SIAM, 2008). ユニタリ極因子を反復で求める手法とその収束性については8章を参照。

[^amsel2025]: N. Amsel et al., "The Polar Express: Optimal Matrix Sign Methods and Their Application to the Muon Algorithm", [arXiv:2505.16932](https://arxiv.org/abs/2505.16932) (2025).

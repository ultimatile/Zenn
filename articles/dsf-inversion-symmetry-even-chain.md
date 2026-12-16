---
title: "偶数サイトの開放端鎖で、実時間発展から求めた S(q,ω) が S(-q,ω) と一致しない理由"
emoji: "🦀"
type: "tech"
topics: ["物理", "dmrg", "テンソルネットワーク"]
published: false
register: almost
---

## 起きたこと

スピン1/2 Heisenberg 鎖の[動的構造因子](https://en.wikipedia.org/wiki/Dynamic_structure_factor) $S(q,\omega)$ を、[DMRG](https://en.wikipedia.org/wiki/Density_matrix_renormalization_group) で求めた基底状態と [TEBD](https://en.wikipedia.org/wiki/Time-evolving_block_decimation) による実時間発展から計算しました。$S(q,\omega)=S(-q,\omega)$ を仮定せずに $q$ と $-q$ を別々に計算したところ、両者が一致しませんでした。

最初は有限ボンド次元や Trotter 分解の誤差を疑いましたが、同じ量を厳密対角化で計算しても差は残ります。12サイトの鎖で、$q\neq\pi$ の運動量での $S$ の最大値 0.23 に対して、差は最大 0.070 です。差の出どころは数値誤差ではなく、偶数サイトの開放端鎖という系そのものにあります。以下では、差がどの量で決まるか、偶数鎖でその量がなぜ消えないか、偶数鎖のまま対称な $S(q,\omega)$ を得るにはどうするか、を順に見ます。

## 計算の設定

Hamiltonian は開放端の $n$ サイト鎖

$$
H = J\sum_{x=0}^{n-2} \bm{S}_x\cdot\bm{S}_{x+1},\qquad J=1
$$

です。サイト番号は $x=0,\dots,n-1$ とします。

![開放端のスピン1/2 Heisenberg 鎖。サイト0からn−1が交換相互作用Jで結合している](/images/dsf-inversion-symmetry-even-chain/chain-model.png)
*開放端のスピン1/2 Heisenberg 鎖*

参照サイト $c=n/2$ に $S^z_c$ を掛けた状態を時間発展させ、各サイトとの相関

$$
C_{xc}(t) = \langle\psi_0|\,S^z_x\, e^{-i(H-E_0)t}\, S^z_c\,|\psi_0\rangle
$$

を測ります。ここで $|\psi_0\rangle$ は基底状態、$E_0$ はそのエネルギーです。1回の時間発展で全サイト $x$ の相関が得られるので、中央の1サイトを参照点にするのは実時間発展で DSF を求めるときの標準的なやり方です。

これを空間と時間について Fourier 変換します。時間方向は窓 $e^{-\eta t}$ を掛けた片側変換で、

$$
S_c(q,\omega) = \frac{1}{\pi}\,\mathrm{Re}\int_0^\infty dt\, e^{i\omega t} e^{-\eta t} \sum_x e^{-iq(x-c)}\, C_{xc}(t)
$$

とします。添字の $c$ は参照サイトを表します。$\eta=0.5$、$\omega\in[0,4]$、$q=2\pi k/n$ とし、この記事の数値はすべて、全スピンの $z$ 成分を固定したセクター（$n=12$ で次元 924、後で対照に使う $n=13$ で 1716）の完全対角化から、次節の Lehmann 表示で求めました。時間の離散化や打ち切りによる誤差は含みません。

## 差を決めている量

固有状態による展開（Lehmann 表示）で書くと、差の出どころが見えます。固有状態を $|m\rangle$、励起エネルギーを $\omega_m=E_m-E_0$ とし、行列要素を $s_x^{(m)}=\langle m|S^z_x|\psi_0\rangle$ と書きます。$H$ と $S^z_x$ は実行列なので、固有ベクトルを実に取れば $s_x^{(m)}$ は実数です。このとき

$$
A_m(q) = \sum_x e^{-iq(x-c)}\, s_x^{(m)} s_c^{(m)}
$$

を使って、上の片側変換は

$$
S_c(q,\omega) = \sum_m \left[\mathrm{Re}\,A_m(q)\,\frac{\eta/\pi}{(\omega-\omega_m)^2+\eta^2} - \mathrm{Im}\,A_m(q)\,\frac{(\omega-\omega_m)/\pi}{(\omega-\omega_m)^2+\eta^2}\right]
$$

になります。$s_x^{(m)}$ が実数なので $A_m(-q)=A_m(q)^*$ で、実部は $q$ について偶、虚部は奇です。したがって

$$
S_c(q,\omega)-S_c(-q,\omega) = -\frac{2}{\pi}\sum_m \mathrm{Im}\,A_m(q)\,\frac{\omega-\omega_m}{(\omega-\omega_m)^2+\eta^2}
$$

で、差は Lorentz 型のピークではなく、各励起の周りで符号が反転する分散型の形をとります[^two-sided]。その係数は

$$
\mathrm{Im}\,A_m(q) = -\,s_c^{(m)}\sum_{r\ge 1}\sin(qr)\left(s_{c+r}^{(m)}-s_{c-r}^{(m)}\right)
$$

です。$r=-n/2$ のサイトだけは $+r$ 側に相手がいませんが、$q=2\pi k/n$ では $\sin(-qn/2)=0$ なので寄与しません。時間領域に戻すと、$S_c(q,\omega)=S_c(-q,\omega)$ が成り立つのは、すべての $r$ と $t$ で

$$
C_{c+r,c}(t) = C_{c-r,c}(t)
$$

が成り立つとき、つまり相関が参照サイトの左右で鏡映対称なときです。

[^two-sided]: 窓を $e^{-\eta|t|}$ とした両側の Fourier 変換で定義すると、$S_c(q,\omega)=\sum_m A_m(q)\,\frac{\eta/\pi}{(\omega-\omega_m)^2+\eta^2}$ 自体が複素数になり、その虚部が $q$ について奇になります。片側変換の実部をとった本文の定義では、同じ $\mathrm{Im}\,A_m$ が分散型の項として実数の値に混ざります。

## 偶数鎖には鏡映中心のサイトがない

![n=6とn=7の開放端鎖。n=6では鏡映中心がサイト2と3の間のボンド上にあり、参照サイトc=3は中心からずれている。n=7では鏡映中心がサイト3の上にあり、参照サイトc=3と一致する](/images/dsf-inversion-symmetry-even-chain/mirror-center.png)
*偶数鎖（$n=6$）と奇数鎖（$n=7$）の鏡映中心と参照サイト*

開放端鎖の鏡映 $x\mapsto n-1-x$ の中心は $(n-1)/2$ です。$n$ が奇数ならこれはサイト $c=(n-1)/2$ で、そこを参照点にすれば $C_{c+r,c}=C_{c-r,c}$ は $H$ と基底状態の鏡映対称性から厳密に成り立ちます。$n$ が偶数だと中心はボンド $(n/2-1,\,n/2)$ の上にあり、どのサイトを参照点にしても中心から半サイトずれます。$n=12$、$c=6$ なら、左端までは6サイト、右端までは5サイトです。

周期境界の鎖ではこの問題は起きません。並進対称性があるので、鏡映 $x\mapsto 2c-x \pmod n$ はどのサイト $c$ についても対称操作になり、その軸は $c$ と反対側のサイト（$n$ が偶数のとき）またはボンド（奇数のとき）を通ります。偶数鎖でも、参照サイトはつねに鏡映中心です。

![n=6の周期境界の鎖。参照サイトc=3と反対側のサイト0を通る鏡映軸があり、c=3は鏡映中心になっている](/images/dsf-inversion-symmetry-even-chain/periodic-mirror.png)
*周期境界の鎖（$n=6$）では、参照サイトを通る鏡映軸がとれる*

開放端の偶数鎖で参照サイトが鏡映中心からずれている影響は、時間発展の前の基底状態の相関にすでに表れています。$n=12$ の基底状態で最近接の相関 $\langle\bm{S}_x\cdot\bm{S}_{x+1}\rangle$ を測ると次のようになります。

![n=12の開放端Heisenberg鎖の基底状態の最近接相関。値は鏡映中心(ボンド(5,6)の上)について対称に並ぶ。参照サイトc=6から見ると、左隣との相関は−0.3365、右隣との相関は−0.5540で異なる](/images/dsf-inversion-symmetry-even-chain/bond-energy.png)
*$n=12$ の基底状態の最近接相関 $\langle\bm{S}_x\cdot\bm{S}_{x+1}\rangle$。各棒は下のサイト $x$ と $x+1$ の間の値*

値は鏡映中心について対称に並んでいて、基底状態そのものは鏡映対称です。しかし参照サイト $c=6$ から見ると、左隣のサイト5との相関は −0.3365、右隣のサイト7との相関は −0.5540 で、左右が違います。基底状態は全スピン 0 の一重項なので $\langle S^z_x S^z_{x+1}\rangle=\langle\bm{S}_x\cdot\bm{S}_{x+1}\rangle/3$ で、$t=0$ ですでに $C_{5,6}(0)-C_{7,6}(0)=(-0.3365+0.5540)/3=0.0725$ の左右差があります。$|C_{xc}(0)|$ の最大値は $C_{6,6}(0)=1/4$ です。


## cos 重みは鏡映ペアの平均と同じ

偶数鎖のまま対称な $S(q,\omega)$ を得る一番簡単な方法は、平面波 $e^{-iq(x-c)}$ の代わりに $\cos q(x-c)$ で重みを付けることです。

$$
S^{\cos}_c(q,\omega) = \frac{1}{\pi}\,\mathrm{Re}\int_0^\infty dt\, e^{i\omega t} e^{-\eta t} \sum_x \cos q(x-c)\, C_{xc}(t) = \frac{S_c(q,\omega)+S_c(-q,\omega)}{2}
$$

右辺だけを見ると $q$ について奇の成分を捨てているように見えますが、この量は参照点を $c$ とその鏡映 $c'=n-1-c$ の2通りにして平均したものと同じです。鏡映対称性から $C_{x,c'}(t)=C_{n-1-x,\,c}(t)$ なので、$x'=n-1-x$ と付け替えると $x-c'=c-x'$ となり、

$$
\sum_x e^{-iq(x-c')}\,C_{x,c'}(t) = \sum_{x'} e^{iq(x'-c)}\,C_{x',c}(t)
$$

すなわち $S_{c'}(q,\omega)=S_c(-q,\omega)$ です。よって

$$
S^{\cos}_c(q,\omega) = \frac{S_c(q,\omega)+S_{c'}(q,\omega)}{2}
$$

が成り立ちます。$c=n/2$ なら $c'=n/2-1=c-1$ で、鏡映ペアは中央で隣り合う2サイトです。この平均は、周期境界の鎖で使う全サイト平均 $\frac{1}{n}\sum_{x,y}e^{-iq(x-y)}C_{xy}$ の、中央2サイト版にあたります。導出には鏡映対称性しか使っていないので、$C_{xc}$ が $x-c$ について偶函数であることは要りません。

$n=12$ で参照点 $c=6$ と $c'=5$ のスペクトルを別々に計算して確かめました。

| 比べたもの | 最大差 |
|---|---|
| $S_6(q,\omega)$ と $S_6(-q,\omega)$ | $7.0\times10^{-2}$ |
| $S_5(q,\omega)$ と $S_6(-q,\omega)$ | $4\times10^{-16}$ |
| $S^{\cos}_6(q,\omega)$ と $\{S_6(q,\omega)+S_5(q,\omega)\}/2$ | $2\times10^{-16}$ |

下の2行の差は丸め誤差の大きさで、どちらの関係も厳密に成り立っています。対照として $n=13$ で同じ比較をすると、サイト5はサイト6の鏡映ではないので $S_5(q)$ と $S_6(-q)$ は $4.4\times10^{-2}$ ずれます。

Schollwöck と White のレビュー[^schollwoeck-white]も中央1サイトを参照点にし、変換を

$$
G(k,\omega) = 2\int_0^\infty dt\,\cos\omega t\,\sum_x \cos kx\; G(x,t)
$$

と書いています。そこでは cos を使う根拠を「$G(x,t)$ は $x$ について偶函数」としています。偶数サイトのスピン1/2 開放端鎖では、上で見たとおりこの前提は $t=0$ ですでに破れており、$n=12$ で $|C|$ の最大値 0.25 に対して 0.07 の左右差があります。それでも cos 変換の結果は鏡映ペアの平均として正しいものです。なお、このレビューの例は $L=200$ のスピン1鎖です。ギャップのある系で端の影響は相関長程度の距離で減衰するので、中央から見た環境は左右でほぼ同じになり、この前提はよい近似になります。

[^schollwoeck-white]: U. Schollwöck, S. R. White, "Methods for Time Dependence in DMRG", [arXiv:cond-mat/0606018](https://arxiv.org/abs/cond-mat/0606018)。

## ほかの方法

- 全サイトを参照点にする: $\frac{1}{n}\sum_{x,y}e^{-iq(x-y)}C_{xy}(t)$ は鏡映対称性があれば $q\to-q$ で不変。時間発展は鏡映を使っても $n/2$ 本要る。
- 開放端の固有モードで展開する: $S_k=\sqrt{2/(n+1)}\sum_{j=1}^{n}\sin(kj)\,S^z_j$、$k=l\pi/(n+1)$ を使う方法が Lanczos 法の文脈で使われている[^dargel]。$\pm q$ の区別そのものがなく、$\langle\psi_0|S_k^\dagger\,\delta(\omega-H+E_0)\,S_k|\psi_0\rangle$ は実数で非負。全サイト対の相関が要る点は1つ前と同じ。
- 奇数サイトにする: 中央サイトが鏡映中心になるので、平面波のままで非対称は消える（$n=13$ の厳密対角化で $10^{-15}$）。ただし基底状態は全スピン 1/2 の二重項になる。

[^dargel]: P. E. Dargel, A. Wöllert, A. Honecker, I. P. McCulloch, U. Schollwöck, T. Pruschke, "Lanczos algorithm with Matrix Product States for dynamical correlation functions", Phys. Rev. B **85**, 205119 (2012), [arXiv:1203.2523](https://arxiv.org/abs/1203.2523)。

## まとめ

- 中央1サイトを参照点にした $S_c(q,\omega)$ の $q\leftrightarrow-q$ の差は、相関の左右差 $C_{c+r,c}-C_{c-r,c}$ だけで決まる。
- 偶数サイトの開放端鎖には鏡映中心のサイトがなく、参照サイトの左右で相関が違う。この左右差は $t=0$ の基底状態の相関にすでにある。
- 厳密対角化でも同じ差が出るので、有限ボンド次元や Trotter 分解の誤差によるものではない。
- cos 重みの変換は、参照点を中央の隣り合う2サイトにした平均と等しい。偶数鎖ではこれを使えばよく、追加の時間発展は要らない。

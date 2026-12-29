---
title: "偶数サイトの開放端鎖で、実時間発展から求めた S(q,ω) が S(-q,ω) と一致しない理由"
emoji: "🦀"
type: "tech"
topics: ["物理", "dmrg", "テンソルネットワーク"]
published: false
register: almost
---

## 起きたこと

スピン1/2 Heisenberg鎖の[動的構造因子](https://en.wikipedia.org/wiki/Dynamic_structure_factor) $S(q,\omega)$を、[DMRG](https://en.wikipedia.org/wiki/Density_matrix_renormalization_group)で求めた基底状態と[TEBD](https://en.wikipedia.org/wiki/Time-evolving_block_decimation)による実時間発展から計算しました。$S(q,\omega)=S(-q,\omega)$を仮定せずに$q$と$-q$を別々に計算したところ、両者が一致しませんでした。

原因は、偶数サイトの開放端鎖では鏡映中心をサイトの上にとれないことでした。実時間発展では中央の1サイトを参照点にしますが、偶数鎖ではそのサイトが鏡映中心からずれているので、参照点から見た相関が左右で違います。以下では、この左右差が静的構造因子と動的構造因子でそれぞれどう現れるかを見たうえで、偶数鎖のまま対称なスペクトルを得る方法を示します。

## 中央のサイトから見た左右の違い

Hamiltonianは開放端の$N$サイト鎖

$$
H = J\sum_{i=1}^{N-1} \bm{S}_i\cdot\bm{S}_{i+1},\qquad J=1
$$

です。サイト番号は$i=1,\dots,N$とします。

![開放端のスピン1/2 Heisenberg鎖。サイト1からNが交換相互作用Jで結合している](/images/dsf-inversion-symmetry-even-chain/chain-model.png)
*開放端のスピン1/2 Heisenberg鎖*

基底状態$|\psi_0\rangle$での等時刻相関を

$$
C_{i,j}(0)=\langle\psi_0|S_i^z S_j^z|\psi_0\rangle
$$

と書きます。$N=12$のとき、中央の2サイトのうち右側の$c=7$を参照点に選び、左隣との相関$C_{6,7}(0)$と右隣との相関$C_{8,7}(0)$を比べます。基底状態は全スピン0の一重項なので、$C_{i,i+1}(0)$は最近接のスピンの内積$\langle\bm{S}_i\cdot\bm{S}_{i+1}\rangle$の$1/3$です。

![N=12の開放端Heisenberg鎖の基底状態の最近接相関。値は鏡映中心(ボンド(6,7)の上)について対称に並ぶ。参照サイトc=7から見ると、左隣との相関は−0.3365、右隣との相関は−0.5540で異なる](/images/dsf-inversion-symmetry-even-chain/bond-energy.png)
*N=12 の基底状態の最近接相関。各棒は、その下で隣り合う2サイトの間の値*

棒グラフ全体は鏡映中心について左右対称ですが、サイト7の左隣と右隣のボンドでは値が大きく違います。鎖の鏡映操作$i\mapsto 13-i$で、ボンド$(6,7)$は自分自身に移り、ボンド$(7,8)$は$(5,6)$に移ります。サイト7の左右にある2本のボンドは、互いに鏡映の相手ではありません。

![N=6とN=7の開放端鎖。N=6では鏡映中心がサイト3と4の間のボンド上にあり、参照サイトc=4は中心からずれている。N=7では鏡映中心がサイト4の上にあり、参照サイトc=4と一致する](/images/dsf-inversion-symmetry-even-chain/mirror-center.png)
*偶数鎖（N=6）と奇数鎖（N=7）の鏡映中心と参照サイト*

一般に、開放端鎖の鏡映中心は$(N+1)/2$です。奇数鎖なら中央サイト$c=(N+1)/2$が鏡映で自分自身に移るので、鏡映対称な基底状態では$C_{c+r,c}(0)=C_{c-r,c}(0)$が成り立ちます。偶数鎖では鏡映中心がボンド$(N/2,N/2+1)$の上にあり、中央のどちらのサイトを選んでも中心から半サイトずれます。

周期境界の鎖ではこの問題は起きません。並進対称性があるので、鏡映$i\mapsto 2c-i \pmod N$はどのサイト$c$についても対称操作になり、その軸は$c$と反対側のサイト（$N$が偶数のとき）またはボンド（奇数のとき）を通ります。偶数鎖でも、参照サイトはつねに鏡映中心です。

![N=6の周期境界の鎖。参照サイトc=4と反対側のサイト1を通る鏡映軸があり、c=4は鏡映中心になっている](/images/dsf-inversion-symmetry-even-chain/periodic-mirror.png)
*周期境界の鎖（N=6）では、参照サイトを通る鏡映軸がとれる*

## 静的構造因子での左右差

### 参照サイトを固定すると虚部に現れる

参照サイト$c$を固定したまま、等時刻相関をFourier変換します。通常の静的構造因子$S(q)$と区別して、この量を$S_c(q)$と書きます。

$$
S_c(q)=\sum_i \mathrm{e}^{-\mathrm{i}q(i-c)} C_{i,c}(0)
$$

$C_{i,c}(0)$は実数なので、左右の相関が違っても$S_c(-q)=S_c(q)^*$です。実部は必ず$q$について偶函数になり、左右差は虚部に残ります。鎖の外の相関をゼロとして、距離$r$が同じ左右の項をまとめると、

$$
\operatorname{Im} S_c(q)
=\sum_{r>0}\sin(qr)
\left[C_{c-r,c}(0)-C_{c+r,c}(0)\right]
$$

となります。先ほどの12サイトの例では、最近接の左右差$C_{6,7}(0)-C_{8,7}(0)$が$\sin q$の係数としてそのまま現れます。実部だけを見ていると、この違いには気づきません。

### 全サイト対を足すと虚部が消える

通常の静的構造因子は、参照点を全サイトにわたって平均した量です。

$$
S(q)=\frac{1}{N}\sum_j S_j(q)
=\frac{1}{N}\sum_{i,j}\mathrm{e}^{-\mathrm{i}q(i-j)}C_{i,j}(0)
$$

ここで組にするのは、サイト7から見た左隣と右隣ではなく、同じサイト対を両向きに数えた項です。たとえば$(6,7)$と$(7,6)$の寄与は

$$
\mathrm{e}^{\mathrm{i}q}C_{6,7}(0)+\mathrm{e}^{-\mathrm{i}q}C_{7,6}(0)
=2\cos q\,C_{6,7}(0)
$$

となります。等時刻では$S_i^z$と$S_j^z$が可換なので、どのサイト対でも$C_{i,j}(0)=C_{j,i}(0)$です。したがって

$$
S(q)=\frac{1}{N}\sum_{i,j}\cos[q(i-j)]\,C_{i,j}(0)=S(-q)
$$

です。この等式には鎖の鏡映対称性すら使っていません。

## 実時間発展で実部にも左右差が現れる仕組み

実時間発展で参照サイトを1つに固定するのは、1回の時間発展で全サイト$i$との相関が得られるからです。基底エネルギーを$E_0$として、

$$
C_{i,c}(t) = \langle\psi_0|\,S^z_i\, \mathrm{e}^{-\mathrm{i}(H-E_0)t}\, S^z_c\,|\psi_0\rangle
$$

を計算します。この記事で$S_c(q,\omega)$と呼ぶのは、次のように時間方向に窓$\mathrm{e}^{-\eta t}$を掛け、$t\geq 0$で積分して実部を取った量です。

$$
S_c(q,\omega) = \frac{1}{\pi}\,\mathrm{Re}\int_0^\infty \mathrm{d}t\, \mathrm{e}^{\mathrm{i}\omega t} \mathrm{e}^{-\eta t} \sum_i \mathrm{e}^{-\mathrm{i}q(i-c)}\, C_{i,c}(t)
$$

静的な場合と同じく、最後に実部を取れば$q$について偶函数になりそうです。ところが、今度は空間のFourier変換で重みを付ける相手が複素数です。$r=i-c$、$F_r(t)=\mathrm{e}^{\mathrm{i}\omega t}C_{c+r,c}(t)$と置くと、

$$
\operatorname{Re}\left[\mathrm{e}^{-\mathrm{i}qr}F_r(t)\right]
=\cos(qr)\operatorname{Re}F_r(t)
+\sin(qr)\operatorname{Im}F_r(t)
$$

です。$t=0$では右辺の第2項はゼロです。$t>0$ではこの項が効いてきます。左右の$F_r(t)$と$F_{-r}(t)$の虚部が違えば、両側を足しても$\sin(qr)$の項が残ります。これが、実数のスペクトルに$q$と$-q$の差が現れる仕組みです。

### ピークの両側で差の符号が変わる理由

固有状態による展開（Lehmann表示）で書くと、各励起がこの差にどう寄与するかがわかります。固有状態を$|m\rangle$、励起エネルギーを$\omega_m=E_m-E_0$とし、行列要素を$s_i^{(m)}=\langle m|S^z_i|\psi_0\rangle$と書きます。$H$と$S^z_i$は実行列なので、固有ベクトルを実に取れば$s_i^{(m)}$は実数です。このとき

$$
A_m(q) = \sum_i \mathrm{e}^{-\mathrm{i}q(i-c)}\, s_i^{(m)} s_c^{(m)}
$$

は、静的な量$S_c(q)=\sum_m A_m(q)$のうち、励起$m$に対応する項です。時間発展で各項に$\mathrm{e}^{-\mathrm{i}\omega_m t}$が掛かるので、片側変換は

$$
S_c(q,\omega) = \sum_m \left[\mathrm{Re}\,A_m(q)\,\frac{\eta/\pi}{(\omega-\omega_m)^2+\eta^2} - \mathrm{Im}\,A_m(q)\,\frac{(\omega-\omega_m)/\pi}{(\omega-\omega_m)^2+\eta^2}\right]
$$

になります。$s_i^{(m)}$が実数なので$A_m(-q)=A_m(q)^*$で、実部は$q$について偶、虚部は奇です。したがって

$$
S_c(q,\omega)-S_c(-q,\omega) = -\frac{2}{\pi}\sum_m \mathrm{Im}\,A_m(q)\,\frac{\omega-\omega_m}{(\omega-\omega_m)^2+\eta^2}
$$

で、差はLorentz型のピークではなく、各励起の周りで符号が反転する分散型の形をとります[^two-sided]。その係数は

$$
\mathrm{Im}\,A_m(q) = -\,s_c^{(m)}\sum_{r\ge 1}\sin(qr)\left(s_{c+r}^{(m)}-s_{c-r}^{(m)}\right)
$$

です。ここでも鎖の外では$s_i^{(m)}=0$とします。$N=12$、$c=7$では左端のサイト1だけ右側に相手がいませんが、$q=2\pi k/N$では$\sin(6q)=0$です。端に1サイト余ることは、この差に寄与しません。

[^two-sided]: 窓を$\mathrm{e}^{-\eta|t|}$とした両側のFourier変換で定義すると、$S_c(q,\omega)=\sum_m A_m(q)\,\frac{\eta/\pi}{(\omega-\omega_m)^2+\eta^2}$自体が複素数になり、その虚部が$q$について奇になります。片側変換の実部をとった本文の定義では、同じ$\mathrm{Im}\,A_m$が分散型の項として実数の値に混ざります。

## cos重みは鏡映ペアの平均と同じ

偶数鎖のまま対称な$S(q,\omega)$を得る一番簡単な方法は、平面波$\mathrm{e}^{-\mathrm{i}q(i-c)}$の代わりに$\cos q(i-c)$で重みを付けることです。

$$
S^{\cos}_c(q,\omega) = \frac{1}{\pi}\,\mathrm{Re}\int_0^\infty \mathrm{d}t\, \mathrm{e}^{\mathrm{i}\omega t} \mathrm{e}^{-\eta t} \sum_i \cos q(i-c)\, C_{i,c}(t) = \frac{S_c(q,\omega)+S_c(-q,\omega)}{2}
$$

右辺だけを見ると$q$について奇の成分を捨てているように見えますが、この量は、参照点を$c$およびその鏡映$c'=N+1-c$の2通りにして平均したものと同じです。鏡映対称性から$C_{i,c'}(t)=C_{N+1-i,c}(t)$なので、$i'=N+1-i$で添字を付け替えれば$i-c'=c-i'$となり、

$$
\sum_i \mathrm{e}^{-\mathrm{i}q(i-c')}\,C_{i,c'}(t) = \sum_{i'} \mathrm{e}^{\mathrm{i}q(i'-c)}\,C_{i',c}(t)
$$

すなわち$S_{c'}(q,\omega)=S_c(-q,\omega)$です。よって

$$
S^{\cos}_c(q,\omega) = \frac{S_c(q,\omega)+S_{c'}(q,\omega)}{2}
$$

が成り立ちます。$c=N/2+1$なら$c'=N/2=c-1$で、鏡映ペアは中央で隣り合う2サイトです。開放端では、中央2サイトの平均と全サイトの平均は一般に異なります。導出には鏡映対称性しか使っていないので、$C_{i,c}$が$i-c$について偶函数であることは要りません。

SchollwöckとWhiteのレビュー[^schollwock2006]も中央1サイトを参照点にし、変換を

$$
G(k,\omega) = 2\int_0^\infty \mathrm{d}t\,\cos\omega t\,\sum_x \cos kx\; G(x,t)
$$

と書いています。そこではcosを使う根拠を「$G(x,t)$は$x$について偶函数」としています。偶数サイトのスピン1/2開放端鎖では、上で見たとおりこの前提は$t=0$ですでに破れています。それでもcos変換の結果は鏡映ペアの平均として正しいものです。なお、このレビューの例は$L=200$のスピン1鎖です。ギャップのある系では端の影響は相関長程度の距離で減衰するので、中央から見た環境は左右でほぼ同じになり、この前提はよい近似になります。

[^schollwock2006]: U. Schollwöck and S. R. White, "Methods for Time Dependence in DMRG", [AIP Conf. Proc. **816**, 155 (2006)](https://doi.org/10.1063/1.2178041), [arXiv:cond-mat/0606018](https://arxiv.org/abs/cond-mat/0606018).

## ほかの方法

- 全サイトを参照点にする: $S^z$基底で$H$が実行列なら、基底状態を含む固有ベクトルを実に取れる。このときLehmann表示から$C_{i,j}(t)=\sum_m \mathrm{e}^{-\mathrm{i}\omega_m t}s_i^{(m)}s_j^{(m)}=C_{j,i}(t)$が成り立つ。静的構造因子と同じく$(i,j)$と$(j,i)$を組にすれば、鎖に鏡映対称性がなくても$\frac{1}{N}\sum_{i,j}\mathrm{e}^{-\mathrm{i}q(i-j)}C_{i,j}(t)$は$q\to-q$で不変になる。今回の偶数鎖では、鏡映対称性を使っても$N/2$回の時間発展が要る。
- 開放端の固有モードで展開する: $S_k=\sqrt{2/(N+1)}\sum_{i=1}^{N}\sin(ki)\,S^z_i$、$k=l\pi/(N+1)$を使う方法がLanczos法の文脈で使われている[^dargel2012]。$\pm q$の区別そのものがなく、$\langle\psi_0|S_k^\dagger\,\delta(\omega-H+E_0)\,S_k|\psi_0\rangle$は実数で非負。全サイト対の相関が要る点は1つ前と同じ。
- 奇数サイトにする: 中央サイトが鏡映中心になるので、平面波のままで非対称は消える。ただし基底状態は全スピン1/2の二重項になる。

[^dargel2012]: P. E. Dargel et al., "Lanczos algorithm with matrix product states for dynamical correlation functions", [Phys. Rev. B **85**, 205119 (2012)](https://doi.org/10.1103/PhysRevB.85.205119), [arXiv:1203.2523](https://arxiv.org/abs/1203.2523).

## まとめ

- 偶数サイトの開放端鎖では鏡映中心がボンド上にあり、鎖全体が鏡映対称でも、中央の1サイトから見た左右の相関は異なる。
- 参照サイトを固定した静的構造因子$S_c(q)$では、等時刻の左右差は虚部に現れる。全サイト対を足した通常の$S(q)$では虚部が消える。
- 実時間相関の片側Fourier変換では、左右差が実数のスペクトル$S_c(q,\omega)$にも現れる。
- 空間の重みを$\cos[q(i-c)]$にすると、1回の時間発展で中央2サイトを参照点としたスペクトルの平均が得られる。

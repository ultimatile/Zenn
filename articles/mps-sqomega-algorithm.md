---
title: "MPSを用いた動的構造因子の計算手法の比較: TEBD、修正ベクトル法、DDMRG"
emoji: "🦀"
type: "tech" # tech: 技術記事 / idea: アイデア
topics: ["物理", "MPS", "DMRG"]
published: false
register: joutai
---

## はじめに

動的構造因子は時空間相関函数をFourier変換したもので、非弾性中性子散乱実験などで得られる物理量と直接比較できることからよく計算される。行列積状態（MPS）を用いた計算方法はざっくり2系統あり、実時間発展させてからFourier変換する方法と、周波数を指定して線形方程式を解く方法に分かれる。

例えば、ある波数でどの辺りにピークがあるのか見当をつけたいとする。実時間発展なら一度計算した時系列から、周波数を変えていくらでもFourier変換できる。ところが、近接する2本のピークを分離したくなったときに、Fourier変換する周波数の刻みを細かくしても分解能は上がらない。もっと長時間の相関函数が必要になる。調べたい周波数が絞れているなら、その近辺だけ線形方程式を解く手もある。

本記事では実時間発展の例としてTEBDを簡単に紹介し、線形方程式を解く修正ベクトル法と動的密度行列繰り込み群法（DDMRG）を比較する。特に、両者に現れるHamiltonianの2乗をDMRGでどう扱うかについて述べる。

## 動的構造因子

$N$サイトのスピン鎖で、零温度の動的構造因子の$zz$成分を計算する。格子定数と$\hbar$を1とし、Hamiltonian $H$の規格化された基底状態を$|\psi_0\rangle$、基底エネルギーを$E_0$とする。サイト$j$のスピン演算子を$S_j^z$とし、

$$
S_q^z=\frac{1}{\sqrt N}\sum_{j=1}^N \mathrm{e}^{-\mathrm{i}qj}S_j^z,\qquad
S_j^z(t)=\mathrm{e}^{\mathrm{i}Ht}S_j^z \mathrm{e}^{-\mathrm{i}Ht}
$$

と書く。このとき計算したい量は

$$
\begin{aligned}
S^{zz}(q,\omega)
&=\frac{1}{2\pi N}\sum_{j,k}\mathrm{e}^{\mathrm{i}q(j-k)}
\int_{-\infty}^{\infty}\mathrm{d}t\,\mathrm{e}^{\mathrm{i}\omega t}
\langle\psi_0|S_j^z(t)S_k^z|\psi_0\rangle\\
&=\frac{1}{2\pi}\int_{-\infty}^{\infty}\mathrm{d}t\,\mathrm{e}^{\mathrm{i}\omega t}C_q(t)
\end{aligned}
$$

である。ここで、波数$q$を固定して$|b\rangle=S_q^z|\psi_0\rangle$とおくと、

$$
\begin{aligned}
C_q(t)&=\langle\psi_0|S_{-q}^z(t)S_q^z|\psi_0\rangle\\
&=\langle b|\mathrm{e}^{-\mathrm{i}(H-E_0)t}|b\rangle
\end{aligned}
$$

となる。$E_0$は左側の$\langle\psi_0|$に$\mathrm{e}^{\mathrm{i}Ht}$を作用させた分である。$|b\rangle$のノルムも含めて相関函数なので、$|b\rangle$は規格化しない。

$H$の固有状態$|n\rangle$と固有エネルギー$E_n$を使って書き下すと、

$$
S^{zz}(q,\omega)=\sum_n|\langle n|b\rangle|^2
\delta\bigl(\omega-(E_n-E_0)\bigr)
$$

となる。有限系では$\delta$函数の集まりになるので、以下では半値半幅$\eta>0$のLorentz分布

$$
\delta_\eta(x)=\frac{1}{\pi}\frac{\eta}{x^2+\eta^2}
$$

で$\delta$函数を置き換えたものを$S^{zz}_\eta(q,\omega)$と書く。時間の方でいうと、$C_q(t)$に$\mathrm{e}^{-\eta|t|}$を掛けてからFourier変換することに相当する。

## TEBDによる実時間発展

[DMRG](https://en.wikipedia.org/wiki/Density_matrix_renormalization_group)で基底状態をMPSとして求めておけば、$S_q^z$を作用させて得た$|b\rangle$を初期状態として時間発展させればよい。各時刻で初期状態との内積を取ると、

$$
|b(t)\rangle=\mathrm{e}^{-\mathrm{i}Ht}|b\rangle,\qquad
C_q(t)=\mathrm{e}^{\mathrm{i}E_0t}\langle b|b(t)\rangle
$$

が得られる。$C_q(-t)=C_q(t)^*$なので、正の時刻だけ計算すればよい。

MPSでは各サイトにテンソルを1つずつ置き、隣り合うテンソルの添字を縮約して波動函数の係数を表す。この隣同士を結ぶ添字の次元をボンド次元という。

例えば最近接相互作用しかない開放端の鎖なら、[TEBD（time-evolving block decimation）](https://en.wikipedia.org/wiki/Time-evolving_block_decimation)が使える。$H$をボンド$(j,j+1)$の左端$j$が偶数の項と奇数の項に分けて$H=H_\mathrm{e}+H_\mathrm{o}$とする。2次のSuzuki-Trotter分解を使うと、

$$
\mathrm{e}^{-\mathrm{i}H\Delta t}
=\mathrm{e}^{-\mathrm{i}H_\mathrm{e}\Delta t/2}
 \mathrm{e}^{-\mathrm{i}H_\mathrm{o}\Delta t}
 \mathrm{e}^{-\mathrm{i}H_\mathrm{e}\Delta t/2}
+O(\Delta t^3)
$$

となる。偶数ボンド同士はサイトを共有しないので、右辺の最初の指数函数は各ボンドに作用する2サイト演算子の積に分解できる。奇数ボンドも同様である。隣り合う2サイトのMPSテンソルを縮約し、2サイト演算子を作用させ、特異値分解して元の2サイトに戻す。このとき小さい特異値を捨ててボンド次元を抑える。

時刻$T$まで計算したとすると、

$$
S^{zz}_\eta(q,\omega)\simeq
\frac{1}{\pi}\operatorname{Re}
\int_0^T \mathrm{d}t\,\mathrm{e}^{\mathrm{i}\omega t-\eta t}C_q(t)
$$

である。$\eta$を半分にしても積分の上端で同じだけ減衰させたければ、$T$を倍にする必要がある。時間発展に伴ってエンタングルメントが増大すると、同じ打ち切り精度を保つのに必要なボンド次元も大きくなる。

動的構造因子の計算では、相関函数の位相のずれも問題になる。例えば、計算した相関函数に余分な位相因子$\mathrm{e}^{-\mathrm{i}\delta\omega t}$が掛かっていると、絶対値は各時刻で正しくても、Fourier変換後のピークの位置は$\delta\omega$だけずれる。

実時間発展には時間依存変分原理（TDVP）も使える。TDVPでは、Schrödinger方程式が与える状態の時間微分を、MPSのテンソルを変化させて表せる範囲で最もよく近似する。先ほどのようにHamiltonianを偶数ボンドと奇数ボンドに分ける必要はない。同じ時間刻みで2次のTEBDよりも相関函数の位相のずれを小さくできた例がある[^paeckel2019]。

[^paeckel2019]: S. Paeckel et al., "Time-evolution methods for matrix-product states", [Ann. Phys. **411**, 167998 (2019)](https://doi.org/10.1016/j.aop.2019.167998), [arXiv:1901.05824](https://arxiv.org/abs/1901.05824). 2サイトTDVPとの比較はarXiv版の図27を参照。

## 修正ベクトル法とDDMRGに共通する考え方

先ほどの積分で$T\to\infty$として、時間積分の方を先に済ませるとどうなるだろうか。$z=E_0+\omega$とおく。ここでは$z$は実数である。

$$
\int_0^\infty \mathrm{d}t\,\mathrm{e}^{\mathrm{i}\omega t-\eta t}C_q(t)
=\mathrm{i}\langle b|(z-H+\mathrm{i}\eta)^{-1}|b\rangle
$$

なので、

$$
\begin{aligned}
(z-H+\mathrm{i}\eta)|c\rangle&=|b\rangle,\\
S^{zz}_\eta(q,\omega)&=-\frac{1}{\pi}\operatorname{Im}\langle b|c\rangle
\end{aligned}
$$

となる。この$|c\rangle$が修正ベクトル（correction vector、CV）である。逆行列のうち必要なのは$|b\rangle$に作用させた結果だけなので、右辺を$|b\rangle$とする線形方程式を1本解けばよい。

さらに$K=H-z$とおくと、

$$
(z-H+\mathrm{i}\eta)^{-1}=\frac{-K-\mathrm{i}\eta}{K^2+\eta^2}
$$

である。そこで

$$
\begin{aligned}
A&=K^2+\eta^2,\\
A|Y\rangle&=-\eta|b\rangle,\\
|X\rangle&=\frac{K}{\eta}|Y\rangle
\end{aligned}
$$

とすると、$|c\rangle=|X\rangle+\mathrm{i}|Y\rangle$となる。$H$と$|b\rangle$が実なら$|X\rangle$と$|Y\rangle$はそれぞれ修正ベクトルの実部と虚部である。一般の$q$では$S_q^z$に位相因子が付くので、$|b\rangle$も$|X\rangle$も$|Y\rangle$も複素数成分を持ちうる。それでも$K$と$A^{-1}$は可換なHermite演算子なので、$\langle b|X\rangle$と$\langle b|Y\rangle$はともに実数である。従って、

$$
S^{zz}_\eta(q,\omega)=-\frac{1}{\pi}\langle b|Y\rangle
$$

となる。この内積の計算には$|X\rangle$は要らない。ただし、以下で扱う修正ベクトル法とDDMRGでは、$|Y\rangle$とともに$|X\rangle$も使ってDMRGの基底を更新する。これは、後述する$H^2$の近似による誤差を抑えるためである。

## 修正ベクトル法

KühnerとWhiteの論文の第VI節では、$|Y\rangle$に対する線形方程式を共役勾配法で解いている[^kuhner1999]。$A$の固有値は$(E_n-z)^2+\eta^2$なので、共役勾配法を使うための正定値性は$\eta>0$で保証される。一方、$z$が固有値$E_n$に一致すると最小固有値は$\eta^2$になる。ピークを細かく見ようと$\eta$を小さくすると、今度は線形方程式が解きにくくなる。

[^kuhner1999]: T. D. Kühner and S. R. White, "Dynamical correlation functions using the density matrix renormalization group", [Phys. Rev. B **60**, 335 (1999)](https://doi.org/10.1103/PhysRevB.60.335), [arXiv:cond-mat/9812372](https://arxiv.org/abs/cond-mat/9812372).

全系のベクトルはサイト数に対して指数的に大きくなるので、DMRGでは左右のブロックに少数の基底を残し、その間の2サイトを更新する。例えばスピン$1/2$の鎖で左右それぞれに$m$個の基底を残せば、解く線形方程式の次元は$m\times 2\times 2\times m$である。

この左右の基底をどう選ぶかが基底状態のDMRGと異なる。例えば左ブロックに1サイト加えたところで切る場合、切れ目の右側について部分トレースを取った密度行列を、残したい状態ごとに作る。これらの状態をターゲットと呼ぶ。各ターゲットを規格化して$|\phi_a\rangle$と書くと、

$$
\rho_\mathrm{L}=\sum_a w_a\operatorname{Tr}_\mathrm{R}
|\phi_a\rangle\langle\phi_a|,\qquad
w_a>0,\quad\sum_a w_a=1
$$

の固有値の大きい方から$m$個の固有ベクトルを次の左ブロックの基底にする。基底状態だけをターゲットにしていると、基底状態にほとんど寄与しない励起状態の成分を捨ててしまう。

1つの$(q,\omega)$についての計算手順は次のようになる。

1. 現在の基底で$|\psi_0\rangle$と$E_0$を求め、$|b\rangle=S_q^z|\psi_0\rangle$を作る。
2. $A|Y\rangle=-\eta|b\rangle$を現在の基底に射影して解き、$|X\rangle=K|Y\rangle/\eta$を計算する。
3. $|\psi_0\rangle,|b\rangle,|X\rangle,|Y\rangle$の4状態をターゲットとして基底を更新し、計算する位置を1サイトずらす。

鎖の端まで来たら左右の役割を入れ替えて逆向きに進む。この掃引を繰り返し、収束したら$-\langle b|Y\rangle/\pi$からスペクトルを求める。第2段階で$A$をどう射影するかは後で詳しく見る。

$\omega$を変えると$|Y\rangle$も変わるので、原則として周波数ごとにこの計算が必要になる。KühnerとWhiteは、ある周波数で修正ベクトルを使って基底を決め、その基底内で[Lanczos法](https://en.wikipedia.org/wiki/Lanczos_algorithm)を使って近傍のスペクトルも計算している。

## DDMRG

JeckelmannのDDMRGでは、次の汎函数を最小化する[^jeckelmann2002]。

$$
W[\phi]=\langle\phi|A|\phi\rangle
+2\eta\operatorname{Re}\langle b|\phi\rangle
$$

[^jeckelmann2002]: E. Jeckelmann, "Dynamical density-matrix renormalization-group method", [Phys. Rev. B **66**, 045114 (2002)](https://doi.org/10.1103/PhysRevB.66.045114), [arXiv:cond-mat/0203500](https://arxiv.org/abs/cond-mat/0203500).

基底状態を求めるときと違って$|\phi\rangle$のノルムは固定しない。$A|Y\rangle=-\eta|b\rangle$を使って平方完成すると、

$$
W[\phi]=\langle\phi-Y|A|\phi-Y\rangle
+\eta\langle b|Y\rangle
$$

となる。$A$は正定値なので、最小値を取るのは$|\phi\rangle=|Y\rangle$のときである。さらに、

$$
\min_\phi W[\phi]=-\pi\eta S^{zz}_\eta(q,\omega)
$$

なので、最小値そのものからスペクトルが得られる。

掃引の手順は修正ベクトル法とほとんど同じである。各位置で$|b\rangle$を作った後、左右の基底を固定して2サイトのテンソルを変分パラメータとし、$W$を最小化する。得られた$|Y\rangle$から$|X\rangle$を作り、先ほどと同じ4状態で密度行列を作って次の位置に進む。

Hermite正定値の線形方程式を解くことと2次の汎函数を最小化することは等価で、どちらにも共役勾配法が使える。ではスペクトルを内積から求めるのと汎函数から求めるのとで何が違うのだろうか。

近似解を$|\tilde Y\rangle=|Y\rangle+|e\rangle$とする。内積から求めると誤差は$-\operatorname{Re}\langle b|e\rangle/\pi$となり、一般に$|e\rangle$の1次で効く。一方、平方完成した式から、

$$
S^{zz}_\eta(q,\omega)
-\left(-\frac{W[\tilde Y]}{\pi\eta}\right)
=\frac{\langle e|A|e\rangle}{\pi\eta}\geq 0
$$

である。汎函数から求めると誤差が2次になり、しかも真の値を超えない。ただし、ここでは$E_0$と$|b\rangle$を正確に与え、$W$も定義通りに評価している。

なお、ある部分空間に射影した線形方程式を厳密に解いた場合は、残差$A|\tilde Y\rangle+\eta|b\rangle$がその部分空間に直交する。$|\tilde Y\rangle$自身との内積も0なので、$W[\tilde Y]=\eta\operatorname{Re}\langle b|\tilde Y\rangle$となり、2通りの評価は一致する。

## Hamiltonianの2乗の近似

2サイトのテンソルをベクトルに並べたものを$|y\rangle$とし、左右のブロックの基底を使って全系の状態に戻す写像を$P$とする。左右の基底は正規直交化してあるので$P^\dagger P=I$である。逆順の$PP^\dagger$は全系のうち現在の基底で表せる部分空間への直交射影になる。

修正ベクトル法で解く局所的な線形方程式は

$$
(P^\dagger K^2P+\eta^2)|y\rangle=-\eta P^\dagger|b\rangle
$$

である。DDMRGでも$W[Py]$の第1項に同じ$P^\dagger K^2P$が現れる。$K=H-z$なので、どちらも$P^\dagger HHP$が要る。

通常のDMRGで計算する有効Hamiltonianは$H_\mathrm{eff}=P^\dagger HP$である。これを2回作用させれば済むとありがたいのだが、

$$
H_\mathrm{eff}^2=P^\dagger H\underbrace{PP^\dagger}_{\text{射影}}HP
$$

と、$H$と$H$の間に射影が1つ入ってしまう。

Jeckelmannは原論文（arXiv版）の式(21)、(22)で、$H^2$を射影する計算の煩雑さと計算量を理由に

$$
P^\dagger(H-z)^2P\simeq(H_\mathrm{eff}-z)^2
$$

と近似している。続く段落で、この近似によって先ほどの変分不等式が破れうることも指摘している[^jeckelmann2002]。

近似で何を落としたのかは、$Q=I-PP^\dagger$とおくと分かりやすい。

$$
\begin{aligned}
P^\dagger K^2P-(P^\dagger KP)^2
&=P^\dagger KQKP\\
&=(QKP)^\dagger(QKP)
\end{aligned}
$$

従って、近似した汎函数を$\tilde W$とすると、

$$
W[Py]-\tilde W[y]=\|QKP|y\rangle\|^2
$$

となる。1回目の$K$の作用で現在の基底からはみ出した成分のノルムの2乗だけ、汎函数を小さく見積もっている。

ここで$P|y\rangle=|Y\rangle$とすると、右辺は$\eta^2\|Q|X\rangle\|^2$である。$|Y\rangle$が正確に表せても、$|X\rangle$が表せなければ誤差が出る。スペクトルを求める式には出てこなかった$|X\rangle$までターゲットに含める理由がこれである。原論文でも、各位置で$|X\rangle$が十分な精度で表せることを条件に、この近似の影響が小さくなると説明している。

## 3サイトの反例

$|X\rangle$をターゲットに含める手続きを取れば、必ず必要な基底が残るだろうか。射影の影響だけを見るため、ここでは動的構造因子の計算から離れ、線形方程式の右辺と$z$を独立に選ぶ。基底状態の計算は行わず、右辺と修正ベクトルの2成分をターゲットとする。

$$
H=\sigma^x\otimes I\otimes\sigma^x,\qquad
|b\rangle=|000\rangle,\qquad z=0,\quad\eta=1
$$

$\sigma^x$は$|0\rangle$と$|1\rangle$を入れ替えるPauli行列である。両端のスピンを2回反転すると元に戻るので$H^2=I$であり、

$$
(H^2+I)|Y\rangle=-|000\rangle
$$

の解は$|Y\rangle=-|000\rangle/2$である。積状態なのでボンド次元1で厳密に表せる。

$|000\rangle$から始めて、ボンド次元を1に固定して2サイトずつ更新する。まずサイト1、2を更新するとき、サイト3の基底には$|0\rangle$しかない。従って、

$$
H_\mathrm{eff}=\sigma^x\otimes I\,
\langle 0|\sigma^x|0\rangle=0
$$

となる。サイト2、3を更新するときも、今度はサイト1で同じことが起きる。全系では

$$
|000\rangle\xrightarrow{H}|101\rangle\xrightarrow{H}|000\rangle
$$

と戻ってくるはずが、途中の$|101\rangle$がどちらの位置でも射影で消える。

このため$H_\mathrm{eff}^2$を使うと、どちらの位置でも$|Y\rangle$として$-|000\rangle$が得られる。さらに、この解から$H_\mathrm{eff}$を使って計算したもう一方のターゲットは零ベクトルになる。本来の$|X\rangle$は$-|101\rangle/2$だが、基底を更新する段階では既にその情報がない。零ベクトルを除いて密度行列を作ると基底は変わらず、何度掃引しても同じ答えが得られる。

この例では局所的な線形方程式の残差も、密度行列の固有値のうち捨てた分の和も0である。それでも$-\langle b|Y\rangle$は厳密値の$1/2$に対して$1$になる。解を表すのに必要なボンド次元と、$H$を1回作用させた中間状態まで同じ基底で表すのに必要なボンド次元が違うためである。

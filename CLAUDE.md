# CLAUDE.md（Zenn記事リポジトリ）

Zenn CLIで管理する記事リポジトリ。記事は `articles/<slug>.md`、本は `books/`。

## 運用コマンド

package.json の `scripts` にまとめてある。`zenn-cli` の更新は dependabot のPRで行う（実行のたびに `@latest` を入れない）。

- 新規記事: `npm run new <slug>`（`zenn new:article --slug <slug> --title mytitle --type tech --emoji 🦀`。slugを省くとzenn-cliがランダムなslugを付ける）
- 新規本: `npm run new:book <slug>`
- プレビュー: `npm run preview`（`zenn preview --open`）

## Frontmatter schema

各記事の先頭。`npm run new` のデフォルトは `type: tech` / `emoji: 🦀`。

```yaml
---
title: "記事タイトル"   # 文字列。引用符で囲む
emoji: "🦀"             # 表紙に使う絵文字1つ
type: "tech"           # tech: 技術記事 / idea: アイデア
topics: ["rust"]       # 配列。日本語タグ可（例: ["量子力学", "物理"]）
published: false       # true=公開 / false=下書き
---
```

## 文章品質（普遍ルール）

普遍的な日本語散文の品質ルールはグローバルの `japanese-writing` skill に集約する。本ファイルはそこへ委譲しつつ、最低限を再掲する。

**プリファレンス確定ゲート:** 文体・句読点など記事ごとに割れる軸は、silentに決めずに執筆開始時に**推奨案を添えて許可を取り**、確定してから書く（例: 「技術文書のため敬体・句読点は `、。` を推奨します。よろしいでしょうか？」）。用語の新造が要る場合も同様に [`GLOSSARY.md`](./GLOSSARY.md) の運用原則どおり提案して確認する。

- **文体は記事ごとに次の3モードから選ぶ（確定ゲートで確認するask軸）:**
  - **all敬体**: 全文を敬体で書く。
  - **all常体**: 全文を常体で書く。
  - **almost敬体**: 地の文は敬体。ただし TL;DR などの箇条書きは情報密度のため常体を許容する。
  いずれのモードでも**地の文（散文）内では文体を一貫**させ、混ぜない。almost敬体で常体を使うのは箇条書きに限る（地の文には持ち込まない）。ジャンルによる強制はしない（技術=敬体・数物=常体の傾向は既存記事にあるが規則ではない）。
  - **モードはfrontmatterの `register` キーで宣言し、`npm run lint:register`（主導実行ゲート）が機械チェックする。** 値は `almost`（未指定時の既定）／`keitai`（all敬体）／`joutai`（all常体）。`scripts/lint-register.mjs` が各記事の `register` を読み、モード別に `no-mix-dearu-desumasu`（本文/箇条書きの文体）を当てて textlint する。`register` はZennが無視する独自キーで、デプロイ・プレビューに影響しないことを実push（published:false記事）で検証済み。**pre-commitでは `no-mix-dearu-desumasu` を無効化**している（プリセット既定が「本文=ですます・箇条書き=である」でalmost敬体を固定し、all敬体/all常体を弾くため）。よって文体ゲートはhusky外の `lint:register` が担い、pre-commitは表記ゆれ・用字＋autofixに専念する。
- **句読点（`、。` と `，．`）は著者の選択。** 記事ごとに一貫させ、混在させない。既存記事のスタイルを矯正しない。
- **地の文の段落は1論理行で書く（1文1行にしない）。** Zennのレンダラ（markdown-it）は `breaks: true` で、**単一改行が `<br>`（表示上の改行）になる**（CommonMarkのように半角空白へは畳まれない）。そのため1文1行（semantic line break）にすると文ごとに改行表示されて段落が崩れる。長い行の編集はソース改行ではなく**エディタのソフトラップ**で行う。表示に出ないソース改行を入れる手段は無い（HTMLコメントは `html: false` でエスケープされ、行末 `\` や2スペースは `<br>` を増やすだけ。実レンダラで確認済み）。コードブロック・リスト・表・`:::` 行は対象外。
- **本文は `##`（見出し2）から始める。** `#`（H1）は使わない（タイトルはfrontmatterが持つ）。Zennもアクセシビリティ上 `##` 始まりを推奨。
- LLM由来の修辞過剰（節・文を丸ごと太字／`——`二倍ダッシュ／アフォリズム調の締め・メタ言及／対句・三段の修辞／日本語概念への英語一語グロスの乱発）を避ける。語彙狩り（接続詞や専門用語の禁止）はしない。詳細は `japanese-writing` skill を参照。
- イタリック `*…*` は日本語の強調に使わない（日本語に斜体強調の慣習が無い）。英単語に当てるのは文法上可だが用途は限定的。画像直後の `*キャプション*` はキャプション構文なので対象外。
- プレゼン: 初出のOSS・ツールは公式GitHub/ランディングにリンク。一般的でないが説明するほどでない専門用語は権威あるリンク（Wikipedia等）を張る。記事の核心となる用語はリンクで済ませず分野・意味・注目される理由を説明する。専門家前提の導入を避け、非専門家が追える足場を置く。詳細は `japanese-writing` skill。
- **動きで理解が進む箇所は html-embed のアニメーションを積極的に使う。** 対象は手順・状態遷移・時間発展・データの流れなど、静止画や文章では読者が頭の中で動かす必要があるもの。構成案の段階で候補箇所と「何を動かして何を見せるか」を挙げて提案し、確認を取ってから作る。動かす理由が無い図（静的な構造・表で足りるもの）は mermaid や表で済ませる。作り方・検証手順・仕様は「Zenn Markdown記法 > HTML/CSS埋め込み」節に従い、検証を通してから完成とする。
- **用語・表記（英単語/カタカナ/人名由来テクニカルターム）は [`GLOSSARY.md`](./GLOSSARY.md) に従う。**
- **表外漢字（常用・人名用以外）は `ja-joyo-or-jinmeiyo-kanji` ルールが検出する**（手動 `lint:text` レーン。pre-commit は autofix-only なので止めない）。目的は意図しない漢字の混入事故の検出であり、新聞表記の強制ではない。意図的に使う表外漢字（函は人名用漢字なので対象外。繋・閾・叩・罠 等）は `.textlintrc.json` の `filters.allowlist.allow` に**例外辞書**として登録する。新出の表外漢字が警告されたら、事故なら直し、意図的な語彙選択なら著者に確認のうえ辞書に追加する。注意: allowlist は範囲マスクなので登録文字列上では全ルールのエラーが消える（1字単位の登録なら実害なし）。
- **表記ゆれ・用字（しくみ⇔仕組み 等）は textlint で機械的に統制する**（`npm run lint:text` / `npm run lint:text:fix`）。表記辞書は `prh.yml`、設定は `.textlintrc.json`。数の漢字／算用数字の選択は語彙化依存（三角形は漢字・65537角形は算用）で機械化に向かないため、`arabic-kanji-numbers` は無効化し書き手判断とする。意味的な用語判断は GLOSSARY、機械的な表記ゆれは textlint、と役割を分ける。
- **埋め込みバレットパターンの局所disable**: 「intro行＋箇条書き＋末尾`。`」で1文を成す書き方（例: `内側のエラーは` / `- A` / `- B` / `…のどちらか一方です。`）は日本語として正当だが、`ja-no-mixed-period` はリストをまたぐ continuation を認識せず intro行を「`。`止めでない文」として警告する。導入済みの `textlint-filter-rule-comments`（`.textlintrc.json` の `filters.comments: true`）で、該当範囲を `<!-- textlint-disable ja-technical-writing/ja-no-mixed-period -->` … `<!-- textlint-enable ja-technical-writing/ja-no-mixed-period -->` で囲んで黙らせる。disable は埋め込みリストを保ちたいときに限り、文として素直に閉じられる場面（出力ブロックのラベル等）は `。` で閉じる。
- **`:::` ブロックは内側に空行を入れる**: `:::message`（や `alert` / `:::details`）の本文を空行なしで囲むと、Zennのパーサが「開始行〜本文〜閉じ `:::`」を1段落とみなし、閉じ `:::` が `。`止めでない行として `ja-no-mixed-period` に誤検出される。**`:::xxx` の直後と閉じ `:::` の直前に空行**を入れると、本文が独立段落として `。` で閉じ、`:::` 単独行は文として扱われず誤検出が消える（実レンダラ/textlintで確認済み）。
- **pre-commit フック**（husky + lint-staged）が、コミット時にステージ済み `articles/**/*.md` を `textlint --fix` で自動修正・再ステージする（**autofix-only**。`textlint --fix` は常に exit 0 なので構造エラーでは止めない。doubled-joshi 等の構造面は skill 監査レーン／手動 `lint:text` でケア）。止めたくない・スキップしたいときは lazygit の `w` キー、またはメッセージ頭に `WIP`（lazygit の `skipHookPrefix` が `--no-verify` に翻訳）、または `git commit --no-verify`。生の `git commit -m "WIP..."` は lazygit 経由でないとスキップされない点に注意。

## 論文・書籍の引用

**置き場所**

- 主張の根拠にする論文・書籍は**脚注**で引く。Zennが番号と「脚注」一覧を自動で作るので、同じ内容の「参考文献」節は置かない。
- 末尾に文献の節を置くのは、読者に次に読むものを薦める場合だけ。節名は「文献案内」とし、各項目は下の書誌に続けて一言説明を付ける。
- 公式ドキュメント・ツール・ブログは脚注の書誌にせず、本文中のリンクで示す。

**書誌の書式**

```markdown
[^sjostrand2007]: J. Sjöstrand and M. Zworski, "Elementary linear algebra for advanced spectral problems", [Ann. Inst. Fourier **57**, 2095 (2007)](https://doi.org/10.5802/aif.2328), [arXiv:math/0312166](https://arxiv.org/abs/math/0312166).

[^lattner2020]: C. Lattner et al., "MLIR: A Compiler Infrastructure for the End of Moore's Law", [arXiv:2002.11054](https://arxiv.org/abs/2002.11054) (2020).

[^liew2019]: D. Liew et al., "Just fuzz it: solving floating-point constraints using coverage-guided fuzzing", [ESEC/FSE 2019, 521](https://doi.org/10.1145/3338906.3338921).

[^zhang2005]: F. Zhang (ed.), [_The Schur Complement and Its Applications_](https://doi.org/10.1007/b105056) (Springer, 2005).

[^sato2024]: 佐藤寛之[『多様体上の最適化理論』](https://www.ohmsha.co.jp/book/9784274231186/)（オーム社、2024）。
```

- **リンクは、その文献を特定する文字列に付ける。** 論文は「誌名 巻, ページ (年)」をDOIに、`arXiv:番号` をarXivにリンクし、タイトルには付けない。書籍は出版社と年では本が決まらないので、タイトルをDOIか公式ページにリンクする。例に無い種類の文献もこの基準で決める。
- arXiv版があれば出版版と併記する。出版版が無ければ `arXiv:番号` の後に年を書く。
- タイトルは省略しない。論文は引用符（和文は「」）、洋書は `_斜体_`、和書は『』。
- 著者は3名まで全員（`A and B` / `A, B and C`）、4名以上は筆頭著者と `et al.`。名はイニシャル。
- 誌名は略記の通常体、巻は太字、ページは先頭のみ。
- 欧文の書誌の句読点は半角とし、`.` で終える。和文の書誌と、書誌に続ける補足は記事の文体・句読点に従う。

**本文側**

- 脚注キーは `筆頭著者の姓＋出版年4桁`（ASCII小文字。ö→o のように記号を落とす）。重複したら `a`・`b` を付ける。
- 脚注記号は句点の直前に空白なしで置く（`示されている[^vatan2004]。`）。
- 1脚注1文献。複数なら `[^a][^b]` と並べる。
- 同じ文献の別の箇所を引くときは、脚注を増やさず本文に節番号を書く（`4.5節[^schollwock2011]`）。

**正確さ**

- 著者・タイトル・巻・ページ・年は、記憶で書かずDOIかarXivの登録情報で確認する。
- 原典を確認できないときは、どの文献経由で知ったかを書く。
- 和書・和文論文のタイトルに「関数」があれば、脚注本文を `<!-- textlint-disable prh -->` … `<!-- textlint-enable prh -->` で囲む。囲まないとpre-commitの自動修正で「函数」になり、書名が誤りになる。

## Zenn Markdown記法

出典: <https://zenn.dev/zenn/articles/markdown-guide> をトレース（全機能）。

### 基本記法

- **見出し**: `#`〜`####`（見出し1〜4）。アクセシビリティ上 `##`（見出し2）から始めるのを推奨。
- **リスト**: 行頭 `-` または `*`。ネストはインデント。
- **番号付きリスト**: `1.` `2.` …
- **テキストリンク**: `[アンカーテキスト](URL)`。
- **画像**: `![](URL)`
  - 横幅指定: `![](URL =250x)`（URLの後に半角スペース＋`=○○x`、px単位）
  - Altテキスト: `![Altテキスト](URL)`
  - キャプション: 画像直下の行に `*キャプション*`（`*`で挟む）
  - 画像にリンク: `[![](画像URL)](リンクURL)`
- **テーブル**: 標準のパイプ記法（`| Head | Head |` / `| ---- | ---- |`）。
- **引用**: 行頭 `> `。
- **脚注**: 参照 `本文[^1]` ＋ 定義 `[^1]: 内容`。インライン脚注 `^[脚注の内容]` も可。
- **区切り線**: `---`（`-----`）。
- **インラインスタイル**: `*イタリック*` / `**太字**` / `~~打ち消し線~~` / `` `code` ``。
- **インラインコメント**: `<!-- メモ -->`。公開ページには表示されない。**複数行コメントは非対応**（1行ずつ）。

### コードブロック

- ` ```言語 ` で囲む。シンタックスハイライトはShiki（対応言語は <https://shiki.style/languages>）。
- ファイル名表示: ` ```言語:ファイル名 `（`:`区切り）。
- diff: ` ```diff 言語 `（半角スペース区切り）。`+`・`-`・`>`・`<`・半角スペースで始まる行のみハイライト。ファイル名併用 ` ```diff 言語:ファイル名 ` も可。

### 数式（KaTeX）

- 常に最新KaTeX。対応記法 <https://katex.org/docs/support_table.html>。
- ブロック: `$$` で挟む。**`$$` の前後は空行**でないと正しく埋め込まれないことがある。
- インライン: `$a\ne0$` のように `$` ひとつで挟む。

#### 数式の字体と記法

[IUPAPのRed Book](https://archive2.iupap.org/wp-content/uploads/2014/05/A4.pdf)（1.1.2節と5章）におおむね従う。変数は斜体、意味の決まった記号は立体とする。図の中の数式（Typst・TikZ・matplotlib・html-embed の MathML）にも適用する。

- **Napier数・虚数単位・微分の d は立体**: `\mathrm{e}`・`\mathrm{i}`・`\mathrm{d}`。例: `$\int \mathrm{d}t\,\mathrm{e}^{\mathrm{i}\omega t}$`、`$\frac{\mathrm{d}f}{\mathrm{d}t}$`。微分の d には、全微分 `\mathrm{d}f`、積分の測度 `\mathrm{d}\mu`、外微分 `\mathrm{d}\omega`、写像の微分 `\mathrm{d}\iota` を含む。偏微分は `\partial` のまま。
- **説明的な添字は立体**: 語の略や人名の頭文字など（`k_\mathrm{B}`、`\|A\|_\mathrm{F}`、`D_\text{MPS}`）。変数や番号を表す添字は斜体（`x_i`、`C_p`）。
- **名前の決まった函数・演算は立体**: `\sin`・`\det` のように命令があればそれを使い、無ければ `\operatorname{tr}` のように書く。
- **単位は立体**: `10\,\mathrm{ms}`。
- **転置は `^\mathrm{T}` か `^\top`、複素共役は `^\ast`、共役転置は `^\dagger`**。
- **最適解・最適点は `_\mathrm{opt}`**: `\theta_\mathrm{opt}` など。`^*`・`^\star` は複素共役と紛れるので使わない。
- **同じ字でも変数なら斜体のままにする**: 添字 `i`、次元 `d`、群の単位元 `e`、誤差ベクトル `|e\rangle` など。文脈で決まるので一括置換しない。
- **例外**: 原論文の記法を直接使う場合や、分野で定着した記法がある場合（複素幾何の `\bar\partial`・`g_{i\bar j}` など）は、上の規則よりそちらを優先してよい。

### Zenn独自記法

- **メッセージ**: `:::message` … `:::` / 警告は `:::message alert` … `:::`。本文の前後に空行を入れる（textlint `ja-no-mixed-period` 誤検出回避。詳細は文章品質節）。
- **アコーディオン（トグル）**: `:::details タイトル` … `:::`。
- **ネスト**: 外側の開始/終了に `:` を1つ追加（例: `::::details` の中に `:::message`）。

### コンテンツ埋め込み

URLだけの行（前後に改行）で自動埋め込みされるもの、または `@[...](...)` 記法。

- **リンクカード**: URLだけの行、または `@[card](URL)`。
- **X（Twitter）**: ポストURLだけの行（`twitter.com` / `x.com`）。リプライ元非表示は `?conversation=none`。
- **YouTube**: 動画URLだけの行。
- **GitHub**: ファイルURL/パーマリンクだけの行。行指定 `#L1-L3` または `#L3`。テキストファイルのみ。
- **GitHub Gist**: `@[gist](GistのURL)`。特定ファイルは `?file=ファイル名`。
- **CodePen**: `@[codepen](URL)`。タブは `?default-tab=html,css`。
- **SlideShare**: `@[slideshare](key)`。
- **SpeakerDeck**: `@[speakerdeck](ID)`。スライド番号 `?slide=24`。
- **Docswell**: `@[docswell](URL)`。
- **JSFiddle**: `@[jsfiddle](URL)`。
- **CodeSandbox**: `@[codesandbox](embed用URL)`。
- **StackBlitz**: `@[stackblitz](embed用URL)`。
- **Figma**: `@[figma](ファイル/プロトタイプのURL)`。
- **blueprintUE**: `@[blueprintue](ページURL)`。

アンダースコア `_` を含むURLが自動リンク/カードで途切れる場合は、`@[card](URL)`／`@[tweet](URL)` を使うか、URLを `<` `>` で囲む。

### ダイアグラム（mermaid.js）

- ` ```mermaid ` のコードブロックで自動レンダリング。文法は mermaid.js 公式に従う。
- 制限: 1ブロック**2000文字**以内、フローチャートの `&` チェーンは**10**以下、クリックイベント（Interaction）は無効。

### HTML/CSS埋め込み（html-embed、Beta）

出典: <https://info.zenn.dev/2026-11-11-html-embed> と markdown-guide の該当節。Betaのため仕様は変わりうる。使う前に両ページで現行仕様を確かめる。

- ` ```html-embed ` のコードブロックにHTMLと `<style>` を書くと図として表示される。`<html>`・`<head>`・`<body>` は書かない。本文と区別する枠と「ユーザー作成コンテンツ」ラベルが付き、Zennとは別ドメインのiframeで表示される。
- **JavaScriptは実行されない**（`<script>`・`onclick` 等も不可）。動きはCSSアニメーション（`@keyframes`・`transition`）と `:hover` で作る。チェックボックス／ラジオの `<input>` は使えるので、`:checked` でタブ・開閉・ステップ送りを作れる。
- 使えないもの: `<a>`（文字として表示されるだけ）、`<form>`・`<button>`・`<textarea>`・`<select>`・文字入力の `<input>`、外部CSS・`@import`・Webフォント・`<iframe>`。画像はURLと `data:` が使える。
- 制限: 1ブロック**50KB**まで、表示の高さ**500px**まで（超過分は埋め込み内スクロール）。幅はPCで約700px、スマホで約340px。`@media (max-width: 640px)` などでスマホ時に横はみ出ししないようにする。
- **ダークモード**: 読者がダークモードのとき埋め込みの `<html>` に `data-theme="dark"` が付く。`[data-theme="dark"]` セレクタ・`light-dark()`・`<style data-theme="...">` のいずれかで配色を切り替え、背景色を明示する。
- **`@media (prefers-reduced-motion: reduce)` でアニメーションを止める**（公式の要求）。
- 色だけで区別させず文字・ラベルを併記する。内容を伝える画像は背景画像にせず `<img alt="...">` で書く。画像URLを推測で作らない。
- 禁止: Zennや他サービスの画面を装う表示、読者を誤解させる表示、激しく点滅する表示（運営が表示を止めることがある）。
- 非対応環境（古いzenn-cli等）ではHTMLのコードブロックとして表示される。

#### 図の作り方（テンソルネットワーク図など）

- **数式の多い静止図**は従来どおり Typst / TikZ → PNG（`images/<slug>/` の `Makefile`）。Typst の SVG 出力は html-embed に向かない: 既存図で 38〜74KB（上限超えあり）、文字がグリフ図形で全体の5〜6割を占め、class/id が無くCSSで動かせず、色が固定。
- **動く図は SVG＋CSS を直書き**する。要素に class を付けて `@keyframes` / `:checked` で状態を切り替え、配色は CSS 変数＋`[data-theme="dark"]` で持つ。MPS のような繰り返し構造は生成スクリプトで出力し、スクリプトは `images/<slug>/` に置く。
- **数式ラベルは Temml（LaTeX→MathML 変換）で生成した MathML** を SVG の `<foreignObject>` に入れる。埋め込み内では外部CSS・Webフォントが読めないため KaTeX は使えない。MathML は1ラベル50〜300B程度と軽く、文字なので `color` が効き、ダークモード・アニメーションの対象にできる。表示は OS の数式フォントに依存し、本文の KaTeX と見た目は揃わない。Temml はインラインの `\sum` 等に `<mo stretchy="true">` を付け、Chrome では `\bigl(` 等と並ぶと ∑ が数式軸から約0.26em下にずれる（属性を外すとずれは0.01em程度）。生成スクリプトでこの属性を外す（KAK分解記事の `kak-tn-embed.mjs` 参照）。
- **スマホ幅は別レイアウトを書く。** `viewBox` で縮小すると `<foreignObject>` 内の MathML も縮む（600px設計を340pxに収めるとラベルが高さ約9px）。`@media (max-width: 640px)` で段組みを変える等で文字サイズを保つ。
- 検証済み（2026-11-15、macOS Chrome）: 本番 iframe（`embed.zenn.studio`）で MathML・`<foreignObject>` が除去されずに描画され、`@keyframes`・ラジオ切り替え・`data-theme` によるダークモードが動作。未検証: Safari / Firefox / iOS / Android / Windows での MathML の見た目。

#### 検証手順

- `npx zenn preview` は本番と同じ埋め込みサーバー（`embed.zenn.studio`）の iframe を使うので、iframe 側の除去や描画は preview で確かめられる。ライト／ダーク、アニメーション、`:checked` の動作を確認する。
- **スマホ幅は preview では確かめられない。** preview は狭い画面幅でサイドバーが本文を圧迫し、iframe が約186pxになる（本番スマホは約340px）。埋め込みのHTMLを幅340pxのページに直接置いて確認する。
- **reduced-motion はヘッドレス Chrome のメディア emulation が別オリジンの iframe に届かない。** スマホ幅と同様に、HTMLを直接置いたページで `prefers-reduced-motion: reduce` を emulate してアニメーションが止まることを確認する。
- 50KB 上限は改行・空白を含む生のバイト数で判定される（trim のみ）。

### 入力補完（エディタ機能・Markdown記法ではない）

- 絵文字: `:` に続けて1文字入力で候補表示。

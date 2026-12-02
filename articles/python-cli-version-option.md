---
title: "Python CLI の --version にフォールバックは必要か"
emoji: "🏷️"
type: "tech"
topics: ["python", "click", "typer", "argparse", "uv"]
published: false
register: almost
---

`--version` の実装で、配布メタデータが見つからないときに `pyproject.toml` を読む処理は必要でしょうか。インストールせずにソースツリーから直接起動する使い方もサポートするかで決まります。

## インストールが前提の場合

CLI を実行する Python 環境に対象の配布パッケージがインストールされていれば、`importlib.metadata.version()` でそのバージョンを取得できます。引数には `pyproject.toml` の `[project]` にある `name` を指定します。この起動経路だけをサポートするなら、フォールバックは不要です。[Python の公式ドキュメント](https://docs.python.org/3/library/importlib.metadata.html#distribution-versions)

[uv](https://docs.astral.sh/uv/concepts/projects/config/#build-systems) では、単独のプロジェクトで `[build-system]` と `tool.uv.package = true` の指定をどちらも省くと、`uv sync` は依存関係だけをインストールします。

実装例は各ライブラリのドキュメントを参照できます。[Click](https://click.palletsprojects.com/en/stable/api/#click.version_option)、[Typer](https://typer.tiangolo.com/tutorial/options/version/)、[argparse](https://docs.python.org/3/library/argparse.html#action)

## ソースツリーからの直接実行もサポートする場合

直接起動したときに `--version` が何を返すかを決めます。`[project]` に `version` を書く構成なら、手元の `pyproject.toml` にある値を使えます。Git タグなどからビルド時にバージョンを算出する構成なら、直接実行時にも同じ方法で算出するか、`unknown` を返すかを選びます。算出する場合は、必要なタグや履歴が手元にないときの出力も決めます。

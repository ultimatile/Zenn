---
title: "google/tcmallocにCMakeサポートが追加されました"
emoji: "🦀"
type: "tech"
topics: ["tcmalloc", "cmake", "cpp", "hpx"]
published: false
---

## はじめに

Cの`malloc`やC++の`operator new`の実装は独自のアロケーターをリンクすることで差し替えが可能です。小さいメモリ領域の確保と解放が複数のスレッドで頻繁に起きると、アロケーターの違いが実行時間やメモリ使用量に出ることがあります。代表的な実装は、[tcmalloc](https://google.github.io/tcmalloc/overview.html)、Metaの[jemalloc](https://github.com/jemalloc/jemalloc)、Microsoftの[mimalloc](https://github.com/microsoft/mimalloc)です。

今回扱うのは[google/tcmalloc](https://github.com/google/tcmalloc)です。これまでgoogle/tcmallocはBazelがなければビルドできませんでした。そのため、 以前の[「スパコンでHPXをbuildする」](https://github.com/ultimatile/Zenn/blob/main/articles/build-hpx-hpc.md)では、Bazelを使わずに済むように `gperftools` 版のtcmallocを選びました。最近、`google/tcmalloc`にも実験的なCMakeサポートが入ったため、今回はGoogle版TCMallocを使ってHPX本体をビルドする手順をまとめます。

## tcmallocには2つの系統がある

| リポジトリ                                                        | この記事での呼び方 | ビルドと配布                                                                                                      |
| ----------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| [gperftools/gperftools](https://github.com/gperftools/gperftools) | gperftools版       | アロケーターに加えてプロファイラーなども含みます。Linuxで `libtcmalloc_minimal.so` として見かけるのはこちらです。 |
| [google/tcmalloc](https://github.com/google/tcmalloc)             | Google版           | Googleで使われている現行のアロケーター実装です。Bazelが公式のビルドシステムで、CMakeは実験的な扱いです。          |

2つの実装は同じルーツを持ちますが、ライブラリ名や拡張API、ビルド方法まで同じではありません。違いはGoogleの[両実装の比較ページ](https://google.github.io/tcmalloc/gperftools.html)にまとまっています。

Google版へのCMake対応の要望は[2020年2月のIssue #4](https://github.com/google/tcmalloc/issues/4)までさかのぼります。2021年11月には[CMake対応のPR #104](https://github.com/google/tcmalloc/pull/104)が作成されましたが、長年放置されてきました。そんな状況でしたが、2026年3月に[8c927c8](https://github.com/google/tcmalloc/commit/8c927c83cddabcebe0ddc948f14d0db98f8255de)でCMakeの実験的サポートが追加されました。

## HPXをGoogle版TCMallocでビルドする

LinuxでHPXをビルドすると、デフォルトでは `find_package(TCMalloc)` が呼ばれます。通常の構成でこの検索が拾うのは、gperftools版の `libtcmalloc_minimal` などです。HPXは検索結果の [`Tcmalloc_LIBRARIES`](https://github.com/TheHPXProject/hpx/blob/master/cmake/HPX_SetupAllocator.cmake) をリンクします。

Google版のCMakeビルドは、`tcmalloc::tcmalloc` ターゲットを定義します。ここではHPXとGoogle版を同じCMakeプロジェクトでビルドし、`find_package(TCMalloc)` がGoogle版を返すようにします。

[HPXのビルドガイド](https://docs.hpx.dev/latest/html/manual/building_hpx.html)に従って依存ライブラリを用意し、作業ディレクトリで2つのリポジトリを取得します。

```bash
git clone https://github.com/google/tcmalloc.git
git clone https://github.com/TheHPXProject/hpx.git
```

2つのチェックアウトと同じ階層に、次の `CMakeLists.txt` を置きます。

```cmake:CMakeLists.txt
cmake_minimum_required(VERSION 3.24)
project(hpx_with_google_tcmalloc LANGUAGES C CXX)

add_subdirectory(tcmalloc EXCLUDE_FROM_ALL)

# 静的ターゲットから共有ライブラリを作る。
file(WRITE "${CMAKE_CURRENT_BINARY_DIR}/allocator.cc" "")
add_library(google_tcmalloc SHARED
  "${CMAKE_CURRENT_BINARY_DIR}/allocator.cc")
target_link_libraries(google_tcmalloc PRIVATE tcmalloc::tcmalloc)

file(WRITE "${CMAKE_FIND_PACKAGE_REDIRECTS_DIR}/TCMallocConfig.cmake" [=[
set(Tcmalloc_LIBRARIES google_tcmalloc)
]=])

add_subdirectory(hpx)
```

`google_tcmalloc` は、Google版の静的ターゲットをまとめた共有ライブラリです。HPXの各ターゲットへ同じ静的ライブラリを個別に組み込まないよう、HPXにはこの共有ライブラリを渡します。

[`CMAKE_FIND_PACKAGE_REDIRECTS_DIR`](https://cmake.org/cmake/help/latest/variable/CMAKE_FIND_PACKAGE_REDIRECTS_DIR.html) に置いた `TCMallocConfig.cmake` は、HPXの検索モジュールより先に読まれます。この設定ファイルが `Tcmalloc_LIBRARIES` に `google_tcmalloc` を設定するため、gperftools版がインストール済みでも、今回のビルドではGoogle版が選ばれます。

```bash
cmake -S . -B build \
  -DCMAKE_BUILD_TYPE=Release \
  -DHPX_WITH_MALLOC=tcmalloc \
  -DHPX_WITH_TESTS=OFF \
  -DHPX_WITH_EXAMPLES=OFF
cmake --build build --parallel
```

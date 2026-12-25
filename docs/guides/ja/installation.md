---
title: "インストール"
section: how-to
order: 3
description: "npm、pnpm、Yarn、Bun、Deno、HTML だけのページ、Python、Rust、C++ のインストール方法。動作の確かめ方と、エラーごとの直し方も載せています。"
---

```sh
npm install @johnmorrisdotca/ludishtein
```

次のコードを `hello.mjs` に保存し、`node hello.mjs` で実行します。

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("comit", ["add", "commit", "push"]));
// { word: 'commit', index: 1, distance: 1 }
```

コメントと同じ行が表示されたら、正しく動いています。[はじめに](getting-started.md)へ進んでください。

## 使っているツールから選ぶ

| ツール | コマンド |
|---|---|
| npm | `npm install @johnmorrisdotca/ludishtein` |
| pnpm | `pnpm add @johnmorrisdotca/ludishtein` |
| Yarn | `yarn add @johnmorrisdotca/ludishtein` |
| Bun | `bun add @johnmorrisdotca/ludishtein` |
| Deno | `deno add npm:@johnmorrisdotca/ludishtein` |
| Deno（インストールなし） | `import { closest } from "npm:@johnmorrisdotca/ludishtein";` |
| ビルドしないウェブページ | [script タグ](#script-タグで使う) |
| Python | `pip install ludishtein`（[Python](#python) を参照） |
| Rust | `cargo add ludishtein`（[Rust](#rust) を参照） |
| C++ | GitHub のヘッダーファイル（[C++](#c) を参照） |
| Perl | リポジトリのコピーから（[Perl](#perl) を参照） |

pnpm、Yarn、Bun も npm と同じレジストリーを使うので、ほかの設定はいりません。コードの `import` は、どのツールでも同じです。

## 小さいサイズの import

`distance` と `closest` だけを 2 kB 未満で使うには、`/small` から import します。同じパッケージに入っているので、追加のインストールはいりません。

```ts
import { closest } from "@johnmorrisdotca/ludishtein/small";

console.log(closest("comit", ["add", "commit", "push"])?.word);
// commit
```

使える関数と、入っていないものは、[API のページ](api.md#小さいサイズの-import)で説明しています。

## script タグで使う

```html
<script type="module">
  import { closest } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ludishtein@1/+esm";

  console.log(closest("comit", ["add", "commit", "push"]).word);
</script>
```

unpkg も使えます。URL は `https://unpkg.com/@johnmorrisdotca/ludishtein@1/dist/index.js` です。

**バージョンを固定する。** `@1` は、バージョン 1 の中でいちばん新しいものを指します。しばらく手を入れないページでは、`@1.2.0` と書いてください。読み込むファイルがずっと変わりません。

**自分のサーバーに置く。** ほかのサーバーに頼らずに済みます。

```sh
npm pack @johnmorrisdotca/ludishtein
tar -xzf johnmorrisdotca-ludishtein-*.tgz
cp -r package/dist my-site/ludishtein
```

```html
<script type="module">
  import { closest } from "/ludishtein/index.js";
</script>
```

完成した例は、[ウェブページで使う](in-a-web-page.md)にあります。

## Python

```sh
pip install ludishtein
python -c 'from ludishtein import Matcher; print(Matcher(["add", "commit"]).closest("comit"))'
```

2 行目を実行すると、`Match(word='commit', index=1, distance=1)` と表示されます。

Python 3.10 以降が必要です。ビルド済みのパッケージ（wheel）は、Linux と macOS の x86-64 と arm64、Windows の x86-64 に用意しています。そのほかの環境では pip がソースからビルドするので、C++20 のコンパイラー（GCC の場合は 11 以降）が必要です。くわしくは [Python 版の README](https://github.com/johnmorrisdotca/ludishtein/blob/main/native/python/README.md) にあります。

## Rust

```sh
cargo add ludishtein
```

Rust 1.77 以降が必要です。依存パッケージはありません。くわしくは [Rust 版の README](https://github.com/johnmorrisdotca/ludishtein/blob/main/rust/README.md) にあります。

## C++

ヘッダーファイルだけなので、ビルドはいりません。GCC を使う場合は、GCC 11 以降が必要です。CMake に書く内容は、[C++ 版の README](https://github.com/johnmorrisdotca/ludishtein/blob/main/native/README.md#installation--インストール) にあります。CMake を使わないときは、リポジトリをダウンロードし、ヘッダーファイルのフォルダーをインクルードパスに加えてください。

```sh
clang++ -std=c++20 -O3 -I ludishtein/native/include my-program.cpp
```

## Perl

まだ CPAN では公開していません。リポジトリのコピーからインストールします。

```sh
cd perl
perl Makefile.PL && make && make test && make install
perl -MText::Ludishtein=closest -e 'print closest("comit", ["add", "commit"])->{word}, "\n"'
```

最後の行を実行すると、`commit` と表示されます。

Perl 5.16 以降と、C++20 のコンパイラー（GCC 11 以降か Clang 14 以降）が必要です。Windows では、Strawberry Perl 5.38 以降を使ってください。Perl コア以外のモジュールはいりません。くわしくは [Perl 版の README](https://github.com/johnmorrisdotca/ludishtein/blob/main/perl/README.md) にあります。

## 必要なもの

JavaScript と TypeScript で使う場合です。

| | バージョン |
|---|---|
| Node | 22 以降 |
| Bun、Deno | 最新版 |
| ブラウザー | 最新の Chrome、Edge、Firefox、Safari |
| TypeScript | なくても使える。型は付いている |
| ほかのパッケージ | なし |
| コンパイラー | いらない |

テストしている環境は、[動作環境](platforms.md)にあります。

## npm パッケージがパソコンですること

`node_modules` にフォルダーが一つ増えるだけです。インストールのときに動くスクリプトはありません。使うときも、ファイルを開いたり通信したりしません。次のコマンドで確かめられます。

```sh
npm view @johnmorrisdotca/ludishtein dependencies scripts.install scripts.postinstall
npm pack --dry-run @johnmorrisdotca/ludishtein
npm audit signatures
```

1 行目は、該当するものがないので何も表示しません。2 行目は、パッケージに入っているファイルをすべて表示します。3 行目は、ファイルが公開されているソースから GitHub 上でビルドされ、そのあと変更されていないことを確かめます。インストール済みのプロジェクトで実行してください。

## ソースからビルドする

どの版も、同じリポジトリにあります。

```sh
git clone https://github.com/johnmorrisdotca/ludishtein
cd ludishtein
```

| 版 | リポジトリのフォルダーで実行するコマンド |
|---|---|
| JavaScript | `pnpm install` のあとに、`pnpm build` と `pnpm test` |
| Python | 仮想環境の中で `pip install ./native/python` |
| Rust | `cargo test --manifest-path rust/Cargo.toml` でテストを実行 |
| C++ | `sh native/test/run.sh` でテストを実行 |
| Perl | `perl/` で `perl Makefile.PL` を実行してから、`make test` でテストを実行 |

Rust 版のソースを自分のプロジェクトで使うには、そのプロジェクトのフォルダーで `cargo add --path ../ludishtein/rust` を実行します。

## 更新、固定、削除

```sh
npm outdated @johnmorrisdotca/ludishtein
npm install @johnmorrisdotca/ludishtein@latest
npm install --save-exact @johnmorrisdotca/ludishtein@1.2.0
npm uninstall @johnmorrisdotca/ludishtein
```

1 行目で、新しいバージョンがあるかを調べます。3 行目は、自分で変えるまで、そのバージョンに固定します。新しいバージョンで何が変わることがあるかは、[アップグレード](upgrading.md)をご覧ください。

## うまくいかないとき

### パッケージが見つからない

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@johnmorrisdotca/ludishtein' imported from …/hello.mjs
```

このフォルダーにも、その上のフォルダーにもインストールされていません。`package.json` のあるフォルダーで、インストールのコマンドを実行してください。入っているかどうかは、`npm ls @johnmorrisdotca/ludishtein` でわかります。

### import 文が使えない

```text
SyntaxError: Cannot use import statement outside a module
```

Node がファイルを CommonJS として読んでいます。ファイル名を `.mjs` にするか、`package.json` に `"type": "module"` と書いてください。`npm init` で作った `package.json` に `"type": "commonjs"` とあれば、その行を書き換えます。

### ES モジュールを require できない

```text
Error [ERR_REQUIRE_ESM]: require() of ES Module …/dist/index.js from …/app.cjs not supported.
```

Node が 22.12 より古いためです。Node を更新するか、`async` 関数の中で次のように読み込みます。

```js no-check
const { closest } = await import("@johnmorrisdotca/ludishtein");
```

### Node のバージョンについての警告

```text
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: '@johnmorrisdotca/ludishtein@1.2.0',
npm warn EBADENGINE   required: { node: '>=22' },
```

これは警告で、エラーではありません。インストールはできています。ただし、古い Node ではテストしていません。

### TypeScript がモジュールを見つけられない

```text
error TS2792: Cannot find module '@johnmorrisdotca/ludishtein'. Did you mean to set the 'moduleResolution' option to 'nodenext', or to add aliases to the 'paths' option?
```

TypeScript 5 は、何も指定しないと古い方法でパッケージを探します。`tsconfig.json` で、バンドラーを使うなら `"moduleResolution": "bundler"`、Node で実行するなら `"module": "nodenext"` を指定してください。

### TypeScript が ES モジュールの require を認めない

```text
error TS1479: The current file is a CommonJS module whose imports will produce 'require' calls; however, the referenced file is an ECMAScript module and cannot be imported with 'require'.
```

`"module": "node16"` になっています。`"nodenext"` に変えるか、`package.json` に `"type": "module"` を加えてください。

### ブラウザーがパッケージ名を解決できない

```text
Failed to resolve module specifier "@johnmorrisdotca/ludishtein". Relative references must start with either "/", "./", or "../".
```

これは Chrome のメッセージです。Safari では `Module name, '@johnmorrisdotca/ludishtein' does not resolve to a valid URL.` と出ます。ブラウザーは `node_modules` の中を探せません。バンドラーを使うか、[URL を指定して](#script-タグで使う)読み込んでください。

### Content Security Policy に止められる

```text
Loading the script 'https://cdn.jsdelivr.net/…' violates the following Content Security Policy directive: "script-src 'self'".
```

自分のサーバーのスクリプトだけを許す設定になっています。[ファイルを自分のサーバーに置く](#script-タグで使う)か、`script-src` に `https://cdn.jsdelivr.net` を加えてください。

### 会社のプロキシを通している

```text
npm error code SELF_SIGNED_CERT_IN_CHAIN
npm error request to https://… failed, reason: self-signed certificate in certificate chain
```

会社が独自の証明書を使って通信を検査しています。証明書のファイルを管理者からもらい、npm に指定してください。証明書の確認は、無効にしないでください。

```sh
npm config set cafile /path/to/company-root.pem
```

```text
npm error code ECONNREFUSED
```

npm がレジストリーかプロキシに接続できていません。使われているアドレスは、`npm config get registry` と `npm config get https-proxy` で確かめられます。

```text
npm error code E404
npm error 404 Not Found - GET https://…/@johnmorrisdotca%2fludishtein - Not found
```

名前を打ち間違えているか（`ludishtein` のつづりを確かめてください）、会社のレジストリーにまだこのパッケージがありません。管理者に、スコープ `@johnmorrisdotca` を許可してもらってください。

### そのほか

[Issues](https://github.com/johnmorrisdotca/ludishtein/issues) で知らせてください。実行したコマンド、メッセージの全文、`node --version` の結果を書いてもらえると助かります。答えがおかしいときや、出ないときは、[困ったときは](troubleshooting.md)をご覧ください。

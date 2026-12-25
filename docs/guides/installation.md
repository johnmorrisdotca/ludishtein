---
title: "Installation"
section: how-to
order: 3
description: "The command for npm, pnpm, Yarn, Bun, Deno, a plain web page, Python, Rust and C++, a check that it works, and a fix for each error."
---

```sh
npm install @johnmorrisdotca/ludishtein
```

Then save this as `hello.mjs` and run `node hello.mjs`:

```ts
import { closest } from "@johnmorrisdotca/ludishtein";

console.log(closest("comit", ["add", "commit", "push"]));
// { word: 'commit', index: 1, distance: 1 }
```

If it prints that line, the package works. [Getting started](getting-started.md) is next.

## All the commands

| Tool | Command |
|---|---|
| npm | `npm install @johnmorrisdotca/ludishtein` |
| pnpm | `pnpm add @johnmorrisdotca/ludishtein` |
| Yarn | `yarn add @johnmorrisdotca/ludishtein` |
| Bun | `bun add @johnmorrisdotca/ludishtein` |
| Deno | `deno add npm:@johnmorrisdotca/ludishtein` |
| Deno, without installing | `import { closest } from "npm:@johnmorrisdotca/ludishtein";` |
| A web page with no build step | [a script tag](#from-a-script-tag) |
| Python | `pip install ludishtein`: see [Python](#python) |
| Rust | `cargo add ludishtein`: see [Rust](#rust) |
| C++ | header files from GitHub: see [C++](#c) |
| Perl | from a copy of the repository: see [Perl](#perl) |

pnpm, Yarn and Bun use the npm registry, so there is nothing else to set up. The `import` line in your code is the same for all of them.

## The small import

For `distance` and `closest` alone, in under 2 kB, import from `/small`. It is part of the same package, so there is nothing else to install.

```ts
import { closest } from "@johnmorrisdotca/ludishtein/small";

console.log(closest("comit", ["add", "commit", "push"])?.word);
// commit
```

[The API page](api.md#the-small-import) says what it has and what it leaves out.

## From a script tag

```html
<script type="module">
  import { closest } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/ludishtein@1/+esm";

  console.log(closest("comit", ["add", "commit", "push"]).word);
</script>
```

unpkg works too: `https://unpkg.com/@johnmorrisdotca/ludishtein@1/dist/index.js`.

**Pin the version.** `@1` means the newest version 1. If you do not plan to maintain the page, write `@1.2.0`, and the file never changes.

**Host it yourself.** Then your page needs no other server:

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

[In a web page](in-a-web-page.md) has complete examples.

## Python

```sh
pip install ludishtein
python -c 'from ludishtein import Matcher; print(Matcher(["add", "commit"]).closest("comit"))'
```

The second line prints `Match(word='commit', index=1, distance=1)`.

It needs Python 3.10 or later. There are prebuilt wheels for Linux and macOS on x86-64 and arm64, and for Windows on x86-64. On any other system, pip builds the package from source, which needs a C++20 compiler (with GCC, version 11 or later). The [Python README](https://github.com/johnmorrisdotca/ludishtein/blob/main/native/python/README.md) has the rest.

## Rust

```sh
cargo add ludishtein
```

It needs Rust 1.77 or later and has no dependencies. The [Rust README](https://github.com/johnmorrisdotca/ludishtein/blob/main/rust/README.md) has the rest.

## C++

It is header files only, with nothing to build. GCC needs to be version 11 or later. The [C++ README](https://github.com/johnmorrisdotca/ludishtein/blob/main/native/README.md#installation--インストール) has the lines for CMake. Without CMake, download the repository and add the folder of the header files to the include path:

```sh
clang++ -std=c++20 -O3 -I ludishtein/native/include my-program.cpp
```

## Perl

It is not on CPAN yet. From a copy of the repository:

```sh
cd perl
perl Makefile.PL && make && make test && make install
perl -MText::Ludishtein=closest -e 'print closest("comit", ["add", "commit"])->{word}, "\n"'
```

The last line prints `commit`.

It needs Perl 5.16 or later and a C++20 compiler: GCC 11 or Clang 14 or later. On Windows, use Strawberry Perl 5.38 or later. It needs no modules outside the Perl core. The [Perl README](https://github.com/johnmorrisdotca/ludishtein/blob/main/perl/README.md) has the rest.

## Requirements

For JavaScript and TypeScript:

| | Version |
|---|---|
| Node | 22 or later |
| Bun, Deno | a current version |
| Browsers | current Chrome, Edge, Firefox and Safari |
| TypeScript | optional; types are included |
| Other packages | none |
| A compiler | not needed |

[Platforms](platforms.md) lists the ones it is tested on.

## What the npm package does on your computer

It adds one folder to `node_modules`. No script runs when it is installed. The package itself opens no files and no network connections. You can check all of that:

```sh
npm view @johnmorrisdotca/ludishtein dependencies scripts.install scripts.postinstall
npm pack --dry-run @johnmorrisdotca/ludishtein
npm audit signatures
```

The first prints nothing, because there are no dependencies and no install scripts. The second lists every file in the package. The third checks, in a project that has it installed, that the files were built on GitHub from the public source and have not been changed since.

## From source

All the versions are in one repository:

```sh
git clone https://github.com/johnmorrisdotca/ludishtein
cd ludishtein
```

| Version | Commands, from the folder of the repository |
|---|---|
| JavaScript | `pnpm install`, then `pnpm build` and `pnpm test` |
| Python | `pip install ./native/python`, in a virtual environment |
| Rust | `cargo test --manifest-path rust/Cargo.toml` runs the tests |
| C++ | `sh native/test/run.sh` runs the tests |
| Perl | in `perl/`: `perl Makefile.PL`, then `make test` |

To use the Rust version from source in your own project, run `cargo add --path ../ludishtein/rust` there.

## Update, pin, remove

```sh
npm outdated @johnmorrisdotca/ludishtein
npm install @johnmorrisdotca/ludishtein@latest
npm install --save-exact @johnmorrisdotca/ludishtein@1.2.0
npm uninstall @johnmorrisdotca/ludishtein
```

The first says whether there is a newer version. The third keeps exactly that version until you change it. [Upgrading](upgrading.md) says what a new version may change.

## When it goes wrong

### Cannot find package

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@johnmorrisdotca/ludishtein' imported from …/hello.mjs
```

It is not installed in this folder or one above it. Run the install command in the folder that has your `package.json`. `npm ls @johnmorrisdotca/ludishtein` shows whether it is there.

### Cannot use import statement outside a module

```text
SyntaxError: Cannot use import statement outside a module
```

Node reads your file as CommonJS. Name it `.mjs`, or put `"type": "module"` in your `package.json`. A new `package.json` from `npm init` may say `"type": "commonjs"`, so change that line.

### require() of ES Module

```text
Error [ERR_REQUIRE_ESM]: require() of ES Module …/dist/index.js from …/app.cjs not supported.
```

This Node is older than 22.12. Update Node, or load the package this way inside an `async` function:

```js no-check
const { closest } = await import("@johnmorrisdotca/ludishtein");
```

### Unsupported engine

```text
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: '@johnmorrisdotca/ludishtein@1.2.0',
npm warn EBADENGINE   required: { node: '>=22' },
```

This is a warning, not an error: the package was installed. It is not tested on older versions of Node.

### TypeScript cannot find the module

```text
error TS2792: Cannot find module '@johnmorrisdotca/ludishtein'. Did you mean to set the 'moduleResolution' option to 'nodenext', or to add aliases to the 'paths' option?
```

By default, TypeScript 5 uses an older way of finding packages. In `tsconfig.json`, set `"moduleResolution": "bundler"` if a bundler builds your code, or `"module": "nodenext"` if Node runs it.

### TypeScript will not require an ES module

```text
error TS1479: The current file is a CommonJS module whose imports will produce 'require' calls; however, the referenced file is an ECMAScript module and cannot be imported with 'require'.
```

You have `"module": "node16"`. Change it to `"nodenext"`, or add `"type": "module"` to your `package.json`.

### The browser cannot resolve the name

```text
Failed to resolve module specifier "@johnmorrisdotca/ludishtein". Relative references must start with either "/", "./", or "../".
```

That is the message in Chrome. Safari says `Module name, '@johnmorrisdotca/ludishtein' does not resolve to a valid URL.` A browser cannot look in `node_modules`. Use a bundler, or import from [an address](#from-a-script-tag).

### Blocked by a Content Security Policy

```text
Loading the script 'https://cdn.jsdelivr.net/…' violates the following Content Security Policy directive: "script-src 'self'".
```

The site only allows scripts from its own server. [Host the file yourself](#from-a-script-tag), or add `https://cdn.jsdelivr.net` to `script-src`.

### Behind a company proxy

```text
npm error code SELF_SIGNED_CERT_IN_CHAIN
npm error request to https://… failed, reason: self-signed certificate in certificate chain
```

Your company inspects network traffic with its own certificate. Ask for that certificate file and give it to npm. Do not turn certificate checks off.

```sh
npm config set cafile /path/to/company-root.pem
```

```text
npm error code ECONNREFUSED
```

npm could not reach the registry or the proxy. `npm config get registry` and `npm config get https-proxy` show the addresses it uses.

```text
npm error code E404
npm error 404 Not Found - GET https://…/@johnmorrisdotca%2fludishtein - Not found
```

Either the name has a typo (check the spelling of `ludishtein`), or your company's registry does not have the package yet. Ask the people who run it to allow the scope `@johnmorrisdotca`.

### Something else

[Open an issue](https://github.com/johnmorrisdotca/ludishtein/issues) with the command, the whole message, and what `node --version` prints. For wrong or missing results, see [Troubleshooting](troubleshooting.md).

---
title: "コマンドラインの「もしかして」"
section: how-to
order: 6
description: "コマンド名を打ち間違えたときに、正しい名前を提案する小さなコマンドラインプログラム。"
---

`search` のつもりで `serach` と打ってしまうことがあります。そんなとき、エラーだけでなく、正しいコマンド名も出せると親切です。

```text
$ node notes.mjs serach milk
notes: there is no command "serach".
Did you mean "search"?
```

## プログラム全体

`notes.mjs` という名前で保存します。

```js
#!/usr/bin/env node
import process from "node:process";
import { fold, matcher } from "@johnmorrisdotca/ludishtein-match";

const notes = ["Buy milk", "Call Ann", "Water the plants"];

const commands = {
  count: () => console.log(notes.length),
  help: () => console.log(`Commands: ${Object.keys(commands).join(", ")}`),
  list: () => console.log(notes.join("\n")),
  search: (text = "") => console.log(notes.filter((note) => fold(note).includes(fold(text))).join("\n")),
};

const [typed = "help", ...rest] = process.argv.slice(2);

if (Object.hasOwn(commands, typed)) {
  commands[typed](...rest);
} else {
  const limit = typed.length < 3 ? 0 : typed.length < 6 ? 1 : 2;
  const close = matcher(Object.keys(commands), { swaps: true, normalize: fold }).search(typed, 3, limit);
  console.error(`notes: there is no command "${typed}".`);
  if (close.length > 0) console.error(`Did you mean ${close.map(({ word }) => `"${word}"`).join(" or ")}?`);
  else console.error('Run "notes help" to see them all.');
  process.exitCode = 1;
}
```

知らないコマンドを受け取ると、次のように動きます。

- **長い単語ほど上限を上げます。** 2 文字の入力には候補を出しません。`xyzzy` には、ヘルプを案内します。理由は[上限の決め方](choosing-a-limit.md)で説明しています。
- **入れ替えは 1 文字違いと数えます。** `lsit` と `list` は 1 文字違いです。
- **近いコマンドがいくつかあれば、三つまで出します。**
- **標準エラー出力に書き、終了コード 1 で終わります。** 呼び出し元のスクリプトが、失敗に気づけます。
- **候補を勝手に実行しません。** 次の打ち間違いは、`delete` に近いかもしれません。

## オプションの名前

オプションは、`--` を付けたまま比べます。どれも `--` で始まるので、上限は名前の部分の長さで決めます。

```js
import { closest } from "@johnmorrisdotca/ludishtein-match";

const options = ["--colour", "--json", "--quiet"];

console.log(closest("--jsno", options, 1, { swaps: true })?.word);
// --json
```

## Commander や yargs を使っている場合

[Commander](https://github.com/tj/commander.js#display-help-after-errors) は、コマンドとオプションの候補を自動で出します。[yargs](https://yargs.js.org/docs/) は、`.recommendCommands()` を呼ぶとコマンドの候補を出します。このライブラリが役立つのは、プロジェクト、ブランチ、ファイル、設定など、それらが知らない名前を調べるときです。

```js
import { closest } from "@johnmorrisdotca/ludishtein-match";

const projects = ["website", "warehouse", "billing"];
const asked = "webiste";

if (!projects.includes(asked)) {
  const found = closest(asked, projects, 2, { swaps: true });
  console.log(`There is no project "${asked}".${found ? ` Did you mean "${found.word}"?` : ""}`);
}
// There is no project "webiste". Did you mean "website"?
```

コマンドは一度調べたら終わるので、`closest` で十分です。動き続けて同じリストを何度も調べるプログラムでは、`matcher` を一度作って使い回してください。

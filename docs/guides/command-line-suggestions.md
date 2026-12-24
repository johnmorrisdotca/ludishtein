---
title: "Command-line suggestions"
section: how-to
order: 6
description: "A small command-line program that suggests the right command when somebody mistypes one."
---

Somebody types `serach`. Your program can print an error, or it can print an error and the command they meant:

```text
$ node notes.mjs serach milk
notes: there is no command "serach".
Did you mean "search"?
```

## The whole program

Save it as `notes.mjs`:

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

What it does with a command it does not know:

- **It uses a limit that grows with the word.** A command of two letters gets no suggestion, and `xyzzy` gets a hint to run `notes help`. [Choosing a limit](choosing-a-limit.md) explains why.
- **It counts a swap as one edit.** `lsit` is one edit from `list`.
- **It names up to three commands** when several are close.
- **It writes to standard error and ends with exit code 1**, so that a script that calls it can detect the error.
- **It does not run the suggestion.** The next typo may be close to `delete`.

## Options

Compare an option together with its dashes. All options start with them, so choose the limit by the length of the name alone:

```js
import { closest } from "@johnmorrisdotca/ludishtein-match";

const options = ["--colour", "--json", "--quiet"];

console.log(closest("--jsno", options, 1, { swaps: true })?.word);
// --json
```

## If you use Commander or yargs

[Commander](https://github.com/tj/commander.js#display-help-after-errors) suggests commands and options by itself. [yargs](https://yargs.js.org/docs/) does it for commands after `.recommendCommands()`. Use this package for the names they do not know: projects, branches, files or settings.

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

A command runs once and does one lookup, so `closest` is enough here. A program that keeps running and searches the same list many times should keep a `matcher`.

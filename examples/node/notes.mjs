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

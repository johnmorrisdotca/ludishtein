---
title: "Showing differences"
section: how-to
order: 11
description: "List the edits between two strings, and mark the changed letters in a page without relying on colour."
---

A distance says how many characters changed. `editBlocks` and `editOperations` say which ones.

## The changes, in blocks

`editBlocks` divides both strings into blocks. Each block is `equal`, `replace`, `insert` or `delete`.

```ts
import { editBlocks } from "@johnmorrisdotca/ludishtein-match";

const from = "Winnepeg MB";
const to = "Winnipeg";

for (const { kind, fromStart, fromEnd, toStart, toEnd } of editBlocks(from, to)) {
  console.log(kind, JSON.stringify(from.slice(fromStart, fromEnd)), JSON.stringify(to.slice(toStart, toEnd)));
}
// equal "Winn" "Winn"
// replace "e" "i"
// equal "peg" "peg"
// delete " MB" ""
```

![Figure: Winnepeg MB over Winnipeg, cut into four blocks. Winn is equal, e is replaced by i, peg is equal, and the space and MB are deleted.](../images/learn/edit-blocks.svg)

The blocks cover both strings from start to end. The `to` parts of all the blocks, joined together, are the second string.

## Mark the changes in a page

HTML has two elements for this: `<del>` for what was removed and `<ins>` for what was added. Browsers strike through the first and underline the second, so nobody has to tell red from green.

```ts
import { editBlocks } from "@johnmorrisdotca/ludishtein-match";

const safe = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

function marked(from: string, to: string) {
  return editBlocks(from, to)
    .map(({ kind, fromStart, fromEnd, toStart, toEnd }) => {
      const out = safe(from.slice(fromStart, fromEnd));
      const into = safe(to.slice(toStart, toEnd));
      if (kind === "equal") return into;
      return (out && `<del>${out}</del>`) + (into && `<ins>${into}</ins>`);
    })
    .join("");
}

console.log(marked("Winnepeg MB", "Winnipeg"));
// Winn<del>e</del><ins>i</ins>peg<del> MB</del>
```

If you add colour, keep the lines: many people cannot see the difference between red and green. Many screen readers do not announce `<ins>` and `<del>`, so show both strings in full nearby.

## One edit at a time

`editOperations` lists the edits one character at a time. The number of edits is the `distance`.

```ts
import { distance, editOperations } from "@johnmorrisdotca/ludishtein-match";

const edits = editOperations("kitten", "sitting");

console.log(edits);
// [
//   { kind: 'replace', fromIndex: 0, toIndex: 0 },
//   { kind: 'replace', fromIndex: 4, toIndex: 4 },
//   { kind: 'insert', fromIndex: 6, toIndex: 6 }
// ]
console.log(edits.length === distance("kitten", "sitting"));
// true
```

`fromIndex` and `toIndex` are positions in the first and the second string, counted from 0.

![Figure: kitten becomes sitting in three steps, one changed letter to a line, with the count beside each.](../images/learn/learn-kitten-steps.svg)

## Apply the edits

`applyEdits` applies a list of edits. With all of them, the result is the second string. With only the first few, it is one of the strings in between.

```ts
import { applyEdits, editOperations } from "@johnmorrisdotca/ludishtein-match";

const edits = editOperations("kitten", "sitting");

for (let count = 0; count <= edits.length; count++) console.log(applyEdits(edits.slice(0, count), "kitten", "sitting"));
// kitten
// sitten
// sittin
// sitting
```

Pass the same two strings as to `editOperations`. If the edits do not fit the strings, `applyEdits` throws a `RangeError`. For an edit of an unknown kind it throws a `TypeError`.

## More than one correct result

There are often several shortest lists of edits. From `aa` to `a`, either letter could be the one that was removed. These functions always choose the same list, and it is the one that RapidFuzz chooses.

## Whole lines

These functions compare characters. For source code or long documents, people want to see which lines changed. A tool that compares line by line, such as `diff` or [jsdiff](https://github.com/kpdecker/jsdiff), is a better choice there. Use `editBlocks` inside a line that changed.

## Benchmarks

<!-- bench:edit-operations -->

Nanoseconds for each pair. Lower is better.

| Task | ludishtein-match | The others, and how ludishtein-match compares |
| --- | ---: | --- |
| One by one, words | **69.2** | RapidFuzz (one at a time) 117 (1.6× faster), rapidfuzz-js 159 (2.3× faster) |
| One by one, names | **134** | RapidFuzz (one at a time) 161 (1.2× faster), rapidfuzz-js 267 (1.9× faster) |
| One by one, sentences | **780** | RapidFuzz (one at a time) 573 (1.4× slower), rapidfuzz-js 2,352 (3.0× faster) |
| Joined into blocks, words | **90.5** | RapidFuzz (one at a time) 170 (1.8× faster), rapidfuzz-js 224 (2.4× faster) |
| Joined into blocks, names | **162** | RapidFuzz (one at a time) 238 (1.4× faster), rapidfuzz-js 386 (2.3× faster) |
| Joined into blocks, sentences | **905** | RapidFuzz (one at a time) 734 (1.3× slower), rapidfuzz-js 2,729 (3.0× faster) |

<!-- /bench:edit-operations -->

![Graph: the time to list the edits between two strings, one mark for each package that can.](../images/edit-operations.svg)

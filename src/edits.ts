import { checkTexts } from "./checks.js";
import { editsBack } from "./path.js";

/** One edit on the way from one string to another.
 *
 * @example
 * ```ts
 * import { editOperations, type EditOperation } from "@johnmorrisdotca/ludishtein-match";
 *
 * const edits: readonly EditOperation[] = editOperations("commt", "commit");
 * console.log(edits);
 * // [ { kind: 'insert', fromIndex: 4, toIndex: 4 } ]
 * ```
 */
export interface EditOperation {
  kind: "replace" | "insert" | "delete";
  /** The place in `from` of the letter that is replaced or deleted, or that the new one comes before. */
  fromIndex: number;
  /** The place in `to` of the new letter, or, when one is deleted, of the letter that comes after it. */
  toIndex: number;
}

/** A stretch of two strings that is equal, or that one kind of edit changes.
 *
 * @example
 * ```ts
 * import { editBlocks, type EditBlock } from "@johnmorrisdotca/ludishtein-match";
 *
 * const blocks: readonly EditBlock[] = editBlocks("push", "pushed");
 * console.log(blocks.map(({ kind, toStart, toEnd }) => `${kind} ${toStart}-${toEnd}`));
 * // [ 'equal 0-4', 'insert 4-6' ]
 * ```
 */
export interface EditBlock {
  kind: "equal" | "replace" | "insert" | "delete";
  /** Where the stretch starts and stops in `from`. An insertion is empty there. */
  fromStart: number;
  fromEnd: number;
  /** Where it starts and stops in `to`. A deletion is empty there. */
  toStart: number;
  toEnd: number;
}

/**
 * The shortest list of edits that turns one string into another, in order. Its length is the `distance` of the two.
 *
 * @param from The string to start with.
 * @param to The string to end with.
 * @returns The edits. Every place is one in the strings as they were given, not as they are halfway.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { editOperations } from "@johnmorrisdotca/ludishtein-match";
 *
 * console.log(editOperations("kitten", "sitting"));
 * // [
 * //   { kind: 'replace', fromIndex: 0, toIndex: 0 },
 * //   { kind: 'replace', fromIndex: 4, toIndex: 4 },
 * //   { kind: 'insert', fromIndex: 6, toIndex: 6 }
 * // ]
 * ```
 */
export function editOperations(from: string, to: string): readonly EditOperation[] {
  checkTexts(from, to, "editOperations");
  return editsBack(from, to).reverse();
}

/**
 * How one string becomes another, as stretches that together cover both: what stays, and what is replaced, inserted or
 * deleted. For showing the difference between two texts.
 *
 * @param from The string to start with.
 * @param to The string to end with.
 * @returns The stretches in order, none of them empty.
 * @throws {TypeError} When either is not a string.
 *
 * @example
 * ```ts
 * import { editBlocks } from "@johnmorrisdotca/ludishtein-match";
 *
 * const [from, to] = ["Winnepeg MB", "Winnipeg"];
 * for (const { kind, fromStart, fromEnd, toStart, toEnd } of editBlocks(from, to)) {
 *   console.log(kind, JSON.stringify(from.slice(fromStart, fromEnd)), JSON.stringify(to.slice(toStart, toEnd)));
 * }
 * // equal "Winn" "Winn"
 * // replace "e" "i"
 * // equal "peg" "peg"
 * // delete " MB" ""
 * ```
 */
export function editBlocks(from: string, to: string): readonly EditBlock[] {
  checkTexts(from, to, "editBlocks");
  const blocks: EditBlock[] = [];
  const edits = editsBack(from, to);
  let fromEnd = 0;
  let toEnd = 0;
  for (let i = edits.length - 1; i >= 0; ) {
    const { kind, fromIndex: fromStart, toIndex: toStart } = edits[i];
    if (fromStart > fromEnd)
      blocks.push({ kind: "equal", fromStart: fromEnd, fromEnd: fromStart, toStart: toEnd, toEnd: toStart });
    fromEnd = fromStart;
    toEnd = toStart;
    while (i >= 0 && edits[i].kind === kind && edits[i].fromIndex === fromEnd && edits[i].toIndex === toEnd) {
      if (kind !== "insert") fromEnd++;
      if (kind !== "delete") toEnd++;
      i--;
    }
    blocks.push({ kind, fromStart, fromEnd, toStart, toEnd });
  }
  if (fromEnd < from.length)
    blocks.push({ kind: "equal", fromStart: fromEnd, fromEnd: from.length, toStart: toEnd, toEnd: to.length });
  return blocks;
}

/**
 * Makes the edits of `editOperations`. With all of them the answer is `to`. With only the first few, it is a text on
 * the way there.
 *
 * @param operations The edits, in the order `editOperations` gives them.
 * @param from The string they start from.
 * @param to The string the new letters come from. Give the same two strings as to `editOperations`.
 * @returns The string after the edits.
 * @throws {TypeError} When `from` or `to` is not a string, or `operations` is not an array of edits.
 * @throws {RangeError} When the edits do not fit the strings, because they were made from others.
 *
 * @example
 * ```ts
 * import { applyEdits, editOperations } from "@johnmorrisdotca/ludishtein-match";
 *
 * const edits = editOperations("kitten", "sitting");
 * console.log(applyEdits(edits, "kitten", "sitting"), applyEdits(edits.slice(0, 1), "kitten", "sitting"));
 * // sitting sitten
 * ```
 */
export function applyEdits(operations: readonly EditOperation[], from: string, to: string): string {
  checkTexts(from, to, "applyEdits");
  if (!Array.isArray(operations)) throw new TypeError("applyEdits takes an array of edits");
  let out = "";
  let done = 0;
  for (let i = 0; i < operations.length; i++) {
    const { kind, fromIndex: at, toIndex: source } = operations[i];
    if (kind !== "replace" && kind !== "insert" && kind !== "delete") throw new TypeError(`edits[${i}] is not an edit`);
    const next = kind === "insert" ? at : at + 1;
    if (
      !(
        Number.isInteger(at) &&
        at >= done &&
        next <= from.length &&
        (kind === "delete" || (Number.isInteger(source) && to[source] !== undefined))
      )
    )
      throw new RangeError("the edits do not fit the strings");
    out += from.slice(done, at);
    done = next;
    if (kind !== "delete") out += to[source];
  }
  return out + from.slice(done);
}

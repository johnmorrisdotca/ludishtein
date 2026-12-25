export { closest } from "./closest.js";
export { damerauDistance } from "./damerau.js";
export { distance, osaDistance, similarity } from "./distance.js";
export { nearDuplicates, type Pair } from "./duplicates.js";
export { applyEdits, type EditBlock, type EditOperation, editBlocks, editOperations } from "./edits.js";
export { hammingDistance } from "./hamming.js";
export { jaro, jaroWinkler } from "./jaro.js";
export { indelDistance, lcsLength } from "./lcs.js";
export { type Match, type Matcher, type MatchOptions, matcher } from "./match.js";
export { type Ranked, type Ranker, type RankOptions, ranker } from "./ranker.js";
export {
  type PartialMatch,
  partialMatch,
  partialRatio,
  partialTokenRatio,
  partialTokenSetRatio,
  partialTokenSortRatio,
  quickRatio,
  ratio,
  tokenRatio,
  tokenSetRatio,
  tokenSortRatio,
  weightedRatio,
} from "./ratios.js";
export type { Scorer } from "./score.js";
export { type Split, type SplitOptions, type SplitWord, splitter } from "./split.js";
export { fold, sortWords } from "./text.js";

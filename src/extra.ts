export { type GapScoring, gotoh, needlemanWunsch, type Scoring, smithWaterman } from "./alignment.js";
export { type CommonSubstring, commonSubstring, ratcliffObershelp } from "./blocks.js";
export { type CompareOptions, compare, type Measure } from "./compare.js";
export { commonPrefixLength, commonSuffixLength, lengthSimilarity } from "./ends.js";
export { mongeElkan, type WordOptions } from "./monge-elkan.js";
export { type MatchRating, matchRating } from "./names.js";
export { type RankedRecord, type RecordKey, type RecordRanker, recordRanker } from "./records.js";
export { bagDistance, cosine, dice, type GramOptions, jaccard, overlap, tversky } from "./sets.js";
export { sift4 } from "./sift.js";

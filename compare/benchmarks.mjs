// Every benchmark by its name.
import { BENCHMARKS as OURS } from "./tasks.mjs";
import { THEIRS } from "./theirs.mjs";

export const BENCHMARKS = { ...OURS, ...THEIRS };

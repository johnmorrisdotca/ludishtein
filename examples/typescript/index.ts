import {
  fold,
  type Match,
  type Matcher,
  type MatchOptions,
  matcher,
  nearDuplicates,
  type Pair,
} from "@johnmorrisdotca/ludishtein-match";

export interface City {
  name: string;
  province: string;
}

const cities: City[] = [
  { name: "Halifax", province: "Nova Scotia" },
  { name: "Montréal", province: "Québec" },
  { name: "Toronto", province: "Ontario" },
];

const options: MatchOptions = { swaps: true, normalize: fold };
const lookup: Matcher = matcher(
  cities.map(({ name }) => name),
  options,
);

export function findCity(typed: string): City | undefined {
  const found: Match | undefined = lookup(typed, 2);
  return found && cities[found.index];
}

export function suggestions(typed: string): string[] {
  return lookup.search(typed, 3, 2).map(({ word }) => word);
}

export function likelyDuplicates(names: readonly string[]): Pair[] {
  return nearDuplicates(names, 1, options);
}

// @ts-expect-error The answer may be undefined, so ask before reading it.
export const wrong = (typed: string): string => lookup(typed, 2).word;

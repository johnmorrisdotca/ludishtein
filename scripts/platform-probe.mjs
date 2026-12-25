// The same questions on every platform. Prints or returns one line of answers, so that two platforms can be compared.
export async function probe(address) {
  const { closest, distance, fold, matcher, nearDuplicates, sortWords, osaDistance, ranker, ratio, similarity } =
    await import(address);
  const small = await import(address.replace(/index\.js$/, "small.js"));
  let seed = 20261223;
  const next = (n) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
  const letters = ["abcdefghij", "éàüñçabc", "あいうえおカキク東京", "🙂ab"];
  const word = (longest) => {
    const from = letters[next(letters.length)];
    return Array.from({ length: next(longest + 1) }, () => from[next(from.length)]).join("");
  };
  const words = Array.from({ length: 3000 }, () => word(12));
  // Some of the words have half of an emoji, which Firefox's normalize() changes and the other engines keep.
  const folded = (text) => fold(text.replace(/\p{Surrogate}/gu, ""));
  const plain = matcher(words);
  const swapped = matcher(words, { swaps: true, normalize: folded });
  let sum = 0;
  const add = (value) => {
    for (const letter of JSON.stringify(value) ?? "undefined") sum = (Math.imul(sum, 31) + letter.codePointAt(0)) | 0;
  };
  for (let i = 0; i < 1500; i++) {
    const typed = word(12);
    add([
      plain(typed, 1),
      plain(typed, 2),
      plain(typed),
      swapped(typed, 2),
      plain.search(typed, 3, 3),
      closest(typed, words.slice(0, 40), 2),
    ]);
    const [one, other] = [word(200), word(200)];
    add([
      distance(typed, words[i]),
      osaDistance(typed, words[i]),
      distance(one, other),
      osaDistance(one, other),
      folded(one),
      sortWords(`${one} ${typed}`),
      small.distance(typed, words[i]),
      small.distance(one, other),
      small.distance(one, other, 40),
      small.closest(typed, words.slice(0, 40), 2),
      small.closest(one, words.slice(0, 40), undefined, { swaps: true }),
    ]);
  }
  // Often enough that `ranker` compares all words at once.
  const ranked = [similarity, ratio].map((score) => ranker(words.slice(0, 500), { score }));
  for (let i = 0; i < 100; i++) for (const rank of ranked) add(rank.search(word(12), 3));
  add(nearDuplicates(words, 1));
  add(nearDuplicates(words.slice(0, 500), 2, { swaps: true }));
  return `${distance("kitten", "sitting")} ${matcher(["commit"])("comit", 2)?.word} ${sum}`;
}

const args = globalThis.Deno?.args ?? globalThis.process?.argv.slice(2) ?? [];
if (args[0] === "--print") console.log(await probe(args[1]));

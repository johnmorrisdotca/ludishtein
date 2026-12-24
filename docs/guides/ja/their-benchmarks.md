---
title: "ほかのライブラリのベンチマーク"
section: explanation
order: 24
description: "ほかのライブラリが公開しているベンチマークを、同じ文字列と同じ内容のまま、このライブラリも加えて実行した結果。"
---

速さを売りにするライブラリの多くは、自分の得意なことがわかるベンチマークを公開しています。それを、このライブラリを含むすべてのライブラリで実行しました。文字列も内容も、作者が決めたものです。このライブラリよりほかのライブラリのほうが速いところも、表にそのまま載せています。

変えたのは二つだけです。時間の測り方をすべて同じにし、結果も確かめています。1 台のパソコンで測ったので、作者が公開している時間とは違います。

<!-- bench:machine -->

Apple M5 Max（18 コア）、macOS 27.0.1、Node 26.15.1、2026 年 12 月 24 日。ludishtein-match 1.0.0、RapidFuzz 4.0.1（Python 3.15.3）、fastest-levenshtein 1.0.16、js-levenshtein 1.1.6、leven 4.1.0、levenjs 0.2.0、ukkonen 2.2.0、talisman 1.1.6、rapidfuzz-js 0.13.0、rapid-fuzzy 2.3.2、@3leaps/string-metrics-wasm 0.3.11、@nlptools/distance-wasm 0.0.8、didyoumean2 7.0.4、symspell-ts 0.0.2、node-symspell 0.1.0、mnemonist 0.40.8、spellchecker-wasm 0.4.0、liblevenshtein 2.0.4、fastest-damerau-levenshtein 2.0.3、damerau-levenshtein 1.0.8、fast-levenshtein 3.0.0、levenshtein-edit-distance 3.0.1。

<!-- /bench:machine -->

| だれのベンチマークか | 比べるもの |
|---|---|
| [fastest-levenshtein](#fastest-levenshtein) | ランダムな文字列の組（長さごと） |
| [js-levenshtein](#js-levenshtein) | 単語、文、段落 |
| [leven](#leven) | 短いものから長いものまで、いくつかの組 |
| [levenjs](#levenjs) | 単語、文、長い文章（上限ありとなし） |
| [ukkonen](#ukkonen) | 単語、文、段落（上限ありとなし） |
| [rapidfuzz-js](#rapidfuzz-js) | 数文字だけ違う組（長さごと） |
| [rapid-fuzzy](#rapid-fuzzy) | 六つの計算方法と、いくつかの組 |
| [RapidFuzz](#rapidfuzz) | 二つのリストの間のすべての距離と、スコアの関数 |
| [string-metrics-wasm](#string-metrics-wasm) | 計算方法ごとに一組 |
| [distance-wasm](#distance-wasm) | 短い、中くらい、長い文字列（計算方法ごと） |
| [fastest-damerau-levenshtein](#fastest-damerau-levenshtein) | 入れ替えを 1 回と数える、ランダムな文字列 |
| [SymSpell](#symspell) | 辞書でのつづり間違いの検索 |
| [mnemonist](#mnemonist) | 上限以内のすべての単語 |

## fastest-levenshtein

[README の表](https://github.com/ka-weihe/fastest-levenshtein#benchmark)では、ランダムな英数字の文字列を 500 組比べます。一度に比べる 500 組は同じ長さで、その長さを 4 文字から 1,024 文字まで変えて測ります。

<!-- bench:their-benchmark -->

500 組すべてを 1 秒に何回処理できるかを、文字列の長さごとに示します。大きいほど速いです。

| ライブラリ | 言語 | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 | ludishtein-match は |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **140,115** | **69,495** | **41,502** | **20,654** | **7,661** | **2,913** | **938** | **343** | **108** |  |
| RapidFuzz（まとめて計算） | C++, Python | 41,302 | 33,307 | 23,652 | 15,532 | 9,143 | 2,594 | 972 | 302 | 85 | 1.2 倍遅い〜3.3 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 28,299 | 24,749 | 19,079 | 13,381 | 8,381 | 2,559 | 941 | 301 | 85 | ほぼ同じ〜4.9 倍速い |
| rapid-fuzzy | Rust, native | 22,752 | 12,497 | 14,142 | 9,232 | 6,200 | 1,943 | 706 | 235 | 69 | 1.2 倍速い〜6.1 倍速い |
| rapidfuzz-js | TypeScript | 50,603 | 32,772 | 21,003 | 10,997 | 3,383 | 1,257 | 396 | 130 | 38 | 1.8 倍速い〜2.8 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 30,215 | 13,949 | 14,698 | 8,929 | 4,680 | 1,571 | 586 | 203 | 62 | 1.6 倍速い〜4.9 倍速い |
| fastest-levenshtein | TypeScript | 142,025 | 62,336 | 30,988 | 15,291 | 3,804 | 824 | 195 | 51 | 13 | ほぼ同じ〜8.3 倍速い |
| fast-levenshtein | JavaScript | 142,005 | 58,163 | 28,542 | 14,472 | 3,538 | 813 | 199 | 51 | 13 | ほぼ同じ〜8.4 倍速い |
| levenjs | JavaScript | 110,791 | 54,730 | 27,830 | 13,382 | 3,573 | 760 | 187 | 50 | 13 | 1.2 倍速い〜8.5 倍速い |
| distance-wasm | Rust, WebAssembly | 55,409 | 35,931 | 22,827 | 13,078 | 3,514 | 786 | 197 | 50 | 13 | 1.5 倍速い〜8.4 倍速い |
| js-levenshtein | JavaScript | 77,214 | 34,496 | 10,903 | 3,140 | 701 | 172 | 43 | 11 | 3 | 1.8 倍速い〜39 倍速い |
| talisman | JavaScript | 71,329 | 23,151 | 7,667 | 1,653 | 405 | 103 | 26 | 7 | 2 | 1.9 倍速い〜67 倍速い |
| levenshtein-edit-distance | JavaScript | 88,370 | 25,218 | 6,858 | 1,361 | 329 | 83 | 21 | 5 | 1 | 1.5 倍速い〜81 倍速い |
| leven | JavaScript | 34,154 | 16,762 | 5,916 | 1,299 | 318 | 81 | 20 | 5 | 1 | 4.1 倍速い〜83 倍速い |
| ukkonen | JavaScript | 19,778 | 9,560 | 3,695 | 1,093 | 299 | 79 | 21 | 5 | 1 | 7.0 倍速い〜82 倍速い |

RapidFuzz は Python から呼ぶ C++ で、その呼び出しも時間に含まれます。

[fastest-levenshtein](https://github.com/ka-weihe/fastest-levenshtein) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 500 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

fast-levenshtein 3 は、中で fastest-levenshtein を呼んでいます。

<!-- /bench:their-benchmark -->

![グラフ：ランダムな文字列 500 組を処理する速さを、文字列の長さごとに、ライブラリごとの線で示したもの。](../../images/their-benchmark.ja.svg)

同じページに "Relative Performance" というグラフもあります。fastest-levenshtein が、次に速いライブラリの何倍速いかを、長さごとに示したものです。次の表は、このライブラリについて同じように比べたものです。

<!-- bench:relative -->

文字列の長さごとに、このライブラリの速さが相手の何倍かを示します。1 倍より小さければ、相手のほうが速いという意味です。

| 比較相手 | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| RapidFuzz（まとめて計算） | 3.3× | 2.0× | 1.7× | 1.3× | 0.83× | 1.1× | 0.96× | 1.1× | 1.2× |
| RapidFuzz（1 組ずつ） | 4.9× | 2.8× | 2.1× | 1.5× | 0.91× | 1.1× | 0.99× | 1.1× | 1.2× |
| rapid-fuzzy | 6.1× | 5.5× | 2.9× | 2.2× | 1.2× | 1.4× | 1.3× | 1.4× | 1.5× |
| rapidfuzz-js | 2.7× | 2.1× | 1.9× | 1.8× | 2.2× | 2.3× | 2.3× | 2.6× | 2.8× |
| string-metrics-wasm | 4.6× | 4.9× | 2.8× | 2.3× | 1.6× | 1.8× | 1.6× | 1.6× | 1.7× |
| fastest-levenshtein | 0.98× | 1.1× | 1.3× | 1.3× | 2.0× | 3.5× | 4.7× | 6.7× | 8.3× |
| fast-levenshtein | 0.98× | 1.1× | 1.4× | 1.4× | 2.1× | 3.5× | 4.7× | 6.7× | 8.4× |
| levenjs | 1.2× | 1.2× | 1.4× | 1.5× | 2.1× | 3.8× | 5.0× | 6.9× | 8.5× |
| distance-wasm | 2.5× | 1.9× | 1.8× | 1.5× | 2.1× | 3.7× | 4.7× | 6.8× | 8.4× |
| js-levenshtein | 1.8× | 2.0× | 3.8× | 6.5× | 10× | 16× | 21× | 31× | 39× |
| talisman | 1.9× | 3.0× | 5.4× | 12× | 18× | 28× | 36× | 52× | 67× |
| levenshtein-edit-distance | 1.5× | 2.7× | 6.0× | 15× | 23× | 34× | 44× | 64× | 81× |
| leven | 4.1× | 4.1× | 7.0× | 15× | 24× | 36× | 46× | 66× | 83× |
| ukkonen | 7.0× | 7.2× | 11× | 18× | 25× | 36× | 45× | 66× | 82× |

<!-- /bench:relative -->

**このベンチマークではわからないこと。** ランダムな文字列には、共通する始まりや終わりがありません。打ち間違えた単語は、元の単語とほとんどの文字が同じで、速いライブラリはその部分を飛ばします。ここでわかるのは計算そのものの速さで、ふだんの打ち間違いでの速さではありません。リストの検索も含まれていません。

## js-levenshtein

[このベンチマーク](https://github.com/gustf/js-levenshtein#benchmark)では、単語 2,000 語、文 100 個、段落 50 個を、二つずつ比べます。

<!-- bench:their-benchmark-js-levenshtein -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 段落（50 件） | 文（100 件） | 単語（2,000 件） |
| --- | --- | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **3,712** | **266** | **36.4** |
| RapidFuzz（まとめて計算） | C++, Python | 4,285 · 1.1 倍速い | 268 · ほぼ同じ | 74.1 · 2.0 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 4,326 · 1.1 倍速い | 293 · 1.1 倍速い | 98.2 · 2.6 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず | 計算できず | 64.3 · 1.7 倍速い |
| rapidfuzz-js | TypeScript | 8,976 · 2.4 倍速い | 456 · 1.7 倍速い | 76.9 · 2.1 倍速い |
| fastest-levenshtein | TypeScript | 18,708 · 5.0 倍速い | 485 · 1.8 倍速い | 36.7 · ほぼ同じ |
| rapid-fuzzy | Rust, native | 5,603 · 1.5 倍速い | 414 · 1.5 倍速い | 158 · 4.3 倍速い |
| fast-levenshtein | JavaScript | 18,567 · 5.0 倍速い | 491 · 1.8 倍速い | 42.1 · 1.1 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 6,419 · 1.7 倍速い | 496 · 1.8 倍速い | 137 · 3.7 倍速い |
| levenjs | JavaScript | 20,064 · 5.4 倍速い | 496 · 1.8 倍速い | 44.3 · 1.2 倍速い |
| js-levenshtein | JavaScript | 141,520 · 38 倍速い | 1,968 · 7.3 倍速い | 90.1 · 2.4 倍速い |
| talisman | JavaScript | 237,380 · 63 倍速い | 4,026 · 15 倍速い | 130 · 3.5 倍速い |
| levenshtein-edit-distance | JavaScript | 259,690 · 69 倍速い | 3,943 · 14 倍速い | 128 · 3.5 倍速い |
| leven | JavaScript | 280,750 · 75 倍速い | 3,904 · 14 倍速い | 165 · 4.5 倍速い |
| ukkonen | JavaScript | 267,000 · 71 倍速い | 5,562 · 20 倍速い | 283 · 7.7 倍速い |

一部を計算できなかったもの：distance-wasm："unreachable"。

[js-levenshtein](https://github.com/gustf/js-levenshtein) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 25〜46 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

fast-levenshtein 3 は、中で fastest-levenshtein を呼んでいます。

<!-- /bench:their-benchmark-js-levenshtein -->

![グラフ：単語、文、段落にかかる時間をそれぞれまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-js-levenshtein.ja.svg)

**このベンチマークではわからないこと。** 似た文字列どうしの速さです。比べる二つには、何の関係もありません。

## leven

[このベンチマーク](https://github.com/sindresorhus/leven)では、1 文字から段落まで、いくつかの組を順に比べます。

<!-- bench:their-benchmark-leven -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 1 文字から 1 段落までの 15 組 |
| --- | --- | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **33.8** |
| RapidFuzz（まとめて計算） | C++, Python | 45.0 · 1.3 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 70.4 · 2.0 倍速い |
| levenjs | JavaScript | 91.0 · 2.6 倍速い |
| js-levenshtein | JavaScript | 111 · 3.2 倍速い |
| rapidfuzz-js | TypeScript | 113 · 3.3 倍速い |
| talisman | JavaScript | 128 · 3.7 倍速い |
| rapid-fuzzy | Rust, native | 144 · 4.2 倍速い |
| leven | JavaScript | 152 · 4.4 倍速い |
| ukkonen | JavaScript | 172 · 5.0 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 195 · 5.7 倍速い |
| fastest-levenshtein | TypeScript | 2,007 · 59 倍速い |
| fast-levenshtein | JavaScript | 2,017 · 59 倍速い |
| levenshtein-edit-distance | JavaScript | 19,905 · 589 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず |

一部を計算できなかったもの：distance-wasm："unreachable"。

[leven](https://github.com/sindresorhus/leven) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 15 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

fast-levenshtein 3 は、中で fastest-levenshtein を呼んでいます。

<!-- /bench:their-benchmark-leven -->

**このベンチマークではわからないこと。** 短い単語での速さです。時間のほとんどが、段落の比較に使われます。

## levenjs

[このベンチマーク](https://github.com/mammothb/levenjs#benchmark)には、単語から長い文章まで八つの組があり、いくつかには上限があります。上限があると、遠すぎるとわかった時点で計算をやめられます。

<!-- bench:their-benchmark-levenjs -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 単語一つ | 短い文 | 短い文（先頭と末尾が同じ） | 長い文章、違いは少し |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **25.2** | **80.5** | **76.5** | **1,051** |
| levenjs | JavaScript | 33.6 · 1.3 倍速い | 103 · 1.2 倍速い | 87.2 · 1.1 倍速い | 53,868 · 51 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 80.7 · 3.1 倍速い | 159 · 1.9 倍速い | 140 · 1.8 倍速い | 15,360 · 14 倍速い |
| rapidfuzz-js | TypeScript | 56.8 · 2.2 倍速い | 147 · 1.8 倍速い | 126 · 1.6 倍速い | 28,461 · 27 倍速い |
| ukkonen | JavaScript | 118 · 4.6 倍速い | 253 · 3.1 倍速い | 307 · 4.0 倍速い | 4,112 · 3.9 倍速い |
| fastest-levenshtein | TypeScript | 29.4 · 1.1 倍速い | 95.5 · 1.1 倍速い | 222 · 2.9 倍速い | 67,642 · 64 倍速い |
| rapid-fuzzy | Rust, native | 121 · 4.8 倍速い | 193 · 2.3 倍速い | 193 · 2.5 倍速い | 19,583 · 18 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 104 · 4.1 倍速い | 193 · 2.4 倍速い | 204 · 2.6 倍速い | 21,947 · 20 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず | 125 · 1.5 倍速い | 182 · 2.3 倍速い | 73,189 · 69 倍速い |
| js-levenshtein | JavaScript | 56.6 · 2.2 倍速い | 429 · 5.3 倍速い | 206 · 2.6 倍速い | 304,560 · 289 倍速い |
| talisman | JavaScript | 80.2 · 3.1 倍速い | 661 · 8.2 倍速い | 284 · 3.7 倍速い | 562,040 · 534 倍速い |
| leven | JavaScript | 104 · 4.1 倍速い | 653 · 8.1 倍速い | 293 · 3.8 倍速い | 577,690 · 549 倍速い |

| ライブラリ | 言語 | 長い文章、違いは少し、上限 3 | 長い文章、違いは少し、上限 20 | 長い文章、違いが多い | 長い文章、違いが多い、上限 40 |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **523** | **1,102** | **13,101** | **358** |
| RapidFuzz（1 組ずつ） | C++, Python | 425 · 1.3 倍遅い | 1,624 · 1.4 倍速い | 16,957 · 1.2 倍速い | 881 · 2.4 倍速い |
| rapidfuzz-js | TypeScript | 1,638 · 3.1 倍速い | 9,731 · 8.8 倍速い | 32,094 · 2.4 倍速い | 617 · 1.7 倍速い |
| levenjs | JavaScript | 1,276 · 2.4 倍速い | 26,121 · 23 倍速い | 57,190 · 4.3 倍速い | 3,326 · 9.3 倍速い |
| ukkonen | JavaScript | 2,588 · 4.9 倍速い | 2,980 · 2.7 倍速い | 1,122,700 · 85 倍速い | 5,020 · 14 倍速い |
| rapid-fuzzy | Rust, native | 20,974 · 40 倍速い | 19,580 · 17 倍速い | 21,916 · 1.6 倍速い | 20,610 · 57 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 23,458 · 44 倍速い | 21,983 · 19 倍速い | 24,128 · 1.8 倍速い | 22,745 · 63 倍速い |
| fastest-levenshtein | TypeScript | 66,836 · 127 倍速い | 67,317 · 61 倍速い | 55,752 · 4.2 倍速い | 54,319 · 151 倍速い |
| distance-wasm | Rust, WebAssembly | 73,253 · 140 倍速い | 73,078 · 66 倍速い | 58,171 · 4.4 倍速い | 57,638 · 161 倍速い |
| leven | JavaScript | 640,030 · 1,223 倍速い | 570,510 · 517 倍速い | 1,163,900 · 88 倍速い | 51,157 · 143 倍速い |
| js-levenshtein | JavaScript | 325,000 · 621 倍速い | 285,380 · 259 倍速い | 517,260 · 39 倍速い | 512,800 · 1,434 倍速い |
| talisman | JavaScript | 626,200 · 1,197 倍速い | 558,750 · 507 倍速い | 1,069,100 · 81 倍速い | 1,095,800 · 3,064 倍速い |

一部を計算できなかったもの：distance-wasm："unreachable"。

[levenjs](https://github.com/mammothb/levenjs) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：leven には、いまの版の書き方（{ maxDistance }）で上限を渡している。

テストで使う文字列は 1〜14 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

leven、levenjs、ukkonen は、上限を超えると上限の値を返します。そのため、ちょうど上限の距離と区別できません。

<!-- /bench:their-benchmark-levenjs -->

![グラフ：かかった時間を組ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-levenjs.ja.svg)

**結果を見るときの注意。** 上限を渡せないライブラリは、最後まで計算します。その行では、求められた以上の仕事をしています。

## ukkonen

[このベンチマーク](https://github.com/sunesimonsen/ukkonen#benchmark)では、違いが小さいものと大きいものについて、単語、文、段落を比べます。いくつかは、上限を付けてもう一度比べます。ukkonen という名前のもとになった方法では、表の中央の帯の部分だけを計算します。ほとんど同じ長い文字列に向いています。

![図：successful の二つのつづりを、上限 2 で比べた表。対角線に沿った帯の部分だけを計算し、残りは空いている。](../../images/learn/learn-band.ja.svg)

<!-- bench:their-benchmark-ukkonen -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 単語一つ | 文、違いは少し | 段落、違いは少し | 長めの文章、違いは少し |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **25.3** | **242** | **638** | **1,083** |
| ukkonen | JavaScript | 127 · 5.0 倍速い | 513 · 2.1 倍速い | 1,887 · 2.9 倍速い | 4,191 · 3.8 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 81.3 · 3.2 倍速い | 239 · ほぼ同じ | 4,783 · 7.4 倍速い | 15,181 · 14 倍速い |
| rapidfuzz-js | TypeScript | 57.3 · 2.2 倍速い | 268 · 1.1 倍速い | 8,395 · 13 倍速い | 29,062 · 26 倍速い |
| rapid-fuzzy | Rust, native | 121 · 4.7 倍速い | 344 · 1.4 倍速い | 6,355 · 9.9 倍速い | 19,553 · 18 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 106 · 4.1 倍速い | 456 · 1.8 倍速い | 7,371 · 11 倍速い | 21,411 · 19 倍速い |
| levenjs | JavaScript | 33.9 · 1.3 倍速い | 421 · 1.7 倍速い | 14,944 · 23 倍速い | 54,648 · 50 倍速い |
| fastest-levenshtein | TypeScript | 30.5 · 1.2 倍速い | 736 · 3.0 倍速い | 28,397 · 44 倍速い | 68,793 · 63 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず | 848 · 3.5 倍速い | 29,994 · 47 倍速い | 72,025 · 66 倍速い |
| js-levenshtein | JavaScript | 58.4 · 2.3 倍速い | 1,682 · 6.9 倍速い | 73,981 · 115 倍速い | 292,310 · 269 倍速い |
| talisman | JavaScript | 79.1 · 3.1 倍速い | 2,752 · 11 倍速い | 142,960 · 224 倍速い | 572,620 · 528 倍速い |
| leven | JavaScript | 106 · 4.1 倍速い | 2,650 · 10 倍速い | 148,380 · 232 倍速い | 584,100 · 539 倍速い |

| ライブラリ | 言語 | 長めの文章、違いが多い | 長めの文章、違いは少し、上限 20 | 長めの文章、違いが多い、上限 40 |
| --- | --- | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **13,058** | **1,053** | **361** |
| RapidFuzz（1 組ずつ） | C++, Python | 17,098 · 1.3 倍速い | 1,607 · 1.5 倍速い | 899 · 2.4 倍速い |
| rapidfuzz-js | TypeScript | 31,957 · 2.4 倍速い | 9,937 · 9.4 倍速い | 611 · 1.6 倍速い |
| levenjs | JavaScript | 58,157 · 4.4 倍速い | 25,895 · 24 倍速い | 3,285 · 9.0 倍速い |
| rapid-fuzzy | Rust, native | 21,760 · 1.6 倍速い | 19,437 · 18 倍速い | 20,402 · 56 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 24,031 · 1.8 倍速い | 21,576 · 20 倍速い | 22,625 · 62 倍速い |
| ukkonen | JavaScript | 1,167,900 · 89 倍速い | 3,124 · 2.9 倍速い | 5,151 · 14 倍速い |
| distance-wasm | Rust, WebAssembly | 58,874 · 4.5 倍速い | 72,172 · 68 倍速い | 57,441 · 159 倍速い |
| fastest-levenshtein | TypeScript | 57,039 · 4.3 倍速い | 82,305 · 78 倍速い | 66,367 · 183 倍速い |
| leven | JavaScript | 1,094,400 · 83 倍速い | 564,070 · 535 倍速い | 52,291 · 144 倍速い |
| js-levenshtein | JavaScript | 516,040 · 39 倍速い | 295,170 · 280 倍速い | 499,120 · 1,382 倍速い |
| talisman | JavaScript | 1,082,600 · 82 倍速い | 570,940 · 542 倍速い | 1,110,600 · 3,075 倍速い |

一部を計算できなかったもの：distance-wasm："unreachable"。

[ukkonen](https://github.com/sunesimonsen/ukkonen) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 1〜14 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

leven、levenjs、ukkonen は、上限を超えると上限の値を返します。そのため、ちょうど上限の距離と区別できません。

<!-- /bench:their-benchmark-ukkonen -->

![グラフ：かかった時間を文字列ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-ukkonen.ja.svg)

## rapidfuzz-js

[このベンチマーク](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md)では、数文字だけ違う組を使います。長さは 8 文字から 1,024 文字までです。ランダムな文字列より、実際の使い方に近い内容です。

<!-- bench:their-benchmark-rapidfuzz-js -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 8 文字 | 32 文字 | 128 文字 | 1,024 文字 |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **14.9** | **67.6** | **459** | **8,021** |
| RapidFuzz（まとめて計算） | C++, Python | 48.9 · 3.2 倍速い | 76.6 · 1.1 倍速い | 645 · 1.4 倍速い | 23,890 · 2.9 倍速い |
| ukkonen | JavaScript | 56.7 · 3.7 倍速い | 138 · 2.0 倍速い | 671 · 1.4 倍速い | 14,597 · 1.8 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 72.6 · 4.8 倍速い | 105 · 1.5 倍速い | 670 · 1.4 倍速い | 24,047 · 2.9 倍速い |
| rapidfuzz-js | TypeScript | 40.0 · 2.6 倍速い | 103 · 1.5 倍速い | 1,008 · 2.1 倍速い | 48,851 · 6.0 倍速い |
| levenjs | JavaScript | 21.5 · 1.4 倍速い | 81.9 · 1.2 倍速い | 1,365 · 2.9 倍速い | 95,781 · 11 倍速い |
| rapid-fuzzy | Rust, native | 88.6 · 5.9 倍速い | 173 · 2.5 倍速い | 883 · 1.9 倍速い | 30,102 · 3.7 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 65.4 · 4.3 倍速い | 198 · 2.9 倍速い | 1,132 · 2.4 倍速い | 33,048 · 4.1 倍速い |
| fastest-levenshtein | TypeScript | 33.0 · 2.2 倍速い | 132 · 1.9 倍速い | 1,739 · 3.7 倍速い | 96,927 · 12 倍速い |
| distance-wasm | Rust, WebAssembly | 51.3 · 3.4 倍速い | 157 · 2.3 倍速い | 1,880 · 4.0 倍速い | 100,450 · 12 倍速い |
| js-levenshtein | JavaScript | 15.0 · ほぼ同じ | 190 · 2.8 倍速い | 6,125 · 13 倍速い | 527,240 · 65 倍速い |
| talisman | JavaScript | 21.8 · 1.4 倍速い | 266 · 3.9 倍速い | 13,621 · 29 倍速い | 1,143,200 · 142 倍速い |
| leven | JavaScript | 50.9 · 3.4 倍速い | 294 · 4.3 倍速い | 11,396 · 24 倍速い | 959,990 · 119 倍速い |

[rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 25〜200 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-rapidfuzz-js -->

![グラフ：数文字だけ違う組を比べる時間を、長さごとに、ライブラリごとの線で示したもの。](../../images/their-benchmark-rapidfuzz-js.ja.svg)

**このベンチマークではわからないこと。** リストの検索です。

## rapid-fuzzy

[このベンチマーク](https://github.com/derodero24/rapid-fuzzy#benchmarks)では、いくつかの組を、レーベンシュタイン距離など六つの計算方法で比べます。rapid-fuzzy は Rust で書かれています。RapidFuzz とは別のものです。違いは[よくある質問](questions.md#rapidfuzzrapidfuzz-jsrapid-fuzzy-とは別のものですか)で説明しています。

<!-- bench:their-benchmark-rapid-fuzzy -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | レーベンシュタイン距離 | レーベンシュタインのスコア | ダメラウ・レーベンシュタイン距離 | ジャロ・ウィンクラー | ダイス係数（2 文字の組） | ハミング距離 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **58.9** | **63.2** | **101** | **80.0** | **88.5** | **21.3** |
| levenjs | JavaScript | 81.6 · 1.3 倍速い | – | – | – | – | – |
| fastest-levenshtein | TypeScript | 105 · 1.7 倍速い | – | – | – | – | – |
| RapidFuzz（1 組ずつ） | C++, Python | 117 · 1.9 倍速い | 205 · 3.2 倍速い | 759 · 7.5 倍速い | 191 · 2.3 倍速い | – | 35.4 · 1.6 倍速い |
| distance-wasm | Rust, WebAssembly | 138 · 2.3 倍速い | 142 · 2.2 倍速い | 1,064 · 10 倍速い | 212\* · 2.6 倍速い | – | 43.3 · 2.0 倍速い |
| rapidfuzz-js | TypeScript | 99.0 · 1.6 倍速い | 114 · 1.8 倍速い | 866 · 8.6 倍速い | 282 · 3.5 倍速い | 765 · 8.6 倍速い | 37.2 · 1.7 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 158 · 2.6 倍速い | 163 · 2.5 倍速い | 817 · 8.1 倍速い | 184 · 2.3 倍速い | – | – |
| talisman | JavaScript | 363 · 6.1 倍速い | – | – | 406 · 5.0 倍速い | – | 27.3 · 1.2 倍速い |
| rapid-fuzzy | Rust, native | 163 · 2.7 倍速い | 169 · 2.6 倍速い | 873 · 8.6 倍速い | 192 · 2.3 倍速い | 316\* · 3.5 倍速い | 77.7 · 3.6 倍速い |
| js-levenshtein | JavaScript | 240 · 4.0 倍速い | – | – | – | – | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 431 · 4.2 倍速い | – | – | – |
| leven | JavaScript | 433 · 7.3 倍速い | – | – | – | – | – |
| ukkonen | JavaScript | 532 · 9.0 倍速い | – | – | – | – | – |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（6 件中 1 件）、rapid-fuzzy（6 件中 1 件）。

[rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 6 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-rapid-fuzzy -->

![グラフ：かかった時間を六つの計算方法ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-rapid-fuzzy.ja.svg)

**ここで省いたもの。** 検索のベンチマークです。`fzf` のような検索の速さも公開されていますが、このライブラリには、同じような検索をする機能がありません。

## RapidFuzz

[README のベンチマーク](https://github.com/rapidfuzz/RapidFuzz#benchmark)では、1,000 語と 100,000 語を比べ、1 億個の距離をすべて求めます。RapidFuzz がいちばん得意とする仕事です。中身の C++ は、いくつもの文字列を一度に比べ、指定すればすべてのコアを使います。

<!-- bench:their-benchmark-rapidfuzz -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 1,000 語と 100,000 語の総当たり |
| --- | --- | ---: |
| RapidFuzz（全コア） | C++, Python | 0.371 · 119 倍遅い |
| RapidFuzz（まとめて計算） | C++, Python | 4.78 · 9.3 倍遅い |
| **ludishtein-match** | TypeScript, WebAssembly | **44.0** |
| fastest-levenshtein | TypeScript | 64.7 · 1.4 倍速い |
| distance-wasm | Rust, WebAssembly | 71.5 · 1.6 倍速い |
| rapid-fuzzy | Rust, native | 79.7 · 1.8 倍速い |
| levenjs | JavaScript | 81.3 · 1.8 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 103 · 2.3 倍速い |
| rapidfuzz-js | TypeScript | 125 · 2.8 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 134 · 3.0 倍速い |
| js-levenshtein | JavaScript | 167 · 3.7 倍速い |
| talisman | JavaScript | 220 · 5.0 倍速い |
| leven | JavaScript | 284 · 6.4 倍速い |
| ukkonen | JavaScript | 463 · 10 倍速い |

[RapidFuzz](https://github.com/rapidfuzz/RapidFuzz#benchmark) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：1 組ずつ計算するものは、1,000 語のうち 10 語だけ。時間は距離一つあたり。

<!-- /bench:their-benchmark-rapidfuzz -->

どの単語も省けないので、ここでは索引が役に立ちません。すべての距離ではなく、いちばん近い単語だけを探すのは、[別のベンチマーク](comparison.md#リストからいちばん近い単語を探す)です。

[もう一つのベンチマーク](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py)では、ランダムな文字列を少しずつ長くしながら、スコアの関数ごとに時間を測ります。

<!-- bench:their-benchmark-rapidfuzz-ratios -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかのライブラリ（かっこ内は ludishtein-match と比べた速さ） |
| --- | ---: | --- |
| Ratio、1 文字 | **10.1** | RapidFuzz（まとめて計算）15.0 (1.4 倍速い)、rapidfuzz-js 27.9 (2.7 倍速い)、string-metrics-wasm 45.6 (4.4 倍速い)、rapid-fuzzy 61.9 (6.1 倍速い)、RapidFuzz（1 組ずつ）117 (11 倍速い) |
| Ratio、3 文字 | **20.5** | rapidfuzz-js 46.8 (2.2 倍速い)、RapidFuzz（まとめて計算）50.9 (2.4 倍速い)、string-metrics-wasm 77.1 (3.7 倍速い)、rapid-fuzzy 86.1 (4.1 倍速い)、RapidFuzz（1 組ずつ）155 (7.5 倍速い) |
| Ratio、7 文字 | **34.4** | RapidFuzz（まとめて計算）54.9 (1.5 倍速い)、rapidfuzz-js 61.1 (1.7 倍速い)、string-metrics-wasm 94.9 (2.7 倍速い)、rapid-fuzzy 108 (3.1 倍速い)、RapidFuzz（1 組ずつ）159 (4.6 倍速い) |
| Ratio、15 文字 | **46.9** | RapidFuzz（まとめて計算）65.9 (1.4 倍速い)、rapidfuzz-js 96.9 (2.0 倍速い)、string-metrics-wasm 116 (2.4 倍速い)、rapid-fuzzy 143 (3.0 倍速い)、RapidFuzz（1 組ずつ）167 (3.5 倍速い) |
| Ratio、31 文字 | **75.7** | RapidFuzz（まとめて計算）78.6 (ほぼ同じ)、rapidfuzz-js 163 (2.1 倍速い)、string-metrics-wasm 165 (2.1 倍速い)、RapidFuzz（1 組ずつ）179 (2.3 倍速い)、rapid-fuzzy 206 (2.7 倍速い) |
| Ratio、63 文字 | **174** | RapidFuzz（まとめて計算）108 (1.7 倍遅い)、RapidFuzz（1 組ずつ）208 (1.1 倍速い)、rapidfuzz-js 244 (1.4 倍速い)、string-metrics-wasm 291 (1.6 倍速い)、rapid-fuzzy 339 (1.9 倍速い) |
| Ratio、95 文字 | **338** | RapidFuzz（まとめて計算）162 (2.1 倍遅い)、RapidFuzz（1 組ずつ）270 (1.3 倍遅い)、rapidfuzz-js 484 (1.4 倍速い)、string-metrics-wasm 496 (1.4 倍速い)、rapid-fuzzy 509 (1.5 倍速い) |
| Ratio、127 文字 | **406** | RapidFuzz（まとめて計算）203 (2.0 倍遅い)、RapidFuzz（1 組ずつ）315 (1.3 倍遅い)、string-metrics-wasm 618 (1.5 倍速い)、rapid-fuzzy 623 (1.5 倍速い)、rapidfuzz-js 688 (1.6 倍速い) |
| Ratio、191 文字 | **765** | RapidFuzz（まとめて計算）324 (2.4 倍遅い)、RapidFuzz（1 組ずつ）435 (1.8 倍遅い)、rapid-fuzzy 907 (1.1 倍速い)、string-metrics-wasm 1,049 (1.3 倍速い)、rapidfuzz-js 1,359 (1.7 倍速い) |
| Ratio、255 文字 | **1,041** | RapidFuzz（まとめて計算）457 (2.3 倍遅い)、RapidFuzz（1 組ずつ）561 (1.9 倍遅い)、rapid-fuzzy 1,239 (1.1 倍速い)、string-metrics-wasm 1,516 (1.4 倍速い)、rapidfuzz-js 1,991 (1.9 倍速い) |
| Ratio、383 文字 | **1,950** | RapidFuzz（まとめて計算）756 (2.6 倍遅い)、RapidFuzz（1 組ずつ）862 (2.3 倍遅い)、rapid-fuzzy 1,979 (ほぼ同じ)、string-metrics-wasm 2,566 (1.3 倍速い)、rapidfuzz-js 4,164 (2.1 倍速い) |
| Ratio、511 文字 | **3,030** | RapidFuzz（まとめて計算）1,161 (2.7 倍遅い)、RapidFuzz（1 組ずつ）1,276 (2.4 倍遅い)、rapid-fuzzy 3,478 (1.1 倍速い)、string-metrics-wasm 4,012 (1.3 倍速い)、rapidfuzz-js 6,908 (2.2 倍速い) |
| Partial ratio、1 文字 | **20.3** | string-metrics-wasm 52.7 (2.5 倍速い)、rapid-fuzzy 94.8 (4.6 倍速い)、RapidFuzz（まとめて計算）101 (4.9 倍速い)、RapidFuzz（1 組ずつ）207 (10 倍速い)、rapidfuzz-js 531 (26 倍速い) |
| Partial ratio、3 文字 | **34.3** | string-metrics-wasm 82.1\* (2.3 倍速い)、RapidFuzz（まとめて計算）114 (3.3 倍速い)、rapid-fuzzy 141\* (4.1 倍速い)、RapidFuzz（1 組ずつ）217 (6.3 倍速い)、rapidfuzz-js 566 (16 倍速い) |
| Partial ratio、7 文字 | **76.6** | string-metrics-wasm 102\* (1.3 倍速い)、RapidFuzz（まとめて計算）150 (1.9 倍速い)、rapid-fuzzy 219\* (2.8 倍速い)、RapidFuzz（1 組ずつ）257 (3.3 倍速い)、rapidfuzz-js 640 (8.3 倍速い) |
| Partial ratio、15 文字 | **192** | string-metrics-wasm 129\* (1.5 倍遅い)、RapidFuzz（まとめて計算）245 (1.2 倍速い)、rapid-fuzzy 284\* (1.4 倍速い)、RapidFuzz（1 組ずつ）349 (1.8 倍速い)、rapidfuzz-js 879 (4.5 倍速い) |
| Partial ratio、31 文字 | **279** | string-metrics-wasm 178\* (1.6 倍遅い)、rapid-fuzzy 409\* (1.4 倍速い)、RapidFuzz（まとめて計算）629 (2.2 倍速い)、RapidFuzz（1 組ずつ）737 (2.6 倍速い)、rapidfuzz-js 1,967 (7.0 倍速い) |
| Partial ratio、63 文字 | **1,220** | string-metrics-wasm 294\* (4.2 倍遅い)、rapid-fuzzy 761\* (1.7 倍遅い)、RapidFuzz（まとめて計算）1,806 (1.4 倍速い)、RapidFuzz（1 組ずつ）1,922 (1.5 倍速い)、rapidfuzz-js 10,357 (8.4 倍速い) |
| Partial ratio、95 文字 | **1,852** | string-metrics-wasm 507\* (3.7 倍遅い)、rapid-fuzzy 1,713\* (ほぼ同じ)、RapidFuzz（まとめて計算）2,961 (1.5 倍速い)、RapidFuzz（1 組ずつ）3,075 (1.6 倍速い)、rapidfuzz-js 29,159 (15 倍速い) |
| Partial ratio、127 文字 | **2,608** | string-metrics-wasm 636\* (4.1 倍遅い)、rapid-fuzzy 2,715\* (ほぼ同じ)、RapidFuzz（まとめて計算）4,336 (1.6 倍速い)、RapidFuzz（1 組ずつ）4,477 (1.7 倍速い)、rapidfuzz-js 64,350 (24 倍速い) |
| Partial ratio、191 文字 | **3,967** | string-metrics-wasm 1,057\* (3.8 倍遅い)、rapid-fuzzy 3,866\* (ほぼ同じ)、RapidFuzz（まとめて計算）7,475 (1.8 倍速い)、RapidFuzz（1 組ずつ）7,648 (1.9 倍速い)、rapidfuzz-js 332,280 (83 倍速い) |
| Partial ratio、255 文字 | **6,020** | string-metrics-wasm 1,548\* (3.9 倍遅い)、RapidFuzz（まとめて計算）11,790 (1.9 倍速い)、RapidFuzz（1 組ずつ）11,890 (1.9 倍速い)、rapid-fuzzy 11,930\* (1.9 倍速い)、rapidfuzz-js 838,440 (139 倍速い) |
| Partial ratio、383 文字 | **10,549** | string-metrics-wasm 2,637\* (4.1 倍遅い)、rapid-fuzzy 12,883\* (1.2 倍速い)、RapidFuzz（まとめて計算）23,293 (2.2 倍速い)、RapidFuzz（1 組ずつ）23,536 (2.2 倍速い)、rapidfuzz-js 2,866,400 (271 倍速い) |
| Partial ratio、511 文字 | **16,229** | string-metrics-wasm 4,085\* (4.0 倍遅い)、rapid-fuzzy 20,103\* (1.2 倍速い)、RapidFuzz（まとめて計算）39,355 (2.4 倍速い)、RapidFuzz（1 組ずつ）39,485 (2.4 倍速い)、rapidfuzz-js 6,663,300 (410 倍速い) |
| Token sort ratio、1 文字 | **37.9** | RapidFuzz（まとめて計算）56.9 (1.5 倍速い)、rapidfuzz-js 99.0 (2.6 倍速い)、rapid-fuzzy 117 (3.0 倍速い)、string-metrics-wasm 136 (3.5 倍速い)、RapidFuzz（1 組ずつ）160 (4.2 倍速い) |
| Token sort ratio、3 文字 | **57.4** | RapidFuzz（まとめて計算）98.9 (1.7 倍速い)、rapidfuzz-js 142 (2.4 倍速い)、rapid-fuzzy 142\* (2.4 倍速い)、string-metrics-wasm 180 (3.1 倍速い)、RapidFuzz（1 組ずつ）203 (3.5 倍速い) |
| Token sort ratio、7 文字 | **88.6** | RapidFuzz（まとめて計算）113 (1.2 倍速い)、rapidfuzz-js 187 (2.1 倍速い)、string-metrics-wasm 215 (2.4 倍速い)、RapidFuzz（1 組ずつ）217 (2.4 倍速い)、rapid-fuzzy 218\* (2.4 倍速い) |
| Token sort ratio、15 文字 | **153** | RapidFuzz（まとめて計算）173 (1.1 倍速い)、RapidFuzz（1 組ずつ）277 (1.8 倍速い)、rapid-fuzzy 287\* (1.8 倍速い)、rapidfuzz-js 346 (2.2 倍速い)、string-metrics-wasm 373 (2.4 倍速い) |
| Token sort ratio、31 文字 | **234** | RapidFuzz（まとめて計算）210 (1.2 倍遅い)、RapidFuzz（1 組ずつ）314 (1.3 倍速い)、rapid-fuzzy 405\* (1.7 倍速い)、string-metrics-wasm 483 (2.0 倍速い)、rapidfuzz-js 539 (2.2 倍速い) |
| Token sort ratio、63 文字 | **505** | RapidFuzz（まとめて計算）320 (1.6 倍遅い)、RapidFuzz（1 組ずつ）428 (1.2 倍遅い)、rapid-fuzzy 691\* (1.3 倍速い)、string-metrics-wasm 786 (1.5 倍速い)、rapidfuzz-js 1,361 (2.6 倍速い) |
| Token sort ratio、95 文字 | **682** | RapidFuzz（まとめて計算）408 (1.7 倍遅い)、RapidFuzz（1 組ずつ）527 (1.3 倍遅い)、string-metrics-wasm 996 (1.4 倍速い)、rapid-fuzzy 1,241\* (1.8 倍速い)、rapidfuzz-js 1,863 (2.7 倍速い) |
| Token sort ratio、127 文字 | **1,145** | RapidFuzz（まとめて計算）689 (1.7 倍遅い)、RapidFuzz（1 組ずつ）818 (1.4 倍遅い)、string-metrics-wasm 1,775 (1.5 倍速い)、rapid-fuzzy 1,875\* (1.6 倍速い)、rapidfuzz-js 2,605 (2.2 倍速い) |
| Token sort ratio、191 文字 | **1,461** | RapidFuzz（まとめて計算）945 (1.6 倍遅い)、RapidFuzz（1 組ずつ）1,083 (1.4 倍遅い)、string-metrics-wasm 2,494 (1.7 倍速い)、rapid-fuzzy 2,923\* (2.0 倍速い)、rapidfuzz-js 4,325 (2.9 倍速い) |
| Token sort ratio、255 文字 | **2,071** | RapidFuzz（まとめて計算）1,363 (1.6 倍遅い)、RapidFuzz（1 組ずつ）1,494 (1.4 倍遅い)、string-metrics-wasm 3,602 (1.7 倍速い)、rapid-fuzzy 4,517\* (2.1 倍速い)、rapidfuzz-js 5,875 (2.8 倍速い) |
| Token sort ratio、383 文字 | **3,647** | RapidFuzz（まとめて計算）2,262 (1.7 倍遅い)、RapidFuzz（1 組ずつ）2,507 (1.5 倍遅い)、string-metrics-wasm 6,523 (1.7 倍速い)、rapid-fuzzy 7,991\* (2.1 倍速い)、rapidfuzz-js 10,522 (2.8 倍速い) |
| Token sort ratio、511 文字 | **5,268** | RapidFuzz（まとめて計算）3,250 (1.7 倍遅い)、RapidFuzz（1 組ずつ）3,545 (1.5 倍遅い)、string-metrics-wasm 9,521 (1.8 倍速い)、rapid-fuzzy 12,288\* (2.3 倍速い)、rapidfuzz-js 15,139 (2.8 倍速い) |
| Token set ratio、1 文字 | **32.1** | RapidFuzz（まとめて計算）21.4 (1.5 倍遅い)、string-metrics-wasm 41.3\* (1.2 倍速い)、rapid-fuzzy 80.6\* (2.5 倍速い)、RapidFuzz（1 組ずつ）125 (3.8 倍速い)、rapidfuzz-js 138 (4.2 倍速い) |
| Token set ratio、3 文字 | **71.3** | RapidFuzz（まとめて計算）153 (2.1 倍速い)、RapidFuzz（1 組ずつ）257 (3.6 倍速い)、rapid-fuzzy 275\* (3.8 倍速い)、string-metrics-wasm 285\* (3.9 倍速い)、rapidfuzz-js 286 (4.0 倍速い) |
| Token set ratio、7 文字 | **131** | RapidFuzz（まとめて計算）204 (1.5 倍速い)、RapidFuzz（1 組ずつ）308 (2.3 倍速い)、rapid-fuzzy 413\* (3.1 倍速い)、rapidfuzz-js 440 (3.3 倍速い)、string-metrics-wasm 440\* (3.3 倍速い) |
| Token set ratio、15 文字 | **180** | RapidFuzz（まとめて計算）234 (1.2 倍速い)、RapidFuzz（1 組ずつ）337 (1.8 倍速い)、rapid-fuzzy 473\* (2.6 倍速い)、rapidfuzz-js 588 (3.2 倍速い)、string-metrics-wasm 602\* (3.3 倍速い) |
| Token set ratio、31 文字 | **369** | RapidFuzz（まとめて計算）358 (ほぼ同じ)、RapidFuzz（1 組ずつ）470 (1.2 倍速い)、rapid-fuzzy 862\* (2.3 倍速い)、string-metrics-wasm 1,003\* (2.7 倍速い)、rapidfuzz-js 1,102 (2.9 倍速い) |
| Token set ratio、63 文字 | **617** | RapidFuzz（まとめて計算）400 (1.6 倍遅い)、RapidFuzz（1 組ずつ）506 (1.3 倍遅い)、string-metrics-wasm 1,118\* (1.8 倍速い)、rapid-fuzzy 1,211\* (1.9 倍速い)、rapidfuzz-js 1,941 (3.1 倍速い) |
| Token set ratio、95 文字 | **1,015** | RapidFuzz（まとめて計算）647 (1.6 倍遅い)、RapidFuzz（1 組ずつ）755 (1.4 倍遅い)、string-metrics-wasm 1,855\* (1.8 倍速い)、rapid-fuzzy 2,274\* (2.2 倍速い)、rapidfuzz-js 3,094 (3.0 倍速い) |
| Token set ratio、127 文字 | **1,178** | RapidFuzz（まとめて計算）745 (1.6 倍遅い)、RapidFuzz（1 組ずつ）848 (1.4 倍遅い)、string-metrics-wasm 2,054\* (1.7 倍速い)、rapid-fuzzy 2,732\* (2.3 倍速い)、rapidfuzz-js 3,810 (3.2 倍速い) |
| Token set ratio、191 文字 | **1,826** | RapidFuzz（まとめて計算）1,097 (1.7 倍遅い)、RapidFuzz（1 組ずつ）1,240 (1.5 倍遅い)、string-metrics-wasm 3,311\* (1.8 倍速い)、rapid-fuzzy 4,616\* (2.5 倍速い)、rapidfuzz-js 6,673 (3.6 倍速い) |
| Token set ratio、255 文字 | **2,637** | RapidFuzz（まとめて計算）1,727 (1.6 倍遅い)、RapidFuzz（1 組ずつ）1,901 (1.4 倍遅い)、string-metrics-wasm 5,473\* (2.0 倍速い)、rapid-fuzzy 6,939\* (2.6 倍速い)、rapidfuzz-js 9,471 (3.5 倍速い) |
| Token set ratio、383 文字 | **4,450** | RapidFuzz（まとめて計算）2,551 (1.8 倍遅い)、RapidFuzz（1 組ずつ）2,830 (1.6 倍遅い)、string-metrics-wasm 7,577\* (1.7 倍速い)、rapid-fuzzy 11,266\* (2.5 倍速い)、rapidfuzz-js 15,025 (3.3 倍速い) |
| Token set ratio、511 文字 | **6,399** | RapidFuzz（まとめて計算）3,680 (1.8 倍遅い)、RapidFuzz（1 組ずつ）4,024 (1.6 倍遅い)、string-metrics-wasm 10,889\* (1.7 倍速い)、rapid-fuzzy 16,609\* (2.5 倍速い)、rapidfuzz-js 21,270 (3.3 倍速い) |
| Partial token sort ratio、1 文字 | **43.1** | RapidFuzz（まとめて計算）142 (3.2 倍速い)、RapidFuzz（1 組ずつ）244 (5.6 倍速い)、rapidfuzz-js 561 (13 倍速い) |
| Partial token sort ratio、3 文字 | **66.7** | RapidFuzz（まとめて計算）163 (2.4 倍速い)、RapidFuzz（1 組ずつ）270 (4.0 倍速い)、rapidfuzz-js 620 (9.2 倍速い) |
| Partial token sort ratio、7 文字 | **124** | RapidFuzz（まとめて計算）226 (1.8 倍速い)、RapidFuzz（1 組ずつ）334 (2.6 倍速い)、rapidfuzz-js 792 (6.3 倍速い) |
| Partial token sort ratio、15 文字 | **188** | RapidFuzz（まとめて計算）257 (1.3 倍速い)、RapidFuzz（1 組ずつ）363 (1.9 倍速い)、rapidfuzz-js 768 (4.0 倍速い) |
| Partial token sort ratio、31 文字 | **392** | RapidFuzz（まとめて計算）759 (1.9 倍速い)、RapidFuzz（1 組ずつ）839 (2.1 倍速い)、rapidfuzz-js 2,356 (6.0 倍速い) |
| Partial token sort ratio、63 文字 | **1,350** | RapidFuzz（まとめて計算）1,740 (1.2 倍速い)、RapidFuzz（1 組ずつ）1,878 (1.3 倍速い)、rapidfuzz-js 10,279 (7.6 倍速い) |
| Partial token sort ratio、95 文字 | **2,077** | RapidFuzz（まとめて計算）2,762 (1.3 倍速い)、RapidFuzz（1 組ずつ）2,921 (1.4 倍速い)、rapidfuzz-js 29,749 (14 倍速い) |
| Partial token sort ratio、127 文字 | **2,845** | RapidFuzz（まとめて計算）3,290 (1.1 倍速い)、RapidFuzz（1 組ずつ）3,416 (1.2 倍速い)、rapidfuzz-js 53,055 (18 倍速い) |
| Partial token sort ratio、191 文字 | **4,099** | RapidFuzz（まとめて計算）5,762 (1.4 倍速い)、RapidFuzz（1 組ずつ）5,913 (1.4 倍速い)、rapidfuzz-js 235,580 (57 倍速い) |
| Partial token sort ratio、255 文字 | **6,339** | RapidFuzz（まとめて計算）8,818 (1.3 倍速い)、RapidFuzz（1 組ずつ）8,996 (1.4 倍速い)、rapidfuzz-js 583,900 (92 倍速い) |
| Partial token sort ratio、383 文字 | **11,095** | RapidFuzz（まとめて計算）17,203 (1.5 倍速い)、RapidFuzz（1 組ずつ）17,385 (1.5 倍速い)、rapidfuzz-js 1,924,900 (173 倍速い) |
| Partial token sort ratio、511 文字 | **16,950** | RapidFuzz（まとめて計算）28,359 (1.6 倍速い)、RapidFuzz（1 組ずつ）28,742 (1.6 倍速い)、rapidfuzz-js 4,484,100 (264 倍速い) |
| Partial token set ratio、1 文字 | **61.3** | RapidFuzz（まとめて計算）180 (2.9 倍速い)、RapidFuzz（1 組ずつ）283 (4.6 倍速い)、rapidfuzz-js 759 (12 倍速い) |
| Partial token set ratio、3 文字 | **90.5** | RapidFuzz（まとめて計算）208 (2.3 倍速い)、RapidFuzz（1 組ずつ）309 (3.4 倍速い)、rapidfuzz-js 837 (9.2 倍速い) |
| Partial token set ratio、7 文字 | **136** | RapidFuzz（まとめて計算）248 (1.8 倍速い)、RapidFuzz（1 組ずつ）355 (2.6 倍速い)、rapidfuzz-js 988 (7.2 倍速い) |
| Partial token set ratio、15 文字 | **268** | RapidFuzz（まとめて計算）404 (1.5 倍速い)、RapidFuzz（1 組ずつ）511 (1.9 倍速い)、rapidfuzz-js 1,472 (5.5 倍速い) |
| Partial token set ratio、31 文字 | **491** | RapidFuzz（まとめて計算）840 (1.7 倍速い)、RapidFuzz（1 組ずつ）937 (1.9 倍速い)、rapidfuzz-js 2,918 (5.9 倍速い) |
| Partial token set ratio、63 文字 | **1,431** | RapidFuzz（まとめて計算）1,470 (ほぼ同じ)、RapidFuzz（1 組ずつ）1,585 (1.1 倍速い)、rapidfuzz-js 8,399 (5.8 倍速い) |
| Partial token set ratio、95 文字 | **2,196** | RapidFuzz（まとめて計算）2,422 (1.1 倍速い)、RapidFuzz（1 組ずつ）2,550 (1.1 倍速い)、rapidfuzz-js 25,600 (11 倍速い) |
| Partial token set ratio、127 文字 | **3,116** | RapidFuzz（まとめて計算）3,420 (ほぼ同じ)、RapidFuzz（1 組ずつ）3,534 (1.1 倍速い)、rapidfuzz-js 55,868 (17 倍速い) |
| Partial token set ratio、191 文字 | **4,849** | RapidFuzz（まとめて計算）5,735 (1.1 倍速い)、RapidFuzz（1 組ずつ）5,857 (1.2 倍速い)、rapidfuzz-js 242,530 (50 倍速い) |
| Partial token set ratio、255 文字 | **7,741** | RapidFuzz（まとめて計算）9,556 (1.2 倍速い)、RapidFuzz（1 組ずつ）9,754 (1.2 倍速い)、rapidfuzz-js 618,570 (79 倍速い) |
| Partial token set ratio、383 文字 | **11,773** | RapidFuzz（1 組ずつ）16,359 (1.3 倍速い)、RapidFuzz（まとめて計算）16,376 (1.3 倍速い)、rapidfuzz-js 1,782,700 (151 倍速い) |
| Partial token set ratio、511 文字 | **17,882** | RapidFuzz（まとめて計算）28,022 (1.5 倍速い)、RapidFuzz（1 組ずつ）28,181 (1.5 倍速い)、rapidfuzz-js 4,327,300 (241 倍速い) |
| Weighted ratio、1 文字 | **19.5** | rapidfuzz-js 46.5 (2.3 倍速い)、RapidFuzz（まとめて計算）140 (7.1 倍速い)、RapidFuzz（1 組ずつ）248 (12 倍速い)、rapid-fuzzy 312\* (16 倍速い) |
| Weighted ratio、3 文字 | **42.8** | rapidfuzz-js 123 (2.8 倍速い)、RapidFuzz（まとめて計算）251 (5.8 倍速い)、RapidFuzz（1 組ずつ）359 (8.3 倍速い)、rapid-fuzzy 438\* (10 倍速い) |
| Weighted ratio、7 文字 | **135** | RapidFuzz（まとめて計算）301 (2.2 倍速い)、RapidFuzz（1 組ずつ）406 (3.0 倍速い)、rapidfuzz-js 528 (3.9 倍速い)、rapid-fuzzy 799\* (5.9 倍速い) |
| Weighted ratio、15 文字 | **209** | RapidFuzz（まとめて計算）369 (1.7 倍速い)、RapidFuzz（1 組ずつ）476 (2.2 倍速い)、rapidfuzz-js 895 (4.2 倍速い)、rapid-fuzzy 931\* (4.4 倍速い) |
| Weighted ratio、31 文字 | **345** | RapidFuzz（まとめて計算）471 (1.3 倍速い)、RapidFuzz（1 組ずつ）583 (1.6 倍速い)、rapidfuzz-js 1,422 (4.1 倍速い)、rapid-fuzzy 1,498\* (4.3 倍速い) |
| Weighted ratio、63 文字 | **778** | RapidFuzz（まとめて計算）698 (1.2 倍遅い)、RapidFuzz（1 組ずつ）812 (ほぼ同じ)、rapid-fuzzy 2,754\* (3.5 倍速い)、rapidfuzz-js 3,381 (4.3 倍速い) |
| Weighted ratio、95 文字 | **1,155** | RapidFuzz（まとめて計算）1,085 (ほぼ同じ)、RapidFuzz（1 組ずつ）1,200 (ほぼ同じ)、rapidfuzz-js 5,484 (4.7 倍速い)、rapid-fuzzy 6,317\* (5.4 倍速い) |
| Weighted ratio、127 文字 | **1,438** | RapidFuzz（まとめて計算）1,321 (ほぼ同じ)、RapidFuzz（1 組ずつ）1,440 (ほぼ同じ)、rapidfuzz-js 6,911 (4.8 倍速い)、rapid-fuzzy 8,444\* (5.8 倍速い) |
| Weighted ratio、191 文字 | **2,568** | RapidFuzz（まとめて計算）1,995 (1.3 倍遅い)、RapidFuzz（1 組ずつ）2,160 (1.2 倍遅い)、rapidfuzz-js 12,389 (4.8 倍速い)、rapid-fuzzy 14,707\* (5.7 倍速い) |
| Weighted ratio、255 文字 | **3,428** | RapidFuzz（まとめて計算）2,530 (1.4 倍遅い)、RapidFuzz（1 組ずつ）2,651 (1.3 倍遅い)、rapidfuzz-js 15,914 (4.6 倍速い)、rapid-fuzzy 21,787\* (6.3 倍速い) |
| Weighted ratio、383 文字 | **6,032** | RapidFuzz（まとめて計算）4,312 (1.4 倍遅い)、RapidFuzz（1 組ずつ）4,537 (1.4 倍遅い)、rapidfuzz-js 27,875 (4.6 倍速い)、rapid-fuzzy 40,040\* (6.6 倍速い) |
| Weighted ratio、511 文字 | **9,279** | RapidFuzz（まとめて計算）6,400 (1.5 倍遅い)、RapidFuzz（1 組ずつ）6,788 (1.4 倍遅い)、rapidfuzz-js 41,232 (4.4 倍速い)、rapid-fuzzy 68,952\* (7.4 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：rapid-fuzzy（84 件中 46 件）、string-metrics-wasm（84 件中 23 件）。

[RapidFuzz](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：長さは 256 種類のうち 12 種類、相手は 1,000 個ではなく 200 個。

テストで使う文字列は 81〜200 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-rapidfuzz-ratios -->

![グラフ：スコアの関数ごとの時間を、三つの長さの文字列について、ライブラリごとに示したもの。](../../images/their-benchmark-rapidfuzz-ratios.ja.svg)

## string-metrics-wasm

[このベンチマーク](https://github.com/3leaps/string-metrics-wasm)では、`kitten` と `sitting` のようなよく知られた組を、計算方法ごとに一組ずつ計算します。

<!-- bench:their-benchmark-string-metrics-wasm -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | Ratio | Indel（追加と削除だけ） | 最長共通部分列 | Partial ratio |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **22.2** | **19.3** | **19.5** | **8.74** |
| distance-wasm | Rust, WebAssembly | – | – | 67.3 · 3.4 倍速い | – |
| RapidFuzz（まとめて計算） | C++, Python | 61.8 · 2.7 倍速い | 54.6 · 2.8 倍速い | 54.1 · 2.7 倍速い | 92.2 · 10 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 80.2 · 3.6 倍速い | 73.7 · 3.8 倍速い | 73.2 · 3.7 倍速い | 49.4 · 5.6 倍速い |
| rapidfuzz-js | TypeScript | 54.3 · 2.4 倍速い | 50.6 · 2.6 倍速い | 52.0 · 2.6 倍速い | 284 · 32 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 162 · 7.2 倍速い | 76.5 · 3.9 倍速い | 75.6 · 3.8 倍速い | 202 · 23 倍速い |
| rapid-fuzzy | Rust, native | 106 · 4.7 倍速い | 101 · 5.2 倍速い | – | 268 · 30 倍速い |

| ライブラリ | 言語 | Token sort ratio | Token set ratio | レーベンシュタイン距離 | ジャロ・ウィンクラー |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **123** | **153** | **16.7** | **25.8** |
| fastest-levenshtein | TypeScript | – | – | 16.8 · ほぼ同じ | – |
| levenjs | JavaScript | – | – | 19.3 · 1.1 倍速い | – |
| RapidFuzz（まとめて計算） | C++, Python | 137 · 1.1 倍速い | 184 · 1.2 倍速い | 52.8 · 3.1 倍速い | 57.4 · 2.2 倍速い |
| talisman | JavaScript | – | – | 34.6 · 2.0 倍速い | 46.6 · 1.8 倍速い |
| js-levenshtein | JavaScript | – | – | 32.7 · 1.9 倍速い | – |
| distance-wasm | Rust, WebAssembly | – | – | 34.0 · 2.0 倍速い | 55.6 · 2.1 倍速い |
| rapid-fuzzy | Rust, native | 182 · 1.4 倍速い | 277 · 1.8 倍速い | 104 · 6.2 倍速い | 102 · 3.9 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 236 · 1.9 倍速い | 281 · 1.8 倍速い | 77.2 · 4.6 倍速い | 157 · 6.1 倍速い |
| rapidfuzz-js | TypeScript | 300 · 2.4 倍速い | 459 · 3.0 倍速い | 42.8 · 2.5 倍速い | 179 · 6.9 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 367 · 2.9 倍速い | 832 · 5.4 倍速い | 78.0 · 4.6 倍速い | 83.0 · 3.2 倍速い |
| leven | JavaScript | – | – | 67.4 · 4.0 倍速い | – |
| ukkonen | JavaScript | – | – | 106 · 6.3 倍速い | – |

[string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 1 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-string-metrics-wasm -->

![グラフ：一組を比べる時間を計算方法ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-string-metrics-wasm.ja.svg)

**このベンチマークではわからないこと。** とても短い文字列以外での速さです。短い文字列では、WebAssembly のライブラリは、文字列を渡すことに時間のほとんどを使います。

## distance-wasm

[このベンチマーク](https://github.com/DemoMacro/nlptools)では、短い、中くらい、長い文字列を、11 の計算方法で比べます。そのうちいくつかは、このライブラリでは [`/extra`](extra-measures.md) にあります。

<!-- bench:their-benchmark-distance-wasm -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。

| 内容 | ludishtein-match | ほかのライブラリ（かっこ内は ludishtein-match と比べた速さ） |
| --- | ---: | --- |
| レーベンシュタイン距離、短い文字列 | **13.4** | levenjs 14.5 (ほぼ同じ)、fastest-levenshtein 17.2 (1.2 倍速い)、js-levenshtein 18.4 (1.3 倍速い)、talisman 21.0 (1.5 倍速い)、rapidfuzz-js 33.5 (2.5 倍速い)、distance-wasm 39.2 (2.9 倍速い)、leven 45.0 (3.3 倍速い)、string-metrics-wasm 62.7 (4.6 倍速い)、RapidFuzz（1 組ずつ）62.8 (4.6 倍速い)、ukkonen 73.5 (5.4 倍速い)、rapid-fuzzy 83.7 (6.2 倍速い) |
| レーベンシュタイン距離、中くらいの文字列 | **66.1** | RapidFuzz（1 組ずつ）87.1 (1.3 倍速い)、rapidfuzz-js 95.0 (1.4 倍速い)、levenjs 107 (1.6 倍速い)、rapid-fuzzy 151 (2.2 倍速い)、string-metrics-wasm 157 (2.3 倍速い)、distance-wasm 189 (2.8 倍速い)、js-levenshtein 238 (3.6 倍速い)、fastest-levenshtein 239 (3.6 倍速い)、talisman 343 (5.1 倍速い)、leven 418 (6.3 倍速い)、ukkonen 576 (8.7 倍速い) |
| レーベンシュタイン距離、長い文字列 | **1,163** | RapidFuzz（1 組ずつ）1,271 (ほぼ同じ)、rapid-fuzzy 1,772 (1.5 倍速い)、rapidfuzz-js 2,129 (1.8 倍速い)、string-metrics-wasm 2,212 (1.9 倍速い)、levenjs 2,970 (2.5 倍速い)、distance-wasm 5,232 (4.4 倍速い)、fastest-levenshtein 5,331 (4.5 倍速い)、js-levenshtein 17,138 (14 倍速い)、talisman 29,122 (25 倍速い)、leven 30,693 (26 倍速い)、ukkonen 34,729 (29 倍速い) |
| 最長共通部分列、短い文字列 | **15.4** | rapidfuzz-js 38.3 (2.4 倍速い)、distance-wasm 55.5 (3.6 倍速い)、RapidFuzz（1 組ずつ）62.2 (4.0 倍速い)、string-metrics-wasm 64.1 (4.1 倍速い) |
| 最長共通部分列、中くらいの文字列 | **52.4** | RapidFuzz（1 組ずつ）59.4 (1.1 倍速い)、rapidfuzz-js 88.4 (1.6 倍速い)、string-metrics-wasm 139 (2.6 倍速い)、distance-wasm 1,115 (21 倍速い) |
| 最長共通部分列、長い文字列 | **773** | RapidFuzz（1 組ずつ）324 (2.4 倍遅い)、string-metrics-wasm 1,120 (1.4 倍速い)、rapidfuzz-js 1,572 (2.0 倍速い)、distance-wasm 42,868 (55 倍速い) |
| ジャカード係数（1 文字）、短い文字列 | **22.5** | distance-wasm 105 (4.6 倍速い) |
| ジャカード係数（1 文字）、中くらいの文字列 | **107** | distance-wasm 182 (1.7 倍速い) |
| ジャカード係数（1 文字）、長い文字列 | **276** | distance-wasm 640 (2.3 倍速い) |
| コサイン類似度（1 文字）、短い文字列 | **31.2** | distance-wasm 112 (3.5 倍速い)、rapidfuzz-js 263 (8.4 倍速い) |
| コサイン類似度（1 文字）、中くらいの文字列 | **127** | distance-wasm 190\* (1.4 倍速い)、rapidfuzz-js 1,425 (11 倍速い) |
| コサイン類似度（1 文字）、長い文字列 | **398** | distance-wasm 629\* (1.5 倍速い)、rapidfuzz-js 6,393 (16 倍速い) |
| ダイス係数（1 文字）、短い文字列 | **21.4** | distance-wasm 75.0 (3.5 倍速い)、rapidfuzz-js 265 (12 倍速い) |
| ダイス係数（1 文字）、中くらいの文字列 | **106** | distance-wasm 154 (1.4 倍速い)、rapidfuzz-js 1,438 (13 倍速い) |
| ダイス係数（1 文字）、長い文字列 | **279** | distance-wasm 600 (2.1 倍速い)、rapidfuzz-js 6,441 (23 倍速い) |
| ジャカード係数（2 文字の組）、短い文字列 | **28.7** | distance-wasm 238 (8.2 倍速い) |
| ジャカード係数（2 文字の組）、中くらいの文字列 | **129** | distance-wasm 2,447 (18 倍速い) |
| ジャカード係数（2 文字の組）、長い文字列 | **559** | distance-wasm 13,204 (23 倍速い) |
| コサイン類似度（2 文字の組）、短い文字列 | **33.1** | rapidfuzz-js 199 (6.0 倍速い)、distance-wasm 238 (7.2 倍速い) |
| コサイン類似度（2 文字の組）、中くらいの文字列 | **168** | rapidfuzz-js 1,347 (7.9 倍速い)、distance-wasm 2,446\* (14 倍速い) |
| コサイン類似度（2 文字の組）、長い文字列 | **809** | rapidfuzz-js 6,762 (8.3 倍速い)、distance-wasm 13,331\* (16 倍速い) |
| ダメラウ・レーベンシュタイン距離、短い文字列 | **20.8** | RapidFuzz（1 組ずつ）63.3 (3.0 倍速い)、rapidfuzz-js 67.4 (3.2 倍速い)、distance-wasm 80.8 (3.8 倍速い)、string-metrics-wasm 98.7 (4.7 倍速い)、rapid-fuzzy 124 (5.9 倍速い)、fastest-damerau-levenshtein 247 (11 倍速い) |
| ダメラウ・レーベンシュタイン距離、中くらいの文字列 | **124** | fastest-damerau-levenshtein 383 (3.0 倍速い)、RapidFuzz（1 組ずつ）687 (5.5 倍速い)、string-metrics-wasm 812 (6.5 倍速い)、rapidfuzz-js 841 (6.7 倍速い)、rapid-fuzzy 874 (7.0 倍速い)、distance-wasm 2,326 (18 倍速い) |
| ダメラウ・レーベンシュタイン距離、長い文字列 | **3,686** | fastest-damerau-levenshtein 7,796 (2.1 倍速い)、RapidFuzz（1 組ずつ）64,261 (17 倍速い)、string-metrics-wasm 65,134 (17 倍速い)、rapid-fuzzy 65,450 (17 倍速い)、rapidfuzz-js 75,986 (20 倍速い)、distance-wasm 90,315 (24 倍速い) |
| Sift4、短い文字列 | **20.0** | talisman 25.3 (1.2 倍速い)、distance-wasm 33.5 (1.6 倍速い) |
| Sift4、中くらいの文字列 | **107** | distance-wasm 109 (ほぼ同じ)、talisman 124 (1.1 倍速い) |
| Sift4、長い文字列 | **299** | distance-wasm 636 (2.1 倍速い)、talisman 1,934 (6.4 倍速い) |
| スミス・ウォーターマン、短い文字列 | **22.0** | distance-wasm 63.6 (2.8 倍速い)、talisman 102 (4.6 倍速い)、RapidFuzz（1 組ずつ）164 (7.4 倍速い) |
| スミス・ウォーターマン、中くらいの文字列 | **163** | RapidFuzz（1 組ずつ）1,239 (7.6 倍速い)、distance-wasm 2,544 (15 倍速い)、talisman 7,324 (45 倍速い) |
| スミス・ウォーターマン、長い文字列 | **5,819** | RapidFuzz（1 組ずつ）54,451 (9.3 倍速い)、distance-wasm 68,797 (11 倍速い)、talisman 288,410 (49 倍速い) |
| ラトクリフ・オーバーシェルプ、短い文字列 | **33.4** | distance-wasm 71.5 (2.1 倍速い)、talisman 1,457 (43 倍速い) |
| ラトクリフ・オーバーシェルプ、中くらいの文字列 | **205** | distance-wasm 1,439 (7.0 倍速い)、talisman 12,378\* (60 倍速い) |
| ラトクリフ・オーバーシェルプ、長い文字列 | **5,258** | distance-wasm 64,875 (12 倍速い)、talisman 145,090\* (27 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（33 件中 4 件）、talisman（33 件中 2 件）。

[distance-wasm](https://github.com/DemoMacro/nlptools) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 2〜5 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-distance-wasm -->

![グラフ：短い、中くらい、長い文字列にかかる時間を、計算方法ごとに、ライブラリごとに示したもの。](../../images/their-benchmark-distance-wasm.ja.svg)

## fastest-damerau-levenshtein

[このベンチマーク](https://github.com/nadalaba/fastest-damerau-levenshtein)では、ラテン文字、アラビア文字、チベット文字から取った 9 種類の文字で、ランダムな文字列を作って比べます。`damerauDistance` と同じように、入れ替えを 1 回と数えます。

<!-- bench:their-benchmark-fastest-damerau-levenshtein -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 4 文字 | 16 文字 | 64 文字 | 256 文字 | 1,024 文字 | 4,096 文字 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **26.9** | **88.9** | **666** | **7,596** | **112,780** | **1,771,000** |
| fastest-damerau-levenshtein | TypeScript | 288 · 10 倍速い | 423 · 4.7 倍速い | 3,857 · 5.7 倍速い | 28,045 · 3.6 倍速い | 346,410 · 3.0 倍速い | 5,013,700 · 2.8 倍速い |
| RapidFuzz（まとめて計算） | C++, Python | 81.6 · 3.0 倍速い | 1,245 · 13 倍速い | 13,645 · 20 倍速い | 170,560 · 22 倍速い | 2,485,000 · 22 倍速い | 40,091,000 · 22 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 112 · 4.1 倍速い | 1,258 · 14 倍速い | 13,622 · 20 倍速い | 164,060 · 21 倍速い | 2,481,500 · 22 倍速い | 39,127,000 · 22 倍速い |
| rapidfuzz-js | TypeScript | 94.8 · 3.5 倍速い | 1,186 · 13 倍速い | 16,424 · 24 倍速い | 217,990 · 28 倍速い | 3,324,600 · 29 倍速い | 55,622,000 · 31 倍速い |
| rapid-fuzzy | Rust, native | 219 · 8.1 倍速い | 2,331 · 26 倍速い | 20,332 · 30 倍速い | 220,080 · 28 倍速い | 3,148,400 · 27 倍速い | 52,459,250 · 29 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 282 · 10 倍速い | 2,753 · 30 倍速い | 27,794 · 41 倍速い | 309,420 · 40 倍速い | 4,593,700 · 40 倍速い | 99,976,000 · 56 倍速い |
| distance-wasm | Rust, WebAssembly | 275\* · 10 倍速い | 2,169\* · 24 倍速い | 33,178\* · 49 倍速い | 534,260\* · 70 倍速い | 8,597,300\* · 76 倍速い | 139,440,000\* · 78 倍速い |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（6 件中 6 件）。

[fastest-damerau-levenshtein](https://github.com/nadalaba/fastest-damerau-levenshtein) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：絵文字は、1 文字と数えるものと 2 文字と数えるものがあるので、使っていない。長い文字列は組の数を減らした。

テストで使う文字列は 4〜256 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-fastest-damerau-levenshtein -->

![グラフ：ラテン文字、アラビア文字、チベット文字で作ったランダムな文字列にかかる時間を、長さごとに、ライブラリごとの線で示したもの。](../../images/their-benchmark-fastest-damerau-levenshtein.ja.svg)

**このベンチマークではわからないこと。** ふつうの単語での速さです。文字が 9 種類しかないので、偶然同じになる文字が多くなります。

## SymSpell

[このベンチマーク](https://github.com/wolfgarbe/SymSpell/tree/master/SymSpell.Benchmark)では、1,000 個のつづり間違いを、82,834 語と 500,000 語の二つの英語の辞書で調べます。SymSpell も、このライブラリと同じようにリストの大部分を省きますが、方法は違います。どの単語も、文字を抜いた形にして保存しておきます。

<!-- bench:their-benchmark-symspell -->

単語一つにかかる時間（マイクロ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 82,834 語、1 文字違いまで、入れ替えは 1 文字違い | 82,834 語、2 文字違いまで、入れ替えは 1 文字違い | 82,834 語、3 文字違いまで、入れ替えは 1 文字違い | 500,000 語、1 文字違いまで、入れ替えは 1 文字違い | 500,000 語、2 文字違いまで、入れ替えは 1 文字違い | 500,000 語、3 文字違いまで、入れ替えは 1 文字違い |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **0.302** | **1.14** | **2.76** | **0.569** | **2.27** | **6.18** |
| node-symspell | JavaScript | 1.29 · 4.2 倍速い | 5.67 · 4.9 倍速い | 12.7 · 4.5 倍速い | 1.91 · 3.3 倍速い | 10.2 · 4.5 倍速い | 27.6 · 4.4 倍速い |
| symspell-ts | TypeScript | 1.28 · 4.2 倍速い | 7.27 · 6.3 倍速い | 11.5 · 4.1 倍速い | 2.00 · 3.5 倍速い | 10.7 · 4.7 倍速い | 26.5 · 4.2 倍速い |
| mnemonist (SymSpell) | JavaScript | 1.68 · 5.5 倍速い | 7.53\* · 6.5 倍速い | 11.2\* · 4.0 倍速い | 2.65 · 4.6 倍速い | 計算できず | 計算できず |
| spellchecker-wasm | Rust, WebAssembly | 3.55 · 11 倍速い | 18.4 · 16 倍速い | 44.0\* · 15 倍速い | 4.86 · 8.5 倍速い | 32.7 · 14 倍速い | 108\* · 17 倍速い |
| RapidFuzz（まとめて計算） | C++, Python | 171 · 564 倍速い | 187 · 163 倍速い | 197 · 71 倍速い | 1,022 · 1,796 倍速い | 1,071 · 472 倍速い | 1,097 · 177 倍速い |
| liblevenshtein | CoffeeScript | 54.0 · 178 倍速い | 580 · 508 倍速い | 2,817 · 1,019 倍速い | 204 · 359 倍速い | 2,670 · 1,178 倍速い | 14,242 · 2,304 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 1,106 · 3,659 倍速い | 1,119 · 980 倍速い | 1,109 · 401 倍速い | 3,404 · 5,985 倍速い | 3,386 · 1,494 倍速い | 3,422 · 553 倍速い |

\* 答えの一部が違ったもの。最速には数えていません：mnemonist (SymSpell)（6 件中 2 件）、spellchecker-wasm（6 件中 2 件）。

一部を計算できなかったもの：mnemonist (SymSpell)："Too many properties to enumerate"。

[SymSpell](https://github.com/wolfgarbe/SymSpell) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：元の C# 版は含まない。ここにあるのは JavaScript 用に移植されたもの。

<!-- /bench:their-benchmark-symspell -->

![グラフ：一度の検索にかかる時間を、辞書と上限ごとに、ライブラリごとに示したもの。](../../images/their-benchmark-symspell.ja.svg)

**このベンチマークではわからないこと。** 索引を作る時間と、索引が使うメモリーです。SymSpell は、文字を抜いた形を単語ごとにいくつも保存するので、どちらも多くなります。両方を測った結果は、[ベンチマーク](comparison.md#索引を作る時間とメモリー)にあります。また、SymSpell は単語の使用頻度を使って候補を選びます。このライブラリにはできないことで、スペルチェッカーなら、SymSpell の答えのほうがよいこともあります。

## mnemonist

[このベンチマーク](https://github.com/Yomguithereal/mnemonist)では、いちばん近い単語だけでなく、上限以内の単語をすべて探します。

<!-- bench:their-benchmark-mnemonist -->

単語一つにかかる時間（マイクロ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein-match が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 102,305 語、1 文字違いまでの単語すべて | 102,305 語、2 文字違いまでの単語すべて | 102,305 語、3 文字違いまでの単語すべて |
| --- | --- | ---: | ---: | ---: |
| **ludishtein-match** | TypeScript, WebAssembly | **0.780** | **16.6** | **115** |
| symspell-ts | TypeScript | 3.83 · 4.9 倍速い | 22.4 · 1.3 倍速い | 196 · 1.6 倍速い |
| node-symspell | JavaScript | 3.86 · 4.9 倍速い | 22.3 · 1.3 倍速い | 203 · 1.7 倍速い |
| mnemonist (SymSpell) | JavaScript | 1.85 · 2.3 倍速い | 40.8 · 2.4 倍速い | 計算できず |
| mnemonist (Pass-Join) | JavaScript | 5.92 · 7.5 倍速い | 101 · 6.0 倍速い | 528 · 4.5 倍速い |
| spellchecker-wasm | Rust, WebAssembly | 6.02 · 7.7 倍速い | 80.3 · 4.8 倍速い | 1,177\* · 10 倍速い |
| RapidFuzz（まとめて計算） | C++, Python | 175 · 224 倍速い | 220 · 13 倍速い | 255 · 2.2 倍速い |
| liblevenshtein | CoffeeScript | 76.9 · 98 倍速い | 714 · 43 倍速い | 3,345 · 28 倍速い |
| mnemonist (BK-tree) | JavaScript | 229 · 293 倍速い | 2,087 · 126 倍速い | 5,034 · 43 倍速い |

\* 答えの一部が違ったもの。最速には数えていません：spellchecker-wasm（3 件中 1 件）。

一部を計算できなかったもの：mnemonist (SymSpell)："Too many properties to enumerate"。

[mnemonist](https://github.com/Yomguithereal/mnemonist) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：上限は 1、2、3。単語は mnemonist のリスト。

<!-- /bench:their-benchmark-mnemonist -->

![グラフ：1、2、3 文字違いまでの単語をすべて探す時間を、ライブラリごとに示したもの。](../../images/their-benchmark-mnemonist.ja.svg)

## 手元で試す

```sh
pnpm install
npm ci --prefix compare --ignore-scripts
pnpm bench their-benchmark
```

文字列は、作者のリポジトリから、決まったバージョンのものを読み込みます。このリポジトリには入っていません。使い方が作者の意図と違っていたり、ベンチマークが抜けていたりしたら、[Issues](https://github.com/johnmorrisdotca/ludishtein-match/issues) で知らせてください。

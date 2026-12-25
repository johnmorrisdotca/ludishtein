---
title: "ほかのライブラリのベンチマーク"
section: explanation
order: 24
description: "ほかのライブラリが公開しているベンチマークを、同じ文字列と同じ内容のまま、このライブラリも加えて実行した結果。"
---

速さを売りにするライブラリの多くは、自分の得意なことがわかるベンチマークを公開しています。それを、このライブラリを含むすべてのライブラリで実行しました。文字列も内容も、作者が決めたものです。このライブラリよりほかのライブラリのほうが速いところも、表にそのまま載せています。

変えたのは二つだけです。時間の測り方をすべて同じにし、結果も確かめています。1 台のパソコンで測ったので、作者が公開している時間とは違います。

<!-- bench:machine -->

Apple M5 Max（18 コア）、macOS 27.0.1、Node 26.15.1、2026 年 12 月 25 日。ludishtein 1.2.0、RapidFuzz 4.0.1（Python 3.15.3）、fastest-levenshtein 1.0.16、js-levenshtein 1.1.6、leven 4.1.0、levenjs 0.2.0、ukkonen 2.2.0、talisman 1.1.6、rapidfuzz-js 0.13.0、rapid-fuzzy 2.3.2、@3leaps/string-metrics-wasm 0.3.11、@nlptools/distance-wasm 0.0.8、didyoumean2 7.0.4、symspell-ts 0.0.2、node-symspell 0.1.0、mnemonist 0.40.8、spellchecker-wasm 0.4.0、liblevenshtein 2.0.4、fastest-damerau-levenshtein 2.0.3、damerau-levenshtein 1.0.8、fast-levenshtein 3.0.0、levenshtein-edit-distance 3.0.1。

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

| ライブラリ | 言語 | N=4 | N=8 | N=16 | N=32 | N=64 | N=128 | N=256 | N=512 | N=1,024 | ludishtein は |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **134,436** | **66,587** | **37,316** | **19,109** | **7,078** | **2,794** | **895** | **318** | **101** |  |
| RapidFuzz（まとめて計算） | C++, Python | 39,255 | 31,251 | 22,194 | 14,502 | 8,617 | 2,487 | 923 | 285 | 80 | 1.3 倍遅い〜3.4 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 26,470 | 23,040 | 17,817 | 12,498 | 7,794 | 2,365 | 906 | 282 | 79 | 1.2 倍遅い〜5.0 倍速い |
| rapid-fuzzy | Rust, native | 22,360 | 12,234 | 13,771 | 8,816 | 5,787 | 1,892 | 688 | 223 | 64 | 1.2 倍速い〜6.0 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 29,718 | 13,626 | 13,878 | 8,628 | 4,435 | 1,555 | 569 | 196 | 60 | 1.5 倍速い〜4.8 倍速い |
| rapidfuzz-js | TypeScript | 47,893 | 31,067 | 19,015 | 10,330 | 3,305 | 1,088 | 385 | 125 | 36 | 1.8 倍速い〜2.8 倍速い |
| fast-levenshtein | JavaScript | 136,138 | 57,537 | 29,008 | 14,683 | 3,817 | 798 | 186 | 49 | 12 | ほぼ同じ〜8.2 倍速い |
| fastest-levenshtein | TypeScript | 135,080 | 58,796 | 29,107 | 14,411 | 3,857 | 762 | 189 | 48 | 12 | ほぼ同じ〜8.2 倍速い |
| levenjs | JavaScript | 104,767 | 57,374 | 24,793 | 12,525 | 3,267 | 750 | 178 | 46 | 12 | 1.1 倍速い〜8.5 倍速い |
| distance-wasm | Rust, WebAssembly | 54,730 | 35,767 | 21,530 | 12,618 | 3,273 | 757 | 182 | 47 | 12 | 1.5 倍速い〜8.4 倍速い |
| js-levenshtein | JavaScript | 74,538 | 32,634 | 10,294 | 3,032 | 672 | 160 | 41 | 10 | 3 | 1.8 倍速い〜38 倍速い |
| talisman | JavaScript | 65,015 | 22,726 | 7,265 | 1,567 | 374 | 95 | 24 | 6 | 2 | 2.0 倍速い〜65 倍速い |
| levenshtein-edit-distance | JavaScript | 83,306 | 24,022 | 6,728 | 1,262 | 301 | 77 | 19 | 5 | 1 | 1.6 倍速い〜83 倍速い |
| leven | JavaScript | 31,870 | 15,624 | 5,557 | 1,241 | 299 | 76 | 19 | 5 | 1 | 4.2 倍速い〜83 倍速い |
| ukkonen | JavaScript | 19,902 | 9,211 | 3,176 | 1,004 | 283 | 75 | 19 | 5 | 1 | 6.7 倍速い〜81 倍速い |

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
| RapidFuzz（まとめて計算） | 3.4× | 2.1× | 1.6× | 1.3× | 0.82× | 1.1× | 0.96× | 1.1× | 1.2× |
| RapidFuzz（1 組ずつ） | 5.0× | 2.8× | 2.0× | 1.5× | 0.90× | 1.1× | 0.98× | 1.1× | 1.2× |
| rapid-fuzzy | 6.0× | 5.4× | 2.7× | 2.1× | 1.2× | 1.4× | 1.3× | 1.4× | 1.5× |
| string-metrics-wasm | 4.5× | 4.8× | 2.6× | 2.2× | 1.5× | 1.7× | 1.5× | 1.6× | 1.6× |
| rapidfuzz-js | 2.8× | 2.1× | 1.9× | 1.8× | 2.1× | 2.5× | 2.3× | 2.5× | 2.7× |
| fast-levenshtein | 0.98× | 1.1× | 1.2× | 1.3× | 1.8× | 3.4× | 4.8× | 6.5× | 8.2× |
| fastest-levenshtein | 0.99× | 1.1× | 1.2× | 1.3× | 1.8× | 3.6× | 4.7× | 6.6× | 8.2× |
| levenjs | 1.2× | 1.1× | 1.5× | 1.5× | 2.1× | 3.7× | 5.0× | 6.8× | 8.5× |
| distance-wasm | 2.4× | 1.8× | 1.7× | 1.5× | 2.1× | 3.6× | 4.9× | 6.7× | 8.4× |
| js-levenshtein | 1.8× | 2.0× | 3.6× | 6.3× | 10× | 17× | 21× | 30× | 38× |
| talisman | 2.0× | 2.9× | 5.1× | 12× | 18× | 29× | 37× | 53× | 65× |
| levenshtein-edit-distance | 1.6× | 2.7× | 5.5× | 15× | 23× | 36× | 46× | 66× | 83× |
| leven | 4.2× | 4.2× | 6.7× | 15× | 23× | 36× | 46× | 65× | 83× |
| ukkonen | 6.7× | 7.2× | 11× | 19× | 25× | 37× | 46× | 64× | 81× |

<!-- /bench:relative -->

**このベンチマークではわからないこと。** ランダムな文字列には、共通する始まりや終わりがありません。打ち間違えた単語は、元の単語とほとんどの文字が同じで、速いライブラリはその部分を飛ばします。ここでわかるのは計算そのものの速さで、ふだんの打ち間違いでの速さではありません。リストの検索も含まれていません。

## js-levenshtein

[このベンチマーク](https://github.com/gustf/js-levenshtein#benchmark)では、単語 2,000 語、文 100 個、段落 50 個を、二つずつ比べます。

<!-- bench:their-benchmark-js-levenshtein -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 段落（50 件） | 文（100 件） | 単語（2,000 件） |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **4,063** | **281** | **35.4** |
| RapidFuzz（まとめて計算） | C++, Python | 4,544 · 1.1 倍速い | 283 · ほぼ同じ | 78.3 · 2.2 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 4,561 · 1.1 倍速い | 310 · 1.1 倍速い | 106 · 2.9 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず | 計算できず | 69.3 · 1.9 倍速い |
| rapidfuzz-js | TypeScript | 9,517 · 2.3 倍速い | 465 · 1.6 倍速い | 78.9 · 2.2 倍速い |
| fastest-levenshtein | TypeScript | 19,859 · 4.8 倍速い | 504 · 1.7 倍速い | 35.4 · ほぼ同じ |
| fast-levenshtein | JavaScript | 20,073 · 4.9 倍速い | 512 · 1.8 倍速い | 41.0 · 1.1 倍速い |
| rapid-fuzzy | Rust, native | 5,938 · 1.4 倍速い | 444 · 1.5 倍速い | 170 · 4.7 倍速い |
| levenjs | JavaScript | 20,188 · 4.9 倍速い | 521 · 1.8 倍速い | 44.8 · 1.2 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 6,899 · 1.6 倍速い | 528 · 1.8 倍速い | 151 · 4.2 倍速い |
| js-levenshtein | JavaScript | 150,640 · 37 倍速い | 2,137 · 7.6 倍速い | 92.6 · 2.6 倍速い |
| talisman | JavaScript | 257,090 · 63 倍速い | 4,474 · 15 倍速い | 131 · 3.7 倍速い |
| levenshtein-edit-distance | JavaScript | 275,780 · 67 倍速い | 4,039 · 14 倍速い | 140 · 3.9 倍速い |
| leven | JavaScript | 285,470 · 70 倍速い | 4,551 · 16 倍速い | 179 · 5.0 倍速い |
| ukkonen | JavaScript | 282,840 · 69 倍速い | 6,105 · 21 倍速い | 306 · 8.6 倍速い |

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

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 1 文字から 1 段落までの 15 組 |
| --- | --- | ---: |
| **ludishtein** | TypeScript, WebAssembly | **35.4** |
| RapidFuzz（まとめて計算） | C++, Python | 47.8 · 1.3 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 73.8 · 2.0 倍速い |
| levenjs | JavaScript | 92.0 · 2.5 倍速い |
| rapidfuzz-js | TypeScript | 120 · 3.3 倍速い |
| js-levenshtein | JavaScript | 121 · 3.4 倍速い |
| talisman | JavaScript | 130 · 3.6 倍速い |
| rapid-fuzzy | Rust, native | 153 · 4.3 倍速い |
| leven | JavaScript | 166 · 4.6 倍速い |
| ukkonen | JavaScript | 180 · 5.0 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 203 · 5.7 倍速い |
| fast-levenshtein | JavaScript | 2,151 · 60 倍速い |
| fastest-levenshtein | TypeScript | 2,154 · 60 倍速い |
| levenshtein-edit-distance | JavaScript | 21,374 · 603 倍速い |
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

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 単語一つ | 短い文 | 短い文（先頭と末尾が同じ） | 長い文章、違いは少し |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **26.4** | **81.5** | **79.0** | **1,060** |
| levenjs | JavaScript | 33.6 · 1.2 倍速い | 101 · 1.2 倍速い | 93.8 · 1.1 倍速い | 55,970 · 52 倍速い |
| rapidfuzz-js | TypeScript | 58.2 · 2.2 倍速い | 144 · 1.7 倍速い | 131 · 1.6 倍速い | 29,380 · 27 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 87.9 · 3.3 倍速い | 170 · 2.0 倍速い | 147 · 1.8 倍速い | 15,934 · 15 倍速い |
| ukkonen | JavaScript | 122 · 4.6 倍速い | 255 · 3.1 倍速い | 316 · 3.9 倍速い | 4,303 · 4.0 倍速い |
| fastest-levenshtein | TypeScript | 30.5 · 1.1 倍速い | 90.6 · 1.1 倍速い | 231 · 2.9 倍速い | 72,013 · 67 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 106 · 3.9 倍速い | 193 · 2.3 倍速い | 205 · 2.5 倍速い | 21,793 · 20 倍速い |
| rapid-fuzzy | Rust, native | 122 · 4.6 倍速い | 197 · 2.4 倍速い | 194 · 2.4 倍速い | 20,001 · 18 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず | 125 · 1.5 倍速い | 173 · 2.1 倍速い | 76,592 · 72 倍速い |
| js-levenshtein | JavaScript | 60.2 · 2.2 倍速い | 454 · 5.5 倍速い | 213 · 2.6 倍速い | 308,230 · 290 倍速い |
| talisman | JavaScript | 73.8 · 2.7 倍速い | 648 · 7.9 倍速い | 285 · 3.6 倍速い | 585,960 · 552 倍速い |
| leven | JavaScript | 110 · 4.1 倍速い | 704 · 8.6 倍速い | 314 · 3.9 倍速い | 602,740 · 568 倍速い |

| ライブラリ | 言語 | 長い文章、違いは少し、上限 3 | 長い文章、違いは少し、上限 20 | 長い文章、違いが多い | 長い文章、違いが多い、上限 40 |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **532** | **1,104** | **13,447** | **372** |
| RapidFuzz（1 組ずつ） | C++, Python | 382 · 1.4 倍遅い | 1,690 · 1.5 倍速い | 17,972 · 1.3 倍速い | 957 · 2.5 倍速い |
| rapidfuzz-js | TypeScript | 1,614 · 3.0 倍速い | 10,046 · 9.1 倍速い | 32,818 · 2.4 倍速い | 639 · 1.7 倍速い |
| levenjs | JavaScript | 1,357 · 2.5 倍速い | 30,589 · 27 倍速い | 58,932 · 4.3 倍速い | 3,501 · 9.4 倍速い |
| ukkonen | JavaScript | 2,622 · 4.9 倍速い | 3,185 · 2.8 倍速い | 1,242,500 · 92 倍速い | 5,359 · 14 倍速い |
| rapid-fuzzy | Rust, native | 21,538 · 40 倍速い | 19,963 · 18 倍速い | 22,493 · 1.6 倍速い | 21,131 · 56 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 23,429 · 44 倍速い | 21,792 · 19 倍速い | 24,251 · 1.8 倍速い | 23,240 · 62 倍速い |
| fastest-levenshtein | TypeScript | 70,610 · 132 倍速い | 71,613 · 64 倍速い | 60,382 · 4.4 倍速い | 57,534 · 154 倍速い |
| distance-wasm | Rust, WebAssembly | 75,956 · 142 倍速い | 76,482 · 69 倍速い | 62,245 · 4.6 倍速い | 60,701 · 163 倍速い |
| leven | JavaScript | 674,810 · 1,268 倍速い | 590,490 · 535 倍速い | 1,215,800 · 90 倍速い | 54,218 · 145 倍速い |
| js-levenshtein | JavaScript | 347,340 · 653 倍速い | 306,270 · 277 倍速い | 555,670 · 41 倍速い | 555,100 · 1,491 倍速い |
| talisman | JavaScript | 668,300 · 1,256 倍速い | 582,400 · 527 倍速い | 1,140,600 · 84 倍速い | 1,173,700 · 3,153 倍速い |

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

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 単語一つ | 文、違いは少し | 段落、違いは少し | 長めの文章、違いは少し |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **27.2** | **258** | **649** | **1,109** |
| ukkonen | JavaScript | 122 · 4.4 倍速い | 520 · 2.0 倍速い | 1,905 · 2.9 倍速い | 4,224 · 3.8 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 81.3 · 2.9 倍速い | 258 · ほぼ同じ | 4,989 · 7.6 倍速い | 15,935 · 14 倍速い |
| rapidfuzz-js | TypeScript | 57.6 · 2.1 倍速い | 264 · ほぼ同じ | 8,467 · 13 倍速い | 29,385 · 26 倍速い |
| rapid-fuzzy | Rust, native | 124 · 4.5 倍速い | 359 · 1.3 倍速い | 6,504 · 10 倍速い | 20,068 · 18 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 111 · 4.0 倍速い | 463 · 1.7 倍速い | 7,668 · 11 倍速い | 23,060 · 20 倍速い |
| levenjs | JavaScript | 36.2 · 1.3 倍速い | 430 · 1.6 倍速い | 15,299 · 23 倍速い | 55,996 · 50 倍速い |
| fastest-levenshtein | TypeScript | 30.1 · 1.1 倍速い | 773 · 2.9 倍速い | 29,496 · 45 倍速い | 73,177 · 65 倍速い |
| distance-wasm | Rust, WebAssembly | 計算できず | 893 · 3.4 倍速い | 31,838 · 49 倍速い | 76,384 · 68 倍速い |
| js-levenshtein | JavaScript | 60.3 · 2.2 倍速い | 1,765 · 6.8 倍速い | 82,345 · 126 倍速い | 302,500 · 272 倍速い |
| talisman | JavaScript | 74.2 · 2.7 倍速い | 2,987 · 11 倍速い | 152,650 · 235 倍速い | 622,240 · 561 倍速い |
| leven | JavaScript | 108 · 3.9 倍速い | 2,763 · 10 倍速い | 165,130 · 254 倍速い | 620,340 · 559 倍速い |

| ライブラリ | 言語 | 長めの文章、違いが多い | 長めの文章、違いは少し、上限 20 | 長めの文章、違いが多い、上限 40 |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **13,908** | **1,157** | **380** |
| RapidFuzz（1 組ずつ） | C++, Python | 17,943 · 1.2 倍速い | 1,689 · 1.4 倍速い | 943 · 2.4 倍速い |
| rapidfuzz-js | TypeScript | 32,477 · 2.3 倍速い | 10,234 · 8.8 倍速い | 632 · 1.6 倍速い |
| levenjs | JavaScript | 62,094 · 4.4 倍速い | 29,032 · 25 倍速い | 3,408 · 8.9 倍速い |
| rapid-fuzzy | Rust, native | 22,621 · 1.6 倍速い | 20,600 · 17 倍速い | 21,352 · 56 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 25,196 · 1.8 倍速い | 22,979 · 19 倍速い | 22,848 · 60 倍速い |
| ukkonen | JavaScript | 1,269,200 · 91 倍速い | 3,193 · 2.7 倍速い | 5,283 · 13 倍速い |
| fastest-levenshtein | TypeScript | 61,745 · 4.4 倍速い | 73,545 · 63 倍速い | 57,610 · 151 倍速い |
| distance-wasm | Rust, WebAssembly | 62,666 · 4.5 倍速い | 78,810 · 68 倍速い | 60,618 · 159 倍速い |
| leven | JavaScript | 1,168,500 · 84 倍速い | 597,800 · 516 倍速い | 54,494 · 143 倍速い |
| js-levenshtein | JavaScript | 575,210 · 41 倍速い | 306,550 · 264 倍速い | 535,320 · 1,408 倍速い |
| talisman | JavaScript | 1,137,200 · 81 倍速い | 626,300 · 541 倍速い | 1,168,500 · 3,075 倍速い |

一部を計算できなかったもの：distance-wasm："unreachable"。

[ukkonen](https://github.com/sunesimonsen/ukkonen) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 1〜14 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

leven、levenjs、ukkonen は、上限を超えると上限の値を返します。そのため、ちょうど上限の距離と区別できません。

<!-- /bench:their-benchmark-ukkonen -->

![グラフ：かかった時間を文字列ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-ukkonen.ja.svg)

## rapidfuzz-js

[このベンチマーク](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md)では、数文字だけ違う組を使います。長さは 8 文字から 1,024 文字までです。ランダムな文字列より、実際の使い方に近い内容です。

<!-- bench:their-benchmark-rapidfuzz-js -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 8 文字 | 32 文字 | 128 文字 | 1,024 文字 |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **15.2** | **71.5** | **449** | **8,344** |
| RapidFuzz（まとめて計算） | C++, Python | 51.1 · 3.3 倍速い | 81.3 · 1.1 倍速い | 650 · 1.4 倍速い | 25,266 · 3.0 倍速い |
| ukkonen | JavaScript | 58.6 · 3.8 倍速い | 138 · 1.9 倍速い | 676 · 1.5 倍速い | 14,182 · 1.6 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 75.5 · 4.9 倍速い | 111 · 1.5 倍速い | 684 · 1.5 倍速い | 25,305 · 3.0 倍速い |
| rapidfuzz-js | TypeScript | 39.6 · 2.6 倍速い | 104 · 1.4 倍速い | 1,031 · 2.2 倍速い | 50,021 · 5.9 倍速い |
| levenjs | JavaScript | 21.4 · 1.4 倍速い | 81.6 · 1.1 倍速い | 1,388 · 3.0 倍速い | 98,357 · 11 倍速い |
| rapid-fuzzy | Rust, native | 87.4 · 5.7 倍速い | 180 · 2.5 倍速い | 909 · 2.0 倍速い | 31,209 · 3.7 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 66.2 · 4.3 倍速い | 196 · 2.7 倍速い | 1,138 · 2.5 倍速い | 33,728 · 4.0 倍速い |
| fastest-levenshtein | TypeScript | 35.9 · 2.3 倍速い | 135 · 1.8 倍速い | 1,754 · 3.9 倍速い | 100,630 · 12 倍速い |
| distance-wasm | Rust, WebAssembly | 51.1 · 3.3 倍速い | 163 · 2.2 倍速い | 1,950 · 4.3 倍速い | 106,200 · 12 倍速い |
| js-levenshtein | JavaScript | 15.7 · ほぼ同じ | 191 · 2.6 倍速い | 6,453 · 14 倍速い | 547,820 · 65 倍速い |
| talisman | JavaScript | 23.2 · 1.5 倍速い | 257 · 3.5 倍速い | 13,965 · 31 倍速い | 1,145,200 · 137 倍速い |
| leven | JavaScript | 51.9 · 3.4 倍速い | 306 · 4.2 倍速い | 11,991 · 26 倍速い | 996,500 · 119 倍速い |

[rapidfuzz-js](https://github.com/sarunast/rapidfuzz-js/blob/main/BENCHMARKS.md) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 25〜200 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-rapidfuzz-js -->

![グラフ：数文字だけ違う組を比べる時間を、長さごとに、ライブラリごとの線で示したもの。](../../images/their-benchmark-rapidfuzz-js.ja.svg)

**このベンチマークではわからないこと。** リストの検索です。

## rapid-fuzzy

[このベンチマーク](https://github.com/derodero24/rapid-fuzzy#benchmarks)では、いくつかの組を、レーベンシュタイン距離など六つの計算方法で比べます。rapid-fuzzy は Rust で書かれています。RapidFuzz とは別のものです。違いは[よくある質問](questions.md#rapidfuzzrapidfuzz-jsrapid-fuzzy-とは別のものですか)で説明しています。

<!-- bench:their-benchmark-rapid-fuzzy -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | レーベンシュタイン距離 | レーベンシュタインのスコア | ダメラウ・レーベンシュタイン距離 | ジャロ・ウィンクラー | ダイス係数（2 文字の組） | ハミング距離 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **64.1** | **68.3** | **107** | **89.4** | **95.0** | **22.7** |
| levenjs | JavaScript | 88.2 · 1.3 倍速い | – | – | – | – | – |
| fastest-levenshtein | TypeScript | 117 · 1.8 倍速い | – | – | – | – | – |
| RapidFuzz（1 組ずつ） | C++, Python | 131 · 2.0 倍速い | 225 · 3.2 倍速い | 820 · 7.6 倍速い | 197 · 2.2 倍速い | – | 36.9 · 1.6 倍速い |
| distance-wasm | Rust, WebAssembly | 150 · 2.3 倍速い | 153 · 2.2 倍速い | 1,127 · 10 倍速い | 230\* · 2.5 倍速い | – | 45.9 · 2.0 倍速い |
| rapidfuzz-js | TypeScript | 104 · 1.6 倍速い | 125 · 1.8 倍速い | 925 · 8.6 倍速い | 305 · 3.4 倍速い | 801 · 8.4 倍速い | 36.9 · 1.6 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 169 · 2.6 倍速い | 174 · 2.5 倍速い | 869 · 8.0 倍速い | 198 · 2.2 倍速い | – | – |
| talisman | JavaScript | 370 · 5.7 倍速い | – | – | 472 · 5.2 倍速い | – | 27.4 · 1.2 倍速い |
| rapid-fuzzy | Rust, native | 173 · 2.6 倍速い | 185 · 2.7 倍速い | 825 · 7.6 倍速い | 206 · 2.3 倍速い | 345\* · 3.6 倍速い | 86.1 · 3.7 倍速い |
| js-levenshtein | JavaScript | 258 · 4.0 倍速い | – | – | – | – | – |
| fastest-damerau-levenshtein | TypeScript | – | – | 445 · 4.1 倍速い | – | – | – |
| leven | JavaScript | 444 · 6.9 倍速い | – | – | – | – | – |
| ukkonen | JavaScript | 559 · 8.7 倍速い | – | – | – | – | – |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（6 件中 1 件）、rapid-fuzzy（6 件中 1 件）。

[rapid-fuzzy](https://github.com/derodero24/rapid-fuzzy) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 6 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-rapid-fuzzy -->

![グラフ：かかった時間を六つの計算方法ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-rapid-fuzzy.ja.svg)

**ここで省いたもの。** 検索のベンチマークです。`fzf` のような検索の速さも公開されていますが、このライブラリには、同じような検索をする機能がありません。

## RapidFuzz

[README のベンチマーク](https://github.com/rapidfuzz/RapidFuzz#benchmark)では、1,000 語と 100,000 語を比べ、1 億個の距離をすべて求めます。RapidFuzz がいちばん得意とする仕事です。中身の C++ は、いくつもの文字列を一度に比べ、指定すればすべてのコアを使います。

<!-- bench:their-benchmark-rapidfuzz -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 1,000 語と 100,000 語の総当たり |
| --- | --- | ---: |
| RapidFuzz（全コア） | C++, Python | 0.389 · 121 倍遅い |
| RapidFuzz（まとめて計算） | C++, Python | 5.02 · 9.4 倍遅い |
| **ludishtein** | TypeScript, WebAssembly | **47.0** |
| fastest-levenshtein | TypeScript | 67.6 · 1.4 倍速い |
| distance-wasm | Rust, WebAssembly | 74.1 · 1.5 倍速い |
| levenjs | JavaScript | 82.5 · 1.7 倍速い |
| rapid-fuzzy | Rust, native | 83.7 · 1.7 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 111 · 2.3 倍速い |
| rapidfuzz-js | TypeScript | 128 · 2.7 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 139 · 2.9 倍速い |
| js-levenshtein | JavaScript | 175 · 3.7 倍速い |
| talisman | JavaScript | 230 · 4.8 倍速い |
| leven | JavaScript | 301 · 6.3 倍速い |
| ukkonen | JavaScript | 479 · 10 倍速い |

[RapidFuzz](https://github.com/rapidfuzz/RapidFuzz#benchmark) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：1 組ずつ計算するものは、1,000 語のうち 10 語だけ。時間は距離一つあたり。

<!-- /bench:their-benchmark-rapidfuzz -->

どの単語も省けないので、ここでは索引が役に立ちません。すべての距離ではなく、いちばん近い単語だけを探すのは、[別のベンチマーク](comparison.md#リストからいちばん近い単語を探す)です。

[もう一つのベンチマーク](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py)では、ランダムな文字列を少しずつ長くしながら、スコアの関数ごとに時間を測ります。

<!-- bench:their-benchmark-rapidfuzz-ratios -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。

| 内容 | ludishtein | ほかのライブラリ（かっこ内は ludishtein と比べた速さ） |
| --- | ---: | --- |
| Ratio、1 文字 | **10.8** | RapidFuzz（まとめて計算）15.5 (1.4 倍速い)、rapidfuzz-js 27.8 (2.5 倍速い)、string-metrics-wasm 46.2 (4.2 倍速い)、rapid-fuzzy 64.0 (5.9 倍速い)、RapidFuzz（1 組ずつ）120 (11 倍速い) |
| Ratio、3 文字 | **23.0** | rapidfuzz-js 47.9 (2.0 倍速い)、RapidFuzz（まとめて計算）55.5 (2.4 倍速い)、string-metrics-wasm 80.4 (3.4 倍速い)、rapid-fuzzy 91.4 (3.9 倍速い)、RapidFuzz（1 組ずつ）161 (6.9 倍速い) |
| Ratio、7 文字 | **37.1** | RapidFuzz（まとめて計算）60.1 (1.6 倍速い)、rapidfuzz-js 62.8 (1.6 倍速い)、string-metrics-wasm 103 (2.7 倍速い)、rapid-fuzzy 118 (3.1 倍速い)、RapidFuzz（1 組ずつ）164 (4.4 倍速い) |
| Ratio、15 文字 | **48.3** | RapidFuzz（まとめて計算）71.7 (1.4 倍速い)、rapidfuzz-js 101 (2.0 倍速い)、string-metrics-wasm 126 (2.6 倍速い)、rapid-fuzzy 154 (3.1 倍速い)、RapidFuzz（1 組ずつ）175 (3.6 倍速い) |
| Ratio、31 文字 | **77.5** | RapidFuzz（まとめて計算）83.8 (ほぼ同じ)、rapidfuzz-js 165 (2.1 倍速い)、string-metrics-wasm 175 (2.2 倍速い)、RapidFuzz（1 組ずつ）182 (2.3 倍速い)、rapid-fuzzy 223 (2.8 倍速い) |
| Ratio、63 文字 | **173** | RapidFuzz（まとめて計算）117 (1.5 倍遅い)、RapidFuzz（1 組ずつ）215 (1.2 倍速い)、rapidfuzz-js 236 (1.3 倍速い)、string-metrics-wasm 308 (1.7 倍速い)、rapid-fuzzy 364 (2.1 倍速い) |
| Ratio、95 文字 | **346** | RapidFuzz（まとめて計算）188 (1.9 倍遅い)、RapidFuzz（1 組ずつ）283 (1.3 倍遅い)、rapidfuzz-js 482 (1.3 倍速い)、rapid-fuzzy 515 (1.4 倍速い)、string-metrics-wasm 528 (1.5 倍速い) |
| Ratio、127 文字 | **422** | RapidFuzz（まとめて計算）207 (2.1 倍遅い)、RapidFuzz（1 組ずつ）323 (1.4 倍遅い)、rapid-fuzzy 638 (1.5 倍速い)、string-metrics-wasm 655 (1.5 倍速い)、rapidfuzz-js 703 (1.6 倍速い) |
| Ratio、191 文字 | **784** | RapidFuzz（まとめて計算）325 (2.5 倍遅い)、RapidFuzz（1 組ずつ）443 (1.8 倍遅い)、rapid-fuzzy 947 (1.2 倍速い)、string-metrics-wasm 1,100 (1.4 倍速い)、rapidfuzz-js 1,381 (1.7 倍速い) |
| Ratio、255 文字 | **1,091** | RapidFuzz（まとめて計算）468 (2.4 倍遅い)、RapidFuzz（1 組ずつ）598 (1.9 倍遅い)、rapid-fuzzy 1,303 (1.1 倍速い)、string-metrics-wasm 1,571 (1.4 倍速い)、rapidfuzz-js 2,073 (1.8 倍速い) |
| Ratio、383 文字 | **1,959** | RapidFuzz（まとめて計算）788 (2.5 倍遅い)、RapidFuzz（1 組ずつ）926 (2.2 倍遅い)、rapid-fuzzy 2,058 (ほぼ同じ)、string-metrics-wasm 2,642 (1.3 倍速い)、rapidfuzz-js 4,368 (2.2 倍速い) |
| Ratio、511 文字 | **3,160** | RapidFuzz（まとめて計算）1,212 (2.7 倍遅い)、RapidFuzz（1 組ずつ）1,330 (2.4 倍遅い)、rapid-fuzzy 3,542 (1.1 倍速い)、string-metrics-wasm 4,102 (1.2 倍速い)、rapidfuzz-js 7,228 (2.2 倍速い) |
| Partial ratio、1 文字 | **20.9** | string-metrics-wasm 56.1 (2.6 倍速い)、rapid-fuzzy 94.1 (4.5 倍速い)、RapidFuzz（まとめて計算）105 (5.0 倍速い)、RapidFuzz（1 組ずつ）209 (10 倍速い)、rapidfuzz-js 556 (26 倍速い) |
| Partial ratio、3 文字 | **35.6** | string-metrics-wasm 89.0\* (2.4 倍速い)、RapidFuzz（まとめて計算）118 (3.3 倍速い)、rapid-fuzzy 140\* (3.9 倍速い)、RapidFuzz（1 組ずつ）219 (6.1 倍速い)、rapidfuzz-js 595 (16 倍速い) |
| Partial ratio、7 文字 | **79.9** | string-metrics-wasm 107\* (1.3 倍速い)、RapidFuzz（まとめて計算）152 (1.9 倍速い)、rapid-fuzzy 218\* (2.7 倍速い)、RapidFuzz（1 組ずつ）271 (3.3 倍速い)、rapidfuzz-js 662 (8.2 倍速い) |
| Partial ratio、15 文字 | **207** | string-metrics-wasm 132\* (1.6 倍遅い)、RapidFuzz（まとめて計算）251 (1.2 倍速い)、rapid-fuzzy 285\* (1.3 倍速い)、RapidFuzz（1 組ずつ）363 (1.7 倍速い)、rapidfuzz-js 902 (4.3 倍速い) |
| Partial ratio、31 文字 | **304** | string-metrics-wasm 187\* (1.7 倍遅い)、rapid-fuzzy 413\* (1.3 倍速い)、RapidFuzz（まとめて計算）643 (2.1 倍速い)、RapidFuzz（1 組ずつ）754 (2.4 倍速い)、rapidfuzz-js 2,039 (6.7 倍速い) |
| Partial ratio、63 文字 | **1,246** | string-metrics-wasm 320\* (3.9 倍遅い)、rapid-fuzzy 781\* (1.6 倍遅い)、RapidFuzz（まとめて計算）1,939 (1.5 倍速い)、RapidFuzz（1 組ずつ）1,978 (1.5 倍速い)、rapidfuzz-js 10,985 (8.8 倍速い) |
| Partial ratio、95 文字 | **1,860** | string-metrics-wasm 539\* (3.5 倍遅い)、rapid-fuzzy 1,718\* (ほぼ同じ)、RapidFuzz（まとめて計算）3,162 (1.6 倍速い)、RapidFuzz（1 組ずつ）3,256 (1.7 倍速い)、rapidfuzz-js 30,491 (16 倍速い) |
| Partial ratio、127 文字 | **2,730** | string-metrics-wasm 673\* (4.1 倍遅い)、rapid-fuzzy 2,846\* (ほぼ同じ)、RapidFuzz（まとめて計算）4,491 (1.6 倍速い)、RapidFuzz（1 組ずつ）4,612 (1.6 倍速い)、rapidfuzz-js 68,859 (25 倍速い) |
| Partial ratio、191 文字 | **4,137** | string-metrics-wasm 1,092\* (3.8 倍遅い)、rapid-fuzzy 4,055\* (ほぼ同じ)、RapidFuzz（まとめて計算）7,703 (1.8 倍速い)、RapidFuzz（1 組ずつ）8,079 (1.9 倍速い)、rapidfuzz-js 349,580 (84 倍速い) |
| Partial ratio、255 文字 | **6,189** | string-metrics-wasm 1,621\* (3.9 倍遅い)、rapid-fuzzy 12,076\* (1.9 倍速い)、RapidFuzz（まとめて計算）12,273 (1.9 倍速い)、RapidFuzz（1 組ずつ）12,491 (2.0 倍速い)、rapidfuzz-js 851,880 (137 倍速い) |
| Partial ratio、383 文字 | **11,175** | string-metrics-wasm 2,745\* (4.1 倍遅い)、rapid-fuzzy 13,046\* (1.1 倍速い)、RapidFuzz（まとめて計算）23,917 (2.1 倍速い)、RapidFuzz（1 組ずつ）24,547 (2.1 倍速い)、rapidfuzz-js 2,942,500 (263 倍速い) |
| Partial ratio、511 文字 | **16,604** | string-metrics-wasm 4,196\* (4.0 倍遅い)、rapid-fuzzy 20,599\* (1.2 倍速い)、RapidFuzz（まとめて計算）40,419 (2.4 倍速い)、RapidFuzz（1 組ずつ）41,435 (2.4 倍速い)、rapidfuzz-js 6,860,000 (413 倍速い) |
| Token sort ratio、1 文字 | **38.7** | RapidFuzz（まとめて計算）59.2 (1.5 倍速い)、rapidfuzz-js 101 (2.6 倍速い)、rapid-fuzzy 117 (3.0 倍速い)、string-metrics-wasm 140 (3.6 倍速い)、RapidFuzz（1 組ずつ）162 (4.1 倍速い) |
| Token sort ratio、3 文字 | **58.8** | RapidFuzz（まとめて計算）102 (1.7 倍速い)、rapid-fuzzy 146\* (2.4 倍速い)、rapidfuzz-js 147 (2.4 倍速い)、string-metrics-wasm 183 (3.1 倍速い)、RapidFuzz（1 組ずつ）209 (3.5 倍速い) |
| Token sort ratio、7 文字 | **85.9** | RapidFuzz（まとめて計算）118 (1.3 倍速い)、rapidfuzz-js 190 (2.2 倍速い)、RapidFuzz（1 組ずつ）223 (2.5 倍速い)、string-metrics-wasm 224 (2.6 倍速い)、rapid-fuzzy 226\* (2.6 倍速い) |
| Token sort ratio、15 文字 | **153** | RapidFuzz（まとめて計算）177 (1.1 倍速い)、RapidFuzz（1 組ずつ）290 (1.8 倍速い)、rapid-fuzzy 296\* (1.9 倍速い)、rapidfuzz-js 368 (2.4 倍速い)、string-metrics-wasm 383 (2.5 倍速い) |
| Token sort ratio、31 文字 | **236** | RapidFuzz（まとめて計算）221 (ほぼ同じ)、RapidFuzz（1 組ずつ）328 (1.3 倍速い)、rapid-fuzzy 411\* (1.7 倍速い)、string-metrics-wasm 502 (2.1 倍速い)、rapidfuzz-js 548 (2.3 倍速い) |
| Token sort ratio、63 文字 | **521** | RapidFuzz（まとめて計算）334 (1.6 倍遅い)、RapidFuzz（1 組ずつ）451 (1.2 倍遅い)、rapid-fuzzy 712\* (1.3 倍速い)、string-metrics-wasm 859 (1.6 倍速い)、rapidfuzz-js 1,409 (2.7 倍速い) |
| Token sort ratio、95 文字 | **702** | RapidFuzz（まとめて計算）457 (1.6 倍遅い)、RapidFuzz（1 組ずつ）552 (1.3 倍遅い)、string-metrics-wasm 1,092 (1.5 倍速い)、rapid-fuzzy 1,289\* (1.8 倍速い)、rapidfuzz-js 1,907 (2.7 倍速い) |
| Token sort ratio、127 文字 | **1,160** | RapidFuzz（まとめて計算）725 (1.7 倍遅い)、RapidFuzz（1 組ずつ）871 (1.4 倍遅い)、string-metrics-wasm 1,840 (1.5 倍速い)、rapid-fuzzy 1,925\* (1.6 倍速い)、rapidfuzz-js 2,613 (2.2 倍速い) |
| Token sort ratio、191 文字 | **1,631** | RapidFuzz（まとめて計算）1,008 (1.7 倍遅い)、RapidFuzz（1 組ずつ）1,130 (1.5 倍遅い)、string-metrics-wasm 2,566 (1.5 倍速い)、rapid-fuzzy 3,018\* (1.8 倍速い)、rapidfuzz-js 4,451 (2.7 倍速い) |
| Token sort ratio、255 文字 | **2,222** | RapidFuzz（まとめて計算）1,417 (1.6 倍遅い)、RapidFuzz（1 組ずつ）1,535 (1.5 倍遅い)、string-metrics-wasm 3,839 (1.7 倍速い)、rapid-fuzzy 4,660\* (2.0 倍速い)、rapidfuzz-js 6,043 (2.7 倍速い) |
| Token sort ratio、383 文字 | **3,712** | RapidFuzz（まとめて計算）2,460 (1.6 倍遅い)、RapidFuzz（1 組ずつ）2,614 (1.5 倍遅い)、string-metrics-wasm 6,716 (1.8 倍速い)、rapid-fuzzy 8,230\* (2.2 倍速い)、rapidfuzz-js 10,817 (2.9 倍速い) |
| Token sort ratio、511 文字 | **5,482** | RapidFuzz（まとめて計算）3,565 (1.6 倍遅い)、RapidFuzz（1 組ずつ）3,698 (1.5 倍遅い)、string-metrics-wasm 9,315 (1.6 倍速い)、rapid-fuzzy 13,141\* (2.3 倍速い)、rapidfuzz-js 15,671 (2.8 倍速い) |
| Token set ratio、1 文字 | **33.9** | RapidFuzz（まとめて計算）21.8 (1.6 倍遅い)、string-metrics-wasm 41.6\* (1.2 倍速い)、rapid-fuzzy 80.4\* (2.3 倍速い)、RapidFuzz（1 組ずつ）128 (3.7 倍速い)、rapidfuzz-js 141 (4.1 倍速い) |
| Token set ratio、3 文字 | **77.3** | RapidFuzz（まとめて計算）159 (2.0 倍速い)、RapidFuzz（1 組ずつ）263 (3.4 倍速い)、rapid-fuzzy 267\* (3.4 倍速い)、rapidfuzz-js 289 (3.7 倍速い)、string-metrics-wasm 305\* (3.9 倍速い) |
| Token set ratio、7 文字 | **142** | RapidFuzz（まとめて計算）208 (1.4 倍速い)、RapidFuzz（1 組ずつ）315 (2.2 倍速い)、rapid-fuzzy 418\* (2.9 倍速い)、rapidfuzz-js 441 (3.1 倍速い)、string-metrics-wasm 470\* (3.3 倍速い) |
| Token set ratio、15 文字 | **194** | RapidFuzz（まとめて計算）241 (1.2 倍速い)、RapidFuzz（1 組ずつ）360 (1.8 倍速い)、rapid-fuzzy 475\* (2.4 倍速い)、rapidfuzz-js 591 (3.0 倍速い)、string-metrics-wasm 613\* (3.1 倍速い) |
| Token set ratio、31 文字 | **392** | RapidFuzz（まとめて計算）372 (ほぼ同じ)、RapidFuzz（1 組ずつ）485 (1.2 倍速い)、rapid-fuzzy 870\* (2.2 倍速い)、string-metrics-wasm 1,012\* (2.5 倍速い)、rapidfuzz-js 1,161 (2.9 倍速い) |
| Token set ratio、63 文字 | **640** | RapidFuzz（まとめて計算）413 (1.6 倍遅い)、RapidFuzz（1 組ずつ）537 (1.2 倍遅い)、string-metrics-wasm 1,149\* (1.7 倍速い)、rapid-fuzzy 1,225\* (1.9 倍速い)、rapidfuzz-js 1,960 (3.0 倍速い) |
| Token set ratio、95 文字 | **1,072** | RapidFuzz（まとめて計算）668 (1.7 倍遅い)、RapidFuzz（1 組ずつ）807 (1.4 倍遅い)、string-metrics-wasm 1,835\* (1.7 倍速い)、rapid-fuzzy 2,290\* (2.1 倍速い)、rapidfuzz-js 3,138 (2.9 倍速い) |
| Token set ratio、127 文字 | **1,267** | RapidFuzz（まとめて計算）762 (1.7 倍遅い)、RapidFuzz（1 組ずつ）863 (1.5 倍遅い)、string-metrics-wasm 2,064\* (1.6 倍速い)、rapid-fuzzy 2,668\* (2.1 倍速い)、rapidfuzz-js 3,867 (3.0 倍速い) |
| Token set ratio、191 文字 | **1,927** | RapidFuzz（まとめて計算）1,153 (1.7 倍遅い)、RapidFuzz（1 組ずつ）1,294 (1.5 倍遅い)、string-metrics-wasm 3,422\* (1.7 倍速い)、rapid-fuzzy 4,486\* (2.3 倍速い)、rapidfuzz-js 6,740 (3.4 倍速い) |
| Token set ratio、255 文字 | **2,798** | RapidFuzz（まとめて計算）1,829 (1.6 倍遅い)、RapidFuzz（1 組ずつ）1,970 (1.5 倍遅い)、string-metrics-wasm 5,714\* (2.0 倍速い)、rapid-fuzzy 6,900\* (2.4 倍速い)、rapidfuzz-js 9,951 (3.5 倍速い) |
| Token set ratio、383 文字 | **4,404** | RapidFuzz（まとめて計算）2,760 (1.6 倍遅い)、RapidFuzz（1 組ずつ）2,889 (1.6 倍遅い)、string-metrics-wasm 7,894\* (1.7 倍速い)、rapid-fuzzy 11,483\* (2.6 倍速い)、rapidfuzz-js 15,539 (3.5 倍速い) |
| Token set ratio、511 文字 | **6,457** | RapidFuzz（まとめて計算）3,959 (1.7 倍遅い)、RapidFuzz（1 組ずつ）4,064 (1.6 倍遅い)、string-metrics-wasm 11,196\* (1.7 倍速い)、rapid-fuzzy 16,696\* (2.5 倍速い)、rapidfuzz-js 21,595 (3.3 倍速い) |
| Partial token sort ratio、1 文字 | **44.2** | RapidFuzz（まとめて計算）145 (3.2 倍速い)、RapidFuzz（1 組ずつ）250 (5.6 倍速い)、rapidfuzz-js 580 (13 倍速い) |
| Partial token sort ratio、3 文字 | **65.4** | RapidFuzz（まとめて計算）168 (2.5 倍速い)、RapidFuzz（1 組ずつ）273 (4.1 倍速い)、rapidfuzz-js 630 (9.6 倍速い) |
| Partial token sort ratio、7 文字 | **129** | RapidFuzz（まとめて計算）233 (1.8 倍速い)、RapidFuzz（1 組ずつ）339 (2.6 倍速い)、rapidfuzz-js 813 (6.3 倍速い) |
| Partial token sort ratio、15 文字 | **192** | RapidFuzz（まとめて計算）269 (1.4 倍速い)、RapidFuzz（1 組ずつ）372 (1.9 倍速い)、rapidfuzz-js 768 (4.0 倍速い) |
| Partial token sort ratio、31 文字 | **383** | RapidFuzz（まとめて計算）788 (2.0 倍速い)、RapidFuzz（1 組ずつ）871 (2.2 倍速い)、rapidfuzz-js 2,330 (6.0 倍速い) |
| Partial token sort ratio、63 文字 | **1,384** | RapidFuzz（まとめて計算）1,823 (1.3 倍速い)、RapidFuzz（1 組ずつ）1,952 (1.4 倍速い)、rapidfuzz-js 10,528 (7.6 倍速い) |
| Partial token sort ratio、95 文字 | **2,102** | RapidFuzz（まとめて計算）2,877 (1.3 倍速い)、RapidFuzz（1 組ずつ）3,017 (1.4 倍速い)、rapidfuzz-js 30,644 (14 倍速い) |
| Partial token sort ratio、127 文字 | **2,848** | RapidFuzz（まとめて計算）3,402 (1.1 倍速い)、RapidFuzz（1 組ずつ）3,540 (1.2 倍速い)、rapidfuzz-js 54,159 (19 倍速い) |
| Partial token sort ratio、191 文字 | **4,171** | RapidFuzz（まとめて計算）5,948 (1.4 倍速い)、RapidFuzz（1 組ずつ）6,216 (1.4 倍速い)、rapidfuzz-js 237,330 (56 倍速い) |
| Partial token sort ratio、255 文字 | **6,419** | RapidFuzz（まとめて計算）9,117 (1.4 倍速い)、RapidFuzz（1 組ずつ）9,355 (1.4 倍速い)、rapidfuzz-js 592,950 (92 倍速い) |
| Partial token sort ratio、383 文字 | **11,254** | RapidFuzz（まとめて計算）18,254 (1.6 倍速い)、RapidFuzz（1 組ずつ）18,435 (1.6 倍速い)、rapidfuzz-js 1,968,100 (174 倍速い) |
| Partial token sort ratio、511 文字 | **17,128** | RapidFuzz（まとめて計算）29,206 (1.7 倍速い)、RapidFuzz（1 組ずつ）29,431 (1.7 倍速い)、rapidfuzz-js 4,592,100 (268 倍速い) |
| Partial token set ratio、1 文字 | **64.1** | RapidFuzz（まとめて計算）182 (2.8 倍速い)、RapidFuzz（1 組ずつ）299 (4.6 倍速い)、rapidfuzz-js 764 (11 倍速い) |
| Partial token set ratio、3 文字 | **93.1** | RapidFuzz（まとめて計算）208 (2.2 倍速い)、RapidFuzz（1 組ずつ）327 (3.5 倍速い)、rapidfuzz-js 851 (9.1 倍速い) |
| Partial token set ratio、7 文字 | **143** | RapidFuzz（まとめて計算）256 (1.7 倍速い)、RapidFuzz（1 組ずつ）358 (2.5 倍速い)、rapidfuzz-js 993 (6.9 倍速い) |
| Partial token set ratio、15 文字 | **273** | RapidFuzz（まとめて計算）416 (1.5 倍速い)、RapidFuzz（1 組ずつ）531 (1.9 倍速い)、rapidfuzz-js 1,472 (5.3 倍速い) |
| Partial token set ratio、31 文字 | **496** | RapidFuzz（まとめて計算）890 (1.7 倍速い)、RapidFuzz（1 組ずつ）976 (1.9 倍速い)、rapidfuzz-js 2,889 (5.8 倍速い) |
| Partial token set ratio、63 文字 | **1,443** | RapidFuzz（まとめて計算）1,552 (ほぼ同じ)、RapidFuzz（1 組ずつ）1,665 (1.1 倍速い)、rapidfuzz-js 8,563 (5.9 倍速い) |
| Partial token set ratio、95 文字 | **2,238** | RapidFuzz（まとめて計算）2,535 (1.1 倍速い)、RapidFuzz（1 組ずつ）2,630 (1.1 倍速い)、rapidfuzz-js 26,439 (11 倍速い) |
| Partial token set ratio、127 文字 | **3,294** | RapidFuzz（まとめて計算）3,507 (ほぼ同じ)、RapidFuzz（1 組ずつ）3,719 (1.1 倍速い)、rapidfuzz-js 57,034 (17 倍速い) |
| Partial token set ratio、191 文字 | **4,872** | RapidFuzz（まとめて計算）5,853 (1.2 倍速い)、RapidFuzz（1 組ずつ）6,076 (1.2 倍速い)、rapidfuzz-js 252,570 (51 倍速い) |
| Partial token set ratio、255 文字 | **7,634** | RapidFuzz（まとめて計算）9,804 (1.2 倍速い)、RapidFuzz（1 組ずつ）10,021 (1.3 倍速い)、rapidfuzz-js 629,910 (82 倍速い) |
| Partial token set ratio、383 文字 | **11,856** | RapidFuzz（まとめて計算）16,600 (1.4 倍速い)、RapidFuzz（1 組ずつ）17,183 (1.4 倍速い)、rapidfuzz-js 1,816,500 (153 倍速い) |
| Partial token set ratio、511 文字 | **18,770** | RapidFuzz（まとめて計算）28,617 (1.5 倍速い)、RapidFuzz（1 組ずつ）30,876 (1.6 倍速い)、rapidfuzz-js 4,419,600 (235 倍速い) |
| Weighted ratio、1 文字 | **19.8** | rapidfuzz-js 51.5 (2.5 倍速い)、RapidFuzz（まとめて計算）143 (7.2 倍速い)、RapidFuzz（1 組ずつ）244 (12 倍速い)、rapid-fuzzy 330\* (16 倍速い) |
| Weighted ratio、3 文字 | **43.8** | rapidfuzz-js 125 (2.8 倍速い)、RapidFuzz（まとめて計算）265 (6.0 倍速い)、RapidFuzz（1 組ずつ）363 (8.2 倍速い)、rapid-fuzzy 459\* (10 倍速い) |
| Weighted ratio、7 文字 | **140** | RapidFuzz（まとめて計算）315 (2.2 倍速い)、RapidFuzz（1 組ずつ）421 (3.0 倍速い)、rapidfuzz-js 532 (3.8 倍速い)、rapid-fuzzy 820\* (5.8 倍速い) |
| Weighted ratio、15 文字 | **215** | RapidFuzz（まとめて計算）384 (1.7 倍速い)、RapidFuzz（1 組ずつ）495 (2.3 倍速い)、rapidfuzz-js 940 (4.3 倍速い)、rapid-fuzzy 980\* (4.5 倍速い) |
| Weighted ratio、31 文字 | **355** | RapidFuzz（まとめて計算）502 (1.4 倍速い)、RapidFuzz（1 組ずつ）597 (1.6 倍速い)、rapidfuzz-js 1,538 (4.3 倍速い)、rapid-fuzzy 1,648\* (4.6 倍速い) |
| Weighted ratio、63 文字 | **795** | RapidFuzz（まとめて計算）734 (ほぼ同じ)、RapidFuzz（1 組ずつ）848 (ほぼ同じ)、rapid-fuzzy 3,047\* (3.8 倍速い)、rapidfuzz-js 3,425 (4.3 倍速い) |
| Weighted ratio、95 文字 | **1,160** | RapidFuzz（まとめて計算）1,121 (ほぼ同じ)、RapidFuzz（1 組ずつ）1,247 (ほぼ同じ)、rapidfuzz-js 5,716 (4.9 倍速い)、rapid-fuzzy 6,658\* (5.7 倍速い) |
| Weighted ratio、127 文字 | **1,472** | RapidFuzz（まとめて計算）1,374 (ほぼ同じ)、RapidFuzz（1 組ずつ）1,502 (ほぼ同じ)、rapidfuzz-js 7,420 (5.0 倍速い)、rapid-fuzzy 8,571\* (5.8 倍速い) |
| Weighted ratio、191 文字 | **2,567** | RapidFuzz（まとめて計算）2,092 (1.3 倍遅い)、RapidFuzz（1 組ずつ）2,241 (1.2 倍遅い)、rapidfuzz-js 13,360 (5.2 倍速い)、rapid-fuzzy 14,673\* (5.7 倍速い) |
| Weighted ratio、255 文字 | **3,366** | RapidFuzz（まとめて計算）2,626 (1.3 倍遅い)、RapidFuzz（1 組ずつ）2,827 (1.2 倍遅い)、rapidfuzz-js 16,393 (4.8 倍速い)、rapid-fuzzy 22,320\* (6.6 倍速い) |
| Weighted ratio、383 文字 | **6,140** | RapidFuzz（まとめて計算）4,560 (1.4 倍遅い)、RapidFuzz（1 組ずつ）4,837 (1.3 倍遅い)、rapidfuzz-js 30,004 (4.8 倍速い)、rapid-fuzzy 40,098\* (6.5 倍速い) |
| Weighted ratio、511 文字 | **9,351** | RapidFuzz（まとめて計算）6,653 (1.5 倍遅い)、RapidFuzz（1 組ずつ）7,157 (1.4 倍遅い)、rapidfuzz-js 43,720 (4.6 倍速い)、rapid-fuzzy 69,990\* (7.4 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：rapid-fuzzy（84 件中 46 件）、string-metrics-wasm（84 件中 23 件）。

[RapidFuzz](https://github.com/rapidfuzz/RapidFuzz/blob/main/bench/benchmark_fuzz.py) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：長さは 256 種類のうち 12 種類、相手は 1,000 個ではなく 200 個。

テストで使う文字列は 81〜200 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-rapidfuzz-ratios -->

![グラフ：スコアの関数ごとの時間を、三つの長さの文字列について、ライブラリごとに示したもの。](../../images/their-benchmark-rapidfuzz-ratios.ja.svg)

## string-metrics-wasm

[このベンチマーク](https://github.com/3leaps/string-metrics-wasm)では、`kitten` と `sitting` のようなよく知られた組を、計算方法ごとに一組ずつ計算します。

<!-- bench:their-benchmark-string-metrics-wasm -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | Ratio | Indel（追加と削除だけ） | 最長共通部分列 | Partial ratio |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **24.5** | **20.9** | **19.4** | **9.72** |
| distance-wasm | Rust, WebAssembly | – | – | 68.8 · 3.5 倍速い | – |
| RapidFuzz（まとめて計算） | C++, Python | 65.4 · 2.6 倍速い | 57.5 · 2.7 倍速い | 56.5 · 2.9 倍速い | 92.3 · 9.5 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 80.2 · 3.2 倍速い | 76.5 · 3.6 倍速い | 74.9 · 3.8 倍速い | 51.2 · 5.2 倍速い |
| rapidfuzz-js | TypeScript | 56.0 · 2.2 倍速い | 51.6 · 2.4 倍速い | 52.2 · 2.6 倍速い | 288 · 29 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 166 · 6.7 倍速い | 79.6 · 3.8 倍速い | 78.6 · 4.0 倍速い | 201 · 20 倍速い |
| rapid-fuzzy | Rust, native | 113 · 4.5 倍速い | 103 · 4.9 倍速い | – | 275 · 28 倍速い |

| ライブラリ | 言語 | Token sort ratio | Token set ratio | レーベンシュタイン距離 | ジャロ・ウィンクラー |
| --- | --- | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **126** | **158** | **16.5** | **25.6** |
| fastest-levenshtein | TypeScript | – | – | 18.2 · ほぼ同じ | – |
| levenjs | JavaScript | – | – | 19.7 · 1.1 倍速い | – |
| RapidFuzz（まとめて計算） | C++, Python | 140 · 1.1 倍速い | 186 · 1.1 倍速い | 55.1 · 3.3 倍速い | 59.9 · 2.3 倍速い |
| talisman | JavaScript | – | – | 36.5 · 2.2 倍速い | 46.7 · 1.8 倍速い |
| js-levenshtein | JavaScript | – | – | 34.2 · 2.0 倍速い | – |
| distance-wasm | Rust, WebAssembly | – | – | 35.2 · 2.1 倍速い | 56.9 · 2.2 倍速い |
| rapid-fuzzy | Rust, native | 188 · 1.4 倍速い | 268 · 1.6 倍速い | 110 · 6.6 倍速い | 103 · 4.0 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 241 · 1.9 倍速い | 294 · 1.8 倍速い | 81.0 · 4.9 倍速い | 163 · 6.3 倍速い |
| rapidfuzz-js | TypeScript | 309 · 2.4 倍速い | 462 · 2.9 倍速い | 43.0 · 2.5 倍速い | 190 · 7.4 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 366 · 2.9 倍速い | 839 · 5.3 倍速い | 79.2 · 4.7 倍速い | 84.6 · 3.3 倍速い |
| leven | JavaScript | – | – | 66.2 · 4.0 倍速い | – |
| ukkonen | JavaScript | – | – | 106 · 6.4 倍速い | – |

[string-metrics-wasm](https://github.com/3leaps/string-metrics-wasm) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 1 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-string-metrics-wasm -->

![グラフ：一組を比べる時間を計算方法ごとにまとめ、ライブラリごとに示したもの。](../../images/their-benchmark-string-metrics-wasm.ja.svg)

**このベンチマークではわからないこと。** とても短い文字列以外での速さです。短い文字列では、WebAssembly のライブラリは、文字列を渡すことに時間のほとんどを使います。

## distance-wasm

[このベンチマーク](https://github.com/DemoMacro/nlptools)では、短い、中くらい、長い文字列を、11 の計算方法で比べます。そのうちいくつかは、このライブラリでは [`/extra`](extra-measures.md) にあります。

<!-- bench:their-benchmark-distance-wasm -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。

| 内容 | ludishtein | ほかのライブラリ（かっこ内は ludishtein と比べた速さ） |
| --- | ---: | --- |
| レーベンシュタイン距離、短い文字列 | **14.5** | levenjs 15.2 (ほぼ同じ)、fastest-levenshtein 17.7 (1.2 倍速い)、js-levenshtein 18.8 (1.2 倍速い)、talisman 21.3 (1.4 倍速い)、rapidfuzz-js 33.7 (2.3 倍速い)、distance-wasm 39.1 (2.7 倍速い)、leven 45.5 (3.1 倍速い)、string-metrics-wasm 64.8 (4.4 倍速い)、RapidFuzz（1 組ずつ）64.9 (4.4 倍速い)、ukkonen 74.4 (5.1 倍速い)、rapid-fuzzy 87.1 (6.0 倍速い) |
| レーベンシュタイン距離、中くらいの文字列 | **65.8** | RapidFuzz（1 組ずつ）88.8 (1.3 倍速い)、rapidfuzz-js 93.9 (1.4 倍速い)、levenjs 109 (1.6 倍速い)、rapid-fuzzy 147 (2.2 倍速い)、string-metrics-wasm 169 (2.5 倍速い)、distance-wasm 195 (2.9 倍速い)、fastest-levenshtein 243 (3.6 倍速い)、js-levenshtein 252 (3.8 倍速い)、talisman 370 (5.6 倍速い)、leven 421 (6.3 倍速い)、ukkonen 590 (8.9 倍速い) |
| レーベンシュタイン距離、長い文字列 | **1,176** | RapidFuzz（1 組ずつ）1,297 (1.1 倍速い)、rapid-fuzzy 1,798 (1.5 倍速い)、rapidfuzz-js 2,196 (1.8 倍速い)、string-metrics-wasm 2,223 (1.8 倍速い)、levenjs 3,074 (2.6 倍速い)、fastest-levenshtein 4,965 (4.2 倍速い)、distance-wasm 5,532 (4.7 倍速い)、js-levenshtein 18,013 (15 倍速い)、talisman 31,808 (27 倍速い)、leven 32,233 (27 倍速い)、ukkonen 36,765 (31 倍速い) |
| 最長共通部分列、短い文字列 | **16.0** | rapidfuzz-js 38.7 (2.4 倍速い)、distance-wasm 55.0 (3.4 倍速い)、RapidFuzz（1 組ずつ）64.0 (3.9 倍速い)、string-metrics-wasm 64.7 (4.0 倍速い) |
| 最長共通部分列、中くらいの文字列 | **58.1** | RapidFuzz（1 組ずつ）60.8 (ほぼ同じ)、rapidfuzz-js 89.7 (1.5 倍速い)、string-metrics-wasm 143 (2.4 倍速い)、distance-wasm 1,131 (19 倍速い) |
| 最長共通部分列、長い文字列 | **786** | RapidFuzz（1 組ずつ）339 (2.4 倍遅い)、string-metrics-wasm 1,180 (1.5 倍速い)、rapidfuzz-js 1,586 (2.0 倍速い)、distance-wasm 44,077 (56 倍速い) |
| ジャカード係数（1 文字）、短い文字列 | **22.1** | distance-wasm 106 (4.7 倍速い) |
| ジャカード係数（1 文字）、中くらいの文字列 | **108** | distance-wasm 187 (1.7 倍速い) |
| ジャカード係数（1 文字）、長い文字列 | **279** | distance-wasm 636 (2.2 倍速い) |
| コサイン類似度（1 文字）、短い文字列 | **32.1** | distance-wasm 115 (3.5 倍速い)、rapidfuzz-js 260 (8.1 倍速い) |
| コサイン類似度（1 文字）、中くらいの文字列 | **129** | distance-wasm 191\* (1.4 倍速い)、rapidfuzz-js 1,449 (11 倍速い) |
| コサイン類似度（1 文字）、長い文字列 | **386** | distance-wasm 661\* (1.7 倍速い)、rapidfuzz-js 6,952 (17 倍速い) |
| ダイス係数（1 文字）、短い文字列 | **21.6** | distance-wasm 76.3 (3.5 倍速い)、rapidfuzz-js 263 (12 倍速い) |
| ダイス係数（1 文字）、中くらいの文字列 | **108** | distance-wasm 154 (1.4 倍速い)、rapidfuzz-js 1,463 (13 倍速い) |
| ダイス係数（1 文字）、長い文字列 | **288** | distance-wasm 597 (2.0 倍速い)、rapidfuzz-js 6,879 (23 倍速い) |
| ジャカード係数（2 文字の組）、短い文字列 | **30.0** | distance-wasm 241 (8.0 倍速い) |
| ジャカード係数（2 文字の組）、中くらいの文字列 | **132** | distance-wasm 2,485 (18 倍速い) |
| ジャカード係数（2 文字の組）、長い文字列 | **563** | distance-wasm 13,631 (24 倍速い) |
| コサイン類似度（2 文字の組）、短い文字列 | **33.4** | rapidfuzz-js 202 (6.0 倍速い)、distance-wasm 243 (7.2 倍速い) |
| コサイン類似度（2 文字の組）、中くらいの文字列 | **173** | rapidfuzz-js 1,395 (8.0 倍速い)、distance-wasm 2,487\* (14 倍速い) |
| コサイン類似度（2 文字の組）、長い文字列 | **832** | rapidfuzz-js 6,989 (8.4 倍速い)、distance-wasm 13,370\* (16 倍速い) |
| ダメラウ・レーベンシュタイン距離、短い文字列 | **20.9** | RapidFuzz（1 組ずつ）64.7 (3.0 倍速い)、rapidfuzz-js 68.1 (3.2 倍速い)、distance-wasm 83.9 (4.0 倍速い)、string-metrics-wasm 101 (4.8 倍速い)、rapid-fuzzy 124 (5.9 倍速い)、fastest-damerau-levenshtein 248 (11 倍速い) |
| ダメラウ・レーベンシュタイン距離、中くらいの文字列 | **125** | fastest-damerau-levenshtein 385 (3.0 倍速い)、string-metrics-wasm 819 (6.5 倍速い)、RapidFuzz（1 組ずつ）830 (6.6 倍速い)、rapidfuzz-js 851 (6.8 倍速い)、rapid-fuzzy 927 (7.4 倍速い)、distance-wasm 2,288 (18 倍速い) |
| ダメラウ・レーベンシュタイン距離、長い文字列 | **3,777** | fastest-damerau-levenshtein 7,771 (2.0 倍速い)、string-metrics-wasm 67,012 (17 倍速い)、rapid-fuzzy 67,308 (17 倍速い)、RapidFuzz（1 組ずつ）78,244 (20 倍速い)、rapidfuzz-js 80,672 (21 倍速い)、distance-wasm 92,705 (24 倍速い) |
| Sift4、短い文字列 | **21.8** | talisman 28.0 (1.2 倍速い)、distance-wasm 34.5 (1.5 倍速い) |
| Sift4、中くらいの文字列 | **110** | distance-wasm 107 (ほぼ同じ)、talisman 132 (1.1 倍速い) |
| Sift4、長い文字列 | **315** | distance-wasm 664 (2.1 倍速い)、talisman 1,996 (6.3 倍速い) |
| スミス・ウォーターマン、短い文字列 | **22.2** | distance-wasm 64.2 (2.8 倍速い)、talisman 106 (4.7 倍速い)、RapidFuzz（1 組ずつ）174 (7.8 倍速い) |
| スミス・ウォーターマン、中くらいの文字列 | **171** | RapidFuzz（1 組ずつ）1,291 (7.5 倍速い)、distance-wasm 2,543 (14 倍速い)、talisman 7,477 (43 倍速い) |
| スミス・ウォーターマン、長い文字列 | **6,158** | RapidFuzz（1 組ずつ）58,052 (9.4 倍速い)、distance-wasm 70,433 (11 倍速い)、talisman 299,090 (48 倍速い) |
| ラトクリフ・オーバーシェルプ、短い文字列 | **33.5** | distance-wasm 78.0 (2.3 倍速い)、talisman 1,459 (43 倍速い) |
| ラトクリフ・オーバーシェルプ、中くらいの文字列 | **208** | distance-wasm 1,466 (7.0 倍速い)、talisman 12,323\* (59 倍速い) |
| ラトクリフ・オーバーシェルプ、長い文字列 | **5,504** | distance-wasm 65,069 (11 倍速い)、talisman 147,110\* (26 倍速い) |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（33 件中 4 件）、talisman（33 件中 2 件）。

[distance-wasm](https://github.com/DemoMacro/nlptools) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。

テストで使う文字列は 2〜5 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-distance-wasm -->

![グラフ：短い、中くらい、長い文字列にかかる時間を、計算方法ごとに、ライブラリごとに示したもの。](../../images/their-benchmark-distance-wasm.ja.svg)

## fastest-damerau-levenshtein

[このベンチマーク](https://github.com/nadalaba/fastest-damerau-levenshtein)では、ラテン文字、アラビア文字、チベット文字から取った 9 種類の文字で、ランダムな文字列を作って比べます。`damerauDistance` と同じように、入れ替えを 1 回と数えます。

<!-- bench:their-benchmark-fastest-damerau-levenshtein -->

1 組にかかる時間（ナノ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 4 文字 | 16 文字 | 64 文字 | 256 文字 | 1,024 文字 | 4,096 文字 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **26.8** | **92.7** | **675** | **7,720** | **113,840** | **1,786,200** |
| fastest-damerau-levenshtein | TypeScript | 288 · 10 倍速い | 428 · 4.6 倍速い | 3,886 · 5.7 倍速い | 29,929 · 3.8 倍速い | 355,390 · 3.1 倍速い | 5,140,400 · 2.8 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 112 · 4.2 倍速い | 1,362 · 14 倍速い | 14,263 · 21 倍速い | 172,460 · 22 倍速い | 2,573,900 · 22 倍速い | 40,607,000 · 22 倍速い |
| RapidFuzz（まとめて計算） | C++, Python | 84.2 · 3.1 倍速い | 1,324 · 14 倍速い | 14,819 · 21 倍速い | 191,510 · 24 倍速い | 2,921,800 · 25 倍速い | 42,997,000 · 24 倍速い |
| rapidfuzz-js | TypeScript | 97.6 · 3.6 倍速い | 1,197 · 12 倍速い | 16,646 · 24 倍速い | 223,980 · 29 倍速い | 3,394,000 · 29 倍速い | 56,374,000 · 31 倍速い |
| rapid-fuzzy | Rust, native | 226 · 8.4 倍速い | 2,505 · 27 倍速い | 21,611 · 32 倍速い | 229,370 · 29 倍速い | 3,319,100 · 29 倍速い | 51,620,000 · 28 倍速い |
| string-metrics-wasm | Rust, WebAssembly | 297 · 11 倍速い | 2,919 · 31 倍速い | 29,221 · 43 倍速い | 322,290 · 41 倍速い | 4,624,500 · 40 倍速い | 103,720,000 · 58 倍速い |
| distance-wasm | Rust, WebAssembly | 279\* · 10 倍速い | 2,173\* · 23 倍速い | 34,176\* · 50 倍速い | 552,670\* · 71 倍速い | 8,916,100\* · 78 倍速い | 142,660,000\* · 79 倍速い |

\* 答えの一部が違ったもの。最速には数えていません：distance-wasm（6 件中 6 件）。

[fastest-damerau-levenshtein](https://github.com/nadalaba/fastest-damerau-levenshtein) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：絵文字は、1 文字と数えるものと 2 文字と数えるものがあるので、使っていない。長い文字列は組の数を減らした。

テストで使う文字列は 4〜256 組だけです。同じ組をくり返すとプロセッサーが覚えるため、どのライブラリも、初めての文字列のときより速く見えることがあります。

<!-- /bench:their-benchmark-fastest-damerau-levenshtein -->

![グラフ：ラテン文字、アラビア文字、チベット文字で作ったランダムな文字列にかかる時間を、長さごとに、ライブラリごとの線で示したもの。](../../images/their-benchmark-fastest-damerau-levenshtein.ja.svg)

**このベンチマークではわからないこと。** ふつうの単語での速さです。文字が 9 種類しかないので、偶然同じになる文字が多くなります。

## SymSpell

[このベンチマーク](https://github.com/wolfgarbe/SymSpell/tree/master/SymSpell.Benchmark)では、1,000 個のつづり間違いを、82,834 語と 500,000 語の二つの英語の辞書で調べます。SymSpell も、このライブラリと同じようにリストの大部分を省きますが、方法は違います。どの単語も、文字を抜いた形にして保存しておきます。

<!-- bench:their-benchmark-symspell -->

単語一つにかかる時間（マイクロ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 82,834 語、1 文字違いまで、入れ替えは 1 文字違い | 82,834 語、2 文字違いまで、入れ替えは 1 文字違い | 82,834 語、3 文字違いまで、入れ替えは 1 文字違い | 500,000 語、1 文字違いまで、入れ替えは 1 文字違い | 500,000 語、2 文字違いまで、入れ替えは 1 文字違い | 500,000 語、3 文字違いまで、入れ替えは 1 文字違い |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.311** | **1.29** | **3.04** | **0.620** | **2.43** | **6.23** |
| symspell-ts | TypeScript | 1.33 · 4.2 倍速い | 5.95 · 4.6 倍速い | 13.8 · 4.5 倍速い | 2.31 · 3.7 倍速い | 11.3 · 4.6 倍速い | 29.9 · 4.7 倍速い |
| node-symspell | JavaScript | 1.65 · 5.3 倍速い | 6.40 · 4.9 倍速い | 13.5 · 4.4 倍速い | 2.30 · 3.7 倍速い | 11.4 · 4.7 倍速い | 30.1 · 4.8 倍速い |
| mnemonist (SymSpell) | JavaScript | 1.98 · 6.3 倍速い | 7.62\* · 5.9 倍速い | 12.0\* · 3.9 倍速い | 2.88 · 4.6 倍速い | 計算できず | 計算できず |
| spellchecker-wasm | Rust, WebAssembly | 3.56 · 11 倍速い | 19.7 · 15 倍速い | 44.9\* · 14 倍速い | 5.02 · 8.1 倍速い | 34.2 · 14 倍速い | 115\* · 18 倍速い |
| RapidFuzz（まとめて計算） | C++, Python | 179 · 573 倍速い | 199 · 154 倍速い | 208 · 68 倍速い | 1,091 · 1,761 倍速い | 1,113 · 458 倍速い | 1,179 · 189 倍速い |
| liblevenshtein | CoffeeScript | 55.4 · 177 倍速い | 589 · 457 倍速い | 2,931 · 962 倍速い | 230 · 372 倍速い | 2,616 · 1,077 倍速い | 13,978 · 2,242 倍速い |
| RapidFuzz（1 組ずつ） | C++, Python | 1,140 · 3,659 倍速い | 1,155 · 896 倍速い | 1,163 · 381 倍速い | 3,570 · 5,761 倍速い | 3,734 · 1,538 倍速い | 3,602 · 577 倍速い |

\* 答えの一部が違ったもの。最速には数えていません：mnemonist (SymSpell)（6 件中 2 件）、spellchecker-wasm（6 件中 2 件）。

一部を計算できなかったもの：mnemonist (SymSpell)："Too many properties to enumerate"。

[SymSpell](https://github.com/wolfgarbe/SymSpell) が公開しているベンチマークです。文字列（またはその作り方）と内容は作者のもので、時間の測り方と答えの確認は共通です。変えたところ：元の C# 版は含まない。ここにあるのは JavaScript 用に移植されたもの。

<!-- /bench:their-benchmark-symspell -->

![グラフ：一度の検索にかかる時間を、辞書と上限ごとに、ライブラリごとに示したもの。](../../images/their-benchmark-symspell.ja.svg)

**このベンチマークではわからないこと。** 索引を作る時間と、索引が使うメモリーです。SymSpell は、文字を抜いた形を単語ごとにいくつも保存するので、どちらも大きくなります。両方を測った結果は、[ベンチマーク](comparison.md#索引を作る時間とメモリー)にあります。また、SymSpell には単語の使用回数のデータが付いていて、それを使って候補を選びます。このライブラリは、`counts` オプションで指定した場合にだけ、使用回数を使います。

## mnemonist

[このベンチマーク](https://github.com/Yomguithereal/mnemonist)では、いちばん近い単語だけでなく、上限以内の単語をすべて探します。

<!-- bench:their-benchmark-mnemonist -->

単語一つにかかる時間（マイクロ秒）。小さいほど速いです。「·」のあとは、その行のライブラリと比べて ludishtein が何倍速いか、何倍遅いかです。

| ライブラリ | 言語 | 102,305 語、1 文字違いまでの単語すべて | 102,305 語、2 文字違いまでの単語すべて | 102,305 語、3 文字違いまでの単語すべて |
| --- | --- | ---: | ---: | ---: |
| **ludishtein** | TypeScript, WebAssembly | **0.977** | **17.3** | **120** |
| symspell-ts | TypeScript | 3.93 · 4.0 倍速い | 25.4 · 1.4 倍速い | 209 · 1.7 倍速い |
| node-symspell | JavaScript | 4.28 · 4.3 倍速い | 24.4 · 1.4 倍速い | 205 · 1.7 倍速い |
| mnemonist (SymSpell) | JavaScript | 2.00 · 2.0 倍速い | 42.7 · 2.4 倍速い | 計算できず |
| mnemonist (Pass-Join) | JavaScript | 6.18 · 6.3 倍速い | 105 · 6.0 倍速い | 555 · 4.6 倍速い |
| spellchecker-wasm | Rust, WebAssembly | 6.16 · 6.3 倍速い | 86.5 · 4.9 倍速い | 1,204\* · 10 倍速い |
| RapidFuzz（まとめて計算） | C++, Python | 185 · 188 倍速い | 231 · 13 倍速い | 268 · 2.2 倍速い |
| liblevenshtein | CoffeeScript | 78.3 · 80 倍速い | 742 · 42 倍速い | 3,498 · 29 倍速い |
| mnemonist (BK-tree) | JavaScript | 250 · 255 倍速い | 2,280 · 131 倍速い | 5,386 · 44 倍速い |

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

文字列は、作者のリポジトリから、決まったバージョンのものを読み込みます。このリポジトリには入っていません。使い方が作者の意図と違っていたり、ベンチマークが抜けていたりしたら、[Issues](https://github.com/johnmorrisdotca/ludishtein/issues) で知らせてください。

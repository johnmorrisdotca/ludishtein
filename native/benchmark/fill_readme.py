"""Fills the marked places in the READMEs from the benchmark results.   python native/benchmark/fill_readme.py [--check]"""

import json
import re
import statistics
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FILES = [HERE.parent / "README.md", HERE.parent / "python" / "README.md"]
PARTS = {
    "lookup": "The closest word in a list<br>リストの中でいちばん近い単語",
    "several": "The five closest words<br>近い順に五つの単語",
    "duplicates": "Near-duplicates in a list<br>リストの中の二重に登録されていそうな項目",
    "pairs": "Distance between two strings<br>二つの文字列の距離",
    "tables": "Every measure and ratio<br>すべての計算方法とスコア",
    "ranking": "Ranking by a score<br>スコアによる順位",
    "stringzilla": "Distance, compared with StringZilla as well<br>距離（StringZilla とも比較）",
}
LEVEL = 1.05  # A smaller difference than this counts as the same speed.


def factor(value):
    return f"{value:.2f}" if value < 10 else f"{value:,.0f}"


def cores(row):
    return "1" if row["cores"] == 1 else f"{row['cores']}"


def figures(value):
    return f"{value:,.0f}" if value >= 100 else f"{value:.3g}"


def main():
    results = {part: json.loads((HERE / "results" / f"{part}.json").read_text("utf-8")) for part in PARTS}
    wrong = [row["name"] for result in results.values() for row in result["rows"] if not row["same"]]
    if wrong:
        sys.exit(f"The results differ in: {', '.join(wrong)}")
    one, zilla = results["lookup"], results["stringzilla"]
    machine = {"Darwin": "macOS"}.get(one["machine"].split()[0], one["machine"].split()[0])
    about = (
        f"Measured on {one['made']} on one computer ({machine}, {one['machine'].split()[1]}, {one['cores']} cores) with Python {one['python']}, against RapidFuzz {one['rapidfuzz']} "
        f"and StringZilla {zilla['stringzilla']}, each used in the fastest way that its documentation gives. All results of every test were compared, not only a sample. The factor is how many times as long the fastest other package takes. Below 1, ludishtein-match is slower.\n\n"
        f"{one['made']} に、1 台のパソコン（{machine}、{one['machine'].split()[1]}、{one['cores']} コア）で Python {one['python']} を使って測りました。比較相手は RapidFuzz {one['rapidfuzz']} と StringZilla {zilla['stringzilla']} で、"
        "どちらもドキュメントにある中でいちばん速い方法で使いました。どのテストでも、一部だけではなく、すべての結果を照らし合わせて確かめました。倍率は、比較相手のうち速いほうにかかった時間が、このライブラリの何倍かを示します。1 より小さければ、このライブラリのほうが遅いという意味です。"
    )
    summary = [
        "| Benchmark / ベンチマーク | Cores / コア数 | Tests / 測定の数 | Lowest factor / 最小の倍率 | Median / 中央値 | Highest / 最大 | Factors below 1.05 / 1.05 未満の数 |",
        "|---|---|---|---|---|---|---|",
    ]
    slower = [
        "| Test / 測定 | Cores / コア数 | ludishtein-match | Fastest other package / ほかで最速 | Factor / 倍率 |",
        "|---|---|---|---|---|",
    ]
    for part, title in PARTS.items():
        rows = results[part]["rows"]
        for row in rows:
            row["unit"] = re.sub(r"^us\b", "µs", row["unit"])
        for count in sorted({row["cores"] for row in rows}):
            some = sorted(row["times"] for row in rows if row["cores"] == count)
            summary.append(
                f"| {title} | {count} | {len(some)} | {factor(some[0])} | {factor(statistics.median(some))} | {factor(some[-1])} | {sum(times < LEVEL for times in some)} |"
            )
        for row in sorted(rows, key=lambda row: row["times"]):
            if row["times"] < LEVEL:
                slower.append(
                    f"| {row['name']} | {cores(row)} | {figures(row['ours'])} {row['unit']} | {figures(row['others'][row['fastest']])} {row['unit']} | {factor(row['times'])} |"
                )
    # From how many lookups on the time for the index is made up.
    counts = [
        (int(found[2]), found[1], row["times"])
        for row in one["rows"]
        if (found := re.match(r"([\d,]+) English words, creating the matcher and (\d+) lookup", row["name"]))
    ]
    enough = next(count for i, (count, _, _) in enumerate(counts) if all(times > 1 for _, _, times in counts[i:]))
    before_table = "In these tests, another package is faster or about as fast:\n\n次のテストでは、ほかのライブラリのほうが速いか、ほぼ同じ速さです。\n\n"
    after_table = (
        f"\n\nCreating a `Matcher` takes longer than in packages without an index. With {counts[0][1]} English words and a limit of 2 edits, the total time is shorter from {enough} lookups on "
        f"(measured with {', '.join(str(count) for count, _, _ in counts)}).\n\n"
        f"`Matcher` を作るには、索引を使わないライブラリより時間がかかります。英単語 {counts[0][1]} 語、上限 2 では、{enough} 回以上検索すれば、合計の時間は、索引を使わないライブラリより短くなります（{'、'.join(str(count) for count, _, _ in counts)} 回で測定）。"
    )
    more = (
        "The [Python page](python/README.md#benchmarks--ベンチマーク) lists every benchmark in which another package is faster.\n\n"
        "ほかのライブラリのほうが速いベンチマークは、すべて [Python 版のページ](python/README.md#benchmarks--ベンチマーク)に載せています。"
    )
    filled = {
        "about": about,
        "summary": "\n".join(summary),
        "slower": before_table + "\n".join(slower) + after_table,
        "more": more,
    }
    stale = []
    for file in FILES:
        before = file.read_text("utf-8")
        after = re.sub(
            r"(<!-- benchmark:(\w+) -->\n).*?(<!-- /benchmark:\2 -->)",
            lambda found: f"{found[1]}{filled[found[2]]}\n{found[3]}",
            before,
            flags=re.DOTALL,
        )
        if after != before:
            stale.append(file.name)
            if "--check" not in sys.argv:
                file.write_text(after, "utf-8")
    if stale and "--check" in sys.argv:
        sys.exit(f"Not up to date: {', '.join(stale)}")


if __name__ == "__main__":
    main()

// Jaro and Jaro-Winkler, step by step.
import { jaro, jaroWinkler } from "../../compare/plain.mjs";
import { box, EDGE, line, lines, round, SIZE, text, tile, WIDTH } from "./drawing.mjs";
import { jaroParts, matches, reachOf } from "./workings.mjs";

export const jaroFigures = {};

// Two words, one over the other, with lines between the letters that match.
export function rows(a, b, { x, y, gap, step, size, joins, kinds = [new Map(), new Map()] }) {
  const at = (i) => x + i * step;
  let out = "";
  for (const { from, to, ...how } of joins)
    out += line(at(from), y + size / 2 + 5, at(to), y + gap - size / 2 - 5, how);
  for (let i = 0; i < a.length; i++) out += tile(at(i), y, a[i], { size, kind: kinds[0].get(i) ?? "plain" });
  for (let i = 0; i < b.length; i++) out += tile(at(i), y + gap, b[i], { size, kind: kinds[1].get(i) ?? "plain" });
  return out;
}

jaroFigures["learn-jaro-steps"] = (t) => {
  const [a, b] = ["MARTHA", "MARHTA"];
  const { pairs, count, misplaced, transpositions } = jaroParts(a, b);
  const out_ = new Set(pairs.filter(([i, j]) => i !== j).map(([i]) => i));
  if (out_.size !== misplaced) throw new Error("the crossing lines are not the letters out of place");
  const joins = pairs.map(([from, to]) => ({
    from,
    to,
    ink: out_.has(from) ? "two" : "one",
    width: out_.has(from) ? 5 : 3,
  }));
  const kinds = [
    new Map(pairs.filter(([i]) => out_.has(i)).map(([i]) => [i, "two"])),
    new Map(pairs.filter(([i]) => out_.has(i)).map(([, j]) => [j, "two"])),
  ];
  let out = rows(a, b, { x: 65, y: 90, gap: 118, step: 70, size: 48, joins, kinds });
  out += text(EDGE, 278, t(`${count} letters match`, `一致する文字は${count}つ`), { bold: true });
  out += lines(
    EDGE,
    306,
    t(
      [`${misplaced} are out of place, where the lines cross.`, `Half of that is ${transpositions} transposition.`],
      [`線が交わる${misplaced}つは、順番が違う。`, `半分にして、転置は${transpositions}`],
    ),
    {},
  );
  const cards = [
    [`${count}/${a.length}`, t(["matched", `in ${a}`], [a, "で一致"])],
    [`${count}/${b.length}`, t(["matched", `in ${b}`], [b, "で一致"])],
    [`${count - transpositions}/${count}`, t(["in the", "right order"], ["順番が", "合う"])],
  ];
  const top = 362;
  cards.forEach(([value, label], at) => {
    const x = EDGE + at * 112;
    out +=
      box(x, top, 104, 104) +
      text(x + 52, top + 41, value, { size: 28, bold: true, at: "middle" }) +
      lines(x + 52, top + 68, label, { size: 16, ink: "muted", at: "middle", step: 21 });
  });
  const x = EDGE + 3 * 112;
  out += `<rect x="${x}" y="${top}" width="104" height="104" rx="10" class="box-one"/>${text(x + 52, top + 41, jaro(a, b).toFixed(3), { size: 28, bold: true, ink: "on", at: "middle" })}${lines(x + 52, top + 68, t(["the average", "of the three"], ["3つの", "平均"]), { size: 16, ink: "on", at: "middle", step: 21 })}`;
  return { title: t("Jaro: MARTHA and MARHTA", "ジャロの数え方：MARTHA と MARHTA"), height: top + 126, out };
};

jaroFigures["learn-jaro-window"] = (t) => {
  const [a, b] = ["MARYANN", "ANNMARY"];
  const reach = reachOf(a, b);
  const near = matches(a, b, reach);
  const far = matches(a, b, a.length).filter(([i, j]) => !near.some(([p, q]) => p === i && q === j));
  if (far.some(([i, j]) => Math.abs(i - j) <= reach)) throw new Error("a letter inside the window did not match");
  const [x, step, size, y, gap] = [EDGE + 28, 64, 46, 112, 150];
  const at = (i) => x + i * step;
  const joins = [
    ...far.map(([from, to]) => ({ from, to, ink: "muted", width: 2, dash: "2 7" })),
    ...near.map(([from, to]) => ({ from, to, ink: "one", width: 5 })),
  ];
  const kinds = [new Map([[0, "onesoft"], ...near.map(([i]) => [i, "one"])]), new Map(near.map(([, j]) => [j, "one"]))];
  const [half, last] = [size / 2 + 8, at(reach) + size / 2 + 8];
  let out = `<polygon points="${x - half},${y - half} ${x + half},${y - half} ${last},${y + gap - half} ${last},${y + gap + half} ${x - half},${y + gap + half}" class="wash"/>`;
  out += text(
    EDGE,
    y - 40,
    t("No M within 2 characters, so M has no match", "M が見られるのは左右2文字まで。そこに M はない"),
    { size: SIZE.small },
  );
  out += rows(a, b, { x, y, gap, step, size, joins, kinds });
  const low = y + gap + 66;
  out +=
    line(EDGE, low, EDGE + 44, low, { ink: "one", width: 5 }) +
    text(EDGE + 58, low + 6, t(`inside the window: ${near.length} matches`, `ウィンドウ内：一致は${near.length}つ`), {
      bold: true,
    });
  out +=
    line(EDGE, low + 32, EDGE + 44, low + 32, { ink: "muted", dash: "2 7" }) +
    text(EDGE + 58, low + 38, t("too far away, so not a match", "遠すぎるので、一致としない"));
  const { count, transpositions } = jaroParts(a, b);
  out += text(
    EDGE,
    low + 82,
    `(${count}/${a.length} + ${count}/${b.length} + ${count - transpositions}/${count}) ÷ 3 = ${jaro(a, b).toFixed(3)}`,
    { size: 21, bold: true },
  );
  return { title: t("Jaro only looks close by", "ジャロは近くの文字しか見ない"), height: low + 106, out };
};

jaroFigures["learn-winkler-bonus"] = (t) => {
  const name = "CHARLTON";
  const points = Array.from(name, (_, start) => {
    const typed = `${name.slice(0, start)}X${name.slice(start + 1)}`;
    return { start, typed, plain: jaro(name, typed), bonus: jaroWinkler(name, typed) };
  });
  const [left, right, top, bottom, low, high] = [70, WIDTH - 34, 96, 356, 0.9, 0.96];
  const x = (start) => left + 18 + (start * (right - left - 30)) / (points.length - 1);
  const y = (score) => bottom - ((score - low) / (high - low)) * (bottom - top);
  let out = text(EDGE, 74, t("score (the scale starts at 0.90)", "スコア（目もりは 0.90 から）"), {
    size: SIZE.small,
    ink: "muted",
  });
  for (let score = 90; score <= 96; score += 2)
    out +=
      line(left, y(score / 100), right, y(score / 100), { ink: score === 90 ? "muted" : "rule", width: 1.5 }) +
      text(left - 10, y(score / 100) + 6, (score / 100).toFixed(2), { size: SIZE.small, ink: "muted", at: "end" });
  for (const { start } of points)
    out += text(x(start), bottom + 26, start, { size: SIZE.small, ink: "muted", at: "middle" });
  out += text((left + right) / 2, bottom + 54, t("letters shared at the start", "先頭から同じ文字の数"), {
    at: "middle",
  });
  const run = (key) =>
    `<path d="${points.map((point, at) => `${at === 0 ? "M" : "L"}${round(x(point.start))} ${round(y(point[key]))}`).join("")}" class="line-${key === "bonus" ? "one" : "two"}" stroke-width="4"/>`;
  out += `<path d="M${points.map(({ start, bonus }) => `${round(x(start))} ${round(y(bonus))}`).join("L")}L${points
    .toReversed()
    .map(({ start, plain }) => `${round(x(start))} ${round(y(plain))}`)
    .join("L")}Z" class="wash"/>`;
  out += run("plain") + run("bonus");
  for (const { start, plain, bonus } of points)
    out += `<rect x="${round(x(start) - 6)}" y="${round(y(plain) - 6)}" width="12" height="12" class="two ring-surface"/>${start === 0 ? "" : `<circle cx="${round(x(start))}" cy="${round(y(bonus))}" r="7" class="one ring-surface"/>`}`;
  const bend = points[4];
  const end = points.at(-1);
  if (end.bonus !== bend.bonus || points[3].bonus >= bend.bonus) throw new Error("the bonus does not stop after 4");
  out += text(
    right,
    y(bend.bonus) - 18,
    t(`with Winkler's bonus: ${bend.bonus.toFixed(3)}`, `ウィンクラーの加点あり：${bend.bonus.toFixed(3)}`),
    { bold: true, at: "end" },
  );
  out += text(
    right,
    y(end.plain) + 30,
    t(`Jaro alone: ${end.plain.toFixed(3)}`, `ジャロだけ：${end.plain.toFixed(3)}`),
    { bold: true, at: "end" },
  );
  out += lines(right - 14, y(bend.bonus) + 68, t(["The bonus stops", "after 4 letters."], ["加点は", "4文字まで"]), {
    at: "end",
    size: SIZE.small,
    step: 21,
  });
  out += lines(
    EDGE,
    bottom + 92,
    t(
      [`${name} with one wrong letter:`, `${points[0].typed} shares 0 at the start, ${bend.typed} shares 4.`],
      [`${name} の1文字を X に変えた場合。`, `${points[0].typed} は0文字、${bend.typed} は4文字が同じ。`],
    ),
    { size: SIZE.small, ink: "muted", step: 23 },
  );
  return { title: t("A good start earns a bonus", "先頭が同じなら、加点される"), height: bottom + 134, out };
};

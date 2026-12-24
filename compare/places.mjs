// Where the marks and the names of a graph go. The pictures and the site both use it.

/** The points that no other one beats on both scales, lower being better, from the cheapest to the fastest. */
export const front = (points) =>
  points
    .filter((one) =>
      points.every(
        (other) =>
          other.cost > one.cost || other.time > one.time || (other.cost === one.cost && other.time === one.time),
      ),
    )
    .sort((one, other) => one.cost - other.cost);

/**
 * The names of the points, { x, y, wide }, the most important first, each beside its mark. One that would touch another name, a mark
 * or the edge is left out. `high` is the height of a line.
 */
export function placed(points, { left, right, top, bottom }, high) {
  const taken = points.map(({ x, y }) => ({ from: x - 8, to: x + 8, over: y - 8, under: y + 8 }));
  return points.flatMap((point) => {
    const { x, y, wide } = point;
    const places = [-1, 1].map((side) => (side < 0 ? x - 13 - wide : x + 13)).reverse();
    const around = [
      ...places.map((at) => [at, y]),
      ...[1, -1].flatMap((side) => [...places, x - wide / 2].map((at) => [at, y + side * high * 0.8])),
    ];
    for (const [at, middle] of around) {
      const box = { from: at, to: at + wide, over: middle - high / 2, under: middle + high / 2 };
      if (box.from < left || box.to > right || box.over < top || box.under > bottom) continue;
      if (taken.some((one) => box.from < one.to && one.from < box.to && box.over < one.under && one.over < box.under))
        continue;
      taken.push(box);
      return [{ ...point, at, line: middle + high * 0.3 }];
    }
    return [];
  });
}

/** `count` different numbers below `size`, without order, but the same ones every time. */
function anyOf(count, size) {
  const chosen = new Set();
  for (let state = 1; chosen.size < count; ) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    chosen.add(Math.floor((state / 2 ** 32) * size));
  }
  return [...chosen];
}

/**
 * A dot for each word of a list, and a mark on those that a lookup looks at and compares, as paths. `rows` is drawn with dashes that
 * are as far apart as `cell`. Few marks are drawn larger than a dot, and many are not, because they would lie over each other.
 */
export function field({ size, looked, compared }, width, height) {
  const columns = Math.round(Math.sqrt((size * width) / height));
  const cell = width / columns;
  const dot = cell * 0.42;
  const larger = looked * 20 < size;
  const ring = larger ? 4 : dot;
  const round = (n) => Number(n.toFixed(2));
  const places = looked < size ? anyOf(looked, size) : Array.from({ length: size }, (_, at) => at);
  const circles = (all, r) =>
    all
      .map((at) => {
        const [x, y] = [((at % columns) + 0.5) * cell, (Math.floor(at / columns) + 0.5) * cell];
        return `M${round(x - r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0`;
      })
      .join("");
  const lines = Math.ceil(size / columns);
  const rows = Array.from({ length: lines }, (_, line) => {
    const count = Math.min(columns, size - line * columns);
    return `M${round(cell / 2)} ${round((line + 0.5) * cell)}h${round((count - 1) * cell + 0.01)}`;
  });
  return {
    rows: rows.join(""),
    cell,
    dot,
    ring,
    larger,
    looked: circles(places.slice(compared), ring),
    compared: compared < size ? circles(places.slice(0, compared), larger ? ring * 1.5 : ring) : "",
    height: lines * cell,
  };
}

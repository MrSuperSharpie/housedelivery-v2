// Shape-preserving Hermite interpolation. A local extremum has a horizontal
// tangent. The shared slope on either side of each knot keeps velocity continuous.
export function sample(path, p) {
  const i = Math.min(
    path.length - 2,
    Math.max(
      0,
      path.findLastIndex((row) => row[0] <= p),
    ),
  );
  const a = path[i],
    b = path[i + 1],
    step = b[0] - a[0],
    s = (p - a[0]) / step;
  function tangent(n, k) {
    const slope = (j) => (path[j + 1][k] - path[j][k]) / (path[j + 1][0] - path[j][0]);
    if (n === 0) return slope(0);
    if (n === path.length - 1) return slope(n - 1);
    const l = slope(n - 1),
      r = slope(n);
    return l * r > 0 ? (2 * l * r) / (l + r) : 0;
  }
  return a.map(
    (v, k) =>
      v +
      (b[k] - v) * s * s * (3 - 2 * s) +
      step * s * (1 - s) * ((1 - s) * tangent(i, k) - s * tangent(i + 1, k)),
  );
}

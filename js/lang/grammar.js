// Grammar helpers for the dictionaries.

// Polish plural: plural(5, 'kot', 'koty', 'kotów') -> 'kotów'.
export function plural(n, one, few, many) {
  n = Math.abs(n);
  if (n === 1) return one;
  const d = n % 10, dd = n % 100;
  return d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? few : many;
}

// '{n} {plural}' in one go: pn(5, 'rok', 'lata', 'lat') -> '5 lat'.
export const pn = (n, one, few, many) => `${n} ${plural(n, one, few, many)}`;

// Feminine or masculine form for a cat: sx(p, 'zjadła', 'zjadł'). Params built
// with catP() carry `f`, true for a female cat.
export const sx = (p, fem, masc) => (p.f ? fem : masc);

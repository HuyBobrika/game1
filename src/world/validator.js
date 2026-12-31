// общая стена двух комнат: где прорезать дверь
export function shared(a, b) {
  for (const [ax, o] of [['x', 'z'], ['z', 'x']]) for (const [s, t] of [[a, b], [b, a]]) {
    if (s[ax + '2'] !== t[ax + '1']) continue;
    const from = Math.max(a[o + '1'], b[o + '1']), to = Math.min(a[o + '2'], b[o + '2']);
    if (to - from >= 1.8) return { axis: ax, at: s[ax + '2'], c: (from + to) / 2, w: Math.min(2, to - from - 0.6) };
  }
}

export function validate(rooms, links) {
  rooms.forEach((a, i) => rooms.slice(i + 1).forEach(b => {
    if (a.x1 < b.x2 && b.x1 < a.x2 && a.z1 < b.z2 && b.z1 < a.z2) console.error(`Комнаты ${a.id} и ${b.id} пересекаются`);
  }));
  for (const [a, b] of links) if (!shared(a, b)) console.error(`Двери ${a.id}-${b.id} не совпадают`);
  const seen = new Set([rooms[0]]);
  for (const r of seen) r.next.forEach(n => seen.add(n));
  if (seen.size !== rooms.length) console.error('Есть недостижимые комнаты');
}

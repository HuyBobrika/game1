export function validate(rooms) {
  rooms.forEach((a, i) => rooms.slice(i + 1).forEach(b => {
    if (a.x1 < b.x2 && b.x1 < a.x2 && a.z1 < b.z2 && b.z1 < a.z2) console.error(`Комнаты ${a.id} и ${b.id} пересекаются`);
  }));
  const seen = new Set([rooms[0]]);
  for (const r of seen) r.next.forEach(n => seen.add(n));
  if (seen.size !== rooms.length) console.error('Есть недостижимые комнаты');
}

export function findAgeBand(rows, age) {
  if (!Number.isFinite(age)) return null;
  const years = Math.floor(age);
  return Object.keys(rows).find(key => {
    const [start, end] = key.split(/[-+]/);
    return years >= Number(start) && (!end || years <= Number(end));
  }) ?? null;
}

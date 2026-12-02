export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = copy[index];
    const target = copy[swapIndex];
    if (current !== undefined && target !== undefined) {
      copy[index] = target;
      copy[swapIndex] = current;
    }
  }
  return copy;
}

export function sample<T>(
  items: readonly T[],
  count: number,
  random: () => number,
): T[] {
  return shuffle(items, random).slice(0, Math.max(0, count));
}

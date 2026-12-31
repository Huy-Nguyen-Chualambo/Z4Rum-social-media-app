type Tagged = { tags: string[] };

/** "Nữ Cường" and "nu cuong" should find each other. */
const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/**
 * One of `fields` contains the query as a phrase. Vietnamese syllables are so
 * short that matching them one by one finds nearly everything.
 */
export function matchesSearch(query: string, fields: Array<string | null | undefined>): boolean {
  const phrase = fold(query).trim().replace(/\s+/g, " ");
  return fields.some((field) => fold(field ?? "").includes(phrase));
}

/** Tags worth offering as a filter: those on more than one item, commonest first. */
export function commonTags(items: Tagged[], max = 16): string[] {
  const counts = new Map<string, number>();
  for (const item of items) for (const tag of new Set(item.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([tag]) => tag);
}

const sharedTags = (a: Tagged, b: Tagged) => a.tags.filter((tag) => b.tags.includes(tag)).length;

/** Stories closest to the character's genre first; ties keep their order. */
export const bestStoriesFirst = <T extends Tagged>(character: Tagged, stories: T[]): T[] =>
  [...stories].sort((a, b) => sharedTags(character, b) - sharedTags(character, a));

export const isGoodFit = (character: Tagged, story: Tagged) => sharedTags(character, story) >= 3;

import type { Pack } from "./types";
import { fantasy } from "./fantasy";
import { historical } from "./historical";
import { modern } from "./modern";

/** Interleaved, so the community list opens with a mix of genres. */
export const packs: Pack[] = [];
for (let i = 0; i < Math.max(modern.length, historical.length, fantasy.length); i++) {
  for (const group of [modern, fantasy, historical]) if (group[i]) packs.push(group[i]);
}

/** Before this app had users, so the pack always sorts below what people make. */
const EPOCH = Date.UTC(2025, 0, 1);
const OWNER_EMAIL = "library@z4chat.invalid";

/** Pictures are served by the frontend, from public/z4chat-library. */
const picture = (folder: "characters" | "stories", slug: string) => `/z4chat-library/${folder}/${slug}.webp`;

/** Column values for every row, in the limits the API routes enforce. */
export const rows = packs.map(({ slug, tags, character, story }, index) => {
  const { plot, ...storyFields } = story;
  const at = new Date(EPOCH - index * 60_000);
  const shared = { tags, isPublic: true, createdAt: at, updatedAt: at };
  return {
    character: {
      id: `z4c-${slug}`,
      ...character,
      ...shared,
      avatarUrl: picture("characters", slug),
      proactive: true,
    },
    story: {
      id: `z4s-${slug}`,
      ...storyFields,
      ...shared,
      coverUrl: picture("stories", slug),
      plotOutline: plot.map((beat) => `- ${beat}`).join("\n"),
    },
  };
});

type Db = Pick<import("@prisma/client").PrismaClient, "user" | "character" | "story">;

/**
 * Publish the pack under one library account that has no password and cannot be
 * signed in to. Safe to run again: rows are matched by id and refreshed in
 * place, so chats already started with them survive.
 */
export async function seedZ4chat(prisma: Db) {
  const owner = await prisma.user.upsert({
    where: { email: OWNER_EMAIL },
    update: {},
    create: { email: OWNER_EMAIL, username: "Z4chat", bio: "Thư viện nhân vật và cốt truyện của Z4chat" },
  });
  for (const { character, story } of rows) {
    await prisma.character.upsert({
      where: { id: character.id },
      update: character,
      create: { ...character, ownerId: owner.id },
    });
    await prisma.story.upsert({ where: { id: story.id }, update: story, create: { ...story, ownerId: owner.id } });
  }
  return rows.length;
}

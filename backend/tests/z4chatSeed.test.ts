import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { packs, rows } from "../prisma/seeds/z4chat";

const LIMITS = {
  character: {
    name: 60, tagline: 160, description: 4000, personality: 2000, speechStyle: 2000,
    greeting: 2000, exampleDialog: 4000, likes: 500, dislikes: 500,
  },
  story: {
    title: 120, synopsis: 2000, worldSetting: 4000, plotOutline: 4000,
    userRoleName: 60, userRoleDesc: 2000, openingScene: 2000,
  },
} as const;

test("every field is filled in and fits what the edit form allows", () => {
  for (const row of rows) {
    for (const kind of ["character", "story"] as const) {
      const record = row[kind] as unknown as Record<string, string>;
      for (const [field, max] of Object.entries(LIMITS[kind])) {
        assert.ok(record[field]?.trim(), `${record.id}.${field} is empty`);
        assert.ok(record[field].length <= max, `${record.id}.${field} is too long`);
      }
    }
    assert.ok(row.character.tags.length <= 8 && row.character.tags.every((tag) => tag.length <= 32));
  }
});

test("ids, names and titles are unique", () => {
  for (const values of [packs.map((p) => p.slug), packs.map((p) => p.character.name), packs.map((p) => p.story.title)]) {
    assert.equal(new Set(values).size, values.length);
  }
});

test("every picture exists in the frontend", () => {
  const root = path.join(__dirname, "../../frontend/public");
  for (const { character, story } of rows) {
    for (const url of [character.avatarUrl, story.coverUrl]) assert.ok(existsSync(path.join(root, url)), url);
  }
});

test("every character is an adult", () => {
  for (const { slug, character } of packs) {
    const text = character.description;
    const age = text.match(/^(?:Mất năm )?(\d+) tuổi/);
    const ageless = /nghìn tuổi|trăm tuổi|nghìn hai trăm tuổi|Không rõ tuổi|hai mươi lăm tuổi|ý thức trưởng thành/.test(text);
    assert.ok(age ? Number(age[1]) >= 18 : ageless, slug);
  }
});

test("sample dialogue uses the character's own name", () => {
  for (const { slug, character } of packs) {
    const speakers = [...character.exampleDialog.matchAll(/^([^:\n]+):/gm)].map((match) => match[1]);
    for (const name of speakers) {
      assert.ok(name === "Người dùng" || character.name.startsWith(name), `${slug}: ${name}`);
    }
    assert.equal(speakers.length, 4, slug);
  }
});

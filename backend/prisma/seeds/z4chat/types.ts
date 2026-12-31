/**
 * One ready-made character plus the story written for it. They are stored as
 * separate rows, so what ties them together in the app is their shared tags:
 * keep the genre first and repeat the specific tags on both.
 */
export type Pack = {
  /** Stable: row ids are derived from it, so renaming one creates a new character. */
  slug: string;
  tags: string[];
  character: {
    name: string;
    tagline: string;
    description: string;
    personality: string;
    speechStyle: string;
    greeting: string;
    exampleDialog: string;
    likes: string;
    dislikes: string;
    /** 1 = kiệm lời, 2 = vừa, 3 = quan tâm nhiều. */
    clinginess: 1 | 2 | 3;
  };
  story: {
    title: string;
    synopsis: string;
    worldSetting: string;
    /** Possible beats, one per item. Leave the ending open. */
    plot: string[];
    userRoleName: string;
    userRoleDesc: string;
    openingScene: string;
  };
};

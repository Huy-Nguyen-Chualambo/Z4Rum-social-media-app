import type { PostItem } from "@/lib/api/postApi";

const NAME = "z4rum:post-created";

/** The composer opens from the menu on any page; the feed listens so the post shows up at once. */
export const announcePost = (post: PostItem) => window.dispatchEvent(new CustomEvent(NAME, { detail: post }));

export const onPostCreated = (listener: (post: PostItem) => void) => {
  const handler = (event: Event) => listener((event as CustomEvent<PostItem>).detail);
  window.addEventListener(NAME, handler);
  return () => window.removeEventListener(NAME, handler);
};

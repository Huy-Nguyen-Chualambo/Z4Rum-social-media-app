import { useCallback, useEffect, useRef, useState } from "react";
import { postApi } from "@/lib/api/postApi";

const KEY = "z4rum_liked_posts";
const readLiked = (): string[] => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const rememberLiked = (postId: string, liked: boolean) => {
  try {
    const rest = readLiked().filter((id) => id !== postId);
    localStorage.setItem(KEY, JSON.stringify(liked ? [...rest, postId] : rest));
  } catch {}
};

/**
 * Optimistic likes. The API doesn't say which posts you liked, so this device
 * remembers; the count always follows the server.
 */
export function usePostLike(postId: string, serverLikes: number) {
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(serverLikes);
  const busy = useRef(false);

  useEffect(() => setLiked(readLiked().includes(postId)), [postId]);
  useEffect(() => setLikes(serverLikes), [postId, serverLikes]);

  const toggle = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const next = !liked;
    const before = likes;
    setLiked(next);
    setLikes(Math.max(0, before + (next ? 1 : -1)));
    try {
      const result = await postApi.like(postId);
      const settled = result.liked ?? next;
      setLiked(settled);
      setLikes(result.likes);
      rememberLiked(postId, settled);
    } catch {
      setLiked(!next);
      setLikes(before);
    } finally {
      busy.current = false;
    }
  }, [liked, likes, postId]);

  return { liked, likes, toggle };
}

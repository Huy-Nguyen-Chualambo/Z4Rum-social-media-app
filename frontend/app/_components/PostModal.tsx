"use client";
import Composer from "./Composer";
import Sheet from "./Sheet";

export default function PostModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Sheet open={isOpen} title="Bài viết mới" onClose={onClose}>
      <Composer roomy onPosted={onClose} />
    </Sheet>
  );
}

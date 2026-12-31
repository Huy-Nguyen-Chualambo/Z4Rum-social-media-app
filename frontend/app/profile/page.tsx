"use client";
import React, { useEffect } from "react";
import { PostSkeleton } from "../_components/PostCard";
import RequireAuth from "../_components/RequireAuth";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (user?.id) {
      router.replace(`/users/${user.id}`);
    }
  }, [user, router]);

  return (
    <div className="px-3 py-4 sm:px-5">
      <RequireAuth />
      <PostSkeleton />
    </div>
  );
}

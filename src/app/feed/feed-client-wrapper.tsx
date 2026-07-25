"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import FeedClient from "./feed-client";
import { getFeedPosts } from "@/actions/feed";
import { Loader2 } from "lucide-react";
import type { FeedPostResult } from "@/actions/feed";

export default function FeedClientWrapper() {
  const { isLoaded, userId } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState<FeedPostResult[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoaded) return;
    if (!userId) {
      router.replace("/sign-in");
      return;
    }
    setLoading(true);
    getFeedPosts(0, false).then((data) => {
      setPosts(data.posts);
      setHasMore(data.hasMore);
      setLoading(false);
    });
  }, [isLoaded, userId, router]);

  if (!isLoaded || loading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center bg-stone-100 dark:bg-black">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-[#58cc02] mx-auto mb-4" />
          <p className="text-slate-500 font-bold text-sm tracking-widest uppercase">
            A carregar feed...
          </p>
        </div>
      </div>
    );
  }

  return (
    <FeedClient
      initialPosts={posts}
      initialHasMore={hasMore}
      includeRead={false}
    />
  );
}

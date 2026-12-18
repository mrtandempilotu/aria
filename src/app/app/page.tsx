import type { Metadata } from "next";
import { Studio, type StudioAccount } from "@/components/app/Studio";
import { brand } from "@/config/site";
import { getBalance } from "@/lib/billing/credits";
import { listMyVideos } from "@/lib/studio/postsQuery";
import type { StudioPost } from "@/lib/studio/types";
import { authConfigured } from "@/lib/supabase/env";
import { currentUser } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: `Stüdyo | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default async function AppPage() {
  // Proxy girişsiz kullanıcıyı zaten /giris'e yollar; giriş sistemi kapalıysa stüdyo eskisi gibi açılır.
  let account: StudioAccount | null = null;
  let posts: StudioPost[] = [];
  if (authConfigured()) {
    const user = await currentUser();
    if (user) {
      const [credits, videos] = await Promise.all([getBalance(), listMyVideos()]);
      account = { email: user.email, credits };
      posts = videos;
    }
  }
  return <Studio account={account} initialPosts={posts} />;
}

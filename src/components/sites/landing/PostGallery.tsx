import Image from "next/image";
import { galleryPosts, type GalleryPost } from "@/config/site";
import { cn } from "@/lib/utils";

function PostCard({ post }: { post: GalleryPost }) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 flex-col justify-end overflow-hidden rounded-[20px] p-4",
        post.tall ? "h-[320px]" : "h-[240px]",
        post.dark || post.image ? "text-white" : "text-[#3a1420]",
      )}
      style={{ background: post.bg }}
    >
      {post.image && (
        <>
          <Image src={post.image} alt="" fill sizes="(min-width: 640px) 230px, 45vw" className="object-cover" />
          {/* Yazı her fotoğrafta okunsun diye alttan koyulaşan perde. */}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        </>
      )}
      {post.badge && (
        <span className="absolute right-3 top-3 z-10 max-w-[calc(100%-24px)] truncate rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-black">
          {post.badge}
        </span>
      )}
      <p className="relative text-[9px] font-semibold uppercase tracking-[0.15em] opacity-80">{post.kicker}</p>
      <p className="relative mt-1 text-[22px] font-extrabold uppercase leading-[1.05] tracking-tight">{post.title}</p>
    </div>
  );
}

/** 4 sütunlu, dönüşümlü yönlere sonsuz kayan gönderi galerisi. */
export function PostGallery() {
  const columns = [0, 1, 2, 3].map((c) => galleryPosts.filter((_, i) => i % 4 === c));
  return (
    <section aria-label="Örnek gönderiler" className="fade-y mx-auto mt-6 h-[560px] max-w-[960px] overflow-hidden px-4 sm:h-[700px]">
      <div className="grid h-full grid-cols-2 gap-4 sm:grid-cols-4">
        {columns.map((posts, c) => (
          <div key={c} className={cn("overflow-hidden", c > 1 && "hidden sm:block")}>
            <div className={cn("flex flex-col gap-2", c % 2 === 0 ? "col-up" : "col-down")} style={{ animationDuration: `${50 + c * 8}s` }}>
              {[...posts, ...posts, ...posts, ...posts].map((p, i) => (
                <PostCard key={i} post={p} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

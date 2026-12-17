import { testimonials, testimonialsIntro, type Testimonial } from "@/config/site";
import { cn } from "@/lib/utils";

function Card({ t }: { t: Testimonial }) {
  return (
    <figure className="flex w-[300px] shrink-0 flex-col justify-between rounded-2xl bg-white p-6 shadow-[0_4px_20px_rgba(0,0,0,0.06)] sm:w-[340px]">
      <blockquote className="text-[14px] italic leading-relaxed text-black/75">&ldquo;{t.quote}&rdquo;</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ background: t.color }}>
          {t.name.charAt(0)}
        </span>
        <span>
          <span className="block text-[14px] font-semibold text-[var(--ink)]">{t.name}</span>
          <span className="block text-[12px] text-black/50">{t.handle}</span>
        </span>
      </figcaption>
    </figure>
  );
}

function Row({ items, direction }: { items: Testimonial[]; direction: "left" | "right" }) {
  return (
    <div className="marquee fade-x overflow-hidden py-2">
      <div className={cn("flex w-max gap-6", direction === "left" ? "marquee-left" : "marquee-right")}>
        {[...items, ...items].map((t, i) => (
          <Card key={i} t={t} />
        ))}
      </div>
    </div>
  );
}

export function Testimonials() {
  const half = Math.ceil(testimonials.length / 2);
  return (
    <section className="pb-16 pt-24">
      <div className="px-4 text-center">
        <h2 className="text-[30px] font-semibold leading-tight tracking-tight text-[var(--ink)] sm:text-[44px]">
          {testimonialsIntro.titleStart} <span className="text-[#e1306c]">{testimonialsIntro.titleHighlight}</span>
          {testimonialsIntro.titleEnd}
        </h2>
        <p className="mt-3 text-[17px] text-black/60 sm:text-[20px]">{testimonialsIntro.subtitle}</p>
      </div>
      <div className="mt-12 flex flex-col gap-4">
        <Row items={testimonials.slice(0, half)} direction="left" />
        <Row items={testimonials.slice(half)} direction="right" />
      </div>
    </section>
  );
}

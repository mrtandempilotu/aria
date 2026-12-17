import { features, featuresIntro } from "@/config/site";
import { cn } from "@/lib/utils";
import { BrandButton } from "./BrandButton";
import { ChatVisual, PromptVisual, ScheduleVisual } from "./FeatureVisuals";

const visuals = { prompt: PromptVisual, schedule: ScheduleVisual, chat: ChatVisual };

export function Features() {
  return (
    <section className="px-4 pt-20 sm:px-10">
      <div className="text-center">
        <h2 className="text-[34px] font-semibold leading-tight tracking-tight text-[var(--ink)] sm:text-[48px]">{featuresIntro.title}</h2>
        <p className="mt-2 text-[18px] text-black/60 sm:text-[20px]">{featuresIntro.subtitle}</p>
      </div>
      <div className="mx-auto mt-14 flex max-w-[1360px] flex-col gap-16">
        {features.map((f) => {
          const Visual = visuals[f.visual];
          return (
            <article
              key={f.id}
              id={f.id}
              className={cn("grid scroll-mt-28 overflow-hidden rounded-[32px] lg:grid-cols-2", f.reverse && "lg:[&>*:first-child]:order-2")}
            >
              <div className={cn("glass-card flex flex-col justify-center p-8 sm:p-12", f.reverse ? "lg:rounded-r-[32px]" : "lg:rounded-l-[32px]")}>
                <h3 className="whitespace-pre-line text-[28px] font-medium leading-[1.2] tracking-tight text-[var(--ink)] sm:text-[39px]">{f.title}</h3>
                <p className="mt-4 max-w-[460px] text-[15px] leading-relaxed text-black/65">{f.body}</p>
                <div className="mt-8">
                  <BrandButton href="#baslat">{f.cta}</BrandButton>
                </div>
              </div>
              <div className="mesh-card flex min-h-[420px] items-center justify-center rounded-[32px] p-6 sm:min-h-[600px] sm:p-12">
                <Visual />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

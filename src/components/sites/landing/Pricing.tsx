"use client";

import { useState } from "react";
import { brand, agencyPlan, plans, pricingIntro, type Plan } from "@/config/site";
import { cn } from "@/lib/utils";

type Billing = "yearly" | "monthly";

const formatPrice = (n: number) => `${pricingIntro.currency}${n.toLocaleString("tr-TR")}`;

function PlanCard({ plan, billing, href, className }: { plan: Plan; billing: Billing; href: string; className?: string }) {
  const price = billing === "yearly" ? plan.yearly : plan.monthly;
  return (
    <article
      className={cn(
        "relative flex flex-col rounded-2xl bg-white p-6 text-left shadow-[0_4px_20px_rgba(0,0,0,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.08)]",
        plan.recommended && "ring-2 ring-[#7c5cff]",
        className,
      )}
    >
      {plan.recommended && (
        <span className="absolute -top-3 right-4 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white" style={{ backgroundImage: "var(--brand-gradient-45)" }}>
          {pricingIntro.recommendedBadge}
        </span>
      )}
      <h3 className="text-[22px] font-semibold text-[var(--ink)]">{plan.name}</h3>
      <p className="mt-2 min-h-[60px] text-[13px] leading-relaxed text-black/60">{plan.description}</p>

      <div className="mt-6 min-h-[24px]">
        {billing === "yearly" && <s className="text-[17px] text-black/35">{formatPrice(plan.monthly)}</s>}
      </div>
      <div className="flex items-end gap-2">
        <span className="text-[40px] font-bold leading-none tracking-tight text-[var(--ink)]">{formatPrice(price)}</span>
        <span className="pb-1 text-[13px] leading-tight text-black/50">
          / ay
          <span className="block text-[10px] text-[#7c5cff]">{billing === "yearly" ? pricingIntro.yearlyNote : pricingIntro.monthlyNote}</span>
        </span>
      </div>

      <p className="mt-5 text-[14px] text-[var(--ink)]">{plan.credits}</p>
      <p className="mt-2 text-[14px] text-[var(--ink)]">{plan.output}</p>
      <p className="mt-1 text-[11px] text-[#7c5cff]/80">{pricingIntro.creditsNote}</p>

      <a
        href={href}
        className={cn(
          "mt-5 rounded-lg border-2 border-[#7c5cff] py-2 text-center text-[15px] font-semibold transition",
          plan.recommended ? "bg-[#7c5cff] text-white hover:bg-[#6a48f5]" : "text-[#7c5cff] hover:bg-[#7c5cff]/5",
        )}
      >
        {plan.cta}
      </a>

      <p className="mt-5 text-[13px] font-semibold text-[var(--ink)]">{pricingIntro.highlightsTitle}</p>
      <ul className="mt-2 space-y-2">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2 text-[13px] text-black/65">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#7c5cff]" />
            {f}
          </li>
        ))}
      </ul>
    </article>
  );
}

export function Pricing() {
  const [billing, setBilling] = useState<Billing>("yearly");

  const toggle = (value: Billing, label: React.ReactNode) => (
    <button
      type="button"
      role="radio"
      aria-checked={billing === value}
      onClick={() => setBilling(value)}
      className={cn(
        "rounded-full px-5 py-2 text-[14px] font-semibold transition",
        billing === value ? "bg-[#3b82f6] text-white shadow-[0_4px_14px_rgba(59,130,246,0.35)]" : "bg-white text-black/70 hover:text-black",
      )}
    >
      {label}
    </button>
  );

  return (
    <section id="fiyatlandirma" className="scroll-mt-24 px-4 pt-24 sm:px-10">
      <div className="mx-auto max-w-[1360px] text-center">
        <h2 className="mx-auto max-w-[760px] text-[30px] font-normal leading-tight tracking-tight text-[var(--ink)] sm:text-[44px]">
          {pricingIntro.title}
        </h2>
        <div role="radiogroup" aria-label="Faturalandırma dönemi" className="mt-8 inline-flex gap-2">
          {toggle("yearly", <>{pricingIntro.yearlyLabel} ({pricingIntro.yearlyBadge})</>)}
          {toggle("monthly", pricingIntro.monthlyLabel)}
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <PlanCard key={p.name} plan={p} billing={billing} href={brand.appUrl} />
          ))}
        </div>
        <div className="mt-6 flex justify-center">
          <PlanCard plan={agencyPlan} billing={billing} href="#iletisim" className="w-full sm:max-w-[calc(50%-12px)] xl:max-w-[calc(25%-18px)]" />
        </div>
      </div>
    </section>
  );
}

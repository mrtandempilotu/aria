"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { faqs } from "@/config/site";
import { cn } from "@/lib/utils";

export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="sss" className="scroll-mt-24 bg-white px-4 py-20 sm:px-10">
      <div className="mx-auto max-w-[1360px]">
        <h2 className="text-[36px] font-normal tracking-tight text-black sm:text-[48px]">Sıkça Sorulan Sorular</h2>
        <div className="mt-10 border-t border-black/10">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.q} className="border-b border-black/10">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] text-black sm:text-[19px]"
                >
                  {f.q}
                  <Plus className={cn("h-5 w-5 shrink-0 text-black/60 transition-transform duration-300", isOpen && "rotate-45")} />
                </button>
                <div id={`faq-${i}`} className={cn("grid transition-all duration-300", isOpen ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]")}>
                  <p className="overflow-hidden text-[15px] leading-relaxed text-black/65">{f.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

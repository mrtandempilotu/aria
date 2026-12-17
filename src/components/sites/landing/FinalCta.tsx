import { finalCta } from "@/config/site";
import { BrandButton } from "./BrandButton";

export function FinalCta() {
  return (
    <section className="final-cta-bg px-5 pb-[120px] pt-[100px] text-center">
      <h2 className="text-[48px] font-medium leading-none tracking-tight text-black sm:text-[80px]">{finalCta.title}</h2>
      <BrandButton href="#baslat" size="lg" className="mt-10">{finalCta.cta}</BrandButton>
    </section>
  );
}

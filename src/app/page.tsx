import { AnnouncementBar } from "@/components/sites/landing/AnnouncementBar";
import { Faq } from "@/components/sites/landing/Faq";
import { Features } from "@/components/sites/landing/Features";
import { FinalCta } from "@/components/sites/landing/FinalCta";
import { Footer } from "@/components/sites/landing/Footer";
import { Header } from "@/components/sites/landing/Header";
import { Hero } from "@/components/sites/landing/Hero";
import { PostGallery } from "@/components/sites/landing/PostGallery";
import { Pricing } from "@/components/sites/landing/Pricing";
import { Testimonials } from "@/components/sites/landing/Testimonials";

export default function Home() {
  return (
    <>
      <AnnouncementBar />
      <Header />
      <main className="flex-1">
        <Hero />
        <PostGallery />
        <Features />
        <Testimonials />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}

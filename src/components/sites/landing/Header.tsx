"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Globe, Menu, X } from "lucide-react";
import { brand, mainLinks, products, solutions, type NavLink } from "@/config/site";
import { cn } from "@/lib/utils";
import { BrandButton } from "./BrandButton";
import { Logo } from "./Logo";

type MenuKey = "products" | "solutions" | null;

function Dropdown({ open, children, className }: { open: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "absolute left-0 top-full pt-3 transition duration-200",
        open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        className,
      )}
    >
      <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-[0_20px_60px_rgba(0,0,0,0.12)]">{children}</div>
    </div>
  );
}

function ItemList({ items }: { items: NavLink[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.label}>
          <a href={item.href} className="block rounded-xl px-3 py-2.5 transition hover:bg-black/[0.04]">
            <span className="block text-[15px] font-medium text-[var(--ink)]">{item.label}</span>
            {item.description && <span className="mt-0.5 block text-[13px] text-black/55">{item.description}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Header() {
  const [menu, setMenu] = useState<MenuKey>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMenu(null), setMobileOpen(false));
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
  }, [mobileOpen]);

  const trigger = (key: Exclude<MenuKey, null>, label: string) => (
    <button
      type="button"
      aria-expanded={menu === key}
      onClick={() => setMenu(menu === key ? null : key)}
      className="flex items-center gap-1.5 text-[15px] text-black/70 transition hover:text-black"
    >
      {label}
      <ChevronDown className={cn("h-4 w-4 transition", menu === key && "rotate-180")} />
    </button>
  );

  return (
    <header className="sticky top-[10px] z-40 mx-auto mt-[10px] w-[calc(100%-20px)] max-w-[1480px] sm:w-[calc(100%-40px)]">
      <nav
        ref={navRef}
        aria-label="Ana menü"
        className="flex h-[60px] items-center justify-between rounded-full bg-white/80 px-5 shadow-[0_4px_24px_rgba(0,0,0,0.06)] backdrop-blur-xl sm:px-8"
      >
        <div className="flex items-center gap-12">
          <Logo />
          <ul className="hidden items-center gap-12 lg:flex">
            <li className="relative" onMouseEnter={() => setMenu("products")} onMouseLeave={() => setMenu(null)}>
              {trigger("products", "Ürünler")}
              <Dropdown open={menu === "products"} className="w-[620px]">
                <div className="grid grid-cols-[1fr_220px] gap-4">
                  <div>
                    <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-black/40">{brand.name} ne yapar</p>
                    <ItemList items={products} />
                  </div>
                  <div className="flex flex-col justify-between rounded-xl p-5 text-white" style={{ backgroundImage: "var(--brand-gradient)" }}>
                    <p className="text-lg font-semibold leading-snug">İlk Reels videonuz ücretsiz</p>
                    <a href={brand.appUrl} className="mt-6 rounded-full bg-white px-4 py-2 text-center text-sm font-semibold text-black">
                      Hemen ücretsiz deneyin
                    </a>
                  </div>
                </div>
              </Dropdown>
            </li>
            <li className="relative" onMouseEnter={() => setMenu("solutions")} onMouseLeave={() => setMenu(null)}>
              {trigger("solutions", "Çözümler")}
              <Dropdown open={menu === "solutions"} className="w-[360px]">
                <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-black/40">Hedefe göre</p>
                <ItemList items={solutions} />
              </Dropdown>
            </li>
            {mainLinks.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="text-[15px] text-black/70 transition hover:text-black">{l.label}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-3">
          <button type="button" className="hidden items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1.5 text-sm text-black/60 sm:flex" aria-label="Dil seçimi">
            <Globe className="h-5 w-5 text-sky-600" /> TR
          </button>
          {/* Telefonda da görünür: menüyü açmadan tek dokunuşla girişe gider. */}
          <BrandButton href={brand.appUrl} size="sm" className="whitespace-nowrap">Giriş Yap</BrandButton>
          <button type="button" className="p-2 lg:hidden" aria-label="Menüyü aç" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      <div className={cn("fixed inset-0 z-50 bg-white lg:hidden", mobileOpen ? "block" : "hidden")}>
        <div className="flex h-[70px] items-center justify-between px-6">
          <Logo />
          <button type="button" aria-label="Menüyü kapat" onClick={() => setMobileOpen(false)} className="p-2">
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="h-[calc(100%-70px)] overflow-y-auto px-6 pb-10" onClick={(e) => (e.target as HTMLElement).closest("a") && setMobileOpen(false)}>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-black/40">Ürünler</p>
          <ItemList items={products} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-black/40">Çözümler</p>
          <ItemList items={solutions} />
          <div className="mt-6 space-y-1 border-t border-black/10 pt-4">
            {mainLinks.map((l) => (
              <a key={l.label} href={l.href} className="block px-3 py-2.5 text-[17px] font-medium">{l.label}</a>
            ))}
            <a href="#iletisim" className="block px-3 py-2.5 text-[17px] font-medium">İletişim</a>
          </div>
          <BrandButton href={brand.appUrl} className="mt-6 w-full">Giriş Yap</BrandButton>
        </div>
      </div>
    </header>
  );
}

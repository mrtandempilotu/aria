import { brand, footer } from "@/config/site";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer id="iletisim" className="-mt-8 rounded-t-[32px] bg-white px-6 pt-12 sm:px-14">
      <div className="mx-auto grid max-w-[1400px] gap-10 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <h3 className="text-[16px] font-semibold">{footer.aboutTitle}</h3>
          <p className="mt-3 text-[13px] leading-relaxed text-black/70">{footer.about}</p>
        </div>
        {footer.columns.map((col) => (
          <div key={col.title}>
            <h3 className="text-[16px] font-semibold">{col.title}</h3>
            <ul className="mt-3 space-y-1.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-[13px] text-[#0b63ce] hover:underline">{l.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-12 max-w-[1400px] border-t border-black/10 py-6 text-center text-[12px] leading-relaxed text-black/70">
        <p>© {year} {brand.name}. Tüm hakları saklıdır.</p>
        <p>{brand.companyLine}</p>
        <p>Instagram ve Meta, ilgili sahiplerinin ticari markalarıdır.</p>
      </div>
    </footer>
  );
}

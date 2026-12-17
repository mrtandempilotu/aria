import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import { brand } from "@/config/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: `İşletmenizi viral yapalım | ${brand.name}`,
  description: `${brand.name}, sosyal medyanız için harika videolar ve gönderiler oluşturup yayınlayan yapay zekâ destekli sosyal medya yöneticisidir.`,
  openGraph: {
    title: `İşletmenizi viral yapalım | ${brand.name}`,
    description: brand.tagline,
    locale: "tr_TR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fdfbf7",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className={`${inter.variable} ${poppins.variable} h-full antialiased scroll-smooth`}>
      <body className="landing-body min-h-full flex flex-col text-black">{children}</body>
    </html>
  );
}

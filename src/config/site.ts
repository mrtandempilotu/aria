/**
 * Tek kaynak: marka adı, menüler, metinler ve örnek içerikler.
 * Markayı değiştirmek için yalnızca bu dosyayı düzenleyin.
 *
 * NOT: `testimonials` ve `galleryPosts` YER TUTUCU örnek içeriktir.
 * Siteyi yayına almadan önce gerçek müşteri yorumları ve kendi
 * ürettiğiniz görsellerle değiştirin.
 */

export const brand = {
  name: "Aria",
  tagline: "Yapay zekâ destekli sosyal medya yöneticiniz",
  supportEmail: "destek@ornek.com",
  companyLine: "Aria bir yazılım hizmetidir.",
  appUrl: "/app",
} as const;

export type NavLink = { label: string; href: string; description?: string };

export const products: NavLink[] = [
  { label: `${brand.name} nasıl çalışır`, href: "#nasil-calisir", description: "Brief verin, gerisini biz halledelim" },
  { label: "Sosyal medya yöneticisi", href: "#ozellikler", description: "Instagram, Facebook ve TikTok için Reels ve gönderiler" },
  { label: "Potansiyel müşteri reklamları", href: "#musteriler", description: "Müşterileri doğrudan WhatsApp'a yönlendiren reklamlar" },
  { label: `WhatsApp'ta ${brand.name}`, href: "#musteriler", description: "Her şeyi sohbetten yönetin" },
];

export const solutions: NavLink[] = [
  { label: "Daha fazla müşteri kazanın", href: "#musteriler" },
  { label: "Her hafta otopilotta paylaşım yapın", href: "#ozellikler" },
  { label: "Çekim yapmadan videolar", href: "#ozellikler" },
  { label: "Instagram, TikTok ve Facebook'ta büyüyün", href: "#ozellikler" },
];

export const mainLinks: NavLink[] = [
  { label: "Fiyatlandırma", href: "#fiyatlandirma" },
  { label: "SSS", href: "#sss" },
];

export const announcement = {
  text: "Yıllık planla daha az ödeyin",
  cta: "Planları inceleyin →",
  href: "#fiyatlandirma",
};

export const hero = {
  titleStart: "İşletmenizi",
  titleHighlight: "viral",
  titleEnd: "yapalım",
  subtitle: "sosyal medyanız için harika videolar ve gönderiler oluşturup yayınlar.",
  subtitleEnd: "Hemen ücretsiz deneyin.",
  prompts: [
    "Kadıköy'de küçük bir kahve dükkânım var. Mahallenin en iyi filtre kahvesini yapıyoruz…",
    "Fethiye'de yamaç paraşütü tandem uçuşları yapıyorum. Ölüdeniz manzarası eşsiz…",
    "Nişantaşı'nda butik bir diş kliniğiyiz. Gülüş tasarımında uzmanız…",
  ],
  photoButton: "İşletme/Ürün Fotoğrafları",
};

export type GalleryPost = {
  title: string;
  kicker: string;
  badge?: string;
  /** Fotoğraf yüklenene kadar / fotoğraf yoksa görünen CSS arka plan (gradient). */
  bg: string;
  /** Kart fotoğrafı (public/ altında). Unsplash lisanslı stok fotoğraflar — gerçek müşteri işleri gelince değiştirin. */
  image?: string;
  dark?: boolean;
  tall?: boolean;
};

export const galleryPosts: GalleryPost[] = [
  { kicker: "Düğünler · Kurumsal · Özel Davetler", title: "Her Konuğu Etkileyin", image: "/images/showcase/davet.jpg", bg: "linear-gradient(160deg,#3b2417,#9a5b2e 60%,#e0a367)", dark: true },
  { kicker: "Butik Fitness Kulübü", title: "Son Teknoloji", image: "/images/showcase/fitness.jpg", badge: "Ücretsiz deneme haftası", bg: "linear-gradient(170deg,#111,#2c2c2c 55%,#c9a227)", dark: true, tall: true },
  { kicker: "Gayrimenkul", title: "İlk Gösterimden Satışa Kadar", image: "/images/showcase/gayrimenkul.jpg", bg: "linear-gradient(170deg,#c8d7e6,#7f9bb3 50%,#2f4858)", dark: true, tall: true },
  { kicker: "Sağlıklı Yaşam", title: "Rutininizi Yenileyin", image: "/images/showcase/saglikli-yasam.jpg", bg: "linear-gradient(170deg,#fbe9e7,#f4c7c3 60%,#8b2e3c)" },
  { kicker: "Sınırlı Süre", title: "Tüm Takılarda %20 İndirim", image: "/images/showcase/taki.jpg", badge: "Bugün", bg: "linear-gradient(170deg,#f6efe9,#d9c5b2 55%,#6b2fa3)" },
  { kicker: "Evcil Dostlar", title: "Puppy Love Koleksiyonu", image: "/images/showcase/evcil.jpg", bg: "linear-gradient(170deg,#4b7b3a,#2d5226 60%,#173016)", dark: true, tall: true },
  { kicker: "Pizzeria", title: "₺299 Dev Boy Fırsatı", image: "/images/showcase/pizza.jpg", badge: "Hafta sonu", bg: "linear-gradient(170deg,#ffcf3f,#e83a2e 65%,#8c1b13)", dark: true },
  { kicker: "Yamaç Paraşütü", title: "Gökyüzünde Bir Gün", image: "/images/showcase/parasut.jpg", bg: "linear-gradient(170deg,#7ed0f0,#2f8fd0 55%,#0f4c81)", dark: true, tall: true },
  { kicker: "Kafe", title: "Yeni Sezon Lezzetleri", image: "/images/showcase/kafe.jpg", bg: "linear-gradient(170deg,#f3e5d0,#c99a6b 60%,#5b3a21)", dark: true },
  { kicker: "Diş Kliniği", title: "Gülüşünüzü Tasarlayın", image: "/images/showcase/dis-klinigi.jpg", bg: "linear-gradient(170deg,#e8f6f8,#a9dde6 55%,#1f6f8b)", dark: true, tall: true },
  { kicker: "Kuaför", title: "Kış Saç Bakım Paketi", image: "/images/showcase/kuafor.jpg", bg: "linear-gradient(170deg,#2a1a2e,#6d3a6e 55%,#d58bd0)", dark: true },
  { kicker: "Otel", title: "Denize Sıfır Hafta Sonu", image: "/images/showcase/otel.jpg", bg: "linear-gradient(170deg,#fff3d6,#7cc6d6 55%,#1d5e7a)", dark: true, tall: true },
];

export type Feature = {
  id: string;
  title: string;
  body: string;
  cta: string;
  visual: "prompt" | "schedule" | "chat";
  reverse?: boolean;
};

export const featuresIntro = {
  title: "Sosyal medya yöneticinizle tanışın",
  subtitle: "İnanılmaz derecede kolay",
};

export const features: Feature[] = [
  {
    id: "nasil-calisir",
    title: "Gelişigüzel fotoğraflardan\nprofesyonel paylaşımlara",
    body: `${brand.name}'ya işletmenizden bahsedin, günlük birkaç fotoğraf ekleyin ve yayınlanmaya hazır, kusursuz paylaşımlar elde edin.`,
    cta: "Oluşturmaya başlayın",
    visual: "prompt",
  },
  {
    id: "ozellikler",
    title: "Zamanlayın ve unutun",
    body: `Bir kez ayarlayın ve sosyal medyanızı otopilotta ${brand.name}'ya bırakın. Gönderileriniz her zaman tam vaktinde yayına girsin.`,
    cta: "Oluşturmaya başlayın",
    visual: "schedule",
    reverse: true,
  },
  {
    id: "musteriler",
    title: "Yalnızca görüntülenme değil,\nmüşteri kazanın",
    body: `Bir bütçe belirleyin, WhatsApp'ınızı doğrulayın. ${brand.name}, ilgilenen müşterileri doğrudan WhatsApp'ınıza çekmek için gönderilerinizin reklamını yapsın.`,
    cta: "Oluşturmaya başlayın",
    visual: "chat",
  },
];

export const chatMessages: { text: string; me?: boolean; time: string }[] = [
  { text: "Reklamınızdan yeni bir müşteri geldi: Ayşe saç kesimi için randevu istiyor.", time: "09:14" },
  { text: "Harika! Aynen böyle devam 🙏", me: true, time: "09:20" },
  { text: "Bu hafta 12 yeni müşteri.", time: "11:32" },
  { text: "Yeni bir müşteri daha geldi: Mehmet randevu almak istiyor.", time: "13:05" },
];

export type Testimonial = { quote: string; name: string; handle: string; color: string };

/** YER TUTUCU — gerçek müşteri yorumlarıyla değiştirin. */
export const testimonials: Testimonial[] = [
  { quote: "Yapay zekâ konusunda şüpheliydim ama ilk haftadan sonra fikrim tamamen değişti. Etkileşimler gözle görülür arttı.", name: "Örnek Müşteri 1", handle: "@ornek.kafe", color: "#e1306c" },
  { quote: "Dükkânım için kullanıyorum. Sayesinde çocuklarıma tekrar vakit ayırabiliyorum.", name: "Örnek Müşteri 2", handle: "@ornek.butik", color: "#833ab4" },
  { quote: "Takipçilerim birkaç ayda dört katına çıktı. Hazırlanan içerikler tam benim paylaşacağım cinsten.", name: "Örnek Müşteri 3", handle: "@ornek.studyo", color: "#405de6" },
  { quote: "Herkes sosyal medyamı kim yönetiyor diye soruyor 😄 Verdiğim en iyi karar.", name: "Örnek Müşteri 4", handle: "@ornek.otel", color: "#5851db" },
  { quote: "İlk başta emin değildim ama paylaşımlar çok profesyonel oldu. Şimdi daha fazla DM alıyorum.", name: "Örnek Müşteri 5", handle: "@ornek.klinik", color: "#c13584" },
  { quote: "Tam istediğim gibi anlıyor. Önceki ajansıma anlatabilmek için ne kadar uğraşmıştım.", name: "Örnek Müşteri 6", handle: "@ornek.pizza", color: "#f77737" },
  { quote: "İçeriğin sahte duracağını sanmıştım ama kimse fark etmiyor. Sürekli övgü alıyorum.", name: "Örnek Müşteri 7", handle: "@ornek.kuafor", color: "#2a9d8f" },
  { quote: "Üç aydır her gün paylaşım yapıyorum ve etkileşim her hafta artıyor.", name: "Örnek Müşteri 8", handle: "@ornek.fitness", color: "#e76f51" },
  { quote: "Geçen ay iki gönderim viral oldu. Satışlarım şu an en yüksek seviyede 💎", name: "Örnek Müşteri 9", handle: "@ornek.taki", color: "#264653" },
  { quote: "Tüm pazarlama bütçemi buna harcardım. Artık reklamları da o yönetiyor.", name: "Örnek Müşteri 10", handle: "@ornek.emlak", color: "#9b5de5" },
];

export const testimonialsIntro = {
  titleStart: `"${brand.name} sosyal medya yöneticimin`,
  titleHighlight: "yerini aldı",
  titleEnd: '!"',
  subtitle: "Sosyal medyasını zahmetsizce yöneten binlerce işletmeye katılın",
};

export const faqs: { q: string; a: string }[] = [
  { q: `${brand.name} nedir?`, a: `${brand.name}, işletmeniz için video ve gönderi üreten, açıklamaları yazan ve paylaşımları zamanlayan yapay zekâ destekli bir sosyal medya yöneticisidir.` },
  { q: `${brand.name}'nın diğer platformlardan farkı nedir?`, a: "Yalnızca bir zamanlama aracı değil; içeriği sizin için üretir, yayınlar ve isterseniz reklamla müşteri getirir. Siz sadece işletmenizi anlatırsınız." },
  { q: `${brand.name} tamamen otomatik mi?`, a: "Evet. Bir kez ayarladıktan sonra içerikler otomatik üretilip yayınlanır. Dilerseniz her paylaşımı yayından önce onaylayabilirsiniz." },
  { q: `${brand.name}, Instagram Reels videoları oluşturuyor mu?`, a: "Evet, fotoğraflarınızdan müzikli ve geçişli Reels videoları oluşturur ve doğrudan yayınlar." },
  { q: `${brand.name} hangi sosyal medya platformlarını destekliyor?`, a: "Instagram, Facebook ve TikTok desteklenir." },
  { q: "Kredi harcamadan bir videoyu düzeltebilir miyim?", a: "Evet, metin ve küçük düzenlemeler ek kredi harcamadan yapılabilir." },
  { q: `Instagram hesabım ${brand.name} ile güvende mi?`, a: "Bağlantı resmi Meta entegrasyonu üzerinden yapılır; şifreniz hiçbir zaman bizimle paylaşılmaz ve erişimi istediğiniz an kaldırabilirsiniz." },
  { q: `${brand.name} ne kadar zaman kazandırır?`, a: "İşletmeler genellikle haftada birkaç saatlik içerik hazırlama ve paylaşım işinden kurtulur." },
];

export const finalCta = { title: "Sihre tanık olun", cta: "Üretmeye başlayın" };

export const footer = {
  aboutTitle: `${brand.name} Hakkında`,
  about: `${brand.name}, Instagram hesabınızı zahmetsizce yöneten yapay zekâ destekli sosyal medya yöneticinizdir. Siz işinizi büyütmeye odaklanırken içerik stratejinizi, gönderi üretimini ve marka tutarlılığını ${brand.name} yönetsin.`,
  columns: [
    { title: "Ürünler", links: products },
    { title: "Çözümler", links: solutions },
    {
      title: "Şirket",
      links: [
        { label: "Fiyatlandırma", href: "#fiyatlandirma" },
        { label: "SSS", href: "#sss" },
        { label: "İletişim Formu", href: "#iletisim" },
        { label: brand.supportEmail, href: `mailto:${brand.supportEmail}` },
      ],
    },
    {
      title: "Politikalar",
      links: [
        { label: "Kullanım Şartları", href: "#" },
        { label: "Gizlilik Politikası", href: "#" },
        { label: "İade ve İptal Politikası", href: "#" },
        { label: "Kabul Edilebilir Kullanım Politikası", href: "#" },
      ],
    },
  ],
};

/* ===== Fiyatlandırma =====
 * YER TUTUCU fiyatlar (TL / ay). Gerçek fiyatlarınızı buraya yazın.
 * `yearly`: yıllık faturalandırmada aylık fiyat, `monthly`: aylık faturalandırma fiyatı.
 */
export type Plan = {
  name: string;
  description: string;
  monthly: number;
  yearly: number;
  credits: string;
  output: string;
  features: string[];
  recommended?: boolean;
  cta: string;
};

export const pricingIntro = {
  title: "Küçük içerik üreticilerinden büyük işletmelere kadar uzanan planlar",
  yearlyLabel: "Yıllık",
  yearlyBadge: "%50 tasarruf",
  monthlyLabel: "Aylık",
  yearlyNote: "Yıllık faturalandırılır",
  monthlyNote: "Aylık faturalandırılır",
  creditsNote: "Krediler her ay yenilenir",
  highlightsTitle: "Planın öne çıkanları:",
  recommendedBadge: "Önerilen",
  currency: "₺",
};

export const plans: Plan[] = [
  {
    name: "Başlangıç",
    description: "İlk gönderinizle başlayın ve yapay zekâ destekli sosyal medya yolculuğunuza adım atın.",
    monthly: 499,
    yearly: 249,
    credits: "200 kredi / ay",
    output: "2 video / 20 fotoğraf",
    features: ["Yapay zekâ destekli içerik üretimi", "Sosyal medya entegrasyonu"],
    cta: "Şimdi Başla",
  },
  {
    name: "Premium",
    description: "Daha kaliteli fotoğraf ve videolarla profilinizi güçlendirin.",
    monthly: 1299,
    yearly: 649,
    credits: "600 kredi / ay",
    output: "6 video / 60 fotoğraf",
    features: ["Yapay zekâ destekli içerik üretimi", "Sosyal medya entegrasyonu", "Öncelikli üretim sırası"],
    cta: "Şimdi Başla",
  },
  {
    name: "İşletme",
    description: "Profesyonel gönderilerle varlığını büyütmek isteyen küçük işletmeler için.",
    monthly: 2599,
    yearly: 1299,
    credits: "1.600 kredi / ay",
    output: "16 video / 160 fotoğraf",
    features: ["Yapay zekâ destekli içerik üretimi", "Sosyal medya entegrasyonu", "Öncelikli üretim sırası", "Yeni özelliklere erken erişim"],
    recommended: true,
    cta: "Şimdi Başla",
  },
  {
    name: "Influencer",
    description: "Ultra hızlı öncelikli işlem ve destekle en üst düzey erişime sahip olun.",
    monthly: 4999,
    yearly: 2499,
    credits: "3.200 kredi / ay",
    output: "32 video / 320 fotoğraf",
    features: ["Yapay zekâ destekli içerik üretimi", "Sosyal medya entegrasyonu", "Öncelikli üretim sırası", "Yeni özelliklere erken erişim", "Premium destek"],
    cta: "Şimdi Başla",
  },
];

export const agencyPlan: Plan = {
  name: "Ajans",
  description: "Ajanslar ve büyük işletmeler için. Aynı abonelik altında birden fazla hesap.",
  monthly: 24999,
  yearly: 12499,
  credits: "Sınırsız marka hesabı",
  output: "Ekip üyeleri ve ortak içerik takvimi",
  features: ["İşletme planındaki her şey", "Çoklu hesap yönetimi", "Ekip yetkilendirme", "Özel hesap yöneticisi"],
  cta: "Bizimle İletişime Geçin",
};

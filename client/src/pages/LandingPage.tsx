import { useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import { SiteHeader } from '../components/landing/SiteHeader';
import { Hero } from '../components/landing/Hero';
import { MenuCatalog } from '../components/landing/MenuCatalog';
import { LocationList } from '../components/landing/LocationList';
import { EventCTA } from '../components/landing/EventCTA';
import { SiteFooter } from '../components/landing/SiteFooter';
import { ScrollReveal } from '../components/common/ScrollReveal';
import { mockPublicHome } from '../data/mockPublicHome';
import { waLink } from '../lib/format';

export default function LandingPage() {
  const { menus, categories, settings } = mockPublicHome;

  useEffect(() => {
    document.title = 'All In Kopi — Kopi Keliling Mojokerto & Surabaya';
  }, []);

  const wa = settings
    ? waLink(settings.whatsappNumber, 'Halo All In Kopi, mau tanya menu dan lokasi hari ini.')
    : null;

  const tickerText =
    'RACIK LANGSUNG DI GEROBAK • CASH & QRIS • MOJOKERTO & SURABAYA • MULAI RP 12.000 • TERIMA PESANAN EVENT • #ALLINDULUBIARNGEJALANINYAALLOUT';

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader settings={settings} />
      <main>
        <Hero menus={menus} settings={settings} />
        <div className="overflow-hidden border-y border-brand-700/20 bg-brand py-2.5 text-white">
          <div className="animate-marquee items-center whitespace-nowrap text-xs font-extrabold uppercase tracking-[0.14em]">
            {[0, 1].map((idx) => (
              <span key={idx} className="flex items-center">
                {tickerText.split('•').map((part, i) => (
                  <span key={i} className="inline-flex items-center">
                    <span className="px-4">{part.trim()}</span>
                    <span className="text-[#C5963E]">•</span>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
        <ScrollReveal>
          <MenuCatalog menus={menus} categories={categories} />
        </ScrollReveal>
        <ScrollReveal delayMs={60}>
          <LocationList settings={settings} />
        </ScrollReveal>
        <ScrollReveal delayMs={60}>
          <EventCTA settings={settings} />
        </ScrollReveal>
      </main>
      <SiteFooter settings={settings} />

      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-5 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-[#128C4A] text-white shadow-lg transition-transform hover:scale-105 md:hidden"
          aria-label="Chat WhatsApp All In Kopi"
        >
          <MessageCircle className="h-6 w-6" />
        </a>
      )}
    </div>
  );
}

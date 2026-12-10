import { CalendarCheck, Check, MessageCircle, Users, Coffee } from 'lucide-react';
import { Button } from '../common/Button';
import { waLink } from '../../lib/format';
import type { StoreSettings } from '../../types';

const benefits = [
  { icon: Coffee, text: 'Barista & gerobak lengkap, datang dan siap jualan.' },
  { icon: Users, text: 'Cocok untuk acara kantor, kampus, ulang tahun, dan bazar.' },
  { icon: CalendarCheck, text: 'Jadwal fleksibel, bisa disesuaikan dengan rundown acara.' },
];

export function EventCTA({ settings }: { settings: StoreSettings | null }) {
  const wa = settings
    ? waLink(
        settings.whatsappNumber,
        'Halo All In Kopi, saya mau tanya paket gerobak untuk event. Berikut detail acara saya:',
      )
    : null;

  return (
    <section id="event" className="scroll-mt-20 bg-white py-10 md:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0057B8] via-[#004A9F] to-[#003678] px-6 py-9 shadow-lifted sm:px-10 sm:py-10 lg:px-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full border border-white/10"
          />
          <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <span className="inline-block rounded-md bg-[#C5963E] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white">
                BOOKING GEROBAK
              </span>
              <h2 className="mt-2.5 text-balance text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                Bawa gerobak All In Kopi ke acaramu
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-100">
                Kami datang dengan gerobak biru, barista, dan menu lengkap. Tamu acara tinggal pesan
                langsung — kamu cukup siapkan tempatnya.
              </p>

              <ul className="mt-6 space-y-3">
                {benefits.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-start gap-3 text-sm font-medium text-white">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-card">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Cek tanggal acaramu</p>
              <h3 className="mt-1 text-xl font-bold text-ink">Ngobrol dulu, gratis.</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Kirim tanggal, lokasi, dan perkiraan jumlah tamu. Admin kami akan bantu hitung
                kebutuhan gerobaknya.
              </p>
              <div className="mt-4 space-y-2 text-sm text-muted">
                {['Konsultasi tanpa biaya', 'Menu bisa disesuaikan', 'Pembayaran cash / QRIS di lokasi'].map(
                  (item) => (
                    <p key={item} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-600" /> {item}
                    </p>
                  ),
                )}
              </div>
              {wa ? (
                <a href={wa} target="_blank" rel="noreferrer" className="mt-6 block">
                  <Button size="lg" className="w-full" leftIcon={<MessageCircle className="h-5 w-5" />}>
                    Chat Admin via WhatsApp
                  </Button>
                </a>
              ) : (
                <p className="mt-6 rounded-xl bg-skysoft p-3 text-sm text-muted">
                  Nomor WhatsApp event belum diatur.
                </p>
              )}
              {settings?.whatsappNumber && (
                <p className="tnum mt-3 text-center text-xs font-semibold text-muted">
                  +{settings.whatsappNumber.replace(/^62/, '62 ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

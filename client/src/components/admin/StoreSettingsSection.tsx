import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Clock3, ExternalLink, MapPin, MessageCircle, Plus, Save, Store, Trash2 } from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { Button } from '../common/Button';
import { Input } from '../common/Field';
import { EmptyState } from '../common/EmptyState';
import { useToast } from '../../contexts/ToastContext';
import { api, errorMessage } from '../../lib/api';
import { mockPublicHome } from '../../data/mockPublicHome';
import { waLink } from '../../lib/format';
import type { StoreLocation, StoreSettings } from '../../types';

interface SettingsForm {
  whatsappNumber: string;
  openingHours: string;
  locations: StoreLocation[];
}

const emptyLocation: StoreLocation = { name: '', address: '', hours: '' };

export function StoreSettingsSection() {
  const { toast } = useToast();
  const [form, setForm] = useState<SettingsForm>({
    whatsappNumber: '',
    openingHours: '',
    locations: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .get<{ settings: StoreSettings }>('/admin/settings')
      .then((response) => {
        setForm({
          whatsappNumber: response.settings.whatsappNumber,
          openingHours: response.settings.openingHours,
          locations: response.settings.locations,
        });
      })
      .catch(() => {
        const s = mockPublicHome.settings!;
        setForm({
          whatsappNumber: s.whatsappNumber,
          openingHours: s.openingHours,
          locations: s.locations,
        });
        setError(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    document.title = 'Konten Landing Page — Admin All In Kopi';
  }, []);

  function updateLocation(index: number, field: keyof StoreLocation, value: string) {
    setForm((current) => ({
      ...current,
      locations: current.locations.map((location, locationIndex) =>
        locationIndex === index ? { ...location, [field]: value } : location,
      ),
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const digits = form.whatsappNumber.replace(/\D/g, '');
    if (digits.length < 8) {
      setError('Nomor WhatsApp minimal 8 digit. Contoh: 6281234567890.');
      return;
    }
    if (form.locations.some((location) => location.name.trim().length < 2)) {
      setError('Setiap lokasi wajib punya nama minimal 2 karakter.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const response = await api.put<{ settings: StoreSettings }>('/admin/settings', {
        whatsappNumber: form.whatsappNumber,
        openingHours: form.openingHours,
        locations: form.locations.map((location) => ({
          name: location.name.trim(),
          address: location.address.trim(),
          hours: location.hours.trim(),
        })),
      });
      setForm({
        whatsappNumber: response.settings.whatsappNumber,
        openingHours: response.settings.openingHours,
        locations: response.settings.locations,
      });
      toast('Konten landing page tersimpan.', 'success');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const previewLink = form.whatsappNumber
    ? waLink(form.whatsappNumber, 'Halo All In Kopi, saya mau pesan gerobak untuk event.')
    : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <SectionHeader
        title="Konten landing page"
        description="Nomor WhatsApp, jam operasional, dan titik mangkal yang tampil untuk pelanggan."
        actions={
          <Button type="submit" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
            Simpan Perubahan
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="card-surface h-64 animate-pulse" />
          <div className="card-surface h-64 animate-pulse" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <div className="card-surface space-y-4 p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">Kontak & jam buka</h2>
                  <p className="text-xs text-muted">Dipakai di seluruh tombol WhatsApp.</p>
                </div>
              </div>

              <Input
                label="Nomor WhatsApp event"
                name="whatsapp"
                value={form.whatsappNumber}
                onChange={(event) => setForm({ ...form, whatsappNumber: event.target.value })}
                placeholder="6281234567890"
                hint="Format internasional tanpa spasi, contoh 6281234567890."
                required
              />

              <Input
                label="Jam operasional"
                name="opening-hours"
                value={form.openingHours}
                onChange={(event) => setForm({ ...form, openingHours: event.target.value })}
                placeholder="Senin – Minggu · 07.00 – 21.00 WIB"
                leftIcon={<Clock3 className="h-4 w-4" />}
              />

              {previewLink && (
                <a
                  href={previewLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Uji link WhatsApp
                </a>
              )}
            </div>

            <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4 text-xs leading-relaxed text-brand-900">
              <p className="font-bold">Tips</p>
              <p className="mt-1 text-brand-800">
                Perubahan langsung terlihat di landing page setelah disimpan. Barista tidak perlu login ulang.
              </p>
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">Titik mangkal</h2>
                  <p className="text-xs text-muted">{form.locations.length} lokasi terdaftar.</p>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setForm((current) => ({ ...current, locations: [...current.locations, { ...emptyLocation }] }))}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Tambah Lokasi
              </Button>
            </div>

            {form.locations.length === 0 ? (
              <EmptyState
                icon={Store}
                title="Belum ada titik mangkal"
                description="Tambahkan lokasi supaya pelanggan tahu harus mencari gerobak di mana."
                action={
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      setForm((current) => ({ ...current, locations: [...current.locations, { ...emptyLocation }] }))
                    }
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Tambah Lokasi
                  </Button>
                }
              />
            ) : (
              <div className="mt-4 space-y-3">
                {form.locations.map((location, index) => (
                  <div key={index} className="rounded-xl border border-line bg-slate-50/60 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="tnum text-[11px] font-bold uppercase tracking-wide text-muted">
                        Lokasi {String(index + 1).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            locations: current.locations.filter((_, locationIndex) => locationIndex !== index),
                          }))
                        }
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-red-50 hover:text-red-600"
                        aria-label={`Hapus lokasi ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        value={location.name}
                        onChange={(event) => updateLocation(index, 'name', event.target.value)}
                        placeholder="Nama lokasi"
                        className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100"
                        required
                      />
                      <input
                        value={location.hours}
                        onChange={(event) => updateLocation(index, 'hours', event.target.value)}
                        placeholder="Jam mangkal (opsional)"
                        className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100"
                      />
                      <input
                        value={location.address}
                        onChange={(event) => updateLocation(index, 'address', event.target.value)}
                        placeholder="Alamat / patokan (opsional)"
                        className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-100 sm:col-span-2"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
          Simpan Perubahan
        </Button>
      </div>
    </form>
  );
}

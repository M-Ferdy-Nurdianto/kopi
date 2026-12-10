import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Eye, EyeOff, KeyRound, Pencil, RefreshCw, UserPlus, UsersRound } from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { Button } from '../common/Button';
import { Input } from '../common/Field';
import { Modal } from '../common/Modal';
import { Switch } from '../common/Switch';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { useToast } from '../../contexts/ToastContext';
import { api, errorMessage } from '../../lib/api';
import { mockBaristas } from '../../data/mockReportData';
import { formatDateKey, initials, jakartaDateKey, rupiah } from '../../lib/format';
import type { BaristaAccount } from '../../types';

const passwordAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

function generatePassword(length = 10) {
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => passwordAlphabet[value % passwordAlphabet.length]).join('');
}

export function BaristasSection() {
  const { toast } = useToast();
  const [baristas, setBaristas] = useState<BaristaAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [selected, setSelected] = useState<BaristaAccount | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetTarget, setResetTarget] = useState<BaristaAccount | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .get<{ baristas: BaristaAccount[] }>('/admin/baristas')
      .then((response) => setBaristas(response.baristas))
      .catch(() => {
        setBaristas(mockBaristas);
        setError(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    document.title = 'Manajemen Barista — Admin All In Kopi';
  }, []);

  function openCreate() {
    setSelected(null);
    setName('');
    setUsername('');
    setPassword(generatePassword());
    setShowPassword(true);
    setFormError(null);
    setFormMode('create');
  }

  function openEdit(barista: BaristaAccount) {
    setSelected(barista);
    setName(barista.name);
    setUsername(barista.username);
    setPassword('');
    setShowPassword(false);
    setFormError(null);
    setFormMode('edit');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return setFormError('Nama minimal 2 karakter.');
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username.trim())) {
      return setFormError('Username 3–32 karakter, hanya huruf, angka, titik, garis bawah, atau strip.');
    }
    if (formMode === 'create' && password.length < 6) {
      return setFormError('Password minimal 6 karakter.');
    }

    setSaving(true);
    setFormError(null);
    try {
      if (formMode === 'create') {
        await api.post('/admin/baristas', {
          name: name.trim(),
          username: username.trim(),
          password,
        });
        toast(`Akun barista ${name.trim()} dibuat.`, 'success');
      } else if (selected) {
        await api.put(`/admin/baristas/${selected.id}`, { name: name.trim(), username: username.trim() });
        toast('Data barista diperbarui.', 'success');
      }
      setFormMode(null);
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(barista: BaristaAccount) {
    setUpdatingId(barista.id);
    try {
      const response = await api.patch<{ barista: BaristaAccount }>(`/admin/baristas/${barista.id}/status`, {
        isActive: !barista.isActive,
      });
      setBaristas((current) =>
        current.map((item) =>
          item.id === barista.id ? { ...item, isActive: response.barista.isActive } : item,
        ),
      );
      toast(
        response.barista.isActive ? `Akun ${barista.name} diaktifkan.` : `Akun ${barista.name} dinonaktifkan.`,
        'info',
      );
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleResetPassword(event: FormEvent) {
    event.preventDefault();
    if (!resetTarget) return;
    if (resetPassword.length < 6) return setResetError('Password minimal 6 karakter.');
    setResetting(true);
    setResetError(null);
    try {
      await api.post(`/admin/baristas/${resetTarget.id}/reset-password`, { password: resetPassword });
      toast(`Password ${resetTarget.name} berhasil direset.`, 'success');
      setResetTarget(null);
    } catch (err) {
      setResetError(errorMessage(err));
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Manajemen barista"
        description="Buat akun kasir, reset password, dan atur siapa yang sedang bertugas."
        actions={
          <>
            <Button variant="secondary" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />} loading={loading}>
              Segarkan
            </Button>
            <Button onClick={openCreate} leftIcon={<UserPlus className="h-4 w-4" />}>
              Tambah Barista
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading && baristas.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="card-surface h-56 animate-pulse" />
          ))}
        </div>
      ) : baristas.length === 0 ? (
        <div className="card-surface">
          <EmptyState
            icon={UsersRound}
            title="Belum ada akun barista"
            description="Tambahkan akun pertama supaya tim bisa mulai jualan."
            action={
              <Button onClick={openCreate} leftIcon={<UserPlus className="h-4 w-4" />}>
                Tambah Barista
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {baristas.map((barista) => (
            <article key={barista.id} className="card-surface flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-sm font-extrabold text-white">
                  {initials(barista.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold text-ink">{barista.name}</h3>
                  <p className="truncate text-xs font-medium text-muted">@{barista.username}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone={barista.isActive ? 'green' : 'gray'} dot>
                      {barista.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                    <Badge tone="blue">Barista</Badge>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-skysoft/80 p-3 text-center">
                <div>
                  <p className="tnum text-sm font-extrabold text-ink">{barista.today.orders}</p>
                  <p className="text-[10px] font-semibold text-muted">Order</p>
                </div>
                <div>
                  <p className="tnum text-sm font-extrabold text-ink">{barista.today.cups}</p>
                  <p className="text-[10px] font-semibold text-muted">Cup</p>
                </div>
                <div>
                  <p className="tnum text-sm font-extrabold text-brand">{rupiah(barista.today.revenue)}</p>
                  <p className="text-[10px] font-semibold text-muted">Omzet</p>
                </div>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
                <CalendarDays className="h-3.5 w-3.5" /> Bergabung {formatDateKey(jakartaDateKey(barista.createdAt))}
              </p>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-xs font-semibold text-muted">Aktif</span>
                <Switch
                  checked={barista.isActive}
                  onChange={() => toggleActive(barista)}
                  disabled={updatingId === barista.id}
                  label={`Aktifkan ${barista.name}`}
                  size="sm"
                />
              </div>

              <div className="mt-3 flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => openEdit(barista)}
                  leftIcon={<Pencil className="h-3.5 w-3.5" />}
                >
                  Edit
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setResetTarget(barista);
                    setResetPassword(generatePassword());
                    setResetError(null);
                  }}
                  leftIcon={<KeyRound className="h-3.5 w-3.5" />}
                >
                  Reset
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={formMode !== null}
        onClose={() => setFormMode(null)}
        title={formMode === 'create' ? 'Tambah akun barista' : 'Edit data barista'}
        description={
          formMode === 'create'
            ? 'Barista bisa langsung masuk ke kasir setelah akun dibuat.'
            : 'Perbarui nama atau username barista.'
        }
        dismissible={!saving}
      >
        <form id="barista-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nama lengkap"
            name="barista-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: Rizky Pratama"
            required
          />
          <Input
            label="Username"
            name="barista-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="contoh: rizky"
            hint="Dipakai untuk login. Huruf besar/kecil tidak dibedakan."
            required
          />
          {formMode === 'create' && (
            <div className="space-y-1.5">
              <label htmlFor="barista-password" className="text-sm font-semibold text-ink">
                Password awal <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="barista-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-white px-3.5 pr-24 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
                  required
                />
                <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 gap-1">
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="rounded-lg p-2 text-muted hover:bg-skysoft"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPassword(generatePassword());
                  setShowPassword(true);
                }}
                className="text-xs font-bold text-brand hover:underline"
              >
                Acak password aman
              </button>
            </div>
          )}
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
            <Button variant="secondary" className="px-5 py-2.5" onClick={() => setFormMode(null)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" className="px-5 py-2.5" loading={saving}>
              {formMode === 'create' ? 'Buat Akun' : 'Simpan'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset password barista"
        description={resetTarget ? `Atur password baru untuk ${resetTarget.name}.` : undefined}
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setResetTarget(null)} disabled={resetting}>
              Batal
            </Button>
            <Button type="submit" form="reset-form" className="flex-1" loading={resetting}>
              Simpan Password
            </Button>
          </div>
        }
        dismissible={!resetting}
        size="sm"
      >
        <form id="reset-form" onSubmit={handleResetPassword} className="space-y-3">
          <Input
            label="Password baru"
            name="new-password"
            type="text"
            value={resetPassword}
            onChange={(event) => setResetPassword(event.target.value)}
            hint="Minimal 6 karakter. Salin dan kirimkan ke barista."
            required
          />
          <button
            type="button"
            onClick={() => setResetPassword(generatePassword())}
            className="text-xs font-bold text-brand hover:underline"
          >
            Acak password aman
          </button>
          {resetError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {resetError}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Field';
import { errorMessage } from '../lib/api';
import { homeForRole } from '../components/common/ProtectedRoute';

const highlights = [
  { icon: ShoppingBag, text: 'POS cepat untuk barista di lapangan.' },
  { icon: BarChart3, text: 'Analitik menu & laporan siap export.' },
  { icon: ShieldCheck, text: 'Akses berbasis peran, data tetap aman.' },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Masuk Staf — All In Kopi';
  }, []);

  useEffect(() => {
    if (user) navigate(homeForRole(user.role), { replace: true });
  }, [user, navigate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(username.trim(), password);
      const fallback = loggedIn.role === 'admin' ? '/admin' : '/barista';
      const requested = (location.state as { from?: string } | null)?.from;
      toast(`Selamat datang, ${loggedIn.name.split(' ')[0]}!`, 'success');
      navigate(requested ?? fallback, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand p-10 lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[36px] border-white/10"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-brand-400/25 blur-3xl"
          aria-hidden
        />

        <BrandMark size="lg" showTagline inverted />

        <div className="relative max-w-md">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-200">
            #ALLINDULUBIARNGEJALANINYAALLOUT
          </p>
          <h1 className="mt-3 text-balance font-display text-4xl font-extrabold leading-tight text-white">
            Satu aplikasi untuk gerobak yang terus jalan.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-brand-100">
            Kasir lapangan, kontrol menu, dan laporan penjualan — semua rapi di satu tempat.
          </p>

          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm font-medium text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-200">
          All In Kopi · Mobile Coffee Cart · Admin & Barista
        </p>
      </aside>

      <main className="flex flex-col justify-center px-4 py-10 sm:px-8">
        <div className="mx-auto w-full max-w-sm">
          <div className="flex items-center justify-between lg:hidden">
            <BrandMark size="md" />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:text-brand"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Beranda
            </Link>
          </div>

          <div className="mt-10 lg:mt-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand">Akses Staf</p>
            <h2 className="mt-2 text-3xl font-extrabold text-ink">Masuk ke dashboard</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Gunakan akun yang diberikan admin. Barista akan diarahkan ke kasir, admin ke dashboard
              penjualan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <Input
              label="Username"
              name="username"
              autoComplete="username"
              placeholder="contoh: rizky"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              leftIcon={<UserRound className="h-4 w-4" />}
              required
              autoFocus
            />

            <div className="space-y-1.5">
              <label htmlFor="password" className="flex items-center justify-between text-sm font-semibold text-ink">
                Password
                <span className="text-xs font-normal text-muted">Min. 6 karakter</span>
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-11 text-sm text-ink placeholder:text-slate-400 transition-colors focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-skysoft"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              {submitting ? 'Memeriksa akun…' : 'Masuk'}
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-line bg-skysoft/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Akun demo</p>
            <div className="tnum mt-2 grid gap-1 text-xs text-muted">
              <p>
                Admin · <span className="font-semibold text-ink">admin</span> / Admin123!
              </p>
              <p>
                Barista · <span className="font-semibold text-ink">rizky</span> / Barista123!
              </p>
              <p>
                Barista · <span className="font-semibold text-ink">dinda</span> / Barista123!
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke landing page
          </Link>
        </div>
      </main>
    </div>
  );
}

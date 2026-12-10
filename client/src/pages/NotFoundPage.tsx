import { Link } from 'react-router-dom';
import { ArrowLeft, Coffee, Compass } from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-skysoft px-4 py-16 text-center">
      <BrandMark size="lg" showTagline />
      <div className="mt-8 w-full max-w-md rounded-2xl border border-line bg-white p-7 shadow-card">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand">
          <Compass className="h-7 w-7" />
        </span>
        <p className="tnum mt-4 text-4xl font-extrabold text-brand">404</p>
        <h1 className="mt-1 text-xl font-bold text-ink">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Gerobak kami memang keliling, tapi halaman ini sepertinya salah jalur. Kembali ke beranda
          atau masuk ke kasir.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link to="/" className="flex-1">
            <Button className="w-full" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Ke Beranda
            </Button>
          </Link>
          <Link to="/login" className="flex-1">
            <Button variant="secondary" className="w-full" leftIcon={<Coffee className="h-4 w-4" />}>
              Masuk Staf
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
